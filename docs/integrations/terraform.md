# Terraform Integration

This document describes how Terraform configurations consume
`@lksnext/iac-conventions-cli` today (Milestone 4.4: Terraform External Integration).
It does not redefine anything in [`../architecture/cli.md`](../architecture/cli.md);
that document is the authoritative architecture reference for the `terraform-external`
command and its protocol mapping. This document is a usage-focused companion aimed at
Terraform configuration authors.

An experimental native provider also exists (see [Native provider](#native-provider)
below). It is not in the Terraform Registry, so the bridge described first remains the
integration.

## Why a bridge, not a native provider

The supported integration is a bridge, not the native provider. Terraform's
`hashicorp/external` provider lets an external program act as a data source through a
simple, well-documented protocol: it reads the `query` argument (a map of strings) as
JSON on stdin, and writes a result (also a map of strings) as JSON on stdout. HashiCorp
documents this mechanism as an "escape hatch" for situations where a first-class
provider does not (yet) exist, not as a replacement for one — see the
[`hashicorp/external` provider documentation](https://registry.terraform.io/providers/hashicorp/external/latest/docs/data-sources/external).

Using this bridge lets Terraform configurations consume this repository's naming
conventions today, without committing to a Terraform provider's release cadence,
Go SDK, and registry publication process before the underlying naming/convention
model has had real usage. See [Limitations](#limitations) below for what this
approach cannot do, and [Native provider](#native-provider) for the experimental
provider that removes some of those limits.

## Architecture

```text
Terraform `data "external"`
      ↓ stdin: { "request_json": "<JSON string>" }
`iac-conventions terraform-external`
      ↓ (reuses the same parseEvaluateRequest / executeEvaluationRequest
      ↓  functions the generic `evaluate` command uses — see
      ↓  ../architecture/cli.md#terraform-integration-boundary)
      ↓ stdout: { "name": "...", "valid": "true"|"false", "tags_json": "<JSON string>", "result_json": "<JSON string>" }
Terraform `data.external.<name>.result`
```

`terraform-external` is a second, thin transport around the exact same evaluation path
`evaluate` uses — see
[`../architecture/cli.md#terraform-integration-boundary`](../architecture/cli.md#terraform-integration-boundary)
for the full protocol mapping, including why the input/output shapes are string-only
and how domain-invalid results are handled.

## Usage

```hcl
terraform {
  required_providers {
    external = {
      source  = "hashicorp/external"
      version = "~> 2.3"
    }
  }
}

data "external" "convention" {
  program = ["iac-conventions", "terraform-external"]

  query = {
    request_json = jsonencode({
      naming_request = {
        convention    = "aws-workload-default"
        resource_type = "aws_iam_role"
        functional = {
          service = "ingestion"
        }
        governance = {
          owner      = "platform-team"
          managed_by = "terraform"
        }
      }
      evaluation_context = {
        shared_organizational_context = {
          system = "telemetry-platform"
        }
        shared_deployment_context = {
          environment = "production"
        }
      }
    })
  }
}

locals {
  convention_result = jsondecode(data.external.convention.result.result_json)
  tags              = jsondecode(data.external.convention.result.tags_json)
}

output "generated_name" {
  value = data.external.convention.result.name
}

output "valid" {
  value = data.external.convention.result.valid
}

output "tags" {
  value = local.tags
}
```

A full, runnable copy of this example lives at
[`../../examples/terraform/external/`](../../examples/terraform/external/), including
setup instructions. A second example,
[`../../examples/terraform/azure-workload/`](../../examples/terraform/azure-workload/),
shows the same pattern for `azure_resource_group`, `azure_virtual_network`, and
`azure_key_vault`, selecting `azure-workload-default` and `azure-workload-compact`
respectively — the same bridge, protocol, and limitations apply regardless of platform
or Convention Pack. The Azure packs project lowercase tags (`app`, `env`, `region`,
`service`, `component`, `businessunit`, `owner`, `managedby`, `costcenter`), following
Microsoft's Cloud Adoption Framework; `tags_json` carries them the same way, for the
`tags` argument of an `azurerm` resource. An `azurerm_subnet` has no `tags` argument, so
do not pass them to it.

### Setting the evaluation context once

The Evaluation Context (organization, system, environment, Region, and account ID) is
the same for every resource of a deployment, so define it once in a `locals` block and
write only a Naming Request per resource:

```hcl
locals {
  evaluation_context = {
    shared_organizational_context = { organization = "lamassu", system = "lamassu-cloud" }
    shared_deployment_context     = { environment = "production", location = "eu-west-1" }
    runtime_context               = { provider_scope_id = "123456789012" }
  }

  naming_requests = {
    role = {
      resource_type = "aws_iam_role"
      functional    = { service = "control-plane" }
    }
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
      naming_request     = merge({ convention = "aws-workload-compact" }, each.value)
      evaluation_context = local.evaluation_context
    })
  }
}
```

`data.external.name["role"].result.name` is
`lamassu-cloud-control-plane-prod-euw1-role`.

- A resource that differs from the shared context supplies the difference in its own
  Naming Request. The certificate above overrides the Region, which
  `aws-workload-default` and `aws-workload-compact` allow.
- `convention` is part of a Naming Request; `merge` sets it once for all of them.
- Terraform starts one `iac-conventions` process per entry.

A full, runnable copy lives at
[`../../examples/terraform/shared-context/`](../../examples/terraform/shared-context/).
The [native provider](#native-provider) expresses the same split directly: the
provider block is the Evaluation Context.

### Consuming projected tags

`data.external.convention.result.tags_json` carries the tags the selected Convention
Pack projects (Specification v1.3; see
[`../../specification/convention-pack.md#tag-projections`](../../specification/convention-pack.md#tag-projections)),
JSON-encoded as a string, or `"{}"` when the pack projects none. For the example
above, `aws-workload-default` produces:

```hcl
{
  Project     = "telemetry-platform"
  Environment = "production"
  Service     = "ingestion"
  Owner       = "platform-team"
  ManagedBy   = "terraform"
}
```

Tag values are the resolved values, not the abbreviated, lowercased, or
character-replaced forms used in the name (`Environment = "production"`, while the
name contains `prod`; a `Service` of `data_ingestion` keeps its underscore, while the
name contains `data-ingestion`). A `Name` tag
carrying the generated name is added only for resource types that accept no name,
such as `aws_acm_certificate`; an `aws_iam_role` already carries the name as its
`name` argument, so the remaining tags can also go into the AWS provider's
`default_tags`. A tag whose attribute is not resolved is omitted. Every AWS resource
type also validates the projected tags against the AWS tag limits (Specification v1.5):
a value such as `platform#team` makes `result.valid` `"false"` with a
`tag-value-character` failure in `result_json`, while `tags_json` still carries the
tag unchanged. Merge the decoded
map into a resource's `tags`:

```hcl
resource "aws_iam_role" "this" {
  name               = data.external.convention.result.name
  assume_role_policy = data.aws_iam_policy_document.assume_role.json
  tags               = merge(local.tags, var.extra_tags)
}
```

The same tags are also available at `local.convention_result.outputs.metadata.tags`.

### Hierarchical SSM parameter names

`aws-workload-default` and `aws-workload-compact` generate an `aws_ssm_parameter` name
as a path. Supply the leaf name as `deployment.instance`:

```hcl
naming_request = {
  convention    = "aws-workload-compact"
  resource_type = "aws_ssm_parameter"
  functional    = { component = "dns-validation" }
  deployment    = { instance = "example-com" }
}
```

With `system = "lamassu"` and `environment = "dev"`, `result.name` is
`/lamassu/dev/dns-validation/example-com`. The path is
`/<system>/<environment>[/<service>][/<component>][/<instance>]`; it has no resource
type or Region level, and keeps `_` in the values. See
[`../../specification/convention-packs/aws-workload-default.md#ssm-parameter-naming-override`](../../specification/convention-packs/aws-workload-default.md#ssm-parameter-naming-override).

The `aws-ssm-parameter-path` pack generates the same path and is deprecated; replace
it with the pack the rest of the configuration uses.

### FIFO queues and topics

Terraform creates a FIFO queue or topic with the standard resource (`aws_sqs_queue`
with `fifo_queue = true`, `aws_sns_topic` with `fifo_topic = true`), but AWS requires
its name to end with `.fifo`. Request the catalog resource types `aws_sqs_queue_fifo`
and `aws_sns_topic_fifo` instead of the standard ones: `aws-workload-default` and
`aws-workload-compact` append the suffix, for example
`telemetry-platform-ingestion-prod-sqs.fifo`. Use `result.name` as the `name`
unchanged; do not append `.fifo` again. The deprecated `aws-workload-scoped` pack does
not append it.

### KMS aliases and Secrets Manager secrets

`aws-workload-default` and `aws-workload-compact` generate an `aws_kms_alias` name
with the `alias/` prefix AWS KMS requires, for example
`alias/telemetry-platform-ingestion-prod`. Use `result.name` as the alias `name`
unchanged; do not prepend `alias/` again.

They generate an `aws_secretsmanager_secret` name as
`<system>/<environment>[/<service>][/<component>][/<instance>]`, for example
`telemetry-platform/prod/ingestion/worker`. AWS warns against a secret name that ends
with a hyphen followed by six characters, because the secret's ARN ends that way, and
a `/`-separated name avoids it. The library cannot check a supplied value: an
`instance` such as `api-tokens` still produces such a name. See
[`../../specification/convention-packs/aws-workload-default.md#secrets-manager-secret-naming-override`](../../specification/convention-packs/aws-workload-default.md#secrets-manager-secret-naming-override).

### API Gateway stages and Cognito domains

The AWS workload packs name an `aws_api_gateway_stage` after the environment, as AWS
does (`prod`), with `deployment.instance` appended when set (`prod-v2`):

```hcl
naming_request = {
  convention    = "aws-workload-compact"
  resource_type = "aws_api_gateway_stage"
  functional    = { service = "control-plane" }
  deployment    = { instance = "v2" }
}
```

`result.name` is `prod-v2`; the system, service, Region, and resource type identify the
REST API, not the stage, and are left out, while the tags still carry them. The stage
name is the first path segment of the invoke URL
(`https://<api-id>.execute-api.<region>.amazonaws.com/<stage>`), so renaming a stage
changes that URL and replaces the stage. An `aws_apigatewayv2_stage`, including the
`$default` stage, is not modeled. See
[`../../specification/convention-packs/aws-workload-default.md#api-gateway-stage-naming-override`](../../specification/convention-packs/aws-workload-default.md#api-gateway-stage-naming-override).

They name an `aws_cognito_user_pool_domain` prefix as
`<system>[-<service>][-<component>]-<environment>[-<instance>]`, for example
`lamassu-cloud-control-plane-prod`, which becomes
`https://lamassu-cloud-control-plane-prod.auth.eu-west-1.amazoncognito.com`. The Region
is already in the hostname, so it is not in the prefix. Use `result.name` as the
`domain` argument; a custom domain (`auth.example.com`) is your own DNS name, not a
generated one. The prefix must be unused by every AWS account in the Region and must
not contain `aws`, `amazon`, or `cognito`; the library checks neither. See
[`../../specification/convention-packs/aws-workload-default.md#cognito-user-pool-domain-naming-override`](../../specification/convention-packs/aws-workload-default.md#cognito-user-pool-domain-naming-override).

### Globally unique names (S3 buckets)

An S3 bucket name must be unique across every AWS account. AWS recommends creating
buckets in the account regional namespace, where only your account can create a name,
and fixes the end of such a name: `-<account ID>-<Region>-an`. `aws-workload-default`
and `aws-workload-compact` generate that name for an `aws_s3_bucket`. They need the
AWS Account ID, supplied as `runtime_context.provider_scope_id`, and the Region,
supplied as `location`.

```hcl
data "aws_caller_identity" "current" {}

data "external" "bucket" {
  program = ["iac-conventions", "terraform-external"]

  query = {
    request_json = jsonencode({
      naming_request = {
        convention    = "aws-workload-compact"
        resource_type = "aws_s3_bucket"
        functional    = { service = "ingestion" }
      }
      evaluation_context = {
        shared_organizational_context = { system = "telemetry-platform" }
        shared_deployment_context = {
          environment = "production"
          location    = "eu-west-1"
        }
        runtime_context = {
          provider_scope_id = data.aws_caller_identity.current.account_id
        }
      }
    })
  }
}

resource "aws_s3_bucket" "ingestion" {
  bucket           = data.external.bucket.result.name
  bucket_namespace = "account-regional"
}
```

In account `123456789012`, `result.name` is
`telemetry-platform-ingestion-prod-123456789012-eu-west-1-an`. Both packs generate the
same name: AWS requires the full Region code, so `aws-workload-compact` does not
abbreviate it in a bucket name.

- Set `bucket_namespace = "account-regional"` on the bucket; it needs an AWS provider
  version that supports that argument. AWS rejects a name ending in `-an` for a bucket
  in the shared global namespace, and the library only generates the name.
- `location` must be the Region the bucket is created in, and `provider_scope_id` the
  ID of the account that creates it. The library renders both as supplied and cannot
  check them.
- Only an `aws_s3_bucket` name includes the account ID. Resources that are unique
  within the account, such as Lambda functions, IAM roles, and DynamoDB tables, keep
  their names, and the same `runtime_context` can be sent for all of them.
- Without a `provider_scope_id` or a `location`, the result is invalid
  (`result.valid` is `"false"`) and `result.name` is empty.
- A bucket name is limited to 63 characters. In `eu-west-1` the suffix uses 26 of
  them, which leaves 37 for the system, service, environment, component, and
  instance; a longer Region code such as `ap-southeast-2` leaves 32. A longer name
  makes the result invalid with a `max-length` failure. Nothing is truncated.
- AWS does not offer the account regional namespace in Middle East (Bahrain) and
  Middle East (UAE), so these packs cannot name a bucket there.
- A bucket named by an earlier version of these packs gets a new name and moves to
  another namespace, which replaces the bucket (see
  [Name changes and resource replacement](#name-changes-and-resource-replacement)).
- The deprecated `aws-workload-scoped` pack generates another bucket name, in the
  shared global namespace: `acme-data-telemetry-platform-ingestion-prod-euw1-s3`,
  with the account alias first. It adds the alias to every other name as well. Moving
  a bucket from that pack to `aws-workload-compact` renames it.

See
[`../../specification/convention-packs/aws-workload-default.md#s3-bucket-naming-override`](../../specification/convention-packs/aws-workload-default.md#s3-bucket-naming-override).

### Short name limits (load balancers)

A load balancer name (`aws_lb`) is limited to 32 characters, the shortest limit among
the AWS resource types. Nothing is truncated: a longer generated name is returned with
`result.valid` set to `"false"` and a `max-length` failure.

`aws-workload-compact` appends `-lb`, which leaves 29 characters for every other
component. With `system = "telemetry-platform"`, `environment = "production"`, and
`location = "eu-west-1"`:

- With `functional = { service = "ingestion" }`, `result.name` is
  `telemetry-platform-ingestion-prod-euw1-lb`, 41 characters, and the result is
  invalid.
- With no `functional` attributes, `result.name` is `telemetry-platform-prod-euw1-lb`,
  31 characters, and the result is valid.

To fit the limit, leave out optional attributes for that request (`service`,
`component`, `instance`, or `location`) or use shorter values; only `system` and
`environment` are required. `aws-workload-default` appends `-aws-lb` and keeps the full
Region code, so it leaves less room.
A load balancer name must also not begin with `internal-`.

### Optional attributes and `null`

Terraform's `jsonencode` emits `null` for an unset optional object attribute (for
example, a variable typed `object({ service = optional(string) })`). The CLI rejects
`null` for any known attribute with a non-zero exit and a single stderr line naming
the field, because the Specification's JSON Schemas type these attributes as strings
and express "unset" by omission (see
[`../architecture/cli.md#transport-and-domain-validation-boundary`](../architecture/cli.md#transport-and-domain-validation-boundary)):

```text
"naming_request.functional.service" must be a string, not null; omit the field to leave it unset.
```

Drop `null` values before encoding the request, for example:

```hcl
locals {
  functional = { for key, value in var.functional : key => value if value != null }
}
```

### Handling an invalid result

`data.external.convention.result.valid` is the string `"true"` or `"false"` — not a
Terraform-native boolean — because the `external` protocol only supports string
values. Compare it explicitly, for example:

```hcl
resource "terraform_data" "assert_valid_name" {
  lifecycle {
    precondition {
      condition     = data.external.convention.result.valid == "true"
      error_message = "Generated name failed convention validation: ${data.external.convention.result.result_json}"
    }
  }
}
```

## Name changes and resource replacement

A generated name is an input to the resources it names, so a convention change that
alters a name can make Terraform replace the resource. Upgrading the CLI is the usual
trigger: for example, `aws-workload-compact` abbreviates AWS Region codes (`eu-west-1`
becomes `euw1`), so a name such as `lamassu-dev-eu-west-1-cloudfront-acm` becomes
`lamassu-dev-euw1-cloudfront-acm`. In the same way, the AWS workload packs now name an
`aws_s3_bucket` in the account regional namespace, render an `aws_ssm_parameter`
name as a path, start an `aws_kms_alias` name with `alias/`, and render an
`aws_secretsmanager_secret` name with `/` separators, so all four change on upgrade.

- **Resources that take a name** — for these AWS resources the provider treats a name
  change as a replacement: `aws_s3_bucket`, `aws_dynamodb_table`, `aws_sqs_queue`,
  `aws_sns_topic`, `aws_sns_platform_application`, `aws_kinesis_stream`,
  `aws_kinesis_firehose_delivery_stream`,
  `aws_kinesisanalyticsv2_application`, `aws_lambda_function`,
  `aws_lambda_layer_version`, `aws_iam_role`, `aws_iam_policy`, `aws_iam_role_policy`,
  `aws_iam_user_policy`, `aws_iam_group_policy`, `aws_iam_instance_profile`,
  `aws_iam_saml_provider`, `aws_iam_virtual_mfa_device`,
  `aws_cloudwatch_log_group`, `aws_cloudwatch_metric_alarm`, `aws_kms_alias`,
  `aws_secretsmanager_secret`, `aws_ssm_parameter`, `aws_lb`, `aws_ecr_repository`,
  `aws_ecs_cluster`, `aws_ecs_service`, `aws_ecs_task_definition`,
  `aws_ecs_capacity_provider`, `aws_eks_cluster`, `aws_eks_node_group`,
  `aws_eks_fargate_profile`, `aws_api_gateway_stage`, `aws_cognito_user_pool_domain`,
  and `aws_cognito_user_group`.
  Replacing a bucket, table, queue, or stream destroys its data unless it is migrated
  first. Replacing an ECS or EKS cluster replaces every service, task set, node group,
  and Fargate profile in it.
  Replacing an API Gateway stage changes its invoke URL
  (`https://<api-id>.execute-api.<region>.amazonaws.com/<stage>`), and replacing a
  Cognito domain changes the sign-in URL every app client uses.
  Check the provider documentation for the version you use, since this behavior can
  change.
- **Resources renamed in place** (`aws_iam_user`, `aws_iam_group`,
  `aws_iam_server_certificate`) — the provider calls IAM's update operation, so a
  changed name keeps the resource, but anything that refers to the old name or ARN
  must be updated.
- **Resources that accept no name** (`aws_acm_certificate`, `aws_kms_key`,
  `aws_cloudfront_distribution`, `aws_iam_openid_connect_provider`) carry the generated
  name as the `Name` tag, so a changed name is an in-place tag update.
- **Before applying**, run `terraform plan` and look for `# forces replacement` on any
  resource whose name comes from this library. Do not apply a plan that replaces a
  stateful resource you did not mean to replace.

To avoid unintended replacement:

- Pin the CLI version (`@lksnext/iac-conventions-cli`) and change it deliberately, with
  a plan review, not as part of an unrelated change.
- Keep existing resources on their current names by staying on the Convention Pack and
  CLI version that generated them. `aws-workload-default` never abbreviates Region
  codes, so it is not affected by Region abbreviations.
- Protect stateful resources with `lifecycle { prevent_destroy = true }`.
- For a resource that must change name, create the new one first, migrate its data, and
  then remove the old one, rather than relying on an in-place replacement.

Name-changing releases are listed as breaking changes in the release notes and in the
Specification Artifact of the affected Convention Pack (see, for example,
[`aws-workload-compact`](../../specification/convention-packs/aws-workload-compact.md#compatibility)).

## Runtime availability

`program = ["iac-conventions", "terraform-external"]` requires the `iac-conventions`
executable to be resolvable on `PATH` (or the `working_dir` the `external` data source
runs in) wherever `terraform plan`/`terraform apply` executes — a local workstation, a
self-managed CI/CD runner, or a container image that bundles Node.js and this CLI.
Terraform Enterprise's remote execution environment does not guarantee availability of
arbitrary language runtimes or external programs, so HashiCorp's own documentation
recommends against relying on `external` data sources there. This bridge therefore
targets local Terraform runs and self-managed CI/CD, not Terraform Enterprise's remote
execution mode.

## Limitations

These are the limitations of the bridge. The experimental
[native provider](#native-provider) removes all of them except re-evaluation on every
refresh, but is not published.

- **Not a native provider**: no plan-time schema, no first-class attribute types (every
  value is a string), no provider-level diagnostics, and no integration with
  `terraform-plugin-testing` or similar tooling built for real providers.
- **External program dependency**: Terraform configurations depending on this bridge
  implicitly depend on Node.js and this CLI being installed wherever Terraform runs,
  outside of Terraform's own dependency management (`required_providers`).
- **No caching beyond Terraform's own data source lifecycle**: `external` data sources
  are expected to have no observable side effects, and Terraform re-runs the program on
  every refresh — this is inherent to the protocol, not specific to this CLI.
- **String-only protocol**: `tags_json` and `result_json` must be decoded with
  `jsondecode(...)` to access anything beyond `name`/`valid`; this bridge cannot expose
  a native Terraform object/map type directly.

## Native provider

> **Status: experimental.** The `conventions` provider is built and tested in this
> repository. It is not published to the Terraform Registry; its packages are attached to
> this repository's GitHub Releases from `v0.1.0-alpha.4` on, and a provider network
> mirror hosted on GitHub Pages lets `terraform init` install them (see
> [Installing the provider](#installing-the-provider)).

The provider block is the Evaluation Context, set once. Each `conventions_name` data
source is one Naming Request:

```hcl
terraform {
  required_providers {
    conventions = {
      source  = "lksnext/conventions"
      version = "0.1.0-alpha.5"
    }
  }
}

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
    provider_scope_id = data.aws_caller_identity.current.account_id
  }
}

data "conventions_name" "role" {
  resource_type = "aws_iam_role"
  functional    = { service = "control-plane" }
}

resource "aws_iam_role" "this" {
  name               = data.conventions_name.role.name
  assume_role_policy = data.aws_iam_policy_document.assume_role.json
  tags               = data.conventions_name.role.tags
}
```

With account `123456789012`, `data.conventions_name.role.name` is
`lamassu-cloud-control-plane-prod-euw1-role`. A runnable configuration lives at
[`../../examples/terraform/provider/`](../../examples/terraform/provider/).

The provider generates the same names, tags, and validation results as the bridge. It
embeds the same evaluator and catalog and implements no convention rule of its own
(see
[`packages/adapters/terraform/README.md#how-it-works`](../../packages/adapters/terraform/README.md#how-it-works)).
A machine that runs it needs neither Node.js nor the `iac-conventions` CLI.

### Installing the provider

Terraform installs providers from a registry or from a mirror, never from a Git
repository. This provider is not in the Terraform Registry, so point Terraform at the
network mirror this repository publishes on GitHub Pages, in the
[CLI configuration file](https://developer.hashicorp.com/terraform/cli/config/config-file)
(`~/.terraformrc`, or a file named by `TF_CLI_CONFIG_FILE`):

```hcl
provider_installation {
  network_mirror {
    url     = "https://lksnext.github.io/iac-resource-conventions/"
    include = ["registry.terraform.io/lksnext/conventions"]
  }
  direct {
    exclude = ["registry.terraform.io/lksnext/conventions"]
  }
}
```

Then `terraform init` installs the provider like any other, records it in
`.terraform.lock.hcl`, and verifies its checksum. Three things differ from a Registry
provider:

- **The version constraint must be exact** while every release is a prerelease:
  Terraform never selects a prerelease for a range such as `>= 0.1.0-alpha.5`.
- **The provider version is the repository tag** (`0.1.0-alpha.5` for `v0.1.0-alpha.5`),
  not a version of its own. A provider version embeds the same evaluator and catalog as
  the npm packages of that release, so it generates the same names as the CLI of that
  version. The mirror serves `v0.1.0-alpha.5` and later: the `v0.1.0-alpha.4` packages, the
  first ones, lack the license notices and are withdrawn from it, though they stay attached
  to their GitHub Release.
- **Packages are not GPG-signed.** The mirror serves the `h1:` hash of each package,
  which Terraform verifies after download; the GitHub Release also carries a
  `SHA256SUMS` file.

The provider needs Terraform 1.5 or later. Each release is tested on Linux, macOS, and
Windows with the current Terraform release and with Terraform 1.5.7. Each zip
from `v0.1.0-alpha.5` on also carries the provider's `LICENSE`, `NOTICE`, and
`THIRD_PARTY_NOTICES`.

The mirror serves only JSON; the packages themselves are the zips attached to the
[GitHub Release](https://github.com/lksnext/iac-resource-conventions/releases) of the tag,
for `linux`, `darwin`, and `windows`. To install without the mirror, download the zip for
your platform into a
[filesystem mirror](https://developer.hashicorp.com/terraform/cli/config/config-file#filesystem_mirror)
as `HOSTNAME/NAMESPACE/TYPE/<zip>`, for example
`~/.terraform.d/plugins/registry.terraform.io/lksnext/conventions/terraform-provider-conventions_0.1.0-alpha.5_linux_amd64.zip`.

### Provider arguments

All are optional.

| Argument | Description |
| --- | --- |
| `convention` | Convention Pack for every `conventions_name` that does not set its own. |
| `shared_organizational_context` | `organization`, `business_unit`, `system`, `tenant`. |
| `shared_deployment_context` | `platform`, `deployment_scope`, `environment`, `location`, `instance`. |
| `runtime_context` | `provider_scope_id` (for example, the AWS Account ID), and `organizational` and `deployment` objects with the attributes above. |

Every value must be known while planning. A value that is only known after apply,
such as an attribute of a resource created in the same run, is reported as an error.

To use two contexts in one configuration, such as two Regions, declare the provider
twice with an `alias`. To change one attribute for one resource, use `overrides`.

### `conventions_name` arguments

| Argument | Description |
| --- | --- |
| `resource_type` | Required. For example, `aws_iam_role`. |
| `convention` | Convention Pack for this request. Defaults to the provider's. |
| `functional` | `service`, `component`. |
| `deployment` | `instance`. |
| `governance` | `owner`, `managed_by`, `cost_center`, `profile`. |
| `overrides` | `organizational`, `deployment`, `functional`, and `governance` objects. The Convention Pack decides which overrides are allowed. |

Leave an optional attribute unset, or set it to `null`, to omit it; unlike the bridge,
`null` needs no filtering.

### `conventions_name` attributes

| Attribute | Type | Description |
| --- | --- | --- |
| `name` | string | The generated name. Null when no name is generated. |
| `valid` | bool | Whether the result satisfies every checked constraint. |
| `tags` | map of string | The projected tags. Empty when the pack projects none. |
| `failures` | list of object | `code` and `message` of each validation failure. |
| `warnings` | list of string | Warnings reported while resolving the request. |
| `result_json` | string | The complete Convention Result as JSON. |

### Invalid results and errors

An invalid result does not fail the plan. The data source returns `valid = false`,
the `failures`, and the generated name, and Terraform shows a warning that lists the
failures. To stop instead, add a precondition; `valid` is a boolean:

```hcl
resource "aws_lb" "this" {
  name = data.conventions_name.load_balancer.name

  lifecycle {
    precondition {
      condition     = data.conventions_name.load_balancer.valid
      error_message = "The generated load balancer name is not valid."
    }
  }
}
```

An unknown `resource_type` or `convention`, or a request with no `convention` on
either the data source or the provider, is an error.

## Future evolution

The [native provider](#native-provider) is experimental. Publishing it to the
Terraform Registry, with release binaries for each platform and their signatures, is
not implemented, and should only be pursued once real usage demonstrates the need for
a first-class provider (see
[`IMPLEMENTATION.md`](../../IMPLEMENTATION.md#terraform-native-provider-experimental)).
