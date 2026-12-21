# aws-workload-scoped

`aws-workload-scoped` is a concrete Convention Pack — a Specification Artifact that
applies the abstract [Convention Pack](../convention-pack.md) concept to AWS resources
whose names must be unique beyond a single AWS account. It is selected explicitly by a
[Naming Request](../naming-request.md)'s `convention` field:

```yaml
convention: aws-workload-scoped
```

> **Deprecated.** [`aws-workload-compact`](./aws-workload-compact.md) and
> [`aws-workload-default`](./aws-workload-default.md#s3-bucket-naming-override) now
> name an `aws_s3_bucket` in the Amazon S3 account regional namespace through a
> resource-type naming override, so a Naming Request no longer has to select a pack
> per resource. The bucket name they generate differs from this pack's: it ends with
> the AWS Account ID, the full Region code, and `-an`, and has no account alias. This
> pack remains available and keeps generating the same names; it is planned for
> removal in a later release.

This document describes `aws-workload-scoped`'s policy conceptually. It does not
define YAML, JSON, or any machine-readable representation (see
[`README.md`](./README.md#scope-of-this-iteration)).

## Purpose

Most AWS resource names only need to be unique within one account, or one account and
Region, so the account itself already separates them. A few do not: a general purpose
`aws_s3_bucket` name must be unique across every AWS account in a partition. When this
pack was added, [`aws-workload-compact`](./aws-workload-compact.md) generated the same
bucket name for two accounts that deployed the same system, service, and environment,
and the second deployment failed.

`aws-workload-scoped` adds `deployment.deployment_scope` to the name. For this pack's
Organization Convention, `deployment_scope` is the AWS account alias (see
[`aws-workload-default`](./aws-workload-default.md#aws-workload-organization-convention)),
so names generated in different accounts differ.

It is a separate pack, not a change to an existing one, for two reasons:

- Adding a naming component to `aws-workload-default` or `aws-workload-compact` would
  change names they already generate.
- When this pack was added, a Convention Pack declared one naming component order for
  every resource type it names, so it could not include the account alias for some
  resource types only. Specification v1.7 allows that (see
  [`convention-pack.md#resource-type-naming-overrides-specification-v17`](../convention-pack.md#resource-type-naming-overrides-specification-v17)),
  and `aws-workload-compact` and `aws-workload-default` now declare an override for
  `aws_s3_bucket` that makes its name unique beyond one account. That is why this
  pack is deprecated: including the alias in every name repeats what the account
  already provides and uses up scarce name length.

It composes the same AWS Platform Convention, AWS Workload Organization Convention, and
Internal Workload Deployment Convention as `aws-workload-default`.

## Identity defaults, override policy, and metadata projection

Identical to [`aws-workload-default`](./aws-workload-default.md#identity-defaults),
[`aws-workload-default`](./aws-workload-default.md#override-policy), and
[`aws-workload-default`](./aws-workload-default.md#metadata-projection) respectively.
`deployment_scope` remains protected against override.

## Required attributes

Those of [`aws-workload-default`](./aws-workload-default.md#required-attributes), plus
`deployment.deployment_scope`:

- `organizational.system`
- `deployment.environment`
- `functional.resource_type`
- `deployment.deployment_scope`

`aws-workload-default` treats `deployment_scope` as
[optional for naming](./aws-workload-default.md#deployment_scope-is-optional-for-naming-expected-for-metadata),
so that a name can be proposed before the AWS account exists. This pack takes the
opposite position, because a name without the account alias would silently lose the
uniqueness the pack exists to provide. An evaluation with no resolved
`deployment_scope` is therefore reported invalid, and a pre-provisioning evaluation
must wait until the alias is known.

## Naming projection

The naming projection of [`aws-workload-compact`](./aws-workload-compact.md#naming-projection)
— the same `separator`, `casing`, `abbreviations`, and `character_replacements` — with
`deployment.deployment_scope` placed first:

```yaml
naming_component_order:
  - deployment.deployment_scope
  - organizational.system
  - functional.service
  - deployment.environment
  - deployment.location
  - functional.component
  - functional.resource_type
  - deployment.instance
separator: "-"
casing: lower
```

The account alias comes first so that names sort and group by account. It is rendered
as supplied (lowercased, with `_` replaced by `-`); no abbreviation applies to it.

For example, a `production` `aws_s3_bucket` for the `ingestion` service of the
`telemetry-platform` system, deployed to `eu-west-1` in the account with alias
`acme-data`, generates the valid name
`acme-data-telemetry-platform-ingestion-prod-euw1-s3`.

### ECR repository naming override

This pack declares the same `aws_ecr_repository` naming override as
`aws-workload-compact`, so an
`aws_ecr_repository` is named `<system>/<service>[/<component>]`, without the account
alias (see
[`aws-workload-default`](./aws-workload-default.md#ecr-repository-naming-override)). A
repository name only has to be unique within one account and Region, so the alias is
not needed. `deployment.deployment_scope` is still required for it: an override can add
a required attribute but cannot remove one.

It does not take the other naming overrides of `aws-workload-compact`, for
`aws_kms_alias`, `aws_s3_bucket`, `aws_secretsmanager_secret`, `aws_ssm_parameter`,
`aws_sqs_queue_fifo`, and `aws_sns_topic_fifo`. Its own naming projection already
includes the alias in a bucket name, and the others keep the `-`-separated names this
pack has always generated, for example
`acme-data-telemetry-platform-ingestion-prod-euw1-param`. A KMS alias name it
generates therefore has no `alias/` prefix, a secret name ends in `-secret`, a hyphen
followed by six characters, which AWS warns against, and a FIFO queue or topic name
has no `.fifo` suffix, which AWS requires; a consumer of this pack must append it.

### API Gateway stage and Cognito user pool domain naming overrides

For the two resource types added after this pack was deprecated, it declares the same
overrides as `aws-workload-compact`, adapted to its account alias. Neither changes a
name this pack generated before, because neither type existed before.

- **`aws_api_gateway_stage`** is named exactly as in `aws-workload-compact`: the
  environment, followed by the instance when one is resolved (`prod`, `prod-v2`). The
  stage name is a path segment of its REST API's invoke URL and is unique within that
  API, so the account alias is not part of it (see
  [`aws-workload-default`](./aws-workload-default.md#api-gateway-stage-naming-override)).
- **`aws_cognito_user_pool_domain`** keeps the account alias first, since the prefix
  must be unique among every account's prefixes in the Region, and otherwise follows
  `aws-workload-compact`: no Region, which the hostname already carries, and no resource
  type (see
  [`aws-workload-default`](./aws-workload-default.md#cognito-user-pool-domain-naming-override)).

```yaml
naming_overrides:
  aws_api_gateway_stage:
    naming_component_order:
      - deployment.environment
      - deployment.instance
  aws_cognito_user_pool_domain:
    naming_component_order:
      - deployment.deployment_scope
      - organizational.system
      - functional.service
      - functional.component
      - deployment.environment
      - deployment.instance
```

For example, the `ingestion` service of the `telemetry-platform` system in the account
with alias `acme-data` generates the prefix `acme-data-telemetry-platform-ingestion-prod`,
which must fit in 63 characters.

## Limits

- **Length.** An AWS account alias may be up to 63 characters, and an `aws_s3_bucket`
  name may be at most 63 characters in total. A long alias, system, or service produces
  a name that the `aws_s3_bucket` Resource Definition reports as too long; this pack
  does not truncate.
- **Uniqueness is not verified.** The pack makes a collision unlikely; it cannot prove a
  name is unused. Global uniqueness stays outside Convention Evaluation.
- **Repetition.** An alias that already contains the environment, such as
  `acme-data-prod`, repeats it in the name (`acme-data-prod-…-prod-…`). That follows
  from the alias chosen for the account, not from this pack.

## Compatibility

`aws-workload-scoped` is a new pack, so it changes no name generated by another pack.
Every later change to `aws-workload-compact`'s abbreviations or character replacements
also changes the names this pack generates, and is potentially breaking for it in the
same way (see [`aws-workload-compact`](./aws-workload-compact.md#compatibility)).
Deprecating this pack changes no name it generates: its naming overrides are limited
to the `aws_ecr_repository` one, so the `aws_kms_alias`, `aws_s3_bucket`,
`aws_secretsmanager_secret`, and `aws_ssm_parameter` overrides added to
`aws-workload-compact` do not apply to it. Moving an existing
`aws_s3_bucket` from this pack to `aws-workload-compact` renames it, for example from
`acme-data-telemetry-platform-ingestion-prod-euw1-s3` to
`telemetry-platform-ingestion-prod-123456789012-eu-west-1-an`, and moves it from the
shared global namespace to the account regional namespace.
`aws-workload-scoped` follows [Semantic Versioning](https://semver.org/).

## Relationship with the Specification

Identical to
[`aws-workload-default`'s relationship with the Specification](./aws-workload-default.md#relationship-with-the-specification).

## Validation scenarios

- **Bucket in two accounts** — the same Naming Request is evaluated with
  `deployment_scope` resolved to two different account aliases; the two names differ.
- **Missing account alias** — `deployment_scope` is not resolved; the result is invalid
  and reports the unresolved required attribute.
- **Name too long** — a long alias makes an `aws_s3_bucket` name exceed 63 characters;
  the result is invalid with a `max-length` failure.
- **ECR repository** — an `aws_ecr_repository` is evaluated with `deployment_scope`
  resolved; the name is `<system>/<service>` and does not contain the alias.

## API Gateway models and named v2 stages

For `aws_api_gateway_model` and `aws_apigatewayv2_model`, the naming override uses an empty
separator and removes `_` and `-` from components to generate an alphanumeric model name.
The remaining characters are subject to validation. For `aws_apigatewayv2_stage`, use the
same environment and optional instance projection as `aws_api_gateway_stage` (for example
`prod-blue`). The caller selects the AWS-managed `$default` stage explicitly.

## Database resource names

For a DAX cluster, join the service, environment and optional instance with hyphens.
This projection fits short workload identities within the 20-character cluster limit.
For an Oracle tenant database or an Aurora PostgreSQL data group, use the service
alone as the database name. Supply a short alphanumeric service beginning with a letter.
For an RDS custom engine version, use the service alone and preserve underscores.
Supply the complete engine version, including its engine-specific numeric prefix.
All four overrides require `functional.service`.
