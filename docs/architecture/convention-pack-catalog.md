# Convention Pack Catalog

## Purpose

The Convention Pack Catalog answers a single question: given a `ConventionPackId`,
which executable `ConventionPack` does it identify? It is static organizational policy
data — naming component order, separator, casing, abbreviations, required attributes,
identity defaults, and override policy — not a resolution or evaluation step. It exists
alongside the [Resource Definition Catalog](resource-definition-catalog.md) so that
callers such as the CLI, adapters, and future integrations can obtain a `ConventionPack`
before invoking [`@lksnext/iac-conventions-core`](../../packages/core/README.md)'s
`evaluate()`, instead of constructing one by hand at every call site.

## Relationship with Specification artifacts

[`specification/convention-pack.md`](../../specification/convention-pack.md) defines
the abstract Convention Pack *concept*; concrete Convention Packs are Specification
Artifacts under
[`specification/convention-packs/`](../../specification/convention-packs/), expressed
as Markdown policy documents, not executable data (see
[`specification/convention-packs/README.md`](../../specification/convention-packs/README.md)).
`aws-workload-default` was the first such artifact; the Azure portability slice
added three more — `azure-workload-default`, `azure-workload-compact`, and
`azure-workload-underscore` (see [Azure portability slice](#azure-portability-slice)
below); `aws-ssm-parameter-path` and `aws-workload-compact` followed (see
[AWS path pack](#aws-path-pack) and [AWS compact pack](#aws-compact-pack) below).

The catalog implements each artifact it carries; it does not extend, reinterpret, or
duplicate the policy those artifacts define. Every catalog entry is a `ConventionPack`
value exactly as defined by `@lksnext/iac-conventions-core` — no catalog-specific
subtype, and no field the Specification does not already describe. Where an artifact
states a field only in prose (not a concrete YAML/JSON value), the executable value
maps it faithfully rather than inventing policy the artifact does not state; where an
artifact provides no value at all for a `ConventionPack` field (for example,
`aws-workload-default.md` defines no concrete Governance Profile), that
field is omitted from the executable pack rather than given a fabricated default.

## Package ownership

The Convention Pack Catalog lives in the same package as the Resource Definition
Catalog, `packages/catalog/` (`@lksnext/iac-conventions-catalog`), as a second,
separate artifact family — not a generic registry shared with `ResourceDefinition`.
`ConventionPack` and `ResourceDefinition` are distinct Specification concepts, keyed by
different identifier types (`ConventionPackId` versus `ResourceType`); combining them
into one `CatalogEntry<T>`/`ArtifactRegistry<T>` abstraction would obscure that
distinction for no current benefit.

## Dependency direction

Unchanged from the Resource Definition Catalog (see
[`resource-definition-catalog.md#dependency-direction`](resource-definition-catalog.md#dependency-direction)):
`catalog` depends on `core`; `core` never depends on `catalog`; no catalog source file
imports from anything other than `core` or the catalog's own relative modules.
`test/runtime/dependency-direction.test.mjs` enforces this for both artifact families,
since it scans catalog source generically, not per-family.

## Static immutable model

```text
packages/catalog/src/
    convention-packs/
        aws-workload-default.ts
    internal/
        canonical-attributes.ts
        deep-freeze.ts
        validate-convention-pack.ts
    index.ts
```

`AWS_WORKLOAD_DEFAULT` is deep-frozen at its own definition site
(`src/convention-packs/aws-workload-default.ts`), the same `deepFreeze` helper used by
`ResourceDefinition` entries (`src/internal/deep-freeze.ts` — reused as-is; no second
freeze implementation was added). `src/index.ts` builds a second, separate
`Readonly<Record<ConventionPackId, ConventionPack>>` map, deep-frozen again at the map
level, alongside (not merged with) the existing `resourceDefinitions` map.

`src/internal/canonical-attributes.ts` holds the closed, 12-item canonical Resource
Identity attribute vocabulary as a runtime `Set` (Specification v1.1), shared by both
`validate-resource-definition.ts` and `validate-convention-pack.ts` — declared once
rather than duplicated per validator, since `CanonicalResourceIdentityAttribute`
(`core`) is a compile-time-only literal union with no runtime array of its members.

## Public API

```ts
function getConventionPack(conventionPackId: ConventionPackId): ConventionPack | undefined;
function listConventionPackIds(): ReadonlyArray<ConventionPackId>;
```

- **`getConventionPack`** returns `undefined` for an unknown id rather than throwing,
  consistent with `getResourceDefinition`: an unknown id is an expected, recoverable
  outcome for a caller, not an exceptional one.
- **`listConventionPackIds`** returns every known `ConventionPackId` in lexical order,
  consistent with `listResourceTypes`.

Only `ConventionPack` and `ConventionPackId`, both already public `core` contracts, are
used — there is no `CatalogConventionPack` subtype and no class.

## Conformance

`src/internal/validate-convention-pack.ts` mirrors
`validate-resource-definition.ts`'s pattern: an internal, unexported
`validateConventionPack(pack)` returns every violation (never only the first) as a
`ReadonlyArray<{ convention_pack_id, path, message }>`, and
`validateCatalogConventionPackEntries(entries)` additionally checks registration
identity (a catalog key equals its pack's own `id`; no duplicate `id`).

What is checked: a `naming_component_order` reference is in the closed canonical
vocabulary, or is `runtime.provider_scope_id` (Specification v1.8), and is referenced
at most once; `casing`, when declared, is `preserve`,
`lower`, or `upper`; an `abbreviations` outer key is in the closed canonical
vocabulary and every mapped abbreviation is a non-empty string; a
`context_authority_rules` value is a recognized Evaluation Context source;
`required_attributes` and `override_policy`'s attribute lists contain only non-empty
strings; and no attribute is listed as both `overridable` and `protected`.
Specification v1.7 naming overrides are also checked: each entry is an object keyed
by a non-empty resource type; only the declared override fields are allowed,
including the Specification v1.8 `suffix` and `abbreviations`; component orders
contain valid, non-duplicate references; separator, prefix, and suffix are strings;
an override's `abbreviations` follows the pack-level rule; replacement maps have
one-code-point keys and string values; and additional requirements are non-empty,
resolvable Resource Identity or Governance Context attribute references, or
`runtime.provider_scope_id`.

What is deliberately **not** checked against the closed canonical vocabulary:
`required_attributes`, `override_policy.overridable_attributes`, and
`override_policy.protected_attributes`. Per
[`specification/convention-pack.md`](../../specification/convention-pack.md), these
lists may reference Governance Context attributes in addition to canonical Resource
Identity attributes, and `core` defines no closed, enumerable vocabulary for Governance
Context attributes; restricting these fields to the 12-item Resource Identity
vocabulary would reject Specification-valid packs.

This validator never inspects a resolved Resource Identity or generates or validates a
rendered name — that remains `evaluate()`'s responsibility, unaffected by this
validator's existence. `evaluate()` continues to defend against a malformed
`ConventionPack` on its own (for example, a duplicate `naming_component_order`
reference), regardless of whether that pack came from this catalog.

## Provenance

Provenance is recorded only as a source comment on each executable pack (pointing to
`specification/convention-packs/<artifact>.md`), never as a runtime `ConventionPack`
field — the Specification defines no provenance field, consistent with
`ResourceDefinition` provenance comments under `src/aws/`.

## Specification/runtime fidelity

`test/runtime/convention-pack-catalog.test.mjs` pins every field of
`AWS_WORKLOAD_DEFAULT` against the literal values stated in
`specification/convention-packs/aws-workload-default.md` (its `id`, naming projection
YAML example, required attributes, and override policy), without parsing the Markdown
file itself. `test/runtime/integration.test.mjs` additionally exercises the artifact's
own worked naming example end-to-end through `evaluate()`. The same fidelity and
integration tests exist for the three Azure packs added by the Azure portability
slice.

## Azure portability slice

The Azure portability slice added three executable Convention Packs (under
`packages/catalog/src/convention-packs/`), implementing three new Specification
Artifacts under `specification/convention-packs/`:

- **`azure-workload-default`** — the general-purpose, hyphen-separated Convention
  Pack for Azure workload subscriptions. Its `naming_component_order` leads with the
  abbreviated `functional.resource_type`, unlike `aws-workload-default`, which places
  it near the end — a deliberate difference following Microsoft's own Cloud Adoption
  Framework convention of prefixing a resource-type code (for example, `rg-`, `vnet-`),
  not an inconsistency with the AWS pack.
- **`azure-workload-compact`** — a shorter-name variant of `azure-workload-default`,
  its only current consumer being `azure_key_vault` (`max_length: 24`, too tight for
  the default pack's full naming component set). It drops `functional.service` and
  `deployment.location` from `naming_component_order` rather than truncating a
  generated name, which Specification v1.2 forbids.
- **`azure-workload-underscore`** — an underscore-separated variant of
  `azure-workload-default`, its only current consumer being `azure_compute_gallery`
  (whose naming grammar forbids hyphens entirely). Only `separator` differs from
  `azure-workload-default`.

Each pack is deliberately scoped to the Resource Types that actually need it, rather
than a single pack attempting to cover every Azure Resource Type in this catalog slice
— see [`docs/architecture/resource-definition-catalog.md#azure-portability-slice`](resource-definition-catalog.md#azure-portability-slice)
for the corresponding Resource Definition slice these packs name.

The three packs share one tag projection, `AZURE_TAG_PROJECTIONS`
([`packages/catalog/src/convention-packs/azure-tag-projections.ts`](../../packages/catalog/src/convention-packs/azure-tag-projections.ts)),
reproduced from `azure-workload-default`'s "Metadata projection" section, which the
other two artifacts declare identical to. Its keys are lowercase, as Microsoft's Cloud
Adoption Framework recommends for tag names: `app`, `env`, `region`, `service`,
`component`, `businessunit`, `owner`, `managedby`, and `costcenter`. It differs from
`aws-workload-default`'s projection in key spelling and in two Azure-only tags (`region`
from `deployment.location`, `businessunit` from `organizational.business_unit`), not in
meaning; the artifact carries the attribute-by-attribute correspondence. There is no
`Name` tag, since every Azure type in the catalog accepts a name. Values are projected as
resolved (`region: westeurope`, not `weu`), a tag with no resolved value is omitted, and
the protected attributes are never projected. The model has no "supports tags"
capability, so the packs project tags for an untaggable `azure_subnet` as well; the
caller must not apply them.

## AWS path pack

`aws-ssm-parameter-path` renders hierarchical `aws_ssm_parameter` names, such as
`/lamassu/dev/dns-validation/example-com`, using `separator: "/"` and the
Specification v1.4 naming `prefix: "/"`. Every non-naming field matches
`aws-workload-default`, which a fidelity test asserts. Like the Azure variants, it is
scoped to the one Resource Type that needs it (see
[`docs/architecture/resource-definition-catalog.md#hierarchical-names-aws_ssm_parameter`](resource-definition-catalog.md#hierarchical-names-aws_ssm_parameter)).
It is **deprecated**: the AWS workload packs now render the same path through a
naming override (see [AWS naming overrides](#aws-naming-overrides) below). It stays in
the catalog, generating the same names, until it is removed in a later release.

## AWS compact pack

`aws-workload-compact` is `aws-workload-default` with two added abbreviation tables:
`functional.resource_type` (for example `acm`, `role`, `lambda`, `s3`, `param`; one
entry per AWS resource type in the catalog) and `deployment.location` (AWS Region
codes, for example `eu-west-1` to `euw1`). It exists as a
separate pack because abbreviating the resource type in `aws-workload-default` would
change every name that pack already generates. A fidelity test asserts that every
other field matches `aws-workload-default`.

## AWS scoped pack

`aws-workload-scoped` is `aws-workload-compact` with `deployment.deployment_scope` (the
AWS account alias) required and placed first in the name, for example
`acme-data-telemetry-platform-ingestion-prod-euw1-s3`. It is meant for resource types
whose names must be unique beyond one account; in this catalog that is `aws_s3_bucket`,
the only entry with `uniqueness_scope: "partition"`. It was added as a separate pack
because, before Specification v1.7, a pack had one naming projection for every
resource type, so a Naming Request selected the pack per resource.

It is **deprecated**: `aws-workload-compact` now names an `aws_s3_bucket` in the
Amazon S3 account regional namespace through a naming override (see
[AWS naming overrides](#aws-naming-overrides) below), without adding the alias to
every other name. That bucket name differs from this pack's. It stays in the catalog
until it is removed in a later release, and
its names do not change: the executable value is derived from `aws-workload-compact`,
but keeps only the `aws_ecr_repository` naming override. A fidelity test asserts that
only `id`, `required_attributes`, `naming_component_order`, and `naming_overrides`
differ.

## AWS naming overrides

A Specification v1.7 naming override gives one resource type its own naming projection
inside a pack, so a caller selects one Convention Pack for a whole deployment instead
of one per resource. `aws-workload-default` and `aws-workload-compact` declare the same
nine:

| Resource type | Name | Reason |
| --- | --- | --- |
| `aws_api_gateway_stage` | `<environment>[-<instance>]`; everything else is omitted | AWS describes a stage as a named reference to a deployment, uses `prod` as its example, and makes the name a path segment of the invoke URL. A stage name is unique within its REST API. |
| `aws_cognito_user_pool_domain` | `<system>[-<service>][-<component>]-<environment>[-<instance>]`; the Region and resource type are omitted | The prefix of `<prefix>.auth.<region>.amazoncognito.com` allows 63 characters and already has the Region in its hostname. |
| `aws_ecr_repository` | `<system>/<service>[/<component>]`; `functional.service` is required | A repository holds the images every environment deploys, so the name is independent of the workload environment. |
| `aws_kms_alias` | `alias/<system>[-<service>]-<environment>[-<region>][-<component>][-<instance>]`; the resource type is omitted | AWS KMS requires an alias name to begin with `alias/`. |
| `aws_s3_bucket` | `<system>[-<service>]-<environment>[-<component>][-<instance>]-<account ID>-<region>-an`; `runtime.provider_scope_id` (the AWS Account ID) and `deployment.location` are required, the Region is not abbreviated, and the resource type is omitted | The only entry with `uniqueness_scope: "partition"`. This is the name structure AWS fixes for the account regional namespace, where only the owning account can create a name. |
| `aws_secretsmanager_secret` | `<system>/<environment>[/<service>][/<component>][/<instance>]`; `_` is kept | AWS warns against a secret name ending with a hyphen and six characters, which a `-`-separated name does whenever its last component is six characters long. |
| `aws_sqs_queue_fifo`, `aws_sns_topic_fifo` | The standard queue or topic name followed by `.fifo`: `<system>[-<service>]-<environment>[-<region>][-<component>]-<resource type>[-<instance>].fifo` | SQS and SNS require a FIFO name to end with `.fifo`, and the period is not otherwise an allowed character, so FIFO queues and topics are their own catalog resource types. |
| `aws_ssm_parameter` | `/<system>/<environment>[/<service>][/<component>][/<instance>]`; `_` is kept | A hierarchical parameter name is a path that must start with `/`. |

The `aws_s3_bucket` override uses the three Specification v1.8 additions: the
`runtime.provider_scope_id` naming component, `suffix: "-an"`, and its own
`abbreviations`, which keeps the full Region code in `aws-workload-compact`. The
override is identical in both packs, so both generate the same bucket name. The FIFO
overrides use `suffix: ".fifo"`; in `aws-workload-default` they also declare their own
`abbreviations`, which render the resource type as `aws-sqs-queue` or `aws-sns-topic`,
while `aws-workload-compact`'s abbreviation table already maps both types to `sqs` and
`sns`, so its overrides carry the suffix alone. The
deprecated `aws-workload-scoped` also declares the `aws_api_gateway_stage` and
`aws_cognito_user_pool_domain` overrides, the latter with the account alias first; both
resource types postdate its deprecation, so no name it generated before changes.

Integration tests assert the `aws_s3_bucket` name both AWS workload packs generate,
that it needs the account ID and a Region, that both generate the same
`aws_ssm_parameter` path as `aws-ssm-parameter-path`, that an `aws_kms_alias` name
starts with `alias/`, that an `aws_sqs_queue_fifo` or `aws_sns_topic_fifo` name is its
standard counterpart's name followed by `.fifo` in both packs, that an
`aws_secretsmanager_secret` name whose last
component is six characters long does not end with a hyphen and six characters, that
an `aws_api_gateway_stage` is named `prod` or `prod-v2` in all three AWS workload packs
while its tags and Resource Identity are unchanged, and that an
`aws_cognito_user_pool_domain` prefix has no Region or resource type.

## AWS character replacements

`aws-workload-default` and `aws-workload-compact` declare the Specification v1.6
`character_replacements: { "_": "-" }`, so their generated names use `-` only: for
example, `telemetry-platform-ingestion-prod-aws-iam-role`. Replacement applies to
every naming component, including caller-supplied values, after abbreviation; tags,
Resource Identity, and Resource Definitions are unchanged. `aws-ssm-parameter-path`
declares no replacements, and the `aws_secretsmanager_secret` and `aws_ssm_parameter`
naming overrides declare an empty mapping, so a secret name and a parameter path keep
`_`. See
[`specification/convention-pack.md#character-replacements-specification-v16`](../../specification/convention-pack.md#character-replacements-specification-v16).

## CLI relationship

`@lksnext/iac-conventions-cli`'s `evaluate` command's JSON input contract was
**unchanged** by this catalog at the time it was added: `convention_pack` remained a
required, full-object JSON field, deferring the contract change to a later milestone.

**Milestone 4.3 update:** the CLI's `evaluate` JSON input contract has since been
replaced. `naming_request.convention` is now resolved through this catalog's
`getConventionPack`, and the full-object `convention_pack` field has been removed
entirely (see
[`docs/architecture/cli.md#convention-pack-source-decision-historical-and-milestone-43-replacement`](cli.md#convention-pack-source-decision-historical-and-milestone-43-replacement)).

## Non-responsibilities

The Convention Pack Catalog does **not**:

- resolve Resource Identity or Governance Context, or perform Context Resolution
  (remains `core`'s responsibility);
- apply conventions or generate names (Convention Evaluation remains `core`'s
  responsibility);
- validate a rendered resource name or a resolved Resource Identity (that remains
  `evaluate()`'s responsibility);
- expose a mutable runtime registry — there is no `registerConventionPack` or
  `unregisterConventionPack`;
- invent Convention Packs not backed by a Specification Artifact under
  `specification/convention-packs/`.
