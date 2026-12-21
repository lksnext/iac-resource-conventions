# Resource Definition Catalog

## Purpose

The Resource Definition Catalog answers a single question: given a canonical
`ResourceType`, which `ResourceDefinition` describes that resource? It is static
provider knowledge — name-length limits, uniqueness scope, placement rules, and similar
technical facts about a *kind* of resource — not a resolution or evaluation step. It
exists so that callers such as the CLI, adapters, and future integrations can obtain the
correct `ResourceDefinition` before invoking
[`@lksnext/iac-conventions-core`](../../packages/core/README.md)'s `evaluate()`, instead
of constructing one by hand or duplicating provider knowledge at every call site.

## Relationship with the Specification

[`specification/resource-definition.md`](../../specification/resource-definition.md)
defines the *concept* of a Resource Definition only; it explicitly defers "an actual
catalog of resource types" and "concrete AWS, Azure, or Kubernetes resource types" to a
later iteration (see its "Out of scope for this document" section).
[`specification/README.md`](../../specification/README.md#what-does-not-belong-here)
is more direct still: "Resource Definitions catalog entries" are configuration and
implementation concerns that consume the Specification's concepts, and are explicitly
listed as **not** belonging under `specification/`.

The catalog therefore implements a Specification concept; it does not extend or
reinterpret it. Every catalog entry is a `ResourceDefinition` value exactly as defined
by `@lksnext/iac-conventions-core`'s Executable Domain Model (see
[`docs/architecture/executable-domain-model.md`](executable-domain-model.md)) — no
catalog-specific subtype, and no field the Specification does not already describe.

## Package boundary

The catalog lives in its own workspace package, `packages/catalog/`
(`@lksnext/iac-conventions-catalog`), separate from `@lksnext/iac-conventions-core`:

- `core` must remain provider-independent — it has no knowledge of AWS, Azure, or
  Kubernetes resource types, only the Specification's abstract concepts.
- The catalog contains provider- and resource-specific knowledge, which will grow
  independently of the evaluator's own release cadence.
- Consumers who only need `evaluate()` (for example, a caller that already has its own
  `ResourceDefinition` values) are not forced to depend on the catalog.
- Future provider catalogs (Azure, Kubernetes) can evolve independently of both `core`
  and each other.

This matches the package architecture anticipated by
[`IMPLEMENTATION.md`](../../IMPLEMENTATION.md#planned-packages) and
[`README.md`](../../README.md#planned-architecture).

## Dependency direction

```text
core
  ^
catalog
  ^
CLI / adapters (future)
```

`catalog` depends on `core` (a single `dependencies` entry on
`@lksnext/iac-conventions-core` in
[`packages/catalog/package.json`](../../packages/catalog/package.json)); `core` must
never depend on `catalog`. This repository does not use dependency-cruiser or other
architectural-dependency tooling (see
[`IMPLEMENTATION.md#status`](../../IMPLEMENTATION.md#status)); instead, the direction is
enforced the same way `packages/core/test/runtime/model-independence.test.mjs` already
enforces the model/evaluator boundary — by
[`packages/catalog/test/runtime/dependency-direction.test.mjs`](../../packages/catalog/test/runtime/dependency-direction.test.mjs)
scanning package manifests and import specifiers directly:

- `catalog`'s `package.json` declares a dependency on `@lksnext/iac-conventions-core`.
- `core`'s `package.json` declares no dependency on `@lksnext/iac-conventions-catalog`.
- No `core` source file imports from the catalog.
- No catalog source file imports from anything other than `core` or the catalog's own
  relative modules (in particular, no provider SDK).

## Catalog responsibilities

The catalog is responsible for:

- holding a static, immutable map from canonical `ResourceType` to `ResourceDefinition`;
- looking up a `ResourceDefinition` by `ResourceType`, returning `undefined` for an
  unknown one;
- listing the `ResourceType`s it knows about, deterministically.

## Non-responsibilities

The catalog does **not**:

- resolve Resource Identity or Governance Context (Context Resolution remains `core`'s
  responsibility);
- apply conventions or generate names (Convention Evaluation remains `core`'s
  responsibility);
- access cloud provider APIs, inspect live infrastructure, or discover resources
  dynamically;
- validate deployed infrastructure;
- perform Context Resolution or Convention Evaluation (those remain `core`'s
  responsibility; `core` evaluates the structured v1.2 constraints carried by a
  catalog definition);
- expose a mutable runtime registry — there is no `registerResourceDefinition` or
  `unregisterResourceDefinition`, since no current consumer needs one, and a static
  catalog keeps lookup deterministic and testable.

`evaluate()` itself does not perform catalog lookup, and never will: the catalog sits
strictly before `evaluate()` in the caller's own code, as proven by
[`packages/catalog/test/runtime/integration.test.mjs`](../../packages/catalog/test/runtime/integration.test.mjs).

## Static catalog model

```text
package contents (packages/catalog/src/**)
    -> immutable ResourceDefinition map (packages/catalog/src/index.ts)
        -> lookup (getResourceDefinition / listResourceTypes)
```

The catalog is a plain object literal built from imported `ResourceDefinition` constants,
recursively frozen by an internal `deepFreeze` helper
([`src/internal/deep-freeze.ts`](../../packages/catalog/src/internal/deep-freeze.ts)),
not only `Object.freeze`d at the top level. Milestone 3.1's two-level freeze (outer map,
individual `ResourceDefinition` value) was sufficient only because its one entry had no
nested object or array field; once a definition gained a nested
`rendering_constraints`, `identity_constraints`, or `placement_constraints` value (as
every Milestone 3.2 entry does), a shallow freeze would leave `definition
.rendering_constraints.max_length = 1` or `definition.placement_constraints.push(...)`
silently succeeding. `deepFreeze` is applied once at each individual definition's own
definition site (for example, `AWS_S3_BUCKET`) and again to the outer
`ResourceType -> ResourceDefinition` map itself, since the map is a distinct value from
any entry it contains. `deepFreeze` is internal-only (not exported), has no dependency,
and handles plain objects and arrays only — `ResourceDefinition` values contain no
`Map`, `Set`, `Date`, class instance, or circular reference, so support for those was not
added. There is no class, no constructor, and no mutable singleton — the catalog is
exactly the module's own exports.

## Public API

```ts
function getResourceDefinition(resourceType: ResourceType): ResourceDefinition | undefined;
function listResourceTypes(): ReadonlyArray<ResourceType>;
```

- **`getResourceDefinition`** returns `undefined` for an unknown resource type rather
  than throwing. An unknown resource type is an expected, recoverable outcome for a
  caller (for example, a CLI validating user input), not an exceptional one; this
  repository does not introduce a custom exception hierarchy for it.
- **`listResourceTypes`** returns every known `ResourceType` in lexical order, the only
  order with no other domain meaning here.

`hasResourceDefinition`, `listResourceDefinitions`, `search`, `filter`, `discover`,
`refresh`, `register`, and `unregister` were considered and deliberately not added:
`getResourceDefinition(...) !== undefined` already answers "has", and no current
consumer needs the others. They can be added later, additively, if a concrete consumer
demonstrates the need (see [Future evolution](#future-evolution)).

Only `ResourceDefinition` and `ResourceType` are used, both already public
`core` contracts — there is no `CatalogResourceDefinition` or `AwsResourceDefinition`
subtype, and no class.

## Provider organization

```text
packages/catalog/src/
    aws/
        acm-certificate.ts
        iam-role.ts
        lambda-function.ts
        s3-bucket.ts
    internal/
        deep-freeze.ts
    index.ts
```

Only `aws/` exists, because the catalog currently contains only a small AWS slice (see
[Definition provenance and modeling findings](#definition-provenance-and-modeling-findings)
below). No `azure/` or `kubernetes/` directory exists yet, and no `providers/base/`,
`providers/common/`, or `providers/generic/` grouping was introduced — none has a
concrete responsibility yet. A provider directory is created only once it holds a real
definition, per this repository's incremental-evolution principle (see
[`AGENTS.md#repository-evolution`](../../AGENTS.md#repository-evolution)).

## Definition provenance and modeling findings

Milestone 3.2 added the catalog's first authoritative AWS slice: `aws_s3_bucket`
(upgraded from Milestone 3.1's minimal entry), `aws_iam_role`, `aws_lambda_function`,
and `aws_acm_certificate`. Every technical constraint below is sourced from official
AWS documentation (`docs.aws.amazon.com`), cited in a provenance comment next to each
definition under `packages/catalog/src/aws/` — not from Terraform provider
documentation, and not from memory. Provenance is recorded only as a source comment,
never as a runtime field on `ResourceDefinition`, since the Specification does not
define provenance as domain data.

Milestone 3.3 reviewed every fact below for evidence quality, corrected the three
findings it produced (an explicit general-purpose-only scope for `aws_s3_bucket`, an
Explicit-vs-Derived reclassification for `aws_lambda_function`'s uniqueness scope, and
clearer conditional wording for `aws_acm_certificate`'s placement constraints), and
formalized the provenance and freshness policy this section already followed in
practice. See
[`docs/architecture/resource-definition-catalog-conformance.md`](resource-definition-catalog-conformance.md)
for the full per-fact conformance matrix, evidence classification, prioritized model
gaps, support-status vocabulary, and coverage reporting — not duplicated here.

### Selected slice and rationale

| Resource type | Why selected |
| --- | --- |
| `aws_s3_bucket` | Globally unique name across an entire AWS partition; tests `identity_constraints.unique`/`uniqueness_scope` at their broadest scope, and exposes a genuine minimum-length gap (see below). |
| `aws_iam_role` | A single `iam.amazonaws.com` endpoint is listed for every commercial Region ([AWS General Reference](https://docs.aws.amazon.com/general/latest/gr/iam-service.html)), and role quotas are account-scoped, not per-Region — direct evidence for `identity_constraints.global: true`, matching the Specification's own IAM Role illustrative example. |
| `aws_lambda_function` | A "normal" regional, account-scoped resource, for contrast with the global/partition-scoped entries above. |
| `aws_acm_certificate` | `RequestCertificate` never accepts a user-supplied name — only `DomainName` — so this entry declares no `rendering_constraints` at all, the first catalog entry to omit the field entirely. It is also the Specification's own conditional-placement illustrative example: regional, but must be `us-east-1` when associated with a CloudFront distribution ([source](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/cnames-and-https-requirements.html)). |

`aws_dynamodb_table`, `aws_cloudfront_distribution`, and `aws_sqs_queue` were considered
and not added at Milestone 3.2: the four resources above already cover
global-partition-unique, account-scoped-global, regional-with-no-conditional-rule, and
no-name/conditional-placement cases without redundancy. A consumer later needed all
three; see [Serverless control plane slice](#serverless-control-plane-slice).

### Length-unit findings

Every character AWS documents as valid for these four resource types' names is
single-byte ASCII (lowercase letters/digits/periods/hyphens for S3; alphanumeric plus a
small symbol set for IAM; letters/digits/hyphens/underscores for Lambda). Unicode code
points and UTF-8 bytes therefore coincide for every conforming name, so `code_points` was
chosen for all three `rendering_constraints`-bearing entries, for consistency with the
Reference Evaluator's own default choice (see
[`specification/README.md#length-unit-clarification`](../../specification/README.md#length-unit-clarification)).
No entry required `utf8_bytes`; this catalog's evidence base does not yet demonstrate the
need for a resource type whose valid characters are not single-byte ASCII.

### Model gaps found (documented, not fixed here)

- **No secondary identifier component (`path`)** — IAM separately limits a role's
  `path` to 512 characters and the combined `path` + role name to 64 characters for
  one console workflow. `ResourceDefinition` has no concept of a secondary,
  independently-constrained identifier; `aws_iam_role` models only the role-name
  limit, not `path`.
- **ACM/CloudFront cross-resource relationship** — v1.2 adds structured placement
  rules for canonical Resource Identity subjects, but no canonical attribute represents
  a certificate's association with a CloudFront distribution. ACM's entries therefore
  remain statement-only and are not evaluated as conditional rules.
- **No `rendering_constraints` at all for a real resource type** —
  `aws_acm_certificate` is the first catalog entry to omit `rendering_constraints`
  entirely, since ACM certificates have no user-supplied name. This confirms the field's
  optionality is load-bearing, not merely a type-level nicety.

### Hierarchical names (`aws_ssm_parameter`)

`aws_ssm_parameter` was added for the `lamassuiot/lamassu-terraform-modules`
`aws-acm-certificate` module, which writes hand-built parameter names such as
`/lamassu/<env>/dns-validation/<name>` and `/lamassu/<env>/certificates/<name>`. Its
constraints are cited in
[`packages/catalog/src/aws/ssm-parameter.ts`](../../packages/catalog/src/aws/ssm-parameter.ts).
The catalog entry validates any name AWS documents as valid character-wise, including
a **flat** parameter name such as `lamassu-dev-dns-validation`.

The Specification v1.3 naming model **could not render a hierarchical path**:

- AWS requires a hierarchical name to start with `/` ("For parameters in a hierarchy,
  you must include a leading forward slash character (/)"; `MyParameter3/L1` is "not
  fully qualified"). A generated name was only the naming components joined by
  `separator`; Specification v1.1 deliberately excluded literal (fixed-text) naming
  components (see
  [`specification/convention-pack.md#component-ordering`](../../specification/convention-pack.md#component-ordering)),
  so no Convention Pack could emit the leading `/`.
- `separator` applied to the whole Convention Pack. `aws-workload-default` uses `-`, so
  a path needed a separate pack with `separator: "/"`, the same per-grammar precedent
  `azure-workload-underscore` set for `azure_compute_gallery`. Without the leading `/`,
  such a pack would render `lamassu/dev/dns-validation/...`, which AWS treats as not
  fully qualified.

Specification v1.4 closes this with the smallest change that does: an optional
Convention Pack field, `prefix`, prepended verbatim to a generated name (see
[`specification/convention-pack.md#prefix-specification-v14`](../../specification/convention-pack.md#prefix-specification-v14)).
The [`aws-ssm-parameter-path`](../../specification/convention-packs/aws-ssm-parameter-path.md)
pack uses `separator: "/"` and `prefix: "/"` to render, for example,
`/lamassu/dev/dns-validation/example-com`, with the consumer's `<name>` segment
supplied as `deployment.instance`.

Specification v1.5 adds `max_segments`, so `aws_ssm_parameter` now validates the
fifteen-level depth limit (`max_segments: { delimiter: "/", max: 15 }`), and a Derived
`max_length: 955`: AWS's 1011-character limit includes the ARN that precedes the name,
and the longest documented ARN prefix (`aws-us-gov` partition, `us-gov-*` Region) is 56
characters. Only the conditional leading-`/` rule remains unvalidated, because no
constraint represents it; the path projection always emits the leading `/`.

Specification v1.7 lets a pack give one resource type its own naming projection, so
`aws-workload-default` and `aws-workload-compact` now render the same path for
`aws_ssm_parameter` through a naming override (see
[`aws-workload-default`](../../specification/convention-packs/aws-workload-default.md#ssm-parameter-naming-override)),
and `aws-ssm-parameter-path` is deprecated.

### Serverless control plane slice

Seven resource types were added for a consumer migrating a serverless control plane
(DynamoDB, Cognito, API Gateway, Lambda, S3, CloudFront, and SQS) to Terraform. Each
constraint is cited next to its definition under `packages/catalog/src/aws/`.

| Resource type | Name | Notes |
| --- | --- | --- |
| `aws_dynamodb_table` | 3–255 characters; letters, digits, `_`, `-`, `.` | Unique per account and Region. |
| `aws_cognito_user_pool` | 1–128 characters; pattern `[\w\s+=,.@-]+` | No uniqueness requirement is documented. |
| `aws_cognito_user_pool_client` | Same as the user pool | Cannot be tagged, so it declares no `tag_constraints`. |
| `aws_cognito_identity_pool` | Same as the user pool | No uniqueness requirement is documented. |
| `aws_api_gateway_rest_api` | No constraints published | REST APIs only; declares no `rendering_constraints`. |
| `aws_cloudfront_distribution` | Accepts no name (`accepts_name: false`) | Global; the generated name is projected as the `Name` tag. |
| `aws_sqs_queue` | Up to 80 characters; letters, digits, `-`, `_` | Standard queues only; unique per account and Region. |

Findings:

- **`\s` in the Cognito pattern** is modeled as the space character only, a
  deliberately narrower set than the pattern admits.
- **FIFO queues are out of scope.** A FIFO queue name must end with `.fifo`, and a
  period is not otherwise allowed, so `aws_sqs_queue` covers standard queues only, the
  same `ResourceType` boundary as `aws_s3_bucket`.
- **API Gateway publishes no name limits**, so any generated REST API name is reported
  valid. No limit was invented.
- **Not added:** a CloudFront origin access identity has neither a name nor tags (only
  a comment), so a Resource Definition would project nothing onto it.

### Serverless API slice

Six more resource types were added for a second consumer, a Terraform-managed
serverless API (HTTP API, Lambda, DynamoDB, KMS, Secrets Manager, and a GitHub OIDC
deployment role).

| Resource type | Name | Notes |
| --- | --- | --- |
| `aws_apigatewayv2_api` | No constraints published | HTTP and WebSocket APIs; declares no `rendering_constraints`. |
| `aws_cloudwatch_log_group` | 1–512 characters; letters, digits, `_ - / . #` | Unique per account and Region; must not start with `aws/`. |
| `aws_kms_key` | Accepts no name (`accepts_name: false`) | The generated name is projected as the `Name` tag. |
| `aws_kms_alias` | 1–256 characters including `alias/`; letters, digits, `/ _ -` | Unique per account and Region; must not start with `alias/aws/`; cannot be tagged. |
| `aws_secretsmanager_secret` | 1–512 characters; ASCII letters, digits, `/ _ + = . @ -` | Unique per account and Region. |
| `aws_iam_openid_connect_provider` | Accepts no name (`accepts_name: false`) | Global; identified by its URL. |

Findings:

- **Required `alias/` prefix (gap).** A KMS alias name must begin with `alias/`, and no
  constraint represents a required multi-character prefix. The AWS workload Convention
  Packs generate it through a naming override with `prefix: "alias/"`; a consumer of
  another pack prepends `alias/` itself.
- **Service-owned log group names.** `/aws/lambda/<function>` does not start with
  `aws/`, so it is valid; only `aws/` without a leading slash is forbidden.
- **Secrets Manager's random suffix (gap).** AWS warns against a name that ends with a
  hyphen and six characters. It is a warning, not an enforced rule, and no constraint
  represents it. The AWS workload Convention Packs avoid it by generating a
  `/`-separated secret name through a naming override.
- This original slice left HTTP API stages, IAM inline policies and Lambda permissions
  for subsequent releases. The catalog now covers named v2 stages and Lambda
  permission statement IDs. Routes and integrations remain caller-defined API behavior.

### Load balancer (`aws_lb`)

`aws_lb` covers Application, Network, and Gateway load balancers: one
`CreateLoadBalancer` operation creates all three, and its name rule does not depend on
the type. Its constraints are cited in
[`packages/catalog/src/aws/lb.ts`](../../packages/catalog/src/aws/lb.ts).

| Resource type | Name | Notes |
| --- | --- | --- |
| `aws_lb` | Up to 32 characters; letters, digits, `-` | Unique per account and Region; must not begin or end with `-`, or begin with `internal-`. |

Findings:

- **The 32-character limit is the shortest in the AWS slice.** `aws-workload-default`
  appends `-aws-lb` and `aws-workload-compact` appends `-lb`, which leaves 25 and 29
  characters for every other component. The shared test fixture (`telemetry-platform`,
  `ingestion`, `production`) renders `telemetry-platform-ingestion-prod-lb`, 36
  characters, which is reported invalid with `max-length`. No pack truncates a name; a
  caller shortens it by leaving out optional attributes, as in
  `telemetry-platform-prod-euw1-lb` (31 characters).
- **Tag lengths differ between two AWS documents.** The `Tag` API declares keys of
  1–128 and values of 0–256 characters; the user guide gives 127 and 255. The API's
  limits are modeled.
- **Classic Load Balancers are out of scope.** They use a different API.

### ECR repository (`aws_ecr_repository`)

An Amazon ECR private repository stores container images and OCI-compatible artifacts.
Its name may include slash-delimited namespaces, such as `project-a/nginx-web-app`.
Its constraints are cited in
[`packages/catalog/src/aws/ecr-repository.ts`](../../packages/catalog/src/aws/ecr-repository.ts).

| Resource type | Name | Notes |
| --- | --- | --- |
| `aws_ecr_repository` | 2–256 characters; lowercase letters, digits, `. _ - /` | Unique per account and Region; must begin and end with a letter or digit. |

Findings:

- **Separator grammar (gap).** The published pattern also forbids an empty path
  segment, a segment that begins or ends with a separator, and separator runs other
  than `__` and repeated `-`. No constraint represents a rule between adjacent
  characters, so `a//b` and `a..b` are not reported.
- **Leading digit.** The API reference says a name "must start with a letter", while
  its pattern allows a digit. The pattern is modeled.
- **Naming.** `aws-workload-default` and `aws-workload-compact` declare a
  Specification v1.7 naming override for this resource type:
  `<organizational.system>/<functional.service>[/<functional.component>]`, for example
  `cloud/backend` or `cloud/backend/api`. `deployment.environment` stays required and
  tagged, but is not part of the name, so one repository can hold the images that
  every environment deploys.

### Serverless control plane, second slice

Eight more resource types complete the serverless control plane consumer: its IAM
policies, its API Gateway stage and authorizer, its Cognito domain and groups, its
CloudFront origin access control, and its alarms. Each constraint is cited next to its
definition under `packages/catalog/src/aws/`.

| Resource type | Name | Notes |
| --- | --- | --- |
| `aws_api_gateway_authorizer` | No constraints published | Belongs to a REST API; declares no `rendering_constraints`. Cannot be tagged. |
| `aws_api_gateway_stage` | Up to 128 characters; letters, digits, `-`, `_` | Unique within its REST API (Derived). The AWS workload packs name it after the environment. |
| `aws_cloudfront_origin_access_control` | Up to 64 characters | Global; cannot be tagged. No alphabet is published. |
| `aws_cloudwatch_metric_alarm` | 1–255 characters; UTF-8 without ASCII control characters | Unique per account and Region. The alphabet is modeled as Unicode letters, numbers, and separators plus ASCII punctuation (Derived). |
| `aws_cognito_user_group` | 1–128 characters; pattern `[\p{L}\p{M}\p{S}\p{N}\p{P}]+` | Unique within its user pool; no whitespace. Cannot be tagged. |
| `aws_cognito_user_pool_domain` | 1–63 characters; pattern `^[a-z0-9](?:[a-z0-9\-]{0,61}[a-z0-9])?$` | The Cognito-managed prefix; unique among every account's prefixes in the Region (Derived). Cannot be tagged. |
| `aws_iam_policy` | 1–128 characters; pattern `[\w+=,.@-]+` | Customer managed policy; unique per account, case-insensitive; global. |
| `aws_iam_role_policy` | 1–128 characters; pattern `[\w+=,.@-]+` | Inline policy; unique within its role; global. Cannot be tagged. |

Findings:

- **A stage name is a URL path segment.** AWS describes a stage as "a named reference
  to a deployment", uses `prod` as its example, and makes the name the first path
  segment of the invoke URL. `aws-workload-default`, `aws-workload-compact`, and
  `aws-workload-scoped` therefore declare a Specification v1.7 naming override:
  `<deployment.environment>[-<deployment.instance>]`, for example `prod` or `prod-v2`
  (see
  [`aws-workload-default`](../../specification/convention-packs/aws-workload-default.md#api-gateway-stage-naming-override)).
  Every other attribute is still resolved and tagged. An API Gateway v2 stage, with its
  reserved `$default` name, has a separate definition for user-named stages.
- **A domain prefix already has the Region in its hostname.** The three AWS workload
  packs name an `aws_cognito_user_pool_domain` as
  `<system>[-<service>][-<component>]-<environment>[-<instance>]`, `aws-workload-scoped`
  with the account alias first, so the 63 characters are not spent on a Region or a
  resource type (see
  [`aws-workload-default`](../../specification/convention-packs/aws-workload-default.md#cognito-user-pool-domain-naming-override)).
  The packs' lowercase casing and `_` to `-` replacement keep the prefix in the allowed
  alphabet. Only the prefix is generated; a custom domain is the caller's own DNS name.
- **Reserved words (gap).** Amazon Cognito rejects a prefix containing `aws`,
  `amazon`, or `cognito`. The cited pages do not document it, and no constraint
  represents a forbidden substring, so it is not reported (see
  [`resource-definition-catalog-conformance.md#reserved-pattern-gap`](resource-definition-catalog-conformance.md#reserved-pattern-gap)).
  Availability of a prefix is likewise outside Convention Evaluation.
- **The 64-character OAC limit and `aws-workload-default`.** The default pack's full
  resource type, `aws-cloudfront-origin-access-control`, is 36 characters; with a
  Region in the name the shared fixture exceeds 64 and is reported invalid with
  `max-length`. There is no naming override for this: the name keeps the same
  structure as a CloudFront distribution, nothing truncates it, and
  `aws-workload-compact` (`-oac`) is the recommended pack when the default pack
  exceeds a resource type's limit.
- **Alphabets wider than ASCII.** A Cognito group name and an alarm name admit
  Unicode; both are modeled with the Unicode character classes plus the ASCII
  punctuation a generated name can contain, which is narrower than AWS allows
  (`\p{M}` combining marks and non-ASCII punctuation are left out) and never admits
  what AWS forbids.

### Event-driven workload slice

Five resource types were added for event-driven workloads: a Lambda layer, a Kinesis
data stream, a Firehose stream, a Managed Service for Apache Flink application, and
an SNS topic. Lambda functions, DynamoDB tables, and SQS queues were already
cataloged. Each constraint is cited next to its definition under
`packages/catalog/src/aws/`.

| Resource type | Name | Notes |
| --- | --- | --- |
| `aws_lambda_layer_version` | 1–140 characters; letters, digits, `-`, `_` | The layer name, shared by every version; unique per account and Region (Derived). |
| `aws_kinesis_stream` | 1–128 characters; pattern `[a-zA-Z0-9_.-]+` | Unique per account and Region. |
| `aws_kinesis_firehose_delivery_stream` | 1–64 characters; pattern `[a-zA-Z0-9_.-]+` | Unique per account and Region. |
| `aws_kinesisanalyticsv2_application` | 1–128 characters; pattern `[a-zA-Z0-9_.-]+` | Managed Service for Apache Flink (the v2 API); unique per account and Region (Derived). |
| `aws_sns_topic` | 1–256 characters; letters, digits, `_`, `-` | Standard topics only; unique per account and Region (Derived). |

Findings:

- **No naming override.** Every name in this slice is a flat identifier with the
  alphabet and length the AWS workload packs already produce, so none needed its own
  naming projection. `aws-workload-compact` abbreviates the resource types as
  `layer`, `kinesis`, `firehose`, `flink`, and `sns`.
- **A dead-letter queue is an `aws_sqs_queue`.** AWS places no naming rule on a
  dead-letter queue beyond those of any queue of the same type ("The dead-letter
  queue must be in the same AWS account and Region as the source queue"; a standard
  queue uses a standard dead-letter queue). It is therefore the same resource type
  with its own functional identity, not a resource type of its own: under
  `aws-workload-compact`, `functional.component: dlq` names the dead-letter queue of
  `telemetry-platform-ingestion-prod-sqs` as `telemetry-platform-ingestion-prod-dlq-sqs`,
  and the `Component` tag distinguishes the two.
- **FIFO topics are out of scope.** A FIFO topic name must end with `.fifo`, and a
  period is not otherwise allowed, so `aws_sns_topic` covers standard topics only, the
  same `ResourceType` boundary as `aws_sqs_queue`.
- **A layer, not a layer version.** `PublishLayerVersion` names the layer; AWS assigns
  the version number, and a repeated name publishes a new version of the same layer.
  Tags belong to the layer, through `TagResource` with the unversioned ARN; Terraform's
  `aws_lambda_layer_version` resource has no `tags` argument, so a Terraform caller
  cannot apply the projected tags through it.
- **The 64-character Firehose limit and `aws-workload-default`.** The default pack's
  full resource type, `aws-kinesis-firehose-delivery-stream`, is 36 characters, so the
  shared fixture renders 70 characters and is reported invalid with `max-length`. As
  for `aws_cloudfront_origin_access_control`, nothing truncates it;
  `aws-workload-compact` (`-firehose`, 42 characters) is the recommended pack.
- **Not added: DynamoDB Streams.** A stream has no user-supplied name: enabling
  `StreamSpecification` on a table makes DynamoDB create "a new stream with a unique
  stream descriptor", an ARN ending in a service-assigned timestamp label
  (`.../table/TestTable/stream/2015-05-11T21:21:33.291`). There is nothing to name, and
  Terraform has no separate stream resource, so no Resource Definition is declared.
- **Not added: SQL applications.** The Kinesis Data Analytics v1 API for SQL
  applications is deprecated and is not modeled.

### IAM resource types

Eight more resource types complete the IAM resources that take a name, alongside
`aws_iam_role`, `aws_iam_policy`, `aws_iam_role_policy`, and
`aws_iam_openid_connect_provider`. Each constraint is cited next to its definition
under `packages/catalog/src/aws/`.

| Resource type | Name | Notes |
| --- | --- | --- |
| `aws_iam_user` | 1–64 characters; pattern `[\w+=,.@-]+` | Unique per account, case-insensitive; global. |
| `aws_iam_group` | 1–128 characters; pattern `[\w+=,.@-]+` | Unique per account, case-insensitive; global. Cannot be tagged. |
| `aws_iam_instance_profile` | 1–128 characters; pattern `[\w+=,.@-]+` | Unique per account, case-insensitive; global. |
| `aws_iam_user_policy` | 1–128 characters; pattern `[\w+=,.@-]+` | Inline policy; unique within its user. Cannot be tagged. |
| `aws_iam_group_policy` | 1–128 characters; pattern `[\w+=,.@-]+` | Inline policy; unique within its group. Cannot be tagged. |
| `aws_iam_saml_provider` | 1–128 characters; pattern `[\w._-]+` | Unique per account (Derived from its ARN); global. |
| `aws_iam_server_certificate` | 1–128 characters; pattern `[\w+=,.@-]+` | Unique per account (Derived: `GetServerCertificate` takes the name alone); global. |
| `aws_iam_virtual_mfa_device` | At least 1 character; pattern `[\w+=,.@-]+` | No maximum length is published; unique per account; global. |

Findings:

- **No naming override.** Each name is a flat identifier in the IAM alphabet, which
  the AWS workload packs already produce. `aws-workload-compact` abbreviates the
  resource types as `user`, `iamgroup`, `profile`, `userpolicy`, `grouppolicy`,
  `saml`, `servercert`, and `mfa`. An IAM group is `iamgroup` because `group`
  already abbreviates `aws_cognito_user_group`.
- **The SAML provider's pattern is narrower than its prose.** `CreateSAMLProvider`
  describes `+ = , @` as allowed but publishes `[\w._-]+`; the pattern is modeled, so
  every name reported valid is accepted under both readings.
- **Paths (gap).** Users, groups, instance profiles, server certificates, and virtual
  MFA devices also take a `Path` of up to 512 characters, and a server certificate for
  CloudFront needs a path beginning with `/cloudfront/`. As for `aws_iam_role`, no
  model field represents a path; the caller sets it.
- **Not added: service-linked roles.** The owning service sets the role name; a caller
  can at most add a `CustomSuffix`, which some services reject, so there is no name
  for a Convention Pack to generate.
- **Not added: the account alias.** An account has one alias, unique in the
  partition, and it names the account itself, the deployment scope a workload is
  deployed into, so it is not a workload resource a pack names.
- **Not added: resources without an AWS name.** Policy attachments, group
  memberships, access keys, login profiles, SSH keys, signing certificates, and the
  password policy have no name, or only a Terraform-side `name`
  (`aws_iam_policy_attachment`, `aws_iam_group_membership`) that AWS never sees.

### Tag constraints (AWS)

Specification v1.5 also lets a Resource Definition declare `tag_constraints`. Every
AWS entry declares the AWS tag limits shared in
[`packages/catalog/src/aws/tag-constraints.ts`](../../packages/catalog/src/aws/tag-constraints.ts):
at most 50 tags; keys 1–128 and values 0–256 Unicode characters; letters, numbers,
separators, and `_ . : / = + - @`; and the reserved `aws:` key prefix (also reserved
for values on `aws_iam_role`). The character set is Explicit for ACM, IAM, and Systems
Manager, whose `Tag` APIs publish the pattern `[\p{L}\p{Z}\p{N}_.:/=+\-@]`, and
Derived for S3 and Lambda, which defer to the general AWS tag requirements.

Seven services document different limits, declared separately in the same file:

- **DynamoDB** does not allow `@`, and reserves `aws:` for tag values as well as keys.
- **Cognito** (user pools and identity pools) allows only ASCII letters, digits,
  spaces, and `_ . : / = + - @`.
- **SQS** reserves `aws:` for tag values as well as keys, like IAM.
- **Elastic Load Balancing** reserves `aws:` for tag values as well as keys, like IAM.
- **API Gateway** (REST, HTTP, and WebSocket APIs) uses the shared character set and
  reserves `aws:` for tag values as well as keys.
- **Kinesis Data Streams** does not allow `:`; its developer guide gives a
  255-character value, its API 256, and the API is modeled, as for `aws_lb`.
- **Amazon Data Firehose** publishes patterns that add `%` to the shared set.

CloudFront and CloudWatch Logs publish the shared pattern, so their entries use the
shared constraints. KMS and Secrets Manager publish only the key and value lengths and
otherwise defer to the general AWS tag requirements, so their character set is Derived.
ECR publishes only the maximum key and value lengths and the 50-tag limit, so its
character set is Derived too. SNS, Managed Service for Apache Flink, and a Lambda
layer likewise publish only the lengths and the 50-tag limit, so they use the shared
constraints with a Derived character set.
`aws_iam_openid_connect_provider`, `aws_iam_policy`, `aws_iam_user`,
`aws_iam_instance_profile`, `aws_iam_saml_provider`, `aws_iam_server_certificate`, and
`aws_iam_virtual_mfa_device` use the IAM constraints;
`aws_api_gateway_stage` uses the API Gateway constraints; `aws_cloudwatch_metric_alarm`
uses the shared constraints. `aws_cognito_user_pool_client`, `aws_cognito_user_group`,
`aws_cognito_user_pool_domain`, `aws_api_gateway_authorizer`,
`aws_cloudfront_origin_access_control`, `aws_iam_group`, `aws_iam_role_policy`,
`aws_iam_user_policy`, `aws_iam_group_policy`, `aws_kms_alias`, and
`aws_sns_platform_application` cannot be tagged and declare no `tag_constraints`.

## Azure portability slice

The Azure portability slice added a second, equally small, evidence-backed
platform slice: `azure_resource_group`, `azure_virtual_network`, `azure_subnet`,
`azure_network_security_group`, `azure_linux_virtual_machine`, `azure_key_vault`,
`azure_postgresql_flexible_server`, `azure_log_analytics_workspace`, and
`azure_compute_gallery` (under `packages/catalog/src/azure/`). Every technical
constraint is sourced from official Microsoft Learn documentation
(`learn.microsoft.com`), cited in a provenance comment next to each definition, using
the same Explicit/Derived evidence-classification convention the AWS slice already
established (see [Definition provenance and modeling findings](#definition-provenance-and-modeling-findings)
above).

This slice was selected to validate Azure portability against a representative
Terraform-based Azure workload (a resource group, virtual network, and subnet with a
network security group, a Linux virtual machine, a Key Vault, a PostgreSQL Flexible
Server, a Log Analytics workspace, and a Compute Gallery), covering a management
resource with no location-dependent naming rule
(`azure_resource_group`), two resources whose uniqueness scope narrows below their
containing resource group (`azure_subnet`, scoped to its virtual network), two
resources with a global uniqueness scope despite being regionally placed
(`azure_key_vault`, `azure_postgresql_flexible_server` — the same "global uniqueness
scope, regional placement" distinction the Specification itself documents for
identity constraints), a Linux-only compute resource with a materially different
Windows host-name limit deliberately left unmodeled (`azure_linux_virtual_machine`,
mirroring `aws_s3_bucket`'s general-purpose-only scoping precedent), and a resource
whose naming grammar forbids the hyphen every other entry in this slice accepts
(`azure_compute_gallery`) — the single fact that justifies a dedicated,
underscore-separated Convention Pack rather than a character-substitution workaround
(see [`docs/architecture/convention-pack-catalog.md`](convention-pack-catalog.md)).

`azure_postgresql_flexible_server`'s ARM naming-rules citation applies a general
`Microsoft.DBforPostgreSQL/servers` rule to the `flexibleServers` resource type by
corroboration (the flexible-server quickstart's own globally-unique, lowercase-hyphenated
example name is consistent with it), not by an explicit `flexibleServers`-specific line
item in Microsoft's naming-rules table — recorded as **Derived**, not **Explicit**,
evidence in that definition's own provenance comment.

### Tag constraints (Azure)

Every Azure Resource Definition except `azure_subnet` declares the shared
`AZURE_TAG_CONSTRAINTS` ([`packages/catalog/src/azure/tag-constraints.ts`](../../packages/catalog/src/azure/tag-constraints.ts)):
at most 50 tags, a tag name of 1–512 characters, and a tag value of up to 256 characters,
from Microsoft's tag limitations. Each definition cites its row of Microsoft's tag support
table. A subnet is a child of its virtual network with no `tags` property and is absent from
that table, so it declares no `tag_constraints`; tag the virtual network instead.

Findings:

- **Forbidden characters (gap).** Azure forbids seven characters in a tag name (`<`, `>`,
  `%`, `&`, `\`, `?`, `/`) and none in a value: a deny-list. `ResourceNameCharacterSet` is an
  allow-list, and any allow-list narrow enough to exclude the seven would also reject names
  Azure accepts, so no `character_constraints` is declared and a key containing one of them
  is not reported (see
  [`resource-definition-catalog-conformance.md#reserved-pattern-gap`](resource-definition-catalog-conformance.md#reserved-pattern-gap)).
- **No reserved prefix.** Unlike AWS's `aws:`, Azure documents none, so no
  `forbidden_prefixes` is declared. Tag names are case-insensitive for operations, which no
  model field represents.
- **Limited exercise by the Azure packs.** The three Azure Convention Packs project nine
  short tags (see
  [`azure-workload-default.md#metadata-projection`](../../specification/convention-packs/azure-workload-default.md#metadata-projection)),
  which stay well below the key-length and tag-count limits. The integration tests therefore
  exercise those limits through a pack with custom `tag_projections`. Defining the Azure tag
  keys is a Convention Pack decision, not a Resource Definition one.
- **Storage accounts** have a 128-character tag-name limit; that resource type is not in the
  catalog, so the shared constant does not model it.

## Testing strategy

- **Package boundary** —
  [`test/runtime/dependency-direction.test.mjs`](../../packages/catalog/test/runtime/dependency-direction.test.mjs):
  dependency direction, no provider SDK dependency, no cross-package import.
- **Lookup** —
  [`test/runtime/catalog.test.mjs`](../../packages/catalog/test/runtime/catalog.test.mjs):
  known/unknown lookup, determinism, immutability (including deep immutability of
  nested `rendering_constraints`, `identity_constraints`, and `placement_constraints`),
  an exact expected `listResourceTypes()` list (not merely "already sorted", so a
  missing registration is caught), and that every catalog key matches its own
  definition's `resource_type`.
- **Conformance** —
  [`test/runtime/conformance.test.mjs`](../../packages/catalog/test/runtime/conformance.test.mjs):
  see [Catalog Conformance Validation](#catalog-conformance-validation) below.
- **Integration** —
  [`test/runtime/integration.test.mjs`](../../packages/catalog/test/runtime/integration.test.mjs):
  an end-to-end `resource_type -> catalog lookup -> ResourceDefinition -> evaluate() ->
  ConventionResult` flow, with the lookup performed explicitly before calling
  `evaluate()`, plus a case proving a real catalog definition's `max_length`/
  `length_unit` constrains `evaluate()`'s validation output. Structured rendering and
  placement constraints are exercised by core evaluator tests; statement-only catalog
  placement entries remain descriptive (see
  [`docs/architecture/convention-evaluation-executability.md`](convention-evaluation-executability.md)).

## Catalog Conformance Validation

Milestone 3.3.2 turns the catalog's mechanically verifiable publication invariants —
previously spread across several ad hoc test assertions — into one reusable internal
validator:
[`src/internal/validate-resource-definition.ts`](../../packages/catalog/src/internal/validate-resource-definition.ts).
It answers a narrower question than Convention Evaluation:

- **Resource evaluation** (owned by `@lksnext/iac-conventions-core`'s `evaluate()`)
  validates a resource *instance*/rendered name against a `ResourceDefinition`.
- **ResourceDefinition conformance** (owned by this package) validates that a *static
  catalog definition itself* is well formed according to Specification v1.2 and this
  catalog's own publication policy, before it is ever passed to `evaluate()`.

These are different concerns and are never mixed: `evaluate()` never calls this
validator, and this validator never inspects a resolved Resource Identity or generates
or validates a rendered name. It runs during catalog tests (see
[Testing strategy](#testing-strategy) above), as part of the normal `npm test`/
`npm run validate` pipeline that already gates this repository's CI — no separate
`catalog:validate` script was added, since no concrete workflow yet needs conformance
checked outside that pipeline (see
[`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) and
[`CONTRIBUTING.md#continuous-integration`](../../CONTRIBUTING.md#continuous-integration)).
It is not repeated on every `getResourceDefinition()` call: the catalog is trusted,
immutable, built-in package data, not untrusted runtime input.

`validateResourceDefinition`/`validateCatalogEntries` are internal-only — neither is
exported from [`src/index.ts`](../../packages/catalog/src/index.ts) — and return a
`ReadonlyArray<CatalogConformanceIssue>` (`{ resource_type, path, message }`) rather
than throwing, so a single malformed definition reports every problem at once, in
deterministic field-declaration order. There is no severity, code, or diagnostic
framework: every issue in this increment blocks publication/tests, so a taxonomy would
carry no decision either way. This provides defensive conformance checks for malformed
values that reach the static catalog validation boundary, including a possible future
generated/imported catalog pipeline — it is **not** a general-purpose runtime schema
validator for arbitrary unknown JSON (see [What is automated](#what-is-automated)
below for its exact, fixed invariant set).

### What is automated

- `resource_type`/`platform` are non-empty; `category`, when declared, is non-empty.
- `identity_constraints.uniqueness_scope` is declared, and non-empty, whenever `unique`
  is `true`.
- `min_length`, when declared, is a non-negative integer (Specification v1.2 states
  this explicitly) — `NaN`, `Infinity`, negative values, and fractions are all
  rejected. `max_length`, when declared, is a non-negative finite number — `NaN`,
  `Infinity`, `-Infinity`, and negative values are rejected, but a fraction is **not**
  rejected, since the Specification does not state, the same explicit way it does for
  `min_length`, that `max_length` itself must be an integer (a documented normative gap;
  see Milestone 3.3.3 in [`IMPLEMENTATION.md`](../../IMPLEMENTATION.md)). Either bound
  requires `length_unit`; a declared `length_unit` must be `code_points` or
  `utf8_bytes`; `min_length <= max_length` when both are declared and independently
  valid (an invalid bound never produces a misleading `min_length <= max_length`
  issue).
- `character_constraints`/`starts_with`/`ends_with` each declare a non-empty allowed
  set, use only recognized character classes, and every literal is exactly one Unicode
  code point.
- `forbidden_prefixes`/`forbidden_suffixes` entries are non-empty.
- Every `PlacementConstraint`'s `statement` is non-empty; a declared `rule` (and its
  optional `condition`) has a canonical Resource Identity attribute `subject` and a
  valid `equals`/`present`/`absent` operator/value shape.
- Catalog registration: a registered key equals its definition's own `resource_type`,
  and no two entries share a `resource_type`.

Duplicate `classes`/`literals` entries and duplicate `forbidden_prefixes`/
`forbidden_suffixes` entries are **not** rejected: Specification v1.2 states a
duplicate code point has no effect on a character set's allowed union, and defines no
prohibition on duplicate reserved patterns; validation follows the Specification's own
normative text rather than inventing stricter catalog policy for aesthetic cleanliness.
`aws_*` -> `platform: "aws"` is likewise not inferred from `resource_type` syntax: no
Specification document defines that as a normative rule, so it is not encoded as one.

### What remains human/provider-evidence review

The validator never judges provider truth — whether AWS documentation is still
current, whether a fact's provenance is authoritative, whether `uniqueness_scope` is
factually correct, or whether a provider constraint was omitted entirely. Those remain
review concerns recorded in
[`docs/architecture/resource-definition-catalog-conformance.md`](resource-definition-catalog-conformance.md),
which this validator does not replace.

## Future evolution

- **Milestone 3.3 — Catalog Validation & Model Conformance** — complete; see
  [`docs/architecture/resource-definition-catalog-conformance.md`](resource-definition-catalog-conformance.md)
  for the full conformance review and the remaining IAM path and ACM relationship gaps.
- **Additional providers** — an `azure/` or `kubernetes/` directory, created only once a
  concrete task needs one.
- **Tree-shakeable subpaths** — once the catalog grows large enough that a consumer
  might want, for example, "AWS definitions only", a subpath export (for example,
  `@lksnext/iac-conventions-catalog/aws`) could be added without breaking the existing
  root export. Not implemented yet, since the current four-entry catalog does not
  justify it.

See [`IMPLEMENTATION.md`](../../IMPLEMENTATION.md#milestones)
for the full milestone roadmap.

## IAM Identity Center

The catalog covers the four named IAM Identity Center administration resources and the
two named directory objects. The [release notes](../release-notes/v0.1.0-alpha.6.md)
list their canonical identifiers, API name fields and length limits.

The canonical `aws_sso_instance` represents an account instance created through
[CreateInstance](https://docs.aws.amazon.com/singlesignon/latest/APIReference/API_CreateInstance.html).
Terraform exposes this resource through the AWS Cloud Control provider as
[`awscc_sso_instance`](https://registry.terraform.io/providers/hashicorp/awscc/latest/docs/resources/sso_instance).
For customer-managed OAuth applications, permission sets and trusted token issuers, use the
`name` argument of the corresponding `aws_ssoadmin_*` resource. These resources and the
instance support tags under the [service limits](https://docs.aws.amazon.com/singlesignon/latest/userguide/tagging.html).

Identity Store group names map to `display_name` and user login names map to `user_name`.
Their APIs accept no tags. The evaluator checks their name lengths. The full Unicode
character sets and the exact reserved names `Administrator` and `AWSAdministrators`
are documented service constraints outside the current validation vocabulary.

Account and application assignments, group memberships, policy attachments, permissions
boundaries, inline policies, application scopes and grants, access control attributes
and Region configuration refer to existing objects or protocol values. They have no
independent resource name or user tags for these conventions to generate.

## CloudFront, API Gateway and Lambda

Additional types in the sixth alpha update are listed below. A Name tag carries the
convention name when AWS assigns the identifier. For named types, apply the projected
tags only when the resource supports tagging.

| Resource type | Name destination | Direct tags | Compact |
| --- | --- | --- | --- |
| `aws_api_gateway_api_key` | `name` | Yes | `apikey` |
| `aws_api_gateway_client_certificate` | Name tag | Yes | `clientcert` |
| `aws_api_gateway_domain_name` | DNS host label | Yes | `domainv1` |
| `aws_api_gateway_domain_name_access_association` | Name tag | Yes | `domainassoc` |
| `aws_api_gateway_model` | `name` | No | `model` |
| `aws_api_gateway_request_validator` | `name` | No | `validator` |
| `aws_api_gateway_usage_plan` | `name` | Yes | `plan` |
| `aws_api_gateway_vpc_link` | `name` | Yes | `vpclink` |
| `aws_apigatewayv2_authorizer` | `name` | No | `authv2` |
| `aws_apigatewayv2_domain_name` | DNS host label | Yes | `domainv2` |
| `aws_apigatewayv2_model` | `name` | No | `modelv2` |
| `aws_apigatewayv2_portal` | `portalContent.displayName` | Yes | `portal` |
| `aws_apigatewayv2_portal_product` | `displayName` | Yes | `product` |
| `aws_apigatewayv2_stage` | `stageName` | Yes | `stagev2` |
| `aws_apigatewayv2_vpc_link` | `name` | Yes | `linkv2` |
| `aws_cloudfront_anycast_ip_list` | `Name` | Yes | `anycast` |
| `aws_cloudfront_cache_policy` | `CachePolicyConfig.Name` | No | `cache` |
| `aws_cloudfront_connection_function` | `Name` | Yes | `connfn` |
| `aws_cloudfront_connection_group` | `Name` | Yes | `conngrp` |
| `aws_cloudfront_distribution_tenant` | `Name` | Yes | `tenant` |
| `aws_cloudfront_field_level_encryption_profile` | `FieldLevelEncryptionProfileConfig.Name` | No | `fleprofile` |
| `aws_cloudfront_function` | `Name` | Yes | `cffn` |
| `aws_cloudfront_key_group` | `KeyGroupConfig.Name` | No | `keygrp` |
| `aws_cloudfront_key_value_store` | `Name` | Yes | `kvs` |
| `aws_cloudfront_multitenant_distribution` | Name tag | Yes | `mtcf` |
| `aws_cloudfront_origin_request_policy` | `OriginRequestPolicyConfig.Name` | No | `originreq` |
| `aws_cloudfront_public_key` | `PublicKeyConfig.Name` | No | `pubkey` |
| `aws_cloudfront_realtime_log_config` | `Name` | No | `rtlog` |
| `aws_cloudfront_response_headers_policy` | `ResponseHeadersPolicyConfig.Name` | No | `headers` |
| `aws_cloudfront_trust_store` | `Name` | Yes | `trust` |
| `aws_cloudfront_vpc_origin` | `VpcOriginEndpointConfig.Name` | Yes | `origin` |
| `aws_lambda_alias` | `Name` | No | `alias` |
| `aws_lambda_capacity_provider` | `CapacityProviderName` | Yes | `capacity` |
| `aws_lambda_code_signing_config` | Name tag | Yes | `signing` |
| `aws_lambda_event_source_mapping` | Name tag | Yes | `esm` |
| `aws_lambda_layer` | `LayerName` | Yes | `fnlayer` |
| `aws_lambda_layer_version_permission` | `StatementId` | No | `layersid` |
| `aws_lambda_microvm_image` | `Name` | Yes | `vmimage` |
| `aws_lambda_network_connector` | `Name` | Yes | `netconn` |
| `aws_lambda_permission` | `StatementId` | No | `sid` |
| `aws_lambda_runtime` | `Name` | Yes | `runtime` |
| `aws_lambda_runtime_alias` | `Name` | No | `rtalias` |
| `aws_lambda_runtime_version` | `Name` | No | `rtver` |
| `aws_lambda_web_function` | `FunctionName` | Yes | `webfn` |
| `aws_lambda_web_function_endpoint` | `EndpointName` | No | `webep` |

For custom domains, the built-in packs generate a single lowercase DNS label. Append your
zone and configure its certificate before using the fully qualified name. Wildcards and
zone ownership are caller inputs. For Lambda function aliases, AWS also rejects all-digit
names; the current model checks length and alphabet only. For API Gateway v2 stages,
the definition covers user-named stages. Supply the literal `$default` separately.

The catalog names API keys independently of their secret values. For Lambda permissions
it names the policy statement ID. CloudFront policies refer to customer-managed policies.
Resource types are canonical catalog keys; support for provisioning each type depends on
the target IaC provider. For example, Lambda runtime resources are described by CloudFormation.

API routes, path parts, mappings, deployment versions, portal page titles, policy
documents and function revisions use caller-supplied protocol or content values or
service-assigned identifiers. They have no independent infrastructure name or direct
tags to project. Legacy RTMP streaming distributions are discontinued.

## DynamoDB, RDS and Aurora

| Catalog resource type | Name destination | Direct tags | Compact |
| --- | --- | --- | --- |
| `aws_dax_cluster` | `ClusterName` | Yes | `dax` |
| `aws_dax_parameter_group` | `ParameterGroupName` | No | `daxparam` |
| `aws_dax_subnet_group` | `SubnetGroupName` | No | `daxsubnet` |
| `aws_db_cluster_snapshot` | `DBClusterSnapshotIdentifier` | Yes | `clustersnap` |
| `aws_db_event_subscription` | `SubscriptionName` | Yes | `dbevent` |
| `aws_db_instance` | `DBInstanceIdentifier` | Yes | `dbi` |
| `aws_db_instance_automated_backup` | Name tag | Yes | `autobackup` |
| `aws_db_option_group` | `OptionGroupName` | Yes | `dboption` |
| `aws_db_parameter_group` | `DBParameterGroupName` | Yes | `dbparam` |
| `aws_db_proxy` | `DBProxyName` | Yes | `dbproxy` |
| `aws_db_proxy_default_target_group` | Name tag | Yes | `proxytarget` |
| `aws_db_proxy_endpoint` | `DBProxyEndpointName` | Yes | `proxyep` |
| `aws_db_security_group` | `DBSecurityGroupName` | Yes | `dbsecurity` |
| `aws_db_snapshot` | `DBSnapshotIdentifier` | Yes | `snap` |
| `aws_db_snapshot_copy` | `TargetDBSnapshotIdentifier` | Yes | `snapcopy` |
| `aws_db_snapshot_tenant_database` | Name tag | Yes | `tenantsnap` |
| `aws_db_subnet_group` | `DBSubnetGroupName` | Yes | `dbsubnet` |
| `aws_dsql_cluster` | Name tag | Yes | `dsql` |
| `aws_dsql_stream` | Name tag | Yes | `dsqlstream` |
| `aws_dynamodb_backup` | `BackupName` | No | `ddbbackup` |
| `aws_dynamodb_global_secondary_index` | `IndexName` | No | `gsi` |
| `aws_dynamodb_global_table` | `GlobalTableName` | No | `globalddb` |
| `aws_dynamodb_local_secondary_index` | `IndexName` | No | `lsi` |
| `aws_dynamodb_table_replica` | Name tag | Yes | `replica` |
| `aws_rds_blue_green_deployment` | `BlueGreenDeploymentName` | Yes | `bluegreen` |
| `aws_rds_branch` | `BranchName` | Yes | `dbbranch` |
| `aws_rds_capacity_reservation` | `DBCapacityReservationName` | Yes | `dbcapacity` |
| `aws_rds_cluster` | `DBClusterIdentifier` | Yes | `aurora` |
| `aws_rds_cluster_automated_backup` | Name tag | Yes | `clusterbackup` |
| `aws_rds_cluster_endpoint` | `DBClusterEndpointIdentifier` | Yes | `clusterep` |
| `aws_rds_cluster_group` | `DBClusterGroupIdentifier` | Yes | `dbgroup` |
| `aws_rds_cluster_group_automated_backup` | Name tag | Yes | `groupbackup` |
| `aws_rds_cluster_group_snapshot` | `DBClusterGroupSnapshotIdentifier` | Yes | `groupsnap` |
| `aws_rds_cluster_instance` | `DBInstanceIdentifier` | Yes | `auroradb` |
| `aws_rds_cluster_parameter_group` | `DBClusterParameterGroupName` | Yes | `clusterparam` |
| `aws_rds_cluster_snapshot_copy` | `TargetDBClusterSnapshotIdentifier` | Yes | `clustersnapcopy` |
| `aws_rds_custom_db_engine_version` | `EngineVersion` | Yes | `cev` |
| `aws_rds_data_group` | `DataGroupName` | Yes | `datagroup` |
| `aws_rds_data_group_endpoint` | `DataGroupEndpointName` | No | `dataep` |
| `aws_rds_export_task` | `ExportTaskIdentifier` | No | `dbexport` |
| `aws_rds_global_cluster` | `GlobalClusterIdentifier` | Yes | `globaldb` |
| `aws_rds_integration` | `IntegrationName` | Yes | `dbintegration` |
| `aws_rds_multi_az_cluster` | `DBClusterIdentifier` | Yes | `multiaz` |
| `aws_rds_reserved_instance` | `ReservedDBInstanceId` | Yes | `reserveddb` |
| `aws_rds_shard_group` | `DBShardGroupIdentifier` | Yes | `shard` |
| `aws_rds_tenant_database` | `TenantDBName` | Yes | `pdb` |

Use one DynamoDB global table name for all replica Regions. Apply table tags separately
in each Region. Secondary indexes inherit table tags. The backup entry describes native
on-demand DynamoDB backups. A DAX cluster projects its short service and environment.
DynamoDB items, streams, export jobs and replication settings have no independently
configurable infrastructure name or direct tags.

Use `aws_rds_cluster` for Aurora (63 characters) and `aws_rds_multi_az_cluster` for an
RDS Multi-AZ DB cluster (52 characters). Both supply the same API field.
Read replicas use the DB instance definition. A snapshot copy names the destination.
RDS assigns identifiers to automated backups. Use the Name tag on the backup itself.
Oracle tenant databases in snapshots initially carry the tenant’s tags. To label a specific
snapshot tenant database or a cluster group automated backup, apply the Name tag to its ARN.
The default proxy target group also uses a Name tag. Aurora DSQL assigns cluster and
stream identifiers and accepts a separate tag set on each. An Aurora data group endpoint
name is an optional field on its parent data group.

RDS and DAX reject consecutive hyphens in standard database identifiers. The current
model validates their alphabet and endpoints. AWS also checks engine-specific reserved
words, reserved group names such as `default`, and the numeric engine-version prefix for
custom engine versions. Use the complete custom version string as the service, for
example `19.sales_1`, or a short service such as `sales` for an Oracle tenant database.

See the [DynamoDB naming rules](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.NamingRulesDataTypes.html),
[RDS cluster API](https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateDBCluster.html),
[RDS tag rules](https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_Tag.html)
and [Aurora DSQL tagging guide](https://docs.aws.amazon.com/aurora-dsql/latest/userguide/CHAP_tagging.html).

## Amazon EC2, Amazon VPC and AMIs

The catalog covers the 105 EC2, VPC, EBS, and AMI resource types that Terraform or
CloudFormation can create and that accept a name or tags. Select the catalog key in a
naming request. The EC2 resource type below identifies the object in the AWS API; the
[`TagSpecification`](https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_TagSpecification.html)
enumeration lists every taggable type. For entries marked `Name tag`, the resource
accepts no name (`accepts_name: false`) and the workload packs project the generated
name as the `Name` tag on the EC2-assigned ID. Several provisioning operations create
the same kind of object: registering an AMI, copying one and creating one from an
instance all produce an `image`, and the `*_accepter` entries tag a Transit Gateway
attachment or VPC peering connection from the accepting account. When tagging an AMI's
EBS snapshots, evaluate the snapshot definition separately.

| Catalog key | EC2 resource type | Name destination | Compact |
| --- | --- | --- | --- |
| `aws_ami` | `image` | `Name` | `ami` |
| `aws_ami_copy` | `image` | `Name` | `amicopy` |
| `aws_ami_from_instance` | `image` | `Name` | `amiinst` |
| `aws_customer_gateway` | `customer-gateway` | `DeviceName` | `cgw` |
| `aws_default_network_acl` | `network-acl` | Name tag | `defaultacl` |
| `aws_default_route_table` | `route-table` | Name tag | `defaultrtb` |
| `aws_default_security_group` | `security-group` | Name tag | `defaultsg` |
| `aws_default_subnet` | `subnet` | Name tag | `defaultsubnet` |
| `aws_default_vpc` | `vpc` | Name tag | `defaultvpc` |
| `aws_default_vpc_dhcp_options` | `dhcp-options` | Name tag | `defaultdhcp` |
| `aws_ebs_snapshot` | `snapshot` | Name tag | `ebssnap` |
| `aws_ebs_snapshot_copy` | `snapshot` | Name tag | `ebssnapcopy` |
| `aws_ebs_snapshot_import` | `snapshot` | Name tag | `ebssnapimport` |
| `aws_ebs_volume` | `volume` | Name tag | `ebs` |
| `aws_ebs_volume_copy` | `volume` | Name tag | `ebscopy` |
| `aws_ec2_application_status_check` | `application-status-check` | Name tag | `appcheck` |
| `aws_ec2_capacity_block_reservation` | `capacity-block` | Name tag | `capblock` |
| `aws_ec2_capacity_manager_data_export` | `capacity-manager-data-export` | Name tag | `capexport` |
| `aws_ec2_capacity_reservation` | `capacity-reservation` | Name tag | `capres` |
| `aws_ec2_capacity_reservation_fleet` | `capacity-reservation-fleet` | Name tag | `capfleet` |
| `aws_ec2_carrier_gateway` | `carrier-gateway` | Name tag | `cagw` |
| `aws_ec2_client_vpn_endpoint` | `client-vpn-endpoint` | Name tag | `cvpn` |
| `aws_ec2_fleet` | `fleet` | Name tag | `fleet` |
| `aws_ec2_fpga_image` | `fpga-image` | `Name` | `afi` |
| `aws_ec2_host` | `dedicated-host` | Name tag | `host` |
| `aws_ec2_instance_connect_endpoint` | `instance-connect-endpoint` | Name tag | `eice` |
| `aws_ec2_instance_event_window` | `instance-event-window` | `Name` | `eventwindow` |
| `aws_ec2_local_gateway_route_table` | `local-gateway-route-table` | Name tag | `lgwrtb` |
| `aws_ec2_local_gateway_route_table_virtual_interface_group_association` | `local-gateway-route-table-virtual-interface-group-association` | Name tag | `lgwvifgrpassoc` |
| `aws_ec2_local_gateway_route_table_vpc_association` | `local-gateway-route-table-vpc-association` | Name tag | `lgwvpcassoc` |
| `aws_ec2_local_gateway_virtual_interface` | `local-gateway-virtual-interface` | Name tag | `lgwvif` |
| `aws_ec2_local_gateway_virtual_interface_group` | `local-gateway-virtual-interface-group` | Name tag | `lgwvifgrp` |
| `aws_ec2_managed_prefix_list` | `prefix-list` | `PrefixListName` | `pl` |
| `aws_ec2_network_insights_access_scope` | `network-insights-access-scope` | Name tag | `niscope` |
| `aws_ec2_network_insights_access_scope_analysis` | `network-insights-access-scope-analysis` | Name tag | `niscopeanalysis` |
| `aws_ec2_network_insights_analysis` | `network-insights-analysis` | Name tag | `nianalysis` |
| `aws_ec2_network_insights_path` | `network-insights-path` | Name tag | `nipath` |
| `aws_ec2_networking_flex_cost_allocation_policy` | `fca-policy` | Name tag | `fcapolicy` |
| `aws_ec2_public_ipv4_pool` | `ipv4pool-ec2` | Name tag | `ipv4pool` |
| `aws_ec2_secondary_network` | `secondary-network` | Name tag | `secnet` |
| `aws_ec2_secondary_subnet` | `secondary-subnet` | Name tag | `secsubnet` |
| `aws_ec2_subnet_cidr_reservation` | `subnet-cidr-reservation` | Name tag | `cidrres` |
| `aws_ec2_traffic_mirror_filter` | `traffic-mirror-filter` | Name tag | `tmfilter` |
| `aws_ec2_traffic_mirror_filter_rule` | `traffic-mirror-filter-rule` | Name tag | `tmrule` |
| `aws_ec2_traffic_mirror_session` | `traffic-mirror-session` | Name tag | `tmsession` |
| `aws_ec2_traffic_mirror_target` | `traffic-mirror-target` | Name tag | `tmtarget` |
| `aws_ec2_transit_gateway` | `transit-gateway` | Name tag | `tgw` |
| `aws_ec2_transit_gateway_attachment` | `transit-gateway-attachment` | Name tag | `tgwattach` |
| `aws_ec2_transit_gateway_connect` | `transit-gateway-attachment` | Name tag | `tgwconnect` |
| `aws_ec2_transit_gateway_connect_peer` | `transit-gateway-connect-peer` | Name tag | `tgwpeer` |
| `aws_ec2_transit_gateway_metering_policy` | `transit-gateway-metering-policy` | Name tag | `tgwmetering` |
| `aws_ec2_transit_gateway_multicast_domain` | `transit-gateway-multicast-domain` | Name tag | `tgwmcast` |
| `aws_ec2_transit_gateway_network_function_attachment` | `transit-gateway-attachment` | Name tag | `tgwnfa` |
| `aws_ec2_transit_gateway_peering_attachment` | `transit-gateway-attachment` | Name tag | `tgwpeering` |
| `aws_ec2_transit_gateway_peering_attachment_accepter` | `transit-gateway-attachment` | Name tag | `tgwpeeringaccept` |
| `aws_ec2_transit_gateway_policy_table` | `transit-gateway-policy-table` | Name tag | `tgwpolicy` |
| `aws_ec2_transit_gateway_route_table` | `transit-gateway-route-table` | Name tag | `tgwrtb` |
| `aws_ec2_transit_gateway_vpc_attachment` | `transit-gateway-attachment` | Name tag | `tgwvpc` |
| `aws_ec2_transit_gateway_vpc_attachment_accepter` | `transit-gateway-attachment` | Name tag | `tgwvpcaccept` |
| `aws_egress_only_internet_gateway` | `egress-only-internet-gateway` | Name tag | `eigw` |
| `aws_eip` | `elastic-ip` | Name tag | `eip` |
| `aws_flow_log` | `vpc-flow-log` | Name tag | `flowlog` |
| `aws_instance` | `instance` | Name tag | `ec2` |
| `aws_internet_gateway` | `internet-gateway` | Name tag | `igw` |
| `aws_key_pair` | `key-pair` | `KeyName` | `keypair` |
| `aws_launch_template` | `launch-template` | `LaunchTemplateName` | `lt` |
| `aws_nat_gateway` | `natgateway` | Name tag | `nat` |
| `aws_network_acl` | `network-acl` | Name tag | `nacl` |
| `aws_network_interface` | `network-interface` | Name tag | `eni` |
| `aws_placement_group` | `placement-group` | `GroupName` | `pg` |
| `aws_route_table` | `route-table` | Name tag | `rtb` |
| `aws_security_group` | `security-group` | `GroupName` | `sg` |
| `aws_spot_fleet_request` | `spot-fleet-request` | Name tag | `spotfleet` |
| `aws_spot_instance_request` | `spot-instances-request` | Name tag | `spot` |
| `aws_subnet` | `subnet` | Name tag | `subnet` |
| `aws_verifiedaccess_endpoint` | `verified-access-endpoint` | Name tag | `vaendpoint` |
| `aws_verifiedaccess_group` | `verified-access-group` | Name tag | `vagroup` |
| `aws_verifiedaccess_instance` | `verified-access-instance` | Name tag | `vainstance` |
| `aws_verifiedaccess_trust_provider` | `verified-access-trust-provider` | Name tag | `vatrust` |
| `aws_vpc` | `vpc` | Name tag | `vpc` |
| `aws_vpc_block_public_access_exclusion` | `vpc-block-public-access-exclusion` | Name tag | `vpcbpa` |
| `aws_vpc_dhcp_options` | `dhcp-options` | Name tag | `dhcp` |
| `aws_vpc_encryption_control` | `vpc-encryption-control` | Name tag | `vpcenc` |
| `aws_vpc_endpoint` | `vpc-endpoint` | Name tag | `vpce` |
| `aws_vpc_endpoint_service` | `vpc-endpoint-service` | Name tag | `vpces` |
| `aws_vpc_ipam` | `ipam` | Name tag | `ipam` |
| `aws_vpc_ipam_external_resource_verification_token` | `ipam-external-resource-verification-token` | Name tag | `ipamtoken` |
| `aws_vpc_ipam_internet_registry_association` | `ipam-internet-registry-association` | Name tag | `ipamirr` |
| `aws_vpc_ipam_pool` | `ipam-pool` | Name tag | `ipampool` |
| `aws_vpc_ipam_pool_cidr_allocation` | `ipam-pool-allocation` | Name tag | `ipamalloc` |
| `aws_vpc_ipam_prefix_list_resolver` | `ipam-prefix-list-resolver` | Name tag | `ipamplr` |
| `aws_vpc_ipam_prefix_list_resolver_target` | `ipam-prefix-list-resolver-target` | Name tag | `ipamplrtarget` |
| `aws_vpc_ipam_resource_discovery` | `ipam-resource-discovery` | Name tag | `ipamrd` |
| `aws_vpc_ipam_resource_discovery_association` | `ipam-resource-discovery-association` | Name tag | `ipamrdassoc` |
| `aws_vpc_ipam_scope` | `ipam-scope` | Name tag | `ipamscope` |
| `aws_vpc_peering_connection` | `vpc-peering-connection` | Name tag | `pcx` |
| `aws_vpc_peering_connection_accepter` | `vpc-peering-connection` | Name tag | `pcxaccept` |
| `aws_vpc_route_server` | `route-server` | Name tag | `routeserver` |
| `aws_vpc_route_server_endpoint` | `route-server-endpoint` | Name tag | `rsendpoint` |
| `aws_vpc_route_server_peer` | `route-server-peer` | Name tag | `rspeer` |
| `aws_vpc_security_group_egress_rule` | `security-group-rule` | Name tag | `sgegress` |
| `aws_vpc_security_group_ingress_rule` | `security-group-rule` | Name tag | `sgingress` |
| `aws_vpn_concentrator` | `vpn-concentrator` | Name tag | `vpnconc` |
| `aws_vpn_connection` | `vpn-connection` | Name tag | `vpn` |
| `aws_vpn_gateway` | `vpn-gateway` | Name tag | `vgw` |

AMI, key pair, and placement group names must be unique in the account and Region;
security group names must be unique in the VPC. Key pair and placement group names
accept any ASCII character, and the `aws_ec2_fpga_image` and
`aws_ec2_instance_event_window` names have no documented limit, so those two
definitions declare no `rendering_constraints`. EC2 accepts any character in tag keys
and values, so the EC2 tag constraints declare lengths, the 50-tag count, and the
reserved `aws:` prefix only; every type except AMIs also rejects the `ec2:SharedTag/`
key prefix, which EC2 supports only for images. Instance tags exposed through instance
metadata have narrower key rules that the model does not express.

## Amazon ECS, Amazon EKS, Amazon SQS and Amazon SNS

The catalog covers the 14 ECS and EKS resource types that Terraform can create and that
accept a name or tags, and completes SQS and SNS with FIFO queues and topics and the SNS
platform application. For entries marked `Name tag`, the resource accepts no name
(`accepts_name: false`) and the workload packs project the generated name as the `Name`
tag on the service-assigned ID. `aws_sqs_queue_fifo` and `aws_sns_topic_fifo` are
catalog resource types rather than Terraform ones: Terraform creates a FIFO queue or
topic with the standard resource and `fifo_queue` or `fifo_topic` set, but AWS requires
the name to end with `.fifo`, which the standard definitions reject (see
[FIFO queue and topic naming override](../../specification/convention-packs/aws-workload-default.md#fifo-queue-and-topic-naming-override)).

| Catalog key | Name destination | Constraint | Compact |
| --- | --- | --- | --- |
| `aws_ecs_capacity_provider` | `name` | Up to 255 letters, digits, `_ -`; must not start with `aws`, `ecs`, or `fargate`; unique per account and Region | `ecscp` |
| `aws_ecs_cluster` | `clusterName` | Up to 255 letters, digits, `_ -`; unique per account and Region | `ecs` |
| `aws_ecs_express_gateway_service` | `serviceName` | Up to 255 letters, digits, `_ -`; unique per cluster | `ecsexpress` |
| `aws_ecs_service` | `serviceName` | Up to 255 letters, digits, `_ -`; unique per cluster | `ecssvc` |
| `aws_ecs_task_definition` | `family` | Up to 255 letters, digits, `_ -`; unique per account and Region | `task` |
| `aws_ecs_task_set` | Name tag | — | `taskset` |
| `aws_eks_access_entry` | Name tag | — | `eksaccess` |
| `aws_eks_addon` | Name tag | `addonName` is an EKS catalog value, not a generated name | `addon` |
| `aws_eks_capability` | `capabilityName` | Letters, digits, `_ -`; no documented limit; unique per cluster | `ekscap` |
| `aws_eks_cluster` | `name` | 1–100 letters, digits, `_ -`, starting with a letter or digit; unique per account and Region | `eks` |
| `aws_eks_fargate_profile` | `fargateProfileName` | No documented limit; unique per cluster | `fargate` |
| `aws_eks_identity_provider_config` | `identityProviderConfigName` | No documented limit; unique per cluster | `eksidp` |
| `aws_eks_node_group` | `nodegroupName` | Up to 63 letters, digits, `_ -`, starting with a letter or digit; unique per cluster | `nodegroup` |
| `aws_eks_pod_identity_association` | Name tag | — | `podidentity` |
| `aws_sns_platform_application` | `Name` | 1–256 letters, digits, `_ - .`; untaggable | `snsapp` |
| `aws_sns_topic_fifo` | `Name` | 1–256 letters, digits, `_ -`, ending with `.fifo`; unique per account and Region | `sns` + `.fifo` |
| `aws_sqs_queue_fifo` | `QueueName` | Up to 80 letters, digits, `_ -`, ending with `.fifo`; unique per account and Region | `sqs` + `.fifo` |

The five named ECS types share one documented alphabet and limit. The capacity provider
prefixes are compared case-sensitively against the lowercase names the workload packs
generate, so a system such as `ecs-platform` produces a name the definition reports as
`forbidden-prefix` rather than silently renaming it. The EKS node group limit comes from
the EKS user guide, since the API reference documents none; the Fargate profile and
identity provider configuration names have no documented alphabet or limit, so those
two definitions declare no `rendering_constraints`. The FIFO definitions allow a period
anywhere, because no constraint represents a required suffix: a FIFO name without
`.fifo` is still reported valid, and the `.fifo` suffix counts toward the 80 and 256
character limits. ECS and EKS reserve the `aws:` prefix for tag keys and values, so
both use the IAM tag constraints; ECS publishes the shared tag pattern, EKS none, so
the EKS character set is Derived.

Deliberately not added: `aws_ecs_cluster_capacity_providers`,
`aws_ecs_account_setting_default`, `aws_ecs_tag`, `aws_eks_access_policy_association`,
`aws_sqs_queue_policy`, `aws_sqs_queue_redrive_policy`,
`aws_sqs_queue_redrive_allow_policy`, `aws_sns_topic_subscription`,
`aws_sns_topic_policy`, `aws_sns_topic_data_protection_policy`, and
`aws_sns_sms_preferences`, which are associations, policies, or account settings with
no name or tags of their own.

See the [ECS API reference](https://docs.aws.amazon.com/AmazonECS/latest/APIReference/API_CreateService.html),
[EKS API reference](https://docs.aws.amazon.com/eks/latest/APIReference/API_CreateCluster.html),
[EKS managed node group guide](https://docs.aws.amazon.com/eks/latest/userguide/create-managed-node-group.html),
[SQS FIFO queue guide](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/creating-sqs-fifo-queues.html),
and [SNS `CreatePlatformApplication`](https://docs.aws.amazon.com/sns/latest/api/API_CreatePlatformApplication.html).

Outside this coverage, by design:

- **Taggable only through the EC2 API** — resource types in the `TagSpecification`
  enumeration that neither Terraform nor CloudFormation creates, such as import and
  export tasks, reports, quotes, `metric-category`, `reserved-instances`,
  `host-reservation`, `local-gateway`, `coip-pool`, `ipv6pool-ec2`, `outpost-lag`,
  `service-link-virtual-interface`, the `secondary-interface` and
  `secondary-network-acl` types, `vpc-endpoint-connection`, `ipam-policy`,
  `transit-gateway-route-table-announcement`, `verified-access-policy`,
  `verified-access-endpoint-target`, and the `virtual-edge-network-*` types.
- **Untaggable in Terraform and CloudFormation** — the legacy `aws_security_group_rule`
  and `aws_vpc_endpoint_service_allowed_principal` resources; use
  `aws_vpc_security_group_ingress_rule` and `aws_vpc_security_group_egress_rule` for
  tagged rules.
- **Not resources of their own** — routes, network ACL entries, route table and
  gateway associations, AMI launch permissions, CIDR block associations, and volume
  attachments. Use the owning resource for its name and tags.
- **Other services** — Auto Scaling (`aws_launch_configuration`, `aws_autoscaling_group`),
  EC2 Image Builder, and VPC Lattice are separate AWS services.

`aws_default_security_group` keeps the `default` group name AWS assigns; only its `Name`
tag is generated. The retired Elastic Graphics accelerator (`elastic-gpu`) and the
AWS-maintained device-type catalogs are not modeled.

Sources: the [EC2 `TagSpecification` reference](https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_TagSpecification.html),
the [EC2 tagging guide](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/Using_Tags.html),
and the `Create*` operations cited in `packages/catalog/src/aws/ami.ts`, `ec2.ts`, and
`vpc.ts`.
