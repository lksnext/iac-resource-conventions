# Specification

This directory contains the Specification for `iac-resource-conventions`.

## Specification Status

**Current version:** Specification v1.8
**Status:** Additive extension of the frozen v1.0 baseline (v1.2 changes one field's
shape from v1.1, `placement_constraints`, and renames `allowed_characters`; see
[Specification v1.2: Executable Resource Constraints](#specification-v12-executable-resource-constraints)
below for why this is treated as a deliberate, low-risk pre-release migration rather
than a purely additive change; v1.3, v1.4, v1.5, v1.6, v1.7, and v1.8 are purely
additive)

The conceptual Specification described in this directory — Resource Identity,
Governance Context, Naming Request, Context Resolution, Resource Definition, Convention
Pack, and Convention Result — is stable. Future conceptual changes should only be
introduced when real implementation experience demonstrates that the current model is
insufficient.

Specification v1.0 is preserved, unchanged, at the `specification-v1.0` git tag. It
never defined enough naming semantics for deterministic execution (see
[`docs/architecture/convention-evaluation-executability.md`](../docs/architecture/convention-evaluation-executability.md)).
Specification v1.1 adds exactly the normative naming semantics needed to close that gap,
additively, without redefining any v1.0 concept — see [Specification v1.1: Executable
Naming](#specification-v11-executable-naming) below. Specification v1.2 adds the
minimum structured, executable Resource Definition constraint vocabulary demonstrated
necessary by the AWS Resource Definition catalog — see [Specification v1.2: Executable
Resource Constraints](#specification-v12-executable-resource-constraints) below.
Specification v1.3 adds executable tag projection, demonstrated necessary by a
Terraform consumer — see [Specification v1.3: Executable Tag
Projection](#specification-v13-executable-tag-projection) below. Specification v1.4
adds a literal naming prefix for hierarchical names — see [Specification v1.4: Naming
Prefix](#specification-v14-naming-prefix) below. Specification v1.5 validates tags and
hierarchy depth — see [Specification v1.5: Executable Tag and Hierarchy
Constraints](#specification-v15-executable-tag-and-hierarchy-constraints) below.
Specification v1.6 adds declarative character replacement in naming components — see
[Specification v1.6: Character Replacements](#specification-v16-character-replacements)
below. Specification v1.7 lets one Convention Pack declare a different naming
projection for specific resource types — see [Specification v1.7: Resource-Type Naming
Overrides](#specification-v17-resource-type-naming-overrides) below. Specification
v1.8 lets a name end with a structure the provider mandates — see [Specification v1.8:
Provider-Mandated Name Suffixes](#specification-v18-provider-mandated-name-suffixes)
below.

The Reference Evaluator, Resource Definitions, Convention Packs, and adapters are
expected to validate this Specification rather than redefine it. (The Reference
Evaluator is the reference implementation of Convention Evaluation; this document also
refers to it as the Convention Engine — see [Architecture](#architecture) below.)

Being additively extended does not mean immutable: further evolution is still allowed
when justified by implementation evidence (see [Future evolution](#future-evolution)
below).

## Specification v1.1: Executable Naming

Specification v1.1 adds the minimum normative semantics required to make naming
deterministically executable by the Reference Evaluator. It changes three documents:
[`convention-pack.md`](./convention-pack.md#naming-projections) (component ordering,
separator, casing, abbreviation, and naming rule execution order semantics),
[`resource-identity.md`](./resource-identity.md#canonical-attribute-references) (the
canonical attribute-reference vocabulary naming rules use to address Resource Identity
attributes), and [`convention-result.md`](./convention-result.md) (a clarification that
`outputs.name` is now deterministically computable). It also updates the concrete
[`aws-workload-default`](./convention-packs/aws-workload-default.md) Convention Pack to
use the new fields.

### Scope

Specification v1.1 defines, normatively:

- a closed, canonical attribute-reference vocabulary for the Resource Identity
  attributes a naming rule may address;
- component ordering semantics for `naming_component_order`;
- separator semantics (a new `separator` field);
- casing semantics (a new `casing` field, with a closed `preserve` / `lower` / `upper`
  vocabulary);
- abbreviation semantics (a reshaped, component-scoped `abbreviations` field);
- a single normative naming rule execution order that ties the above together
  deterministically;
- a required length-measurement unit for `resource-definition.md`'s
  `rendering_constraints.max_length` (a new closed `code_points` / `utf8_bytes`
  `length_unit` field; see [Length-unit clarification](#length-unit-clarification)
  below).

### Delta from Specification v1.0

| Field | v1.0 | v1.1 |
| --- | --- | --- |
| `naming_component_order` | Described in prose only; ordering, omission, and invalid-reference behavior were not formalized. | Same field name and shape; ordering, duplicate-, unknown-, and absent-component behavior are now normative. Additive. |
| `separator` | Did not exist. | New, optional; defaults to `""` (no separator) when omitted. Additive. |
| `casing` | Did not exist. | New, optional; defaults to `preserve` when omitted. Additive. |
| `abbreviations` | Sketched only as an under-specified `Record<string, string>`; no code read it and no concrete Convention Pack defined it (see [`docs/architecture/convention-evaluation-executability.md`](../docs/architecture/convention-evaluation-executability.md)). | Reshaped to `Record<attributeReference, Record<exactValue, abbreviation>>`, scoped per canonical attribute reference. **This is a shape change**, called out here for visibility per this task's own instructions, even though it changes no currently executing behavior (no evaluator code reads `abbreviations` yet) and no concrete Convention Pack defines one yet. |
| `rendering_constraints.length_unit` | Did not exist; `max_length`'s measurement unit was left undefined in prose, and the Reference Evaluator's own choice of Unicode code points (implementation increment 2.7.1) was documented as an implementation-scoped decision, not a Specification rule. | New; required whenever `rendering_constraints.max_length` is declared, from a closed `code_points` / `utf8_bytes` vocabulary (see [`resource-definition.md`](./resource-definition.md#rendering-constraints)). **This is a breaking change, contained to Resource Definitions that already declare `max_length`**: they must now also declare `length_unit`; see [Length-unit clarification](#length-unit-clarification) below. |

At the time Specification v1.1 was drafted, no previously executable behavior changed:
the Reference Evaluator had not yet implemented naming rule execution (that was planned
as implementation increment 2.6.2 — Executable Naming Rules; see
[`IMPLEMENTATION.md`](../IMPLEMENTATION.md)), so this Specification update had no effect
on any output a caller observed at the time. Implementation increment **2.6.2 —
Executable Naming Rules** has since implemented this naming rule execution, and
increment **2.6.3 — Executable Naming Conformance** closed two conformance gaps found in
it (duplicate `naming_component_order` reference rejection, and a casing wording
correction); see [`IMPLEMENTATION.md`](../IMPLEMENTATION.md) for current milestone
status.

### Length-unit clarification

Specification v1.1 originally defined `max_length` validation only in prose, without
normatively defining the unit it counts. Implementation increment 2.7.1 made
`max_length` validation executable, but had to choose a length unit (Unicode code
points) to do so; that choice was documented as implementation-scoped, not normative,
because two independently conforming Reference Evaluator implementations could
otherwise measure the same generated name differently and disagree on validity.

This is now closed: [`resource-definition.md`](./resource-definition.md#rendering-constraints)
normatively requires a Resource Definition that declares `rendering_constraints.max_length`
to also declare `rendering_constraints.length_unit`, from a closed `code_points` /
`utf8_bytes` vocabulary. This is a clarification of Specification v1.1's existing
`max_length` concept — it does not introduce a new naming capability — so it does not
warrant a new Specification version label; it is recorded here, in the Delta table
above, and in [`convention-pack.md`](./convention-pack.md#naming-rule-examples)'s
"Validation without truncation" example, the same way increment 2.6.3 recorded its own
conformance corrections without a new version label (see [Future
evolution](#future-evolution) below and
[`AGENTS.md`](../AGENTS.md#compatibility-and-versioning) for this repository's
versioning policy).

### Specification v1.1 Non-Goals

Specification v1.1 intentionally does **not** define:

- metadata projection (tags, labels, annotations) semantics;
- a general normalization language beyond casing (whitespace collapsing, diacritic
  stripping, character substitution);
- an `allowed_characters` grammar;
- automatic truncation when a generated name exceeds `max_length`;
- hashing or collision-avoidance strategies;
- global uniqueness verification or a uniqueness registry;
- an executable Placement Constraint grammar;
- Governance Profile loading or defaults;
- a diagnostics-aggregation architecture;
- provider-specific naming engines;
- runtime Convention Pack resolution;
- a JSON Schema for Convention Pack (Convention Pack remains Markdown + TypeScript-only,
  consistent with v1.0 — see [`convention-pack.md`](./convention-pack.md#out-of-scope)).

These remain deferred, unchanged from Specification v1.0's own scope, until
implementation evidence demonstrates a genuine need to address them.

## Specification v1.2: Executable Resource Constraints

Milestone 3.3 — Catalog Validation & Model Conformance (see
[`docs/architecture/resource-definition-catalog-conformance.md`](../docs/architecture/resource-definition-catalog-conformance.md))
demonstrated, using the four real, evidence-backed AWS Resource Definitions already
cataloged, that Specification v1.1 could not yet represent several recurring provider
constraints in a deterministic, executable form: a documented minimum name length
(S3, Lambda), an executable character grammar (S3, IAM, Lambda), reserved
prefixes/suffixes (S3), and a structured conditional Placement Constraint (the ACM
Certificate/CloudFront `us-east-1` requirement). Specification v1.2 evolves the
Specification using that evidence, changing exactly one document,
[`resource-definition.md`](./resource-definition.md), plus a small, related clarification
in [`resource-identity.md`](./resource-identity.md#plane-3-functional-identity) and an
additive addition to [`convention-result.md`](./convention-result.md).

### Specification v1.2 scope

- **`min_length`** — a minimum rendered-name length, sharing `length_unit` with
  `max_length` (see
  [`resource-definition.md#minimum-length`](./resource-definition.md#minimum-length));
- **`character_constraints`** — a structured, closed character-class-and-literal
  representation of a resource type's allowed characters, deliberately not a regular
  expression (see [`resource-definition.md#character-constraints`](./resource-definition.md#character-constraints)
  and [`resource-definition.md#regex-decision`](./resource-definition.md#regex-decision));
- **`starts_with` / `ends_with`** — boundary constraints using the same character-set
  model (see [`resource-definition.md#startend-constraints`](./resource-definition.md#startend-constraints));
- **`forbidden_prefixes` / `forbidden_suffixes`** — exact-match reserved-pattern
  constraints (see [`resource-definition.md#reserved-prefixes-and-suffixes`](./resource-definition.md#reserved-prefixes-and-suffixes));
- a formalized **ResourceType semantic-variant boundary rule** (see
  [`resource-definition.md#resourcetype-semantic-variants-specification-v12`](./resource-definition.md#resourcetype-semantic-variants-specification-v12)
  and its counterpart clarification in
  [`resource-identity.md#plane-3-functional-identity`](./resource-identity.md#plane-3-functional-identity));
- **Structured Placement Constraints** — a `statement`/optional-`rule` shape replacing
  the v1.0/v1.1 bare string array, with a closed `equals`/`present`/`absent` operator
  vocabulary, evaluable only from existing canonical inputs (see
  [`resource-definition.md#structured-placement-constraints-specification-v12`](./resource-definition.md#structured-placement-constraints-specification-v12));
- a deterministic **constraint validation order** and a small, optional, closed
  **validation failure-code vocabulary** (see
  [`resource-definition.md#constraint-validation-order-specification-v12`](./resource-definition.md#constraint-validation-order-specification-v12)
  and [`resource-definition.md#validation-behavior-and-failure-semantics-specification-v12`](./resource-definition.md#validation-behavior-and-failure-semantics-specification-v12));
- migration of `allowed_characters` to the purely descriptive
  `allowed_characters_description`, and of `placement_constraints`'s shape (see
  [`resource-definition.md#version-compatibility-specification-v12`](./resource-definition.md#version-compatibility-specification-v12)).

### Delta from Specification v1.1

| Field | v1.1 | v1.2 |
| --- | --- | --- |
| `rendering_constraints.min_length` | Did not exist. | New, optional; shares `length_unit` with `max_length`. Additive. |
| `rendering_constraints.allowed_characters` | Free descriptive `string`. | Renamed, unchanged in meaning, to `allowed_characters_description`. **This is a shape change** (a field rename), contained to Resource Definitions that already declare this field. |
| `rendering_constraints.character_constraints` | Did not exist. | New, optional, structured, executable character-class/literal representation. Additive. |
| `rendering_constraints.starts_with` / `.ends_with` | Did not exist. | New, optional, structured boundary constraints. Additive. |
| `rendering_constraints.forbidden_prefixes` / `.forbidden_suffixes` | Did not exist. | New, optional, exact-match reserved-pattern constraints. Additive. |
| `placement_constraints` | `ReadonlyArray<string>`. | `ReadonlyArray<PlacementConstraint>`, each `{ statement: string; rule?: ... }`. **This is a shape change**, converting every existing free-form string into an object's `statement`. |
| `ConventionValidationFailure.code` | Did not exist. | New, optional, closed failure-code vocabulary for the constraint families above. Additive. |

Only `allowed_characters` and `placement_constraints` change shape; every other v1.2
addition is a new, optional field. Both shape changes are deliberate, evidence-driven,
pre-release migrations (see
[`resource-definition.md#version-compatibility-specification-v12`](./resource-definition.md#version-compatibility-specification-v12))
— this repository makes no external compatibility promise for either field today.

### Specification v1.2 schema impact

`resource-definition.md` remains Markdown-normative-semantics-plus-TypeScript-model
only; no JSON Schema is introduced for Resource Definition in this version. A schema
was evaluated (structured, executable constraints could make one materially more
useful than the purely conceptual v1.0/v1.1 model was), but rejected for this version:
Convention Pack itself remains deliberately schema-less for the same reason (see
[`convention-pack.md#out-of-scope`](./convention-pack.md#out-of-scope)), and introducing
one is a larger, independent unit of work than the evidence-driven field additions
above — it is not required to state the new invariants normatively in prose, and adding
one merely for completeness is exactly what this version's own evidence-driven design
rule warns against. This may be revisited once a schema-consuming implementation (for
example, a validating catalog loader) demonstrates a concrete need.

### Specification v1.2 Non-Goals

Specification v1.2 intentionally does **not** introduce:

- provider SDK integration or provider catalog discovery;
- automatic normalization, truncation, or hashing;
- global uniqueness checks or a uniqueness registry;
- metadata projection semantics;
- a universal rule engine, `Rule`, `RuleEngine`, `Expression`, `Script`, predicate
  callback, or generic evaluation framework of any kind;
- arbitrary expression evaluation, including regular expressions, CEL, JSONLogic, or
  Rego;
- configuration schemas for every provider property (for example, IAM's `path` remains
  deferred; see [`resource-definition.md#iam-path-design-gate-non-normative`](./resource-definition.md#iam-path-design-gate-non-normative));
- additional AWS, Azure, or Kubernetes provider coverage;
- a canonical resource-to-resource relationship model (needed to make the ACM/CloudFront
  Placement Constraint executable; see
  [`resource-definition.md#the-conditional-input-problem`](./resource-definition.md#the-conditional-input-problem));
- a JSON Schema for Resource Definition (see [Specification v1.2 schema
  impact](#specification-v12-schema-impact) above);
- a redesign of `uniqueness_scope` or `global` (see
  [`resource-definition.md#unchanged-by-specification-v12`](./resource-definition.md#unchanged-by-specification-v12)).

These remain deferred until implementation evidence demonstrates a genuine need to
address them.

## Specification v1.3: Executable Tag Projection

`lamassuiot/lamassu-terraform-modules` (its `aws-acm-certificate` module) adopted
`v0.1.0-alpha.1` through the CLI's `terraform-external` bridge to replace an AWS CDK
project that configured `Project` and `Environment` tags. The Convention Result already
carries `outputs.metadata.tags`, but no Specification rule populated it: metadata
projection was an explicit Non-Goal of Specification v1.1 and v1.2, so the consumer
could not generate tags from the same resolved Resource Identity and Governance
Context it uses for naming. Specification v1.3 closes that gap for tags only,
additively, changing [`convention-pack.md`](./convention-pack.md#metadata-projections),
[`resource-definition.md`](./resource-definition.md#name-acceptance-specification-v13),
and [`convention-result.md`](./convention-result.md), and the concrete
[`aws-workload-default`](./convention-packs/aws-workload-default.md#metadata-projection)
Convention Pack.

### Specification v1.3 scope

- a closed **metadata source reference** vocabulary: the canonical Resource Identity
  attribute references, plus `governance.owner`, `governance.managed_by`,
  `governance.cost_center`, and `governance.profile`, plus `outputs.name` — the
  generated name, because resource types such as `aws_acm_certificate` have no name
  argument and the same consumer had to copy the generated name into the AWS `Name`
  tag by hand (see
  [`convention-pack.md#metadata-source-references`](./convention-pack.md#metadata-source-references));
- a new, optional Convention Pack field, **`tag_projections`**, mapping a tag key to a
  metadata source reference, with verbatim values, omission of absent sources, and
  declaration-order output (see
  [`convention-pack.md#tag-projections`](./convention-pack.md#tag-projections));
- a new, optional Resource Definition field, **`accepts_name`**, and an optional
  `only_when_resource_accepts_no_name` condition on a tag projection entry, so a pack
  can carry the generated name in a `Name` tag only for resource types, such as
  `aws_acm_certificate`, that cannot carry it as their name (see
  [`resource-definition.md#name-acceptance-specification-v13`](./resource-definition.md#name-acceptance-specification-v13)).

### Delta from Specification v1.2

| Field | v1.2 | v1.3 |
| --- | --- | --- |
| `tag_projections` | Did not exist; metadata projection was prose only. | New, optional. Additive. |
| `accepts_name` (Resource Definition) | Did not exist. | New, optional; defaults to `true`. Additive. |
| `outputs.metadata.tags` | Defined in shape only; never populated. | Populated from `tag_projections`. A Convention Pack that declares no `tag_projections` produces the same Convention Result as before. |

Adding `tag_projections` to an existing concrete Convention Pack changes the tags that
pack generates, which is potentially breaking for that pack (see
[`convention-pack.md#versioning`](./convention-pack.md#versioning)); the Specification
change itself does not alter any existing output.

### Specification v1.3 Non-Goals

Specification v1.3 intentionally does **not** define:

- labels or annotations projection;
- value transformations for tags (abbreviation, casing, templates, or concatenation);
- literal (fixed-value) tags;
- validation of tag keys or values against a platform's tag constraints (added by
  [Specification v1.5](#specification-v15-executable-tag-and-hierarchy-constraints));
- per-resource-type tag projection rules, beyond the single
  `only_when_resource_accepts_no_name` condition;
- merging caller-supplied tags or projecting `custom_metadata`.

These remain deferred until implementation evidence demonstrates a genuine need to
address them.

## Specification v1.4: Naming Prefix

The same Terraform consumer writes AWS Systems Manager parameters with hierarchical
names such as `/lamassu/<env>/dns-validation/<name>`. AWS requires a hierarchical
parameter name to start with `/`, but a generated name was only its naming components
joined by `separator`, and Specification v1.1 deliberately excluded literal naming
components, so no Convention Pack could render it. Specification v1.4 adds one
optional, additive Convention Pack field, **`prefix`**: literal text prepended verbatim
to a generated name (see
[`convention-pack.md#prefix-specification-v14`](./convention-pack.md#prefix-specification-v14)).
It also adds the concrete
[`aws-ssm-parameter-path`](./convention-packs/aws-ssm-parameter-path.md) Convention
Pack, which uses it.

### Delta from Specification v1.3

| Field | v1.3 | v1.4 |
| --- | --- | --- |
| `prefix` | Did not exist. | New, optional; defaults to `""`. A pack that declares no `prefix` generates the same name as before. Additive. |

### Specification v1.4 Non-Goals

Specification v1.4 intentionally does **not** define:

- a suffix, or literal text between naming components;
- a Resource Definition constraint for hierarchy depth (for example, Systems
  Manager's fifteen-level limit) or for a conditional leading delimiter.

These remain deferred until implementation evidence demonstrates a genuine need to
address them.

## Specification v1.5: Executable Tag and Hierarchy Constraints

Specification v1.3 projected tags without validating them against the platform's tag
limits, and the AWS Systems Manager parameter Resource Definition could not represent
its maximum name length or its fifteen-level hierarchy depth. Specification v1.5
closes those gaps, additively, in
[`resource-definition.md`](./resource-definition.md#executable-tag-and-hierarchy-constraints-specification-v15):

- three Unicode General Category character classes, `unicode_letters`,
  `unicode_numbers`, and `unicode_separators`, because every cited AWS tag API
  publishes its tag grammar as `[\p{L}\p{Z}\p{N}_.:/=+\-@]`;
- a `max_segments` rendering constraint (delimiter-separated segment count);
- a `tag_constraints` Resource Definition field (`max_count`, and `key`/`value`
  length, character, and reserved-prefix constraints) that validates projected tags;
- new failure codes: `max-segments` and the `tag-*` codes.

It also supersedes the v1.4 Non-Goal for hierarchy depth. The conditional leading
delimiter (a leading `/` required only when a name contains another `/`) remains
unrepresented; `aws-ssm-parameter-path` always emits it.

### Delta from Specification v1.4

| Field | v1.4 | v1.5 |
| --- | --- | --- |
| Character `classes` | `ascii_lowercase`, `ascii_uppercase`, `ascii_letters`, `ascii_digits`. | Adds `unicode_letters`, `unicode_numbers`, `unicode_separators`. Additive. |
| `rendering_constraints.max_segments` | Did not exist. | New, optional. Additive. |
| `tag_constraints` | Did not exist; projected tags were never validated. | New, optional. Additive for the Specification; a Resource Definition that adopts it can turn a previously valid result invalid. |
| `ConventionValidationFailure.code` | v1.2 vocabulary. | Adds `max-segments`, `tag-key-length`, `tag-key-character`, `tag-key-forbidden-prefix`, `tag-value-length`, `tag-value-character`, `tag-value-forbidden-prefix`, `tag-count`. Additive. |

### Specification v1.5 Non-Goals

Specification v1.5 intentionally does **not** define:

- a length bound relative to a provider identifier (for example, an ARN); a Resource
  Definition declares a fixed bound derived from it instead;
- a conditional leading delimiter;
- case-insensitive reserved prefixes (each spelling is listed explicitly).

These remain deferred until implementation evidence demonstrates a genuine need to
address them.

## Specification v1.6: Character Replacements

`aws-workload-default` rendered `functional.resource_type` verbatim, mixing its `-`
separator with `_` (for example, `telemetry-platform-ingestion-prod-aws_iam_role`), and
passed caller-supplied underscores through unchanged. The organizational naming policy
for AWS infrastructure names uses `-` only. No Convention Pack field could express that
policy: `abbreviations` matches exact values only, so it cannot cover caller-supplied
values, and Specification v1.1 had deferred character substitution as a Non-Goal.

Specification v1.6 adds one optional, additive Convention Pack field,
**`character_replacements`**: a single-pass mapping from one Unicode code point to
literal replacement text, applied to each naming component after abbreviation and
before casing (see
[`convention-pack.md#character-replacements-specification-v16`](./convention-pack.md#character-replacements-specification-v16)).
It also configures the concrete
[`aws-workload-default`](./convention-packs/aws-workload-default.md) and
[`aws-workload-compact`](./convention-packs/aws-workload-compact.md) Convention Packs to
replace `_` with `-`.

### Delta from Specification v1.5

| Field | v1.5 | v1.6 |
| --- | --- | --- |
| `character_replacements` | Did not exist; component values were never sanitized. | New, optional; defaults to no replacement. A pack that declares none generates the same name as before. Additive. |
| Naming rule execution order | Abbreviation, then casing. | Abbreviation, then character replacement, then casing. Unchanged for a pack without `character_replacements`. |

The Specification change alters no existing output. Adopting it in
`aws-workload-default` and `aws-workload-compact` changes the names those packs
generate whenever a naming component contains `_`, which is potentially breaking for
those packs (see [`convention-pack.md#versioning`](./convention-pack.md#versioning)).
For example, under `aws-workload-default`,
`telemetry-platform-ingestion-prod-aws_iam_role` becomes
`telemetry-platform-ingestion-prod-aws-iam-role`, and an `aws_s3_bucket` name, which S3
previously rejected for its underscores, becomes valid. Tags are unchanged, except a
`Name` tag projected from `outputs.name`.

### Specification v1.6 Non-Goals

Specification v1.6 intentionally does **not** define:

- multi-character keys, regular expressions, or any pattern-based replacement;
- other normalization (whitespace collapsing, diacritic stripping, Unicode
  normalization);
- collapsing, trimming, or deduplicating separators, or truncation;
- per-attribute replacement tables, or replacement in `separator`, `prefix`, or tag
  values;
- provider-specific replacement, or any change to Resource Definition constraints.

These remain deferred until implementation evidence demonstrates a genuine need to
address them. Specification v1.6 supersedes only the character substitution item of the
[Specification v1.1 Non-Goals](#specification-v11-non-goals), and only for
single-code-point substitution.

## Specification v1.7: Resource-Type Naming Overrides

A Convention Pack declared one naming projection for every resource type it names. A
resource type whose name follows another structure therefore needed a Convention Pack
of its own, and four of the seven concrete packs exist for exactly one resource type:
[`aws-ssm-parameter-path`](./convention-packs/aws-ssm-parameter-path.md) (a path),
[`aws-workload-scoped`](./convention-packs/aws-workload-scoped.md) (the deployment
scope in an `aws_s3_bucket` name),
[`azure-workload-compact`](./convention-packs/azure-workload-compact.md) (fewer
components for `azure_key_vault`), and
[`azure-workload-underscore`](./convention-packs/azure-workload-underscore.md) (another
separator for `azure_compute_gallery`). Each restates the rest of its base pack, and a
caller has to know which pack to select for each resource. `aws_lb`, limited to 32
characters, has no pack of its own, so a caller shortens its name by leaving
attributes out of the request.

Specification v1.7 adds one optional, additive Convention Pack field,
**`naming_overrides`**: a mapping from a resource type to the naming fields that
replace the pack-level ones for that resource type (see
[`convention-pack.md#resource-type-naming-overrides-specification-v17`](./convention-pack.md#resource-type-naming-overrides-specification-v17)).
An override may replace `naming_component_order`, `separator`, `prefix`, and
`character_replacements`, and may add required attributes; those are the fields in
which the four packs above differ from their base packs.

Specification v1.7 changes no concrete Convention Pack, so it changes no generated
name. Moving a resource type's projection from its own pack into an override of
another pack is a separate change to that pack, and is potentially breaking for it
(see [`convention-pack.md#versioning`](./convention-pack.md#versioning)).

### Delta from Specification v1.6

| Field | v1.6 | v1.7 |
| --- | --- | --- |
| `naming_overrides` | Did not exist; a pack had one naming projection for every resource type. | New, optional; defaults to no override. A pack that declares none generates the same name as before. Additive. |
| Required attributes | Pack-wide only. | An override may add required attributes for its resource type. It cannot remove one. Unchanged for a pack without `naming_overrides`. |
| Naming rule execution order | Reads the pack-level naming fields. | Reads the effective naming fields: pack-level, with the selected override's fields replacing them. No step is added or reordered. |

### Specification v1.7 Non-Goals

Specification v1.7 intentionally does **not** define:

- selecting an override by anything other than the exact resource type (a pattern, a
  category, a platform, or a condition on another attribute);
- overriding `casing`, `abbreviations`, tag projections, defaults, or override policy
  for a resource type;
- merging an overriding field with its pack-level counterpart;
- literal text between naming components, a suffix, or more than one separator in a
  name;
- truncation, hashing, or any other automatic shortening of a name that exceeds a
  Resource Definition's maximum length;
- inheritance between Convention Packs, or the removal of any concrete Convention
  Pack.

These remain deferred until implementation evidence demonstrates a genuine need to
address them.

## Specification v1.8: Provider-Mandated Name Suffixes

Amazon S3 recommends creating general purpose buckets in the account regional
namespace, where only the owning account can ever create a name. AWS fixes the
structure of such a name: a prefix the customer chooses, followed by the 12-digit AWS
Account ID, the full AWS Region code, and the literal `an`, for example
`amzn-s3-demo-bucket-111122223333-us-west-2-an`. No Convention Pack could render it,
for three reasons:

- a name was built only from Resource Identity attributes, and the Account ID is a
  Provider Scope ID, which is not one (see
  [`context-resolution.md`](./context-resolution.md#deployment-scope-versus-provider-scope-id));
- a name could not end with literal text;
- [`aws-workload-compact`](./convention-packs/aws-workload-compact.md) abbreviates
  Region codes for the whole pack, and a naming override could not keep the full code
  for one resource type.

Specification v1.8 adds three optional, additive Convention Pack capabilities:

- **`suffix`** — literal text appended verbatim to a generated name, the counterpart
  of the v1.4 `prefix` (see
  [`convention-pack.md#suffix-specification-v18`](./convention-pack.md#suffix-specification-v18)).
- **`runtime.provider_scope_id`** — a naming component reference that resolves to the
  Provider Scope ID supplied by Runtime Context. It may also be a required attribute
  (see
  [`convention-pack.md#provider-scope-id-naming-component-specification-v18`](./convention-pack.md#provider-scope-id-naming-component-specification-v18)).
- **`abbreviations` in a naming override** — an override may replace the pack-level
  `abbreviations`, and may declare `suffix` (see
  [`convention-pack.md#resource-type-naming-overrides-specification-v17`](./convention-pack.md#resource-type-naming-overrides-specification-v17)).

Specification v1.8 itself changes no generated name: a Convention Pack that uses none
of the three generates the same names as before.
[`aws-workload-default`](./convention-packs/aws-workload-default.md) and
`aws-workload-compact` adopt them for `aws_s3_bucket`, which is a breaking change to
those two packs (see their Compatibility sections).

### Delta from Specification v1.7

| Field | v1.7 | v1.8 |
| --- | --- | --- |
| `suffix` | Did not exist; a name ended with its last naming component. | New, optional; defaults to `""`. A pack that declares no `suffix` generates the same name as before. Additive. |
| Naming component references | Canonical Resource Identity attribute references only. | Also `runtime.provider_scope_id`. A pack that does not list it is unchanged. Additive. |
| Required attributes | Resource Identity and Governance Context attribute references. | Also `runtime.provider_scope_id`. Unchanged for a pack that does not require it. |
| `naming_overrides` | An override could not declare `abbreviations`. | An override may declare `abbreviations` and `suffix`, each replacing its pack-level counterpart as a whole. Unchanged for an override that declares neither. |
| Naming rule execution order | Step 1 resolved Resource Identity attributes only; step 7 joined and prepended `prefix`. | Step 1 also resolves `runtime.provider_scope_id`; step 7 also appends `suffix`. No step is added or reordered. |
| Context Resolution | Produced Resource Identity and Governance Context. | Unchanged; it also retains the Provider Scope ID supplied by Runtime Context for Convention Evaluation. |

### Specification v1.8 Non-Goals

Specification v1.8 intentionally does **not** define:

- any other Runtime Context or Provisioning Context value as a naming component;
- the Provider Scope ID as a metadata source reference, or as part of Resource
  Identity or the Convention Result;
- validation of a Provider Scope ID's format (for example, twelve digits);
- literal text between naming components;
- selecting a naming projection by anything other than the exact resource type (for
  example, by location), so a pack cannot fall back to another name structure where
  the provider-mandated one is unavailable;
- a Resource Definition constraint that requires a name structure or suffix.

These remain deferred until implementation evidence demonstrates a genuine need to
address them.

## Purpose

The Specification defines the conventions for Infrastructure as Code (IaC) resources —
naming, identity, governance context, tags, labels, annotations, metadata, and
validation — independently of any cloud provider, tool, or programming language. It
exists so that conventions are defined once, in one place, using a shared vocabulary,
rather than being reinvented or reinterpreted by each tool that needs to apply them.

## Design Principles

The Specification is built around a small set of architectural principles:

- Specification First
- Implementation-independent concepts
- Canonical resource identity
- Separation of identity, governance, resource definition, and convention policy
- Evidence-driven evolution
- Cross-tool interoperability

## The Specification is the single source of truth

Every concept an adapter relies on — identity, governance context, naming, tagging,
validation — is defined here first. If a rule is not defined in the Specification, it
does not yet exist as a project convention. Adapters do not introduce new conventions;
they render the conventions defined in the Specification into a form appropriate for
their platform.

## Adapters consume the Specification

Terraform, AWS CDK, Ansible, the CLI, and any future adapter are consumers of the
Specification. Each adapter reads and interprets the concepts and rules described here to
produce results appropriate to its own tooling. Because every adapter draws from the same
Specification, resources produced by different adapters remain consistent with one
another for the same canonical input.

## What belongs here

- Independent conceptual and domain models — Resource Identity (what a resource is),
  Governance Context (how a resource is owned and governed), Resource Definition (the
  technical rules for a kind of resource), and Convention Pack (how canonical models are
  projected into platform-specific conventions) are modeled as separate, independent
  concepts.
- Public request/response contracts (for example, the Naming Request and the Convention
  Result).
- The conceptual model of how these pieces are combined (Context Resolution) and
  evaluated (Convention Evaluation).
- JSON Schemas describing the structure of the models that already have one.
- Concrete Specification Artifacts that apply a Concept to a specific organizational
  policy, written as Markdown policy documents (for example, the concrete Convention
  Packs under [`convention-packs/`](./convention-packs/)). See **Concepts and
  Specification Artifacts** below.
- Reusable convention dimension Concepts that an effective Convention Pack may compose —
  Platform Convention, Organization Convention, and Deployment Convention — documented under
  [`policies/`](./policies/).

## What does not belong here

- Terraform, AWS CDK, Ansible, or CLI code.
- Tool-specific syntax or rendering logic.
- Cloud-provider-specific implementation details.
- YAML, JSON, or generated representations of a Convention Pack; Resource Definitions
  catalog entries; or Context Providers — these are configuration and implementation
  concerns that consume the Specification's concepts, not part of the conceptual
  Specification itself.

Those concerns belong to adapters, which are introduced in later iterations of this
project.

## Concepts and Specification Artifacts

The Specification now contains two kinds of content:

- **Concepts** — the abstract, reusable domain models documented directly under
  `specification/` (for example, Resource Identity, Governance Context, Naming Request,
  Context Resolution, Resource Definition, the abstract Convention Pack concept, and
  Convention Result). A Concept answers a general question that applies to every
  organization adopting the Specification, independently of any specific organizational
  policy.
- **Specification Artifacts** — concrete instances that apply a Concept to a specific
  organizational policy. The first Specification Artifacts are the concrete Convention
  Packs under [`convention-packs/`](./convention-packs/), starting with
  [`convention-packs/aws-workload-default.md`](./convention-packs/aws-workload-default.md).
  A Specification Artifact applies a Concept; it does not redefine it. See
  [`convention-packs/README.md`](./convention-packs/README.md) for the full
  distinction.

Concrete Convention Packs remain Markdown policy documents in this iteration of the
Specification. YAML, JSON, or generated representations of a Convention Pack are not
yet defined (see **What does not belong here** above).

## Contents

The Specification currently consists of the following Concepts and Specification
Artifacts:

- [`resource-identity.md`](./resource-identity.md) — the canonical domain model for
  identifying a resource: what it is.
- [`governance-context.md`](./governance-context.md) — the canonical domain model for
  how a resource is owned and governed.
- [`naming-request.md`](./naming-request.md) — the public request contract used to
  produce a Resource Identity and Governance Context.
- [`context-resolution.md`](./context-resolution.md) — how a Naming Request is resolved,
  with a Convention Pack and shared context, into Resource Identity and Governance
  Context.
- [`resource-definition.md`](./resource-definition.md) — the technical characteristics
  and constraints of a canonical resource type.
- [`convention-pack.md`](./convention-pack.md) — the Specification artifact that
  defines how canonical models are projected into platform-specific conventions, and
  how an effective Convention Pack may compose reusable Platform Convention, Organization
  Convention, and Deployment Convention dimensions.
- [`policies/`](./policies/) — the reusable convention dimension Concepts — Platform
  Convention, Organization Convention, and Deployment Convention — that an effective
  Convention Pack may compose.
- [`convention-packs/`](./convention-packs/) — concrete Convention Packs that apply the
  Convention Pack concept to a specific organizational policy.
- [`convention-result.md`](./convention-result.md) — the conceptual output produced by
  Convention Evaluation.
- [`schemas/`](./schemas/) — JSON Schema definitions for the models described above that
  already have one.

## Architecture

These documents describe independent concepts that are combined into a single
conceptual pipeline:

```mermaid
flowchart TD
    NR["Naming Request"]
    CP["Convention Pack"]
    EC["Evaluation Context"]
    CR["Context Resolution"]
    RI["Resource Identity"]
    GC["Governance Context"]
    RD["Resource Definition"]
    CE["Convention Evaluation"]
    RS["Convention Result"]

    NR --> CR
    CP --> CR
    EC --> CR
    CR --> RI
    CR --> GC
    RI --> CE
    GC --> CE
    RD --> CE
    CE --> RS
```

- **Naming Request** — the minimal, user-supplied description of the resource being
  requested (see [`naming-request.md`](./naming-request.md)).
- **Convention Pack** — a Specification artifact, selected via the request's
  `convention` field, that defines how canonical models are projected into
  platform-specific conventions: naming defaults, deployment defaults, governance
  defaults, abbreviations, ordering rules, metadata projection, and override policy (see
  [`convention-pack.md`](./convention-pack.md)). An effective Convention Pack may be
  assembled from reusable Platform Convention, Organization Convention, and Deployment
  Convention dimensions (see [`policies/`](./policies/)), but it remains the single
  artifact selected via `convention`. Convention Packs are currently defined as
  conceptual Markdown Specification Artifacts; machine-readable or executable
  representations are intentionally out of scope for this iteration (see **What does
  not belong here** above).
- **Evaluation Context** — the complete set of external facts available during a
  specific evaluation, including shared organizational context, shared deployment
  context, Runtime Context, and Provisioning Context (see
  [`context-resolution.md`](./context-resolution.md#evaluation-context)). It is not part
  of the Convention Pack.
- **Context Resolution** — the process that combines the Naming Request, the Convention
  Pack, and Evaluation Context into complete canonical models. Context Resolution only
  produces canonical models; it does not generate names, tags, labels, annotations, or
  other platform-specific outputs — those belong to Convention Evaluation (see
  [`context-resolution.md`](./context-resolution.md)).
- **Resource Identity** — the canonical, three-plane model describing what the resource
  is (see [`resource-identity.md`](./resource-identity.md)).
- **Governance Context** — the canonical model describing who owns, pays for, and
  manages the resource (see [`governance-context.md`](./governance-context.md)).
- **Resource Definition** — the technical characteristics and constraints of the
  resource's canonical resource type; it is selected (looked up) from the resolved
  `resource_type` once Resource Identity is complete, and participates in Convention
  Evaluation as an input (see [`resource-definition.md`](./resource-definition.md)).
- **Convention Evaluation** — evaluates the Specification against Resource Identity,
  Governance Context, and the resource's Resource Definition to produce
  platform-specific outputs. This is the Specification responsibility that generates
  names, tags, labels, and annotations; a future software component that implements it
  may be called the Convention Engine.
- **Convention Result** — the final output returned to the caller (see
  [`convention-result.md`](./convention-result.md)).

The pipeline has exactly two processing stages: Context Resolution and Convention
Evaluation. The Naming Request, Convention Pack, Evaluation Context, Resource Identity,
Governance Context, Resource Definition, and Convention Result are domain models or
Specification artifacts consumed or produced by those two stages — not processing
stages themselves.

Convention Pack, the Naming Request, and Evaluation Context are all inputs to Context
Resolution. Resource Definition is an input to Convention Evaluation, selected by
`resource_type` once Resource Identity is complete — Context Resolution does not
resolve the Resource Definition.

Composing an effective Convention Pack from Platform Convention, Organization
Convention, and Deployment Convention (see
[`convention-pack.md`](./convention-pack.md#composed-from-reusable-convention-dimensions))
is a Specification Artifact authoring concern, not a third processing stage.

Likewise, external provisioning systems and IaC processes that produce Provisioning Context are
outside this pipeline (see
[`context-resolution.md`](./context-resolution.md#business-to-infrastructure-boundary)).

If a document only focuses on one part of this pipeline, it uses a simplified diagram
showing just the concepts relevant to it. Every diagram in the Specification is expected
to be consistent with the canonical pipeline shown above.

## Schema identifiers

During this pre-1.0 phase, JSON Schema `$id` values use the canonical raw GitHub location
on the default branch (for example,
`https://raw.githubusercontent.com/lksnext/iac-resource-conventions/main/specification/schemas/resource-identity.schema.json`).
These URIs are not yet immutable release contracts; they may be revisited once the
project adopts versioned schema releases.

## Future evolution

The conceptual Specification was frozen as v1.0 and is expected to evolve over time.
Specification v1.1 (see [Specification v1.1: Executable
Naming](#specification-v11-executable-naming) above) was the first such evolution: an
additive naming-semantics extension driven by the Reference Evaluator's own
implementation experience, not a theoretical redesign. Specification v1.2 (see
[Specification v1.2: Executable Resource Constraints](#specification-v12-executable-resource-constraints)
above) is the second, driven by the Resource Definition catalog's own implementation
experience rather than a theoretical redesign. Specification v1.3 (see
[Specification v1.3: Executable Tag Projection](#specification-v13-executable-tag-projection)
above) is the third, driven by a Terraform consumer's adoption, and Specification v1.4
(see [Specification v1.4: Naming Prefix](#specification-v14-naming-prefix) above) the
fourth, driven by the same consumer, as is Specification v1.5 (see
[Specification v1.5: Executable Tag and Hierarchy
Constraints](#specification-v15-executable-tag-and-hierarchy-constraints) above).
Specification v1.6 (see [Specification v1.6: Character
Replacements](#specification-v16-character-replacements) above) is the sixth, driven by
the AWS Convention Packs' naming policy. Specification v1.7 (see [Specification v1.7:
Resource-Type Naming Overrides](#specification-v17-resource-type-naming-overrides)
above) is the seventh, driven by the Convention Pack catalog's single-resource-type
packs. Specification v1.8 (see [Specification v1.8: Provider-Mandated Name
Suffixes](#specification-v18-provider-mandated-name-suffixes) above) is the eighth,
driven by the Amazon S3 account regional namespace. Future changes should
follow these principles:

- **Implementation first** — build the Reference Evaluator, a Resource Definition
  catalog, executable Convention Packs, and adapters before revisiting conceptual
  models.
- **Evidence over speculation** — only propose a conceptual change when real
  implementation work demonstrates the current model cannot represent a valid
  scenario, not because a theoretical improvement seems plausible.
- **Backward compatibility whenever possible** — prefer additive, non-breaking changes
  to existing concepts, schemas, and Specification Artifacts.
- **Semantic versioning** — conceptual changes that break compatibility require a new
  major Specification version (see
  [`AGENTS.md`](../AGENTS.md#compatibility-and-versioning)).
- **No conceptual changes without demonstrated need** — do not redesign a Concept
  documented here unless implementation evidence justifies it.
