# `@lksnext/iac-conventions-catalog`

Static Resource Definition and Convention Pack catalog for the
`iac-resource-conventions` Specification.

> Viewing this outside the source repository (for example, on GitHub Packages)? Relative links
> below (for example to `docs/` or `specification/`) resolve only within the source repository,
> not from a published package. See them at
> <https://github.com/lksnext/iac-resource-conventions>.

## Status

Milestone 3.2 added a first, intentionally small, evidence-backed AWS Resource
Definition slice — `aws_s3_bucket`, `aws_iam_role`, `aws_lambda_function`, and
`aws_acm_certificate`. Every technical constraint recorded for these four resource
types is sourced from authoritative AWS documentation (cited in a provenance comment
next to each definition, under `src/aws/`); no fact is guessed or inferred from
Terraform provider documentation. Milestone 3.3 validated that slice: every fact was
classified by evidence quality (no `Unsupported` fact was found), `aws_s3_bucket` was
scoped explicitly to general purpose buckets only, and catalog integrity tests were
strengthened. This is still a deliberately incomplete slice, not broad AWS coverage —
see
[`docs/architecture/resource-definition-catalog.md`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog.md)
for the full architecture and
[`docs/architecture/resource-definition-catalog-conformance.md`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog-conformance.md)
for the per-fact conformance matrix and the model gaps this milestone found (for
example, no `min_length` field, no separate `path` identifier component, and
`placement_constraints`' free-form-only representation of conditional rules).

Milestone 4.2 added a first executable Convention Pack: `aws-workload-default`,
implementing
[`specification/convention-packs/aws-workload-default.md`](https://github.com/lksnext/iac-resource-conventions/blob/main/specification/convention-packs/aws-workload-default.md).
This was, at the time, the **only** Convention Pack the catalog carried — see
[`docs/architecture/convention-pack-catalog.md`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/convention-pack-catalog.md)
for the full architecture.

The Azure portability slice added a second, equally small, evidence-backed
Azure Resource Definition slice — `azure_resource_group`, `azure_virtual_network`,
`azure_subnet`, `azure_network_security_group`, `azure_linux_virtual_machine`,
`azure_key_vault`, `azure_postgresql_flexible_server`, `azure_log_analytics_workspace`,
and `azure_compute_gallery` (under `src/azure/`) — and three Azure Convention Packs:
`azure-workload-default` (general-purpose, hyphen-separated), `azure-workload-compact`
(for `azure_key_vault`, whose 24-character maximum is too tight for the default pack's
full naming component set), and `azure-workload-underscore` (for
`azure_compute_gallery`, whose naming grammar forbids hyphens). See
[`specification/convention-packs/`](https://github.com/lksnext/iac-resource-conventions/blob/main/specification/convention-packs/)
for the normative Specification Artifacts these packs implement. As with the AWS
slice, this is a deliberately small, evidence-backed set — not broad Azure coverage.
Every Azure type except `azure_subnet`, which cannot be tagged, declares Azure's tag limits
(50 tags, 512-character names, 256-character values); see
[`docs/architecture/resource-definition-catalog.md#tag-constraints-azure`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog.md#tag-constraints-azure).

`aws_ssm_parameter` (under `src/aws/`) was added for the first Terraform consumer of
the `terraform-external` bridge, with every constraint cited from the Systems Manager
`PutParameter` API reference and Parameter Store user guide; see
[`docs/architecture/resource-definition-catalog.md#hierarchical-names-aws_ssm_parameter`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog.md#hierarchical-names-aws_ssm_parameter).
`aws-workload-compact` is `aws-workload-default` with abbreviated resource types
(for example `acm`, `role`, `lambda`, `s3`, `param`) and AWS Region codes (for example
`eu-west-1` to `euw1`). Both replace `_` with `-` in
generated names (Specification v1.6 `character_replacements`).
Both also declare Specification v1.7 naming overrides for seven resource types:
`aws_ecr_repository` is named `<system>/<service>[/<component>]`, an `aws_kms_alias`
name starts with the `alias/` prefix AWS KMS requires, an `aws_s3_bucket`
name is an Amazon S3 account regional namespace name ending in
`-<account ID>-<region>-an` (Specification v1.8; the account ID is supplied as
`runtime_context.provider_scope_id`), an `aws_secretsmanager_secret` name is
`/`-separated (`a/b/c`), an `aws_ssm_parameter` name is a hierarchical path
(`/a/b/c`) using the Specification v1.4 naming `prefix`, and an `aws_sqs_queue_fifo`
or `aws_sns_topic_fifo` name is the standard queue or topic name followed by the
`.fifo` suffix AWS requires (Specification v1.8 `suffix`).
`aws-ssm-parameter-path` and `aws-workload-scoped` are deprecated: they predate those
overrides, keep generating the same names, and are planned for removal in a later
release.

Seven more AWS resource types were added for a consumer migrating a serverless control
plane to Terraform: `aws_dynamodb_table`, `aws_cognito_user_pool`,
`aws_cognito_user_pool_client`, `aws_cognito_identity_pool`,
`aws_api_gateway_rest_api`, `aws_cloudfront_distribution`, and `aws_sqs_queue`, each
with an `aws-workload-compact` abbreviation; see
[`docs/architecture/resource-definition-catalog.md#serverless-control-plane-slice`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog.md#serverless-control-plane-slice).
Six more followed for a Terraform-managed serverless API: `aws_apigatewayv2_api`,
`aws_cloudwatch_log_group`, `aws_kms_key`, `aws_kms_alias`,
`aws_secretsmanager_secret`, and `aws_iam_openid_connect_provider`; see
[`docs/architecture/resource-definition-catalog.md#serverless-api-slice`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog.md#serverless-api-slice).
`aws_lb` covers Application, Network, and Gateway load balancers, whose 32-character
name limit is the shortest in the AWS slice; see
[`docs/architecture/resource-definition-catalog.md#load-balancer-aws_lb`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog.md#load-balancer-aws_lb).
Eight more complete the serverless control plane: `aws_api_gateway_authorizer`,
`aws_api_gateway_stage`, `aws_cloudfront_origin_access_control`,
`aws_cloudwatch_metric_alarm`, `aws_cognito_user_group`, `aws_cognito_user_pool_domain`,
`aws_iam_policy`, and `aws_iam_role_policy`. The AWS workload packs name an
`aws_api_gateway_stage` after the environment (`prod`, `prod-v2`) and an
`aws_cognito_user_pool_domain` prefix without the Region or resource type; see
[`docs/architecture/resource-definition-catalog.md#serverless-control-plane-second-slice`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog.md#serverless-control-plane-second-slice).
`aws_ecr_repository` accepts namespaced OCI repository paths and is named by the AWS
workload packs as `<system>/<service>[/<component>]`, for example `cloud/backend`; see
[`docs/architecture/resource-definition-catalog.md#ecr-repository-aws_ecr_repository`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog.md#ecr-repository-aws_ecr_repository).
Five more serve event-driven workloads: `aws_lambda_layer_version`,
`aws_kinesis_stream`, `aws_kinesis_firehose_delivery_stream`,
`aws_kinesisanalyticsv2_application` (Managed Service for Apache Flink), and
`aws_sns_topic` (standard topics). A dead-letter queue is an `aws_sqs_queue` with its
own `functional.component`, and a DynamoDB stream has no name of its own; see
[`docs/architecture/resource-definition-catalog.md#event-driven-workload-slice`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog.md#event-driven-workload-slice).
Eight more complete the IAM resources that take a name: `aws_iam_user`,
`aws_iam_group`, `aws_iam_instance_profile`, `aws_iam_user_policy`,
`aws_iam_group_policy`, `aws_iam_saml_provider`, `aws_iam_server_certificate`, and
`aws_iam_virtual_mfa_device`; see
[`docs/architecture/resource-definition-catalog.md#iam-resource-types`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog.md#iam-resource-types).

For CloudFront, API Gateway and Lambda, the [service coverage table](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog.md#cloudfront-api-gateway-and-lambda)
lists the resource types, API name fields and direct tag support.

## Intended responsibilities

This package owns two separate, static, immutable artifact families:

- A map from canonical `ResourceType` to `ResourceDefinition`, with a minimal lookup
  API: `getResourceDefinition`, `listResourceTypes`.
- A map from `ConventionPackId` to `ConventionPack`, with a minimal lookup API:
  `getConventionPack`, `listConventionPackIds`.

These two families are kept separate — there is no generic `CatalogEntry<T>` or
`ArtifactRegistry<T>` shared between them — since `ResourceDefinition` and
`ConventionPack` are distinct Specification concepts keyed by different identifier
types.

This package must never:

- Perform Context Resolution or Convention Evaluation (that remains
  `@lksnext/iac-conventions-core`'s responsibility).
- Depend on a cloud provider SDK, Terraform, CDK, or any other environment-specific
  integration.
- Expose a mutable runtime registry.

Every catalog entry, in both families, is deeply immutable at runtime (not only its
top-level fields, but any nested object or array field) via an internal `deepFreeze`
helper — see `src/internal/deep-freeze.ts`.

## Conformance validation

Every `ResourceDefinition` catalog entry is checked by an internal, unexported
validator (`src/internal/validate-resource-definition.ts`) during `npm test`, so a
Resource Definition PR that introduces malformed data (for example, `min_length`
greater than `max_length`, a non-integer or `NaN`/`Infinity` length bound, an
unsupported `length_unit`, an empty character set, or a mismatched catalog key) fails
tests before merge. See
[`docs/architecture/resource-definition-catalog.md#catalog-conformance-validation`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/resource-definition-catalog.md#catalog-conformance-validation).

Every `ConventionPack` catalog entry is likewise checked by an internal, unexported
validator (`src/internal/validate-convention-pack.ts`) — for example, an out-of-vocabulary
or duplicated `naming_component_order` reference, an unsupported `casing` value, or a
mismatched catalog key. See
[`docs/architecture/convention-pack-catalog.md#conformance`](https://github.com/lksnext/iac-resource-conventions/blob/main/docs/architecture/convention-pack-catalog.md#conformance).

Both validators check structural conformance only, never provider or organizational
policy truth, and are not general-purpose runtime schema validators.

## Usage

```ts
import { getConventionPack, getResourceDefinition } from "@lksnext/iac-conventions-catalog";
import { evaluate } from "@lksnext/iac-conventions-core";

const conventionPack = getConventionPack("aws-workload-default");
const resourceDefinition = getResourceDefinition("aws_iam_role");
if (conventionPack === undefined || resourceDefinition === undefined) {
  throw new Error("unknown convention pack or resource type");
}

const result = evaluate({
  naming_request: {
    convention: "aws-workload-default",
    resource_type: "aws_iam_role",
    functional: { service: "ingestion" },
  },
  convention_pack: conventionPack,
  evaluation_context: {
    /* ... */
  },
  resource_definition: resourceDefinition,
});
```

## Development

From the repository root:

```bash
npm install
npm run build --workspace=@lksnext/iac-conventions-catalog
npm run typecheck --workspace=@lksnext/iac-conventions-catalog
npm run test --workspace=@lksnext/iac-conventions-catalog
```

For IAM Identity Center types and name field mappings, see the
[Identity Center catalog coverage](../../docs/architecture/resource-definition-catalog.md#iam-identity-center).
