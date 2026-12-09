package provider

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/hashicorp/terraform-plugin-framework/attr"
	"github.com/hashicorp/terraform-plugin-framework/datasource"
	"github.com/hashicorp/terraform-plugin-framework/datasource/schema"
	"github.com/hashicorp/terraform-plugin-framework/diag"
	"github.com/hashicorp/terraform-plugin-framework/path"
	"github.com/hashicorp/terraform-plugin-framework/types"
)

type nameDataSource struct {
	data *providerData
}

type nameModel struct {
	ResourceType types.String `tfsdk:"resource_type"`
	Convention   types.String `tfsdk:"convention"`
	Functional   types.Object `tfsdk:"functional"`
	Deployment   types.Object `tfsdk:"deployment"`
	Governance   types.Object `tfsdk:"governance"`
	Overrides    types.Object `tfsdk:"overrides"`

	Name       types.String `tfsdk:"name"`
	Valid      types.Bool   `tfsdk:"valid"`
	Tags       types.Map    `tfsdk:"tags"`
	Failures   types.List   `tfsdk:"failures"`
	Warnings   types.List   `tfsdk:"warnings"`
	ResultJSON types.String `tfsdk:"result_json"`
}

type failureModel struct {
	Code    types.String `tfsdk:"code"`
	Message types.String `tfsdk:"message"`
}

var failureType = types.ObjectType{AttrTypes: map[string]attr.Type{
	"code":    types.StringType,
	"message": types.StringType,
}}

// conventionResult is the part of a Convention Result the data source exposes as
// typed attributes (see specification/convention-result.md).
type conventionResult struct {
	Outputs struct {
		Name     *string `json:"name"`
		Metadata struct {
			Tags map[string]string `json:"tags"`
		} `json:"metadata"`
	} `json:"outputs"`
	Validation struct {
		Valid    bool `json:"valid"`
		Failures []struct {
			Code    *string `json:"code"`
			Message string  `json:"message"`
		} `json:"failures"`
	} `json:"validation"`
	Warnings []struct {
		Message string `json:"message"`
	} `json:"warnings"`
}

func newNameDataSource() datasource.DataSource {
	return &nameDataSource{}
}

func (d *nameDataSource) Metadata(_ context.Context, req datasource.MetadataRequest, resp *datasource.MetadataResponse) {
	resp.TypeName = req.ProviderTypeName + "_name"
}

func (d *nameDataSource) Schema(_ context.Context, _ datasource.SchemaRequest, resp *datasource.SchemaResponse) {
	resp.Schema = schema.Schema{
		Description: "Evaluates one Naming Request against the provider's Evaluation Context and returns the generated name and tags.",
		Attributes: map[string]schema.Attribute{
			"resource_type": schema.StringAttribute{
				Required:    true,
				Description: "The type of resource being requested, for example aws_iam_role.",
			},
			"convention": schema.StringAttribute{
				Optional:    true,
				Description: "Convention Pack used to evaluate the request. Defaults to the provider's convention.",
			},
			"functional": dataSourceObject(
				"Functional Identity information specific to this request.",
				dataSourceStrings(functionalFields),
			),
			"deployment": dataSourceObject(
				"Deployment Identity information specific to this request.",
				dataSourceStrings(instanceFields),
			),
			"governance": dataSourceObject(
				"Governance information supplied directly on the request.",
				dataSourceStrings(governanceFields),
			),
			"overrides": dataSourceObject(
				"Explicit values that bypass attributes otherwise resolved from the Evaluation Context. "+
					"The Convention Pack decides which overrides are allowed.",
				map[string]schema.Attribute{
					"organizational": dataSourceObject("Organizational Identity overrides.", dataSourceStrings(organizationalFields)),
					"deployment":     dataSourceObject("Deployment Identity overrides.", dataSourceStrings(deploymentFields)),
					"functional":     dataSourceObject("Functional Identity overrides.", dataSourceStrings(functionalOverrideFields)),
					"governance":     dataSourceObject("Governance Context overrides.", dataSourceStrings(governanceFields)),
				},
			),

			"name": schema.StringAttribute{
				Computed:    true,
				Description: "The generated name. Null when no name is generated, for example when a required attribute is not resolved.",
			},
			"valid": schema.BoolAttribute{
				Computed:    true,
				Description: "Whether the generated outputs and resolved identity satisfy every checked constraint.",
			},
			"tags": schema.MapAttribute{
				Computed:    true,
				ElementType: types.StringType,
				Description: "The tags the Convention Pack projects. Empty when it projects none.",
			},
			"failures": schema.ListAttribute{
				Computed:    true,
				ElementType: failureType,
				Description: "Why the result is not valid. Empty for a valid result.",
			},
			"warnings": schema.ListAttribute{
				Computed:    true,
				ElementType: types.StringType,
				Description: "Warnings reported while resolving the request.",
			},
			"result_json": schema.StringAttribute{
				Computed:    true,
				Description: "The complete Convention Result as JSON, including the resolved Resource Identity and Governance Context.",
			},
		},
	}
}

func (d *nameDataSource) Configure(_ context.Context, req datasource.ConfigureRequest, resp *datasource.ConfigureResponse) {
	if req.ProviderData == nil {
		return
	}
	data, ok := req.ProviderData.(*providerData)
	if !ok {
		resp.Diagnostics.AddError("Unexpected provider data", fmt.Sprintf("Got %T.", req.ProviderData))
		return
	}
	d.data = data
}

func (d *nameDataSource) Read(ctx context.Context, req datasource.ReadRequest, resp *datasource.ReadResponse) {
	var state nameModel
	resp.Diagnostics.Append(req.Config.Get(ctx, &state)...)
	if resp.Diagnostics.HasError() {
		return
	}

	convention := state.Convention
	if convention.IsNull() {
		convention = d.data.convention
	}
	if convention.IsNull() {
		resp.Diagnostics.AddAttributeError(
			path.Root("convention"),
			"Missing convention",
			"Set convention on this data source or on the conventions provider.",
		)
		return
	}

	// Terraform reads a data source only once its configuration is known.
	var unknown []string
	namingRequest := map[string]any{
		"convention":    convention.ValueString(),
		"resource_type": state.ResourceType.ValueString(),
	}
	for name, object := range map[string]types.Object{
		"functional": state.Functional,
		"deployment": state.Deployment,
		"governance": state.Governance,
		"overrides":  state.Overrides,
	} {
		if fields := jsonObject(object, name, &unknown); fields != nil {
			namingRequest[name] = fields
		}
	}

	requestJSON, err := json.Marshal(map[string]any{
		"naming_request":     namingRequest,
		"evaluation_context": d.data.evaluationContext,
	})
	if err != nil {
		resp.Diagnostics.AddError("Cannot encode the request", err.Error())
		return
	}
	responseJSON, err := d.data.engine.Evaluate(string(requestJSON))
	if err != nil {
		resp.Diagnostics.AddError("Evaluation failed", err.Error())
		return
	}

	var response struct {
		Error  string          `json:"error"`
		Result json.RawMessage `json:"result"`
	}
	var result conventionResult
	if err := json.Unmarshal([]byte(responseJSON), &response); err != nil {
		resp.Diagnostics.AddError("Cannot decode the engine response", err.Error())
		return
	}
	if response.Error != "" {
		resp.Diagnostics.AddError("Invalid naming request", response.Error)
		return
	}
	if err := json.Unmarshal(response.Result, &result); err != nil {
		resp.Diagnostics.AddError("Cannot decode the Convention Result", err.Error())
		return
	}

	tags := result.Outputs.Metadata.Tags
	if tags == nil {
		tags = map[string]string{}
	}
	failures := make([]failureModel, 0, len(result.Validation.Failures))
	messages := make([]string, 0, len(result.Validation.Failures))
	for _, failure := range result.Validation.Failures {
		failures = append(failures, failureModel{
			Code:    types.StringPointerValue(failure.Code),
			Message: types.StringValue(failure.Message),
		})
		messages = append(messages, failure.Message)
	}
	warnings := make([]string, 0, len(result.Warnings))
	for _, warning := range result.Warnings {
		warnings = append(warnings, warning.Message)
	}

	state.Name = types.StringPointerValue(result.Outputs.Name)
	state.Valid = types.BoolValue(result.Validation.Valid)
	state.ResultJSON = types.StringValue(string(response.Result))

	var diagnostics diag.Diagnostics
	state.Tags, diagnostics = types.MapValueFrom(ctx, types.StringType, tags)
	resp.Diagnostics.Append(diagnostics...)
	state.Failures, diagnostics = types.ListValueFrom(ctx, failureType, failures)
	resp.Diagnostics.Append(diagnostics...)
	state.Warnings, diagnostics = types.ListValueFrom(ctx, types.StringType, warnings)
	resp.Diagnostics.Append(diagnostics...)

	if !result.Validation.Valid {
		resp.Diagnostics.AddWarning(
			"Convention result is not valid",
			fmt.Sprintf(
				"The %s result for %s is not valid:\n- %s",
				convention.ValueString(), state.ResourceType.ValueString(), strings.Join(messages, "\n- "),
			),
		)
	}

	resp.Diagnostics.Append(resp.State.Set(ctx, &state)...)
}
