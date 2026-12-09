terraform {
  required_version = ">= 1.5"

  required_providers {
    external = {
      source  = "hashicorp/external"
      version = "~> 2.3"
    }
  }
}

# Sets the Evaluation Context once and evaluates one Naming Request per resource
# through the `iac-conventions terraform-external` bridge. See ./README.md and
# ../../../docs/integrations/terraform.md#setting-the-evaluation-context-once.
#
# No AWS credentials or provider are required: nothing here contacts AWS.

locals {
  convention = "aws-workload-compact"

  # Shared by every Naming Request below. In a real configuration, take the account
  # ID from `data.aws_caller_identity.current.account_id`.
  evaluation_context = {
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

  # One entry per resource: only what is specific to that resource.
  naming_requests = {
    role = {
      resource_type = "aws_iam_role"
      functional    = { service = "control-plane" }
    }
    bucket = {
      resource_type = "aws_s3_bucket"
      functional    = { service = "control-plane" }
    }
    # A CloudFront certificate lives in us-east-1, whatever the shared location is.
    certificate = {
      resource_type = "aws_acm_certificate"
      functional    = { component = "edge" }
      overrides     = { deployment = { location = "us-east-1" } }
    }
  }
}

data "external" "name" {
  for_each = local.naming_requests
  program  = ["iac-conventions", "terraform-external"]

  query = {
    request_json = jsonencode({
      naming_request     = merge({ convention = local.convention }, each.value)
      evaluation_context = local.evaluation_context
    })
  }
}

output "names" {
  description = "The generated name of each resource."
  value       = { for key, result in data.external.name : key => result.result.name }
}

output "valid" {
  description = "Whether each result satisfied every checked constraint."
  value       = { for key, result in data.external.name : key => result.result.valid }
}

output "role_tags" {
  description = "The AWS tags projected for the IAM role."
  value       = jsondecode(data.external.name["role"].result.tags_json)
}
