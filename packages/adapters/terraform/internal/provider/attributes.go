package provider

import (
	"github.com/hashicorp/terraform-plugin-framework/attr"
	datasourceschema "github.com/hashicorp/terraform-plugin-framework/datasource/schema"
	providerschema "github.com/hashicorp/terraform-plugin-framework/provider/schema"
	"github.com/hashicorp/terraform-plugin-framework/types"
)

// field is one optional string attribute. Names and descriptions follow
// specification/resource-identity.md, governance-context.md, and naming-request.md.
type field struct {
	name        string
	description string
}

var organizationalFields = []field{
	{"organization", "Enterprise, company, legal entity, or top-level owner of the resource."},
	{"business_unit", "Organizational area responsible for or funding the system."},
	{"system", "Software system, product, or business application to which the resource belongs."},
	{"tenant", "Customer or logical tenant associated with the resource."},
}

var deploymentFields = []field{
	{"platform", "Infrastructure platform, such as aws or azure."},
	{"deployment_scope", "Logical identifier of the administrative or isolation boundary where the resource is deployed, such as an AWS account alias."},
	{"environment", "Lifecycle stage or operational environment in which the resource is used."},
	{"location", "Logical or physical deployment location when the resource is not global."},
	{"instance", "Discriminator used when multiple equivalent instances of a resource exist."},
}

var functionalFields = []field{
	{"service", "Logical workload, subsystem, or deployable capability within the system."},
	{"component", "Functional role or subcomponent within the service."},
}

var functionalOverrideFields = append(
	append([]field{}, functionalFields...),
	field{"resource_type", "The type of resource being requested."},
)

var instanceFields = []field{
	{"instance", "Distinguishes multiple instances of an otherwise identical resource."},
}

var governanceFields = []field{
	{"owner", "Team or person responsible for the resource."},
	{"managed_by", "Tool or platform managing the resource."},
	{"cost_center", "Organizational cost allocation identifier."},
	{"profile", "Identifier of the Governance Profile applied to the resource."},
}

func providerStrings(fields []field) map[string]providerschema.Attribute {
	attributes := make(map[string]providerschema.Attribute, len(fields))
	for _, f := range fields {
		attributes[f.name] = providerschema.StringAttribute{Optional: true, Description: f.description}
	}
	return attributes
}

func providerObject(description string, attributes map[string]providerschema.Attribute) providerschema.Attribute {
	return providerschema.SingleNestedAttribute{
		Optional:    true,
		Description: description,
		Attributes:  attributes,
	}
}

func dataSourceStrings(fields []field) map[string]datasourceschema.Attribute {
	attributes := make(map[string]datasourceschema.Attribute, len(fields))
	for _, f := range fields {
		attributes[f.name] = datasourceschema.StringAttribute{Optional: true, Description: f.description}
	}
	return attributes
}

func dataSourceObject(description string, attributes map[string]datasourceschema.Attribute) datasourceschema.Attribute {
	return datasourceschema.SingleNestedAttribute{
		Optional:    true,
		Description: description,
		Attributes:  attributes,
	}
}

// jsonObject converts an object of strings and nested objects to its JSON form,
// omitting null attributes: the Specification expresses "unset" by omission. It
// returns nil for a null object, and appends the path of every unknown value to
// unknown.
func jsonObject(object types.Object, path string, unknown *[]string) map[string]any {
	if object.IsUnknown() {
		*unknown = append(*unknown, path)
		return nil
	}
	if object.IsNull() {
		return nil
	}

	result := map[string]any{}
	for name, value := range object.Attributes() {
		if text, ok := jsonString(value, path+"."+name, unknown); ok {
			result[name] = text
		} else if nested, isObject := value.(types.Object); isObject {
			if fields := jsonObject(nested, path+"."+name, unknown); fields != nil {
				result[name] = fields
			}
		}
	}
	return result
}

func jsonString(value attr.Value, path string, unknown *[]string) (string, bool) {
	text, isString := value.(types.String)
	if !isString || text.IsNull() {
		return "", false
	}
	if text.IsUnknown() {
		*unknown = append(*unknown, path)
		return "", false
	}
	return text.ValueString(), true
}
