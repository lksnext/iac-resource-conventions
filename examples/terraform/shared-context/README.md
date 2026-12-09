# Terraform Example: One Evaluation Context, Many Naming Requests

This example sets the Evaluation Context once and writes only a Naming Request per
resource, using the `terraform-external` bridge. See
[`../../../docs/integrations/terraform.md#setting-the-evaluation-context-once`](../../../docs/integrations/terraform.md#setting-the-evaluation-context-once).

## Requirements

The same as [`../external/`](../external/README.md#requirements): the
`iac-conventions` executable on `PATH`, Terraform, and Node.js `>=22`.

## What this example does

- `local.evaluation_context` holds the organization, system, environment, Region, and
  AWS Account ID shared by every resource.
- `local.naming_requests` holds one entry per resource, with only what is specific to
  it. The `certificate` entry overrides the shared Region with
  `overrides.deployment.location`.
- One `data "external"` block with `for_each` evaluates them all. The Convention Pack
  is set once, in `local.convention`.

`terraform apply` prints:

```text
names = {
  "bucket" = "lamassu-cloud-control-plane-prod-123456789012-eu-west-1-an"
  "certificate" = "lamassu-cloud-prod-use1-edge-acm"
  "role" = "lamassu-cloud-control-plane-prod-euw1-role"
}
```

## Try it

Follow [`../external/README.md#try-it`](../external/README.md#try-it) from this
directory.

## Limitations

The limitations of the bridge apply (see
[`docs/integrations/terraform.md#limitations`](../../../docs/integrations/terraform.md#limitations)).
Terraform starts one `iac-conventions` process per Naming Request. The native provider
in [`../provider/`](../provider/README.md) evaluates them in one process.
