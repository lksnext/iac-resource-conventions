// Package provider implements the conventions Terraform provider.
//
// The provider block carries the Evaluation Context, set once. Each
// conventions_name data source carries one Naming Request. Evaluation is delegated
// to the embedded engine (see ../engine).
package provider

import (
	"context"
	"strings"

	"github.com/hashicorp/terraform-plugin-framework/datasource"
	"github.com/hashicorp/terraform-plugin-framework/provider"
	"github.com/hashicorp/terraform-plugin-framework/provider/schema"
	"github.com/hashicorp/terraform-plugin-framework/resource"
	"github.com/hashicorp/terraform-plugin-framework/types"

	"github.com/lksnext/iac-resource-conventions/packages/adapters/terraform/internal/engine"
)

type conventionsProvider struct {
	version string
}

type providerModel struct {
	Convention                  types.String `tfsdk:"convention"`
	SharedOrganizationalContext types.Object `tfsdk:"shared_organizational_context"`
	SharedDeploymentContext     types.Object `tfsdk:"shared_deployment_context"`
	RuntimeContext              types.Object `tfsdk:"runtime_context"`
}

// providerData is what a configured provider hands to its data sources.
type providerData struct {
	engine            *engine.Engine
	convention        types.String
	evaluationContext map[string]any
}

// New returns the provider factory.
func New(version string) func() provider.Provider {
	return func() provider.Provider {
		return &conventionsProvider{version: version}
	}
}

func (p *conventionsProvider) Metadata(_ context.Context, _ provider.MetadataRequest, resp *provider.MetadataResponse) {
	resp.TypeName = "conventions"
	resp.Version = p.version
}

func (p *conventionsProvider) Schema(_ context.Context, _ provider.SchemaRequest, resp *provider.SchemaResponse) {
	resp.Schema = schema.Schema{
		Description: "Generates resource names and tags from the iac-resource-conventions Convention Packs. " +
			"The provider block is the Evaluation Context shared by every conventions_name data source.",
		Attributes: map[string]schema.Attribute{
			"convention": schema.StringAttribute{
				Optional:    true,
				Description: "Convention Pack used by every conventions_name data source that does not set its own, for example aws-workload-compact.",
			},
			"shared_organizational_context": providerObject(
				"Organizational values that are stable across many evaluations.",
				providerStrings(organizationalFields),
			),
			"shared_deployment_context": providerObject(
				"Deployment values that are stable across many evaluations.",
				providerStrings(deploymentFields),
			),
			"runtime_context": providerObject(
				"Dynamic facts associated with this execution.",
				map[string]schema.Attribute{
					"organizational": providerObject(
						"Organizational facts available during this execution.",
						providerStrings(organizationalFields),
					),
					"deployment": providerObject(
						"Deployment facts available during this execution.",
						providerStrings(deploymentFields),
					),
					"provider_scope_id": schema.StringAttribute{
						Optional:    true,
						Description: "Provider-generated identifier of the deployment scope, for example the AWS Account ID.",
					},
				},
			),
		},
	}
}

func (p *conventionsProvider) Configure(ctx context.Context, req provider.ConfigureRequest, resp *provider.ConfigureResponse) {
	var config providerModel
	resp.Diagnostics.Append(req.Config.Get(ctx, &config)...)
	if resp.Diagnostics.HasError() {
		return
	}

	var unknown []string
	if config.Convention.IsUnknown() {
		unknown = append(unknown, "convention")
	}
	evaluationContext := map[string]any{}
	for name, object := range map[string]types.Object{
		"shared_organizational_context": config.SharedOrganizationalContext,
		"shared_deployment_context":     config.SharedDeploymentContext,
		"runtime_context":               config.RuntimeContext,
	} {
		if fields := jsonObject(object, name, &unknown); fields != nil {
			evaluationContext[name] = fields
		}
	}
	if len(unknown) > 0 {
		resp.Diagnostics.AddError(
			"Provider configuration is not known yet",
			"A generated name is needed while planning, so every value of the conventions provider "+
				"configuration must be known during planning. Unknown: "+strings.Join(unknown, ", ")+".",
		)
		return
	}

	evaluator, err := engine.New()
	if err != nil {
		resp.Diagnostics.AddError("Cannot start the evaluation engine", err.Error())
		return
	}

	resp.DataSourceData = &providerData{
		engine:            evaluator,
		convention:        config.Convention,
		evaluationContext: evaluationContext,
	}
}

func (p *conventionsProvider) DataSources(context.Context) []func() datasource.DataSource {
	return []func() datasource.DataSource{newNameDataSource}
}

func (p *conventionsProvider) Resources(context.Context) []func() resource.Resource {
	return nil
}
