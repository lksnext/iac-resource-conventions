# aws-workload-default

`aws-workload-default` is a concrete Convention Pack — a Specification Artifact that
applies the abstract [Convention Pack](../convention-pack.md) concept to a specific
organizational scenario. It is selected explicitly by a
[Naming Request](../naming-request.md)'s `convention` field:

```yaml
convention: aws-workload-default
```

This document describes `aws-workload-default`'s policy conceptually. It does not
define YAML, JSON, or any machine-readable representation (see
[`README.md`](./README.md#scope-of-this-iteration)).

## Purpose

`aws-workload-default` is a concrete Convention Pack that demonstrates composition. It
combines an AWS Platform Convention, an AWS workload-account Organization Convention,
and an Internal Workload Deployment Convention into one effective pack for AWS
workload accounts. The same effective pack can be consumed by multiple adapters,
including Terraform, AWS CDK, and future CLI or IaC adapters.

The pack assumes:

- resources are AWS resources, selected via an AWS `resource_type` (for example,
  `aws_s3_bucket`);
- the resource's `deployment_scope` corresponds to the AWS account alias hosting the
  workload;
- the workload is internal rather than customer-tenanted.

It is not intended for shared SaaS, tiered SaaS, non-AWS platforms, or
adapter-specific management models. Those scenarios call for a different effective
Convention Pack.

## Composed conventions

`aws-workload-default` demonstrates how an effective Convention Pack is assembled from
the reusable convention dimensions documented under
[`policies/`](../policies/README.md). This document does not define new Platform
Convention, Organization Convention, or Deployment Convention artifacts; it only shows,
conceptually, which contribution each dimension makes to this effective pack.

### AWS Platform Convention

Contributes:

- `platform` defaults to `aws`;
- AWS-specific metadata projection, mapping Resource Identity and Governance Context
  onto AWS Tags;
- AWS region and location representation used when projecting `deployment.location`.

### AWS Workload Organization Convention

Contributes:

- `deployment_scope` represents the AWS account alias hosting the workload;
- protection of `organization` and `deployment_scope` against override (see
  [Override policy](#override-policy) below);
- account-naming conventions for AWS workload accounts.

### Internal Workload Deployment Convention

Contributes:

- the Internal Workload model — no customer tenancy;
- shared or dedicated workload accounts according to Organization Convention, rather
  than a fixed Isolation Model;
- no Service Tier Mapping, since Internal Workload has no customer-facing service
  tiers.

Composing these three dimensions into `aws-workload-default` is a Specification
Artifact concern, not a distinct processing stage — see
[`convention-pack.md`](../convention-pack.md#composed-from-reusable-convention-dimensions).

## Identity defaults

`aws-workload-default` supplies the following Resource Identity defaults, consistent
with the Context Resolution precedence order described in
[`context-resolution.md`](../context-resolution.md#resolution-precedence):

- **`platform`** — defaults to `aws`, since every resource named under this pack is an
  AWS resource selected via an AWS `resource_type`.
- **Deployment conventions** — `deployment_scope` is expected to resolve to the AWS
  account alias hosting the workload, supplied by shared deployment context rather than
  repeated on every request; `environment` is expected to be supplied by the caller or
  resolved from shared deployment context, since it distinguishes lifecycle stages
  (for example, `staging` versus `production`) within the same workload account.

This pack does not invent organization-specific values (for example, a specific
`organization` or `business_unit`); those remain supplied by shared organizational
context or the Naming Request, as described in
[`context-resolution.md`](../context-resolution.md#resolution-sources).

## `deployment_scope` is optional for naming, expected for metadata

`aws-workload-default` follows **Option B**: `deployment.deployment_scope` is
intentionally not listed under [Required attributes](#required-attributes) below, so
Convention Evaluation can still generate a name without it — for example, during a
pre-provisioning evaluation that produces a proposed name before the AWS account
exists (see
[`context-resolution.md`](../context-resolution.md#pre-provisioning)). A naming output
may therefore be generated before `deployment_scope` is available. Metadata
projections that depend on `deployment_scope` — such as tagging a resource with the AWS
account alias that hosts it — are deferred until `deployment_scope` resolves, normally
from shared deployment context, consistent with the pre- and post-provisioning
distinction described in
[`context-resolution.md`](../context-resolution.md#provisioning-lifecycle).

An `aws_s3_bucket` name does not include `deployment_scope` either, but it does
require the AWS Account ID (see
[S3 bucket naming override](#s3-bucket-naming-override) below), so a bucket name cannot
be proposed before the account exists.

## Required attributes

Before Convention Evaluation proceeds, `aws-workload-default` requires the following
attributes to be available on the resolved Resource Identity:

- **`organizational.system`** — required so that every resource can be grouped under
  the software system or application it belongs to; without it, generated names and
  tags cannot be attributed to a system.
- **`deployment.environment`** — required so that resources in different lifecycle
  stages within the same workload account remain distinguishable; without it, a
  `staging` resource and a `production` resource could collide.
- **`functional.resource_type`** — required so that Convention Evaluation can select
  the resource's [Resource Definition](../resource-definition.md) and apply its
  technical constraints; without it, no platform-specific output can be generated at
  all.

Two resource types require more, through a resource-type naming override (see
[Naming projection](#naming-projection) below): `aws_ecr_repository` requires
`functional.service`, and `aws_s3_bucket` requires `runtime.provider_scope_id` (the AWS
Account ID) and `deployment.location`.

As described in [`convention-pack.md`](../convention-pack.md#required-attributes), this
is organizational convention, not a JSON Schema constraint: the same canonical Resource
Identity model may have different required attributes under a different Convention
Pack.

## Naming projection

`aws-workload-default` projects a resolved Resource Identity into a generated name using
the following `naming_component_order` (see
[`convention-pack.md#naming-projections`](../convention-pack.md#naming-projections)),
from broadest to most specific:

```yaml
naming_component_order:
  - organizational.system
  - functional.service
  - deployment.environment
  - deployment.location
  - functional.component
  - functional.resource_type
  - deployment.instance
separator: "-"
casing: lower
abbreviations:
  deployment.environment:
    production: prod
    staging: stg
    development: dev
character_replacements:
  "_": "-"
```

This ordering places the most stable, broadest identity components first (the system a
resource belongs to) and the most specific, most volatile components last (an optional
instance discriminator). `separator: "-"` and `casing: lower` keep generated names
consistent with common AWS resource-naming style; `abbreviations` shortens the three
most common `deployment.environment` values without abbreviating every attribute. Any
component absent for a given resource — for example `deployment.location` for a global
resource, or `deployment.instance` when only one instance exists — is omitted from the
generated name, together with its surrounding separator (see [Component
ordering](../convention-pack.md#component-ordering)).

`character_replacements` (Specification v1.6; see
[`convention-pack.md#character-replacements-specification-v16`](../convention-pack.md#character-replacements-specification-v16))
replaces `_` with `-` in every naming component, including `functional.resource_type`
and caller-supplied values, so generated names use `-` only. This is naming policy: the
Resource Definitions still declare `_` wherever AWS allows it, and tags keep resolved
values unchanged.

For example, a `production` `aws_sqs_queue` resource for the `ingestion` service of the
`telemetry-platform` system, with no `location`, `component`, or `instance` resolved,
generates the valid name `telemetry-platform-ingestion-prod-aws-sqs-queue`.

### API Gateway stage naming override

Amazon API Gateway describes a REST API stage as "a named reference to a deployment",
uses `prod` as its example, and makes the stage name the first path segment of the
invoke URL, `https://<api-id>.execute-api.<region>.amazonaws.com/<stage>`. For
`aws_api_gateway_stage`, the pack therefore names the stage after the environment,
followed by the instance when one is resolved:

```yaml
naming_overrides:
  aws_api_gateway_stage:
    naming_component_order:
      - deployment.environment
      - deployment.instance
```

The system, service, component, location, and resource type identify the REST API the
stage belongs to, not the stage, and are omitted; a stage name is unique within its
REST API. The override inherits the pack's separator, casing, abbreviations, and
character replacement, so a `production` stage generates `prod`, and one with the
instance `v2` generates `prod-v2`. Every attribute is still resolved and projected to
tags as usual. Because the stage name is part of the invoke URL, renaming an existing
stage changes that URL and makes Terraform replace the stage. An API Gateway v2 (HTTP or
WebSocket API) stage, including its reserved `$default` stage, is a different resource
type and is not covered by this override.

### Cognito user pool domain naming override

An `aws_cognito_user_pool_domain` name is the prefix of a Cognito-managed sign-in
domain, `https://<prefix>.auth.<region>.amazoncognito.com`: at most 63 lowercase
letters, digits, and hyphens, beginning and ending with a letter or digit, and unique
among every account's prefixes in the Region. The pack names it without the Region,
which the hostname already carries, and without the resource type:

```yaml
naming_overrides:
  aws_cognito_user_pool_domain:
    naming_component_order:
      - organizational.system
      - functional.service
      - functional.component
      - deployment.environment
      - deployment.instance
```

The override inherits the pack's separator, lowercase casing, abbreviations, and `_`
to `-` character replacement, so the generated prefix always matches the allowed
alphabet. For example, a `production` domain for the `ingestion` service of the
`telemetry-platform` system generates `telemetry-platform-ingestion-prod`; the
optional instance distinguishes several user pools of one service. A valid name is
not a guarantee that the prefix is available: the Resource Definition states the
cross-account uniqueness, but the evaluator cannot check it. The Resource Definition
also cannot express that a prefix must not contain the reserved words `aws`, `amazon`,
or `cognito`, which Amazon Cognito rejects (see
[`docs/architecture/resource-definition-catalog-conformance.md`](../../docs/architecture/resource-definition-catalog-conformance.md)).
A custom domain (`auth.example.com`) is a DNS name the caller owns, not a generated
name, and is outside this override.

### ECR repository naming override

For `aws_ecr_repository`, the pack uses the system as the repository namespace and the
service (optionally followed by a component) as the repository name. This gives names
such as `cloud/backend` and `cloud/backend/api`. Environment remains a required
attribute of the pack and is still projected to the `Environment` tag, but it is not
part of the ECR repository name so the same repository can serve multiple workload
environments in the account and Region.

```yaml
naming_overrides:
  aws_ecr_repository:
    naming_component_order:
      - organizational.system
      - functional.service
      - functional.component
    separator: "/"
    additional_required_attributes:
      - functional.service
```

The system and service form the two path segments; an optional component adds a third.
The override inherits the pack's lowercase casing and `_` to `-` character replacement.

### KMS alias naming override

AWS KMS requires an alias name to begin with `alias/`. For `aws_kms_alias`, the pack
adds it with the Specification v1.4 `prefix` (see
[`convention-pack.md#prefix-specification-v14`](../convention-pack.md#prefix-specification-v14)):

```yaml
naming_overrides:
  aws_kms_alias:
    naming_component_order:
      - organizational.system
      - functional.service
      - deployment.environment
      - deployment.location
      - functional.component
      - deployment.instance
    prefix: "alias/"
```

The order is the pack's own without `functional.resource_type`, since `alias/` already
says what the name is. The override inherits the pack's separator, casing,
abbreviations, and character replacement. For example, a `production` `aws_kms_alias`
for the `ingestion` service of the `telemetry-platform` system generates the valid
name `alias/telemetry-platform-ingestion-prod`. The prefix counts toward the 256
characters an alias name allows. A consumer must not add `alias/` again.

### S3 bucket naming override

A general purpose `aws_s3_bucket` name must be unique across every AWS account in a
partition. Amazon S3 recommends creating buckets in the account regional namespace, a
reserved part of that namespace in which only the owning account can create a name
(see
[Namespaces for general purpose buckets](https://docs.aws.amazon.com/AmazonS3/latest/userguide/gpbucketnamespaces.html)).
AWS fixes the end of such a name: the 12-digit AWS Account ID, the full Region code,
and `an`. For `aws_s3_bucket`, the pack therefore uses the Specification v1.8 naming
fields (see
[`convention-pack.md#provider-scope-id-naming-component-specification-v18`](../convention-pack.md#provider-scope-id-naming-component-specification-v18)):

```yaml
naming_overrides:
  aws_s3_bucket:
    naming_component_order:
      - organizational.system
      - functional.service
      - deployment.environment
      - functional.component
      - deployment.instance
      - runtime.provider_scope_id
      - deployment.location
    suffix: "-an"
    abbreviations:
      deployment.environment:
        production: prod
        staging: stg
        development: dev
    additional_required_attributes:
      - runtime.provider_scope_id
      - deployment.location
```

The name starts with the system, like every other name the pack generates, and ends
with the suffix AWS requires. `runtime.provider_scope_id` is the AWS Account ID,
supplied as the Provider Scope ID in Runtime Context, and `deployment.location` is the
Region. The override declares its own `abbreviations` so that only the environment is
abbreviated: AWS requires the full Region code, whatever the rest of a pack
abbreviates. The name omits `functional.resource_type`: a bucket name is only ever a
bucket name, and the 63 characters it allows are scarce. The override inherits the
pack's separator, casing, and character replacement. For example, a `production`
`aws_s3_bucket` for the `ingestion` service of the `telemetry-platform` system, in
account `123456789012` and Region `eu-west-1`, generates the valid name
`telemetry-platform-ingestion-prod-123456789012-eu-west-1-an`.

- **The bucket must be created in the account regional namespace.** AWS accepts a
  name ending in `-an` only for a bucket created with the `account-regional` bucket
  namespace. Selecting that namespace is the job of the adapter or consumer that
  creates the bucket, not of Convention Evaluation.
- **No account ID or Region, no name.** With no Provider Scope ID, or no resolved
  `deployment.location`, the result is invalid and no bucket name is generated.
- **Length.** In a Region such as `eu-west-1` the suffix uses 26 of the 63 characters
  a bucket name allows, leaving 37 for the other components; a longer Region code
  leaves fewer. A longer name is reported as too long by the `aws_s3_bucket` Resource
  Definition; the pack does not truncate.
- **The account ID is not validated.** The Provider Scope ID is rendered as supplied.
  A value that is not the 12-digit ID of the account creating the bucket produces a
  name AWS rejects.
- **Uniqueness.** No other account can create a name with this suffix, so a collision
  can only come from the same account and Region.
- **Regions.** AWS does not offer the account regional namespace in Middle East
  (Bahrain) and Middle East (UAE). This pack cannot name a bucket in those Regions.

Every other resource type is unique within one account, or one account and Region, so
its name includes neither the account ID nor the account alias.

### FIFO queue and topic naming override

Amazon SQS and Amazon SNS require a FIFO queue or topic name to end with `.fifo`, and
the period is not otherwise an allowed character, so the catalog models FIFO queues and
topics as their own resource types, `aws_sqs_queue_fifo` and `aws_sns_topic_fifo`. For
both, the pack appends the suffix with the Specification v1.8 `suffix` (see
[`convention-pack.md#suffix-specification-v18`](../convention-pack.md#suffix-specification-v18))
and names the resource type as its standard counterpart, so that a FIFO queue is named
exactly like a standard queue plus `.fifo`:

```yaml
naming_overrides:
  aws_sns_topic_fifo:
    suffix: ".fifo"
    abbreviations:
      deployment.environment:
        production: prod
        staging: stg
        development: dev
      functional.resource_type:
        aws_sns_topic_fifo: aws-sns-topic
  aws_sqs_queue_fifo:
    suffix: ".fifo"
    abbreviations:
      deployment.environment:
        production: prod
        staging: stg
        development: dev
      functional.resource_type:
        aws_sqs_queue_fifo: aws-sqs-queue
```

The override inherits the pack's component order, separator, casing, and character
replacement. It declares its own `abbreviations` because an override's `abbreviations`
replace the pack's: the environment is abbreviated as everywhere else, and the
resource type is rendered as `aws-sqs-queue` or `aws-sns-topic` rather than
`aws-sqs-queue-fifo` or `aws-sns-topic-fifo`, since the suffix already says the queue
or topic is FIFO. For example, a `production` `aws_sqs_queue_fifo` for the `ingestion`
service of the `telemetry-platform` system generates the valid name
`telemetry-platform-ingestion-prod-aws-sqs-queue.fifo`. The suffix counts toward the
80 characters a queue name allows and the 256 a topic name allows. A consumer must not
append `.fifo` again.

### Secrets Manager secret naming override

Secrets Manager appends a hyphen and six random characters to a secret name to form
its ARN, and AWS warns against a name that itself ends with a hyphen followed by six
characters (see
[`CreateSecret`](https://docs.aws.amazon.com/secretsmanager/latest/apireference/API_CreateSecret.html)).
A `-`-separated name ends that way whenever its last component is six characters long,
such as `secret` or `worker`. For `aws_secretsmanager_secret`, the pack therefore
renders a `/`-separated name with the levels of an `aws_ssm_parameter` path (see
[SSM parameter naming override](#ssm-parameter-naming-override) below) and no leading
`/`:

```yaml
naming_overrides:
  aws_secretsmanager_secret:
    naming_component_order:
      - organizational.system
      - deployment.environment
      - functional.service
      - functional.component
      - deployment.instance
    separator: "/"
    character_replacements: {}
```

A caller supplies the secret's own leaf name as `deployment.instance`.
`functional.resource_type` and `deployment.location` are not levels. An absent
optional component is omitted together with its `/`. The override inherits the pack's
lowercase casing and environment abbreviations; `character_replacements: {}` keeps `_`
in values, which Secrets Manager allows.

For example, a `production` secret for the `worker` component of the `ingestion`
service of the `telemetry-platform` system generates
`telemetry-platform/prod/ingestion/worker`.

The pack cannot rule the pattern out. A resolved value that itself ends with a hyphen
and six characters, such as an instance `api-tokens`, still produces such a name when
it is the last level, and the `aws_secretsmanager_secret` Resource Definition does not
report it.

### SSM parameter naming override

A hierarchical `aws_ssm_parameter` name is a path that must start with `/`. For
`aws_ssm_parameter`, the pack renders a path instead of a `-`-separated name, using
the Specification v1.4 `prefix` (see
[`convention-pack.md#prefix-specification-v14`](../convention-pack.md#prefix-specification-v14)):

```yaml
naming_overrides:
  aws_ssm_parameter:
    naming_component_order:
      - organizational.system
      - deployment.environment
      - functional.service
      - functional.component
      - deployment.instance
    separator: "/"
    prefix: "/"
    character_replacements: {}
```

The order runs from the broadest path level to the most specific, so parameters of one
system and environment share a common path for `GetParametersByPath`. A caller
supplies the parameter's own leaf name as `deployment.instance`.
`functional.resource_type` and `deployment.location` are not path levels. An absent
optional component is omitted together with its `/`, so the path never contains an
empty level. The override inherits the pack's lowercase casing and environment
abbreviations; `character_replacements: {}` keeps `_` in path values, which Systems
Manager allows.

For example, a `development` parameter of the `lamassu` system for the
`dns-validation` component, with instance `example-com` and no service, generates
`/lamassu/dev/dns-validation/example-com`.

At most five path levels are generated, well within Systems Manager's fifteen-level
limit, unless a resolved value itself contains `/`. A system whose name starts with
`aws` or `ssm` renders a path starting with `/aws` or `/ssm`, which the
`aws_ssm_parameter` Resource Definition reports as invalid.

## Metadata projection

`aws-workload-default` projects resolved Resource Identity and Governance Context
attributes onto AWS Tags. Conceptually:

- Organizational Identity attributes (for example, `system`, `business_unit`) become
  tags that identify which system or business area a resource belongs to.
- Deployment Identity attributes (for example, `environment`, `deployment_scope`)
  become tags that identify where and in which lifecycle stage a resource is deployed.
- Functional Identity attributes (for example, `service`, `component`) become tags that
  identify a resource's functional role.
- Governance Context attributes (for example, `owner`, `managed_by`, `cost_center`)
  become tags that identify who owns, manages, and pays for a resource.

`aws-workload-default` does not fix `managed_by` to a specific tool such as Terraform.
`managed_by` is a Governance Context attribute (see
[`governance-context.md`](../governance-context.md)); this pack expects it to be
supplied by Evaluation Context or the calling adapter, not hard-coded by the pack
itself, so the same effective pack remains reusable whether the AWS workload account is
managed by Terraform, AWS CDK, or a future adapter.

`aws-workload-default` declares the following `tag_projections` (Specification v1.3;
see [`convention-pack.md#tag-projections`](../convention-pack.md#tag-projections)):

```yaml
tag_projections:
  Name:
    source: outputs.name
    only_when_resource_accepts_no_name: true
  Project: organizational.system
  Environment: deployment.environment
  Service: functional.service
  Component: functional.component
  Owner: governance.owner
  ManagedBy: governance.managed_by
  CostCenter: governance.cost_center
```

`Project` and `Environment` match the tag keys of the AWS CDK project the first
Terraform consumer of this pack replaced. `Name` carries the generated name only for a
resource type whose Resource Definition declares `accepts_name: false` (for example,
`aws_acm_certificate`), since such a resource can carry its generated name nowhere
else; a resource that accepts a name already carries it as its name, and keeping
`Name` off it lets the AWS provider's `default_tags` carry the remaining tags
unchanged. `Name` is also omitted when no name is generated. Every other tag value is
the resolved value, exactly
as resolved: unlike the generated name, they are not abbreviated or lowercased (for
example, `deployment.environment: production` produces `Environment: production`, not
`prod`). A tag whose attribute has no resolved value is omitted.

For example, a `production` `aws_sqs_queue` resource for the `ingestion` service of the
`telemetry-platform` system, owned by `platform-team`, generates these tags:

```yaml
Project: telemetry-platform
Environment: production
Service: ingestion
Owner: platform-team
```

The same request for an `aws_acm_certificate` additionally generates
`Name: telemetry-platform-ingestion-prod-aws-acm-certificate`.

## Override policy

`aws-workload-default` declares the following override policy, consistent with the
responsibilities described in
[`convention-pack.md`](../convention-pack.md#override-policy):

- **`organization`** and **`deployment_scope`** must not normally be overridden. These
  attributes describe stable organizational and account boundaries; overriding them
  would let a resource claim to belong to an organization or account boundary it does
  not actually occupy.
- **`location`** may be overridden for legacy resources — for example, a resource that
  was deployed before this pack's conventions existed and must keep its original
  location during a migration window.

This is organizational convention specific to `aws-workload-default`, not a Context
Resolution or Convention Evaluation mechanic: Context Resolution accepts whatever
overrides are supplied in a Naming Request's `overrides` block, but it is this Convention
Pack that decides which of those overrides are actually allowed (see
[`context-resolution.md`](../context-resolution.md#overrides)).

## Compatibility

Changes to `aws-workload-default`'s required attributes, naming component ordering,
abbreviations, character replacements, or metadata projection rules are potentially
breaking: they may change the generated name, tags, or validation outcome for
resources that already exist. Adding `character_replacements` (Specification v1.6)
changed every generated name containing `_`, including the `Name` tag projected from
it. Adding the `aws_s3_bucket` and `aws_ssm_parameter` naming overrides changed every
name generated for those two resource types: a bucket name is now an account regional
namespace name, which ends with the AWS Account ID, the full Region code, and `-an`,
no longer includes the resource type, and is invalid without the account ID or a
Region; a parameter name is now a path instead of a `-`-separated name. Adding the
`aws_kms_alias` and `aws_secretsmanager_secret` naming overrides changed every name
generated for those two resource types as well: an alias name now starts with `alias/`
and no longer includes the resource type, and a secret name is now a `/`-separated
name with no resource type or location.
`aws-workload-default` follows
[Semantic Versioning](https://semver.org/), consistent
with how the abstract Convention Pack concept treats versioning (see
[`convention-pack.md`](../convention-pack.md#versioning)).

## Relationship with the Specification

- **Naming Request** — a caller selects `aws-workload-default` explicitly via the
  request's `convention` field (see [`naming-request.md`](../naming-request.md)).
- **Context Resolution** — combines the Naming Request with
  `aws-workload-default`'s identity and deployment defaults, alongside shared
  organizational and deployment Evaluation Context, to produce a complete Resource
  Identity and Governance Context (see [`context-resolution.md`](../context-resolution.md)).
- **Resource Identity** — `aws-workload-default`'s required attributes and identity
  defaults apply to the three-plane Resource Identity model; the pack does not change
  what Resource Identity fundamentally is (see
  [`resource-identity.md`](../resource-identity.md)).
- **Governance Context** — `aws-workload-default`'s metadata projection applies to the
  resolved Governance Context (see
  [`governance-context.md`](../governance-context.md)).
- **Resource Definition** — `aws-workload-default` does not define or override any
  technical constraint; the Resource Definition selected via `resource_type` remains
  the sole source of technical constraints for a resource type (see
  [`resource-definition.md`](../resource-definition.md)).
- **Convention Evaluation** — consults `aws-workload-default` for naming component
  ordering and metadata projection when generating a resource's name, tags, and
  annotations (see
  [`convention-result.md`](../convention-result.md#convention-evaluation-pipeline)).
- **Convention Result** — the generated name and AWS Tags in a Convention Result for a
  resource named under `aws-workload-default` follow this pack's naming and metadata
  projection policy (see [`convention-result.md`](../convention-result.md)).

## Validation scenarios

The following are conceptual examples only; no implementation exists yet to execute
them.

- **Valid request** — a Naming Request selects `aws-workload-default`, supplies
  `organizational.system`, `functional.service`, `functional.resource_type`, and either
  supplies `deployment.environment` or allows it to resolve from shared Evaluation
  Context. Context Resolution completes successfully, and Convention Evaluation
  produces a Convention Result.
- **Missing environment** — a Naming Request selects `aws-workload-default` but
  `deployment.environment` cannot be resolved from the request or from shared
  deployment context. Because `deployment.environment` is a required attribute for this
  pack, Convention Evaluation should reject the request rather than produce a name that
  cannot be distinguished from the same resource in a different environment.
- **Legacy override** — a Naming Request for a resource that predates this pack's
  conventions supplies `overrides.deployment.location` to preserve the resource's
  original location. Because `location` is an overridable attribute under this pack's
  override policy, the override is accepted, subject to the validation Convention
  Evaluation still performs against the resource's Resource Definition.
- **Shared service** — a Naming Request for a resource belonging to a service used by
  multiple components omits `functional.component`, since `component` is optional under
  Resource Identity and is not one of this pack's required attributes. The request
  still resolves successfully using only the attributes this pack requires.
- **Bucket in two accounts** — the same Naming Request for an `aws_s3_bucket` is
  evaluated with two different AWS Account IDs as the Provider Scope ID; the two names
  differ.
- **Bucket without an account ID** — a Naming Request for an `aws_s3_bucket` is
  evaluated with no Provider Scope ID; the result is invalid and reports the unresolved
  required attribute, while the same request for any other resource type stays valid.
- **Parameter path** — a Naming Request for an `aws_ssm_parameter` supplies
  `functional.component` and `deployment.instance`; Convention Evaluation produces a
  valid path starting with `/`.
- **Alias prefix** — a Naming Request for an `aws_kms_alias` produces a valid name
  that starts with `alias/` and does not include the resource type.
- **FIFO suffix** — a Naming Request for an `aws_sqs_queue_fifo` produces a valid name
  that is the same request's `aws_sqs_queue` name followed by `.fifo`.
- **Secret name** — a Naming Request for an `aws_secretsmanager_secret` whose last
  resolved component is six characters long produces a valid `/`-separated name that
  does not end with a hyphen followed by six characters.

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
