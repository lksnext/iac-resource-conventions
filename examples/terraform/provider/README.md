# Terraform Example: Native Provider

This example uses the experimental `conventions` Terraform provider. The provider
block is the Evaluation Context, set once; each `conventions_name` data source is one
Naming Request. See
[`../../../docs/integrations/terraform.md#native-provider`](../../../docs/integrations/terraform.md#native-provider).

## Requirements

- Terraform.
- The provider, either a released package installed through the network mirror (see
  [Installing the provider](../../../docs/integrations/terraform.md#installing-the-provider);
  add `version = "0.1.0-alpha.5"` or later to `required_providers`), or a binary built
  from this repository as below. Building it needs Node.js `>=26` and Go; running it
  needs neither.

No cloud provider is declared: this example never contacts AWS.

## Try it with a local build

From the repository root:

```shell
npm install
npm run provider:build
```

Create a Terraform CLI configuration file, for example `dev.tfrc`, with the absolute
path of the build output:

```hcl
provider_installation {
  dev_overrides {
    "lksnext/conventions" = "/absolute/path/to/packages/adapters/terraform/dist"
  }
  direct {}
}
```

Then, from this directory:

```shell
export TF_CLI_CONFIG_FILE=/absolute/path/to/dev.tfrc
terraform apply
```

A development override replaces `terraform init` for this provider. Terraform prints a
warning that an override is in effect, and these outputs:

```text
names = {
  "bucket" = "lamassu-cloud-control-plane-prod-123456789012-eu-west-1-an"
  "certificate" = "lamassu-cloud-prod-use1-edge-acm"
  "role" = "lamassu-cloud-control-plane-prod-euw1-role"
}
role_tags = tomap({
  "Environment" = "production"
  "ManagedBy" = "terraform"
  "Owner" = "platform-team"
  "Project" = "lamassu-cloud"
  "Service" = "control-plane"
})
valid = true
```

`npm run provider:smoke-test` applies this same file and checks these outputs.

## Limitations

See
[`packages/adapters/terraform/README.md#limitations`](../../../packages/adapters/terraform/README.md#limitations).
