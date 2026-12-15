package provider

import (
	"regexp"
	"testing"

	"github.com/hashicorp/terraform-plugin-framework/providerserver"
	"github.com/hashicorp/terraform-plugin-go/tfprotov6"
	"github.com/hashicorp/terraform-plugin-testing/helper/resource"
)

// These tests run a real Terraform CLI against the provider; it must be on PATH.
// The harness serves every provider configuration from one provider instance, so an
// aliased second configuration cannot be tested here.
var factories = map[string]func() (tfprotov6.ProviderServer, error){
	"conventions": providerserver.NewProtocol6WithError(New("test")()),
}

const lamassuProvider = `
provider "conventions" {
  convention = "aws-workload-compact"

  shared_organizational_context = {
    organization = "lamassu"
    system       = "lamassu-cloud"
  }
  shared_deployment_context = {
    environment = "production"
    location    = "eu-west-1"
  }
  runtime_context = {
    provider_scope_id = "123456789012"
  }
}
`

func TestNameUsesTheProviderEvaluationContext(t *testing.T) {
	resource.UnitTest(t, resource.TestCase{
		ProtoV6ProviderFactories: factories,
		Steps: []resource.TestStep{{
			Config: lamassuProvider + `
data "conventions_name" "role" {
  resource_type = "aws_iam_role"
  functional    = { service = "control-plane" }
  governance    = { owner = "platform-team", managed_by = "terraform" }
}

data "conventions_name" "bucket" {
  resource_type = "aws_s3_bucket"
  functional    = { service = "control-plane" }
}

data "conventions_name" "certificate" {
  resource_type = "aws_acm_certificate"
  functional    = { component = "edge" }
  overrides     = { deployment = { location = "us-east-1" } }
}

data "conventions_name" "default_pack" {
  convention    = "aws-workload-default"
  resource_type = "aws_iam_role"
  functional    = { service = null, component = null }
  deployment    = { instance = "blue" }
  governance    = null
}
`,
			Check: resource.ComposeAggregateTestCheckFunc(
				resource.TestCheckResourceAttr("data.conventions_name.role", "name", "lamassu-cloud-control-plane-prod-euw1-role"),
				resource.TestCheckResourceAttr("data.conventions_name.role", "valid", "true"),
				resource.TestCheckResourceAttr("data.conventions_name.role", "failures.#", "0"),
				resource.TestCheckResourceAttr("data.conventions_name.role", "tags.%", "5"),
				resource.TestCheckResourceAttr("data.conventions_name.role", "tags.Project", "lamassu-cloud"),
				resource.TestCheckResourceAttr("data.conventions_name.role", "tags.Environment", "production"),
				resource.TestCheckResourceAttr("data.conventions_name.role", "tags.Service", "control-plane"),
				resource.TestCheckResourceAttr("data.conventions_name.role", "tags.Owner", "platform-team"),
				resource.TestCheckResourceAttr("data.conventions_name.role", "tags.ManagedBy", "terraform"),
				resource.TestMatchResourceAttr("data.conventions_name.role", "result_json", regexp.MustCompile(`"organization":"lamassu"`)),

				resource.TestCheckResourceAttr("data.conventions_name.bucket", "name", "lamassu-cloud-control-plane-prod-123456789012-eu-west-1-an"),
				resource.TestCheckResourceAttr("data.conventions_name.bucket", "valid", "true"),

				resource.TestCheckResourceAttr("data.conventions_name.certificate", "name", "lamassu-cloud-prod-use1-edge-acm"),
				resource.TestCheckResourceAttr("data.conventions_name.certificate", "tags.Name", "lamassu-cloud-prod-use1-edge-acm"),

				resource.TestCheckResourceAttr("data.conventions_name.default_pack", "name", "lamassu-cloud-prod-eu-west-1-aws-iam-role-blue"),
				resource.TestCheckResourceAttr("data.conventions_name.default_pack", "tags.%", "2"),
			),
		}},
	})
}

func TestNameReportsAnInvalidResultWithoutFailing(t *testing.T) {
	resource.UnitTest(t, resource.TestCase{
		ProtoV6ProviderFactories: factories,
		Steps: []resource.TestStep{{
			Config: lamassuProvider + `
data "conventions_name" "load_balancer" {
  resource_type = "aws_lb"
  functional    = { service = "control-plane" }
}

data "conventions_name" "repository" {
  resource_type = "aws_ecr_repository"
}
`,
			Check: resource.ComposeAggregateTestCheckFunc(
				resource.TestCheckResourceAttr("data.conventions_name.load_balancer", "name", "lamassu-cloud-control-plane-prod-euw1-lb"),
				resource.TestCheckResourceAttr("data.conventions_name.load_balancer", "valid", "false"),
				resource.TestCheckResourceAttr("data.conventions_name.load_balancer", "failures.#", "1"),
				resource.TestCheckResourceAttr("data.conventions_name.load_balancer", "failures.0.code", "max-length"),

				resource.TestCheckNoResourceAttr("data.conventions_name.repository", "name"),
				resource.TestCheckResourceAttr("data.conventions_name.repository", "valid", "false"),
				resource.TestCheckNoResourceAttr("data.conventions_name.repository", "failures.0.code"),
				resource.TestMatchResourceAttr("data.conventions_name.repository", "failures.0.message", regexp.MustCompile(`functional\.service`)),
			),
		}},
	})
}

func TestNameWithoutAnyProviderContext(t *testing.T) {
	resource.UnitTest(t, resource.TestCase{
		ProtoV6ProviderFactories: factories,
		Steps: []resource.TestStep{{
			Config: `
provider "conventions" {}

data "conventions_name" "vault" {
  convention    = "azure-workload-compact"
  resource_type = "azure_key_vault"
  overrides = {
    organizational = { system = "workload" }
    deployment     = { environment = "production" }
  }
}
`,
			Check: resource.ComposeAggregateTestCheckFunc(
				resource.TestCheckResourceAttr("data.conventions_name.vault", "name", "kv-workload-prod"),
				resource.TestCheckResourceAttr("data.conventions_name.vault", "valid", "true"),
				// The Azure packs project lowercase tags for the attributes that resolved.
				resource.TestCheckResourceAttr("data.conventions_name.vault", "tags.%", "2"),
				resource.TestCheckResourceAttr("data.conventions_name.vault", "tags.app", "workload"),
				resource.TestCheckResourceAttr("data.conventions_name.vault", "tags.env", "production"),
			),
		}},
	})
}

func TestProviderRejectsAConfigurationUnknownWhilePlanning(t *testing.T) {
	resource.UnitTest(t, resource.TestCase{
		ProtoV6ProviderFactories: factories,
		Steps: []resource.TestStep{{
			Config: `
resource "terraform_data" "account" {
  input = "123456789012"
}

provider "conventions" {
  convention = "aws-workload-compact"

  shared_organizational_context = { system = "lamassu-cloud" }
  shared_deployment_context     = { environment = "production", location = "eu-west-1" }
  runtime_context               = { provider_scope_id = terraform_data.account.output }
}

data "conventions_name" "bucket" {
  resource_type = "aws_s3_bucket"
}
`,
			ExpectError: regexp.MustCompile(`(?s)not known yet.*runtime_context\.provider_scope_id`),
		}},
	})
}

func TestNameRejectsAMissingOrUnknownCatalogKey(t *testing.T) {
	resource.UnitTest(t, resource.TestCase{
		ProtoV6ProviderFactories: factories,
		Steps: []resource.TestStep{
			{
				Config: `
provider "conventions" {}

data "conventions_name" "role" {
  resource_type = "aws_iam_role"
}
`,
				ExpectError: regexp.MustCompile(`Missing convention`),
			},
			{
				Config: lamassuProvider + `
data "conventions_name" "unknown" {
  resource_type = "aws_nope"
}
`,
				ExpectError: regexp.MustCompile(`Unknown resource_type: "aws_nope"`),
			},
			{
				Config: lamassuProvider + `
data "conventions_name" "unknown" {
  convention    = "nope"
  resource_type = "aws_iam_role"
}
`,
				ExpectError: regexp.MustCompile(`Unknown convention: "nope"`),
			},
		},
	})
}
