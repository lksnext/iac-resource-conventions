terraform {
  required_version = ">= 1.5"

  required_providers {
    conventions = {
      source = "lksnext/conventions"
    }
  }
}

# The provider block is the Evaluation Context, set once. Each `conventions_name`
# data source is one Naming Request. See ./README.md and
# ../../../docs/integrations/terraform.md#native-provider.
#
# No AWS credentials or provider are required: nothing here contacts AWS. In a real
# configuration, take the account ID from
# `data.aws_caller_identity.current.account_id`.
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

data "conventions_name" "role" {
  resource_type = "aws_iam_role"
  functional    = { service = "control-plane" }
  governance    = { owner = "platform-team", managed_by = "terraform" }
}

data "conventions_name" "bucket" {
  resource_type = "aws_s3_bucket"
  functional    = { service = "control-plane" }
}

# A CloudFront certificate lives in us-east-1, whatever the shared location is.
data "conventions_name" "certificate" {
  resource_type = "aws_acm_certificate"
  functional    = { component = "edge" }
  overrides     = { deployment = { location = "us-east-1" } }
}

output "names" {
  description = "The generated name of each resource."
  value = {
    role        = data.conventions_name.role.name
    bucket      = data.conventions_name.bucket.name
    certificate = data.conventions_name.certificate.name
  }
}

output "valid" {
  description = "Whether every result satisfied every checked constraint."
  value = alltrue([
    data.conventions_name.role.valid,
    data.conventions_name.bucket.valid,
    data.conventions_name.certificate.valid,
  ])
}

output "role_tags" {
  description = "The AWS tags projected for the IAM role."
  value       = data.conventions_name.role.tags
}
