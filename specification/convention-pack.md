# Convention Pack

A Convention Pack is the Specification artifact that answers:

**Purpose:** "How should this organization project canonical models into
platform-specific conventions?"

Convention Packs define organizational policy. They do not define technical platform
constraints, and they do not implement naming. A Convention Pack describes *how*
[Resource Identity](./resource-identity.md) and
[Governance Context](./governance-context.md) should be projected into names, tags,
labels, and annotations — not what those models are, and not the technical rules a
platform imposes on a resource type.

A Convention Pack is selected explicitly by a [Naming Request](./naming-request.md),
using its `convention` field:

```yaml
convention: aws-workload-default
```

The identifier selects the Convention Pack; it does not embed the pack's contents in
the request. The selected Convention Pack is then consumed by
[Context Resolution](./context-resolution.md) and by
[Convention Evaluation](./convention-result.md#convention-evaluation-pipeline).

## Composed from reusable convention dimensions

A Convention Pack remains the single Specification Artifact selected by a Naming
Request's `convention` field — callers select one effective Convention Pack, never three
independent policies. Internally, however, an effective Convention Pack may be
assembled from reusable convention dimensions, so that stable convention is written once and
reused across many effective packs instead of being redefined for every organization,
product, or platform combination:

```text
Convention Pack
├── Platform Convention
├── Organization Convention
└── Deployment Convention
```

- **[Platform Convention](./policies/platform-convention.md)** — how conventions are projected
  for a target infrastructure platform (for example, AWS, Azure, or Kubernetes).
- **[Organization Convention](./policies/organization-convention.md)** — how an organization
  structures and governs its infrastructure platforms (for example, an AWS Organization
  managed through Control Tower, or an Azure Landing Zone).
- **[Deployment Convention](./policies/deployment-convention.md)** — the workload purpose,
  tenancy, isolation, and optional service-tier mapping used by a product or platform
  (for example, an internal workload or a SaaS product).

A concrete Convention Pack may reference, extend, or compose these reusable policy
artifacts, but resolving that composition into a single effective Convention Pack is a
Specification Artifact concern — it happens when the effective Convention Pack is
authored, not as an additional runtime processing stage. The Specification continues to
have exactly two processing stages, Context Resolution and Convention Evaluation (see
[`context-resolution.md`](./context-resolution.md) and
[`convention-result.md`](./convention-result.md#convention-evaluation-pipeline));
composing Platform Convention, Organization Convention, and Deployment Convention into an
effective Convention Pack is not a third stage.

Because these dimensions are independent, the same Deployment Convention can be
composed with different Platform Convention and Organization Convention dimensions to
target different platforms — see
[Deployment Convention: Cross-platform reuse](./policies/deployment-convention.md#cross-platform-reuse).

This document does not define a composition or merge algorithm for these dimensions,
consistent with [Out of scope](#out-of-scope) below.

## Responsibilities

A Convention Pack may define the following, each described briefly below.

**Identity defaults** — default values for Resource Identity attributes that are not
supplied on the Naming Request and cannot be resolved from shared context, allowing a
caller to omit organizationally stable values on every request.

**Governance defaults** — default values for Governance Context attributes, including a
default Governance Profile to apply when the caller does not select one explicitly (see
[`governance-context.md`](./governance-context.md)).

**Required attributes** — which Resource Identity and Governance Context attributes must
be available before Convention Evaluation can proceed, so that incomplete requests are
rejected consistently rather than producing partial or ambiguous output.

**Naming component ordering** — the order in which resolved identity components appear
in a generated name, so that names are structured predictably across every resource
produced under the pack. Formalized normatively in Specification v1.1 (see
[Naming projections](#naming-projections) below).

**Separator** — the literal text, if any, inserted between adjacent naming components
when they are joined into a generated name. New in Specification v1.1 (see
[Naming projections](#naming-projections) below).

**Casing** — the case transformation, if any, applied to each naming component's value
before it is joined into a generated name. New in Specification v1.1 (see
[Naming projections](#naming-projections) below).

**Abbreviations** — the shortened forms used to represent identity components in
generated names, keeping names within practical length limits while remaining
recognizable. Formalized normatively in Specification v1.1 (see
[Naming projections](#naming-projections) below).

**Normalization rules** — how resolved values should be conformed to the pack's naming
style before being combined into a generated name, independently of any technical
constraint imposed by a platform. Casing and separator handling are formalized
separately above, and Specification v1.6 adds single-character substitution (see
[Character replacements](#character-replacements-specification-v16) below); general
normalization beyond that (for example, whitespace collapsing or diacritic stripping)
remains conceptual and undefined (see [Specification v1.6
Non-Goals](./README.md#specification-v16-non-goals)).

**Resource-type naming overrides** — a different naming projection for specific
resource types whose names follow another structure than the rest of the pack (for
example, a path, or a name that must include the deployment scope). New in
Specification v1.7 (see [Naming projections](#naming-projections) below).

**Metadata projection rules** — how resolved Resource Identity and Governance Context
attributes map onto platform-specific tags, labels, and annotations. Formalized
normatively for tags in Specification v1.3 (see [Metadata
projections](#metadata-projections) below).

**Context authority rules** — which Evaluation Context source is considered
authoritative for a specific canonical attribute whenever more than one source could
supply it (see [Context authority rules](#context-authority-rules) below).

**Override policy** — which attributes may or may not be overridden on a Naming Request,
and what validation applies to an override when it is allowed (see
[Override policy](#override-policy) below).

## What a Convention Pack must NOT define

A Convention Pack must not define:

- provider technical constraints;
- maximum name lengths;
- allowed provider characters;
- uniqueness algorithms;
- resource placement constraints (for example, requiring a specific region for a
  resource type; see [`resource-definition.md`](./resource-definition.md#placement-constraints));
- provider API behaviour;
- implementation details;
- adapter logic.

These responsibilities belong to [Resource Definition](./resource-definition.md), which
describes the technical rules and placement constraints a resource type must respect, or
to adapters, which translate a Convention Result into a tool-specific interface. A
Convention Pack decides *how organizational policy is projected*; a Resource Definition
decides *what a platform technically allows and where a resource may exist*. Confusing
the two would let organizational policy silently depend on provider-specific technical
limits, and would prevent the same Convention Pack from being reused unchanged across
platforms.

This restriction applies equally to every reusable convention dimension a Convention Pack
may compose — [Platform Convention](./policies/platform-convention.md),
[Organization Convention](./policies/organization-convention.md), and
[Deployment Convention](./policies/deployment-convention.md) alike (see
[Composed from reusable convention dimensions](#composed-from-reusable-convention-dimensions)
above).

## Relationship with the other concepts

**Naming Request** — a Naming Request selects a Convention Pack explicitly via its
`convention` field. The Naming Request does not contain the pack's contents; it only
references the pack by identifier (see [`naming-request.md`](./naming-request.md)).

**Resource Identity** — a Convention Pack supplies identity defaults and required
attributes, and defines how a resolved Resource Identity is projected into a generated
name. It does not alter what Resource Identity fundamentally is (see
[`resource-identity.md`](./resource-identity.md)).

**Governance Context** — a Convention Pack supplies governance defaults, including an
optional default Governance Profile, and defines how a resolved Governance Context is
projected into tags, labels, and annotations. It does not replace Governance Context
(see [`governance-context.md`](./governance-context.md)).

**Context Resolution** — a Convention Pack is one of the inputs Context Resolution
combines, alongside the Naming Request and shared context, to produce a complete
Resource Identity and Governance Context (see
[`context-resolution.md`](./context-resolution.md)).

**Resource Definition** — a Convention Pack and a Resource Definition are consulted
together during Convention Evaluation, but they answer different questions: a Convention
Pack defines organizational projection policy, while a Resource Definition defines
technical constraints for a resource type (see
[`resource-definition.md`](./resource-definition.md)).

**Convention Result** — a Convention Pack's naming, metadata projection, and override
policy determine much of the generated name, tags, labels, and annotations that appear
in the final Convention Result (see [`convention-result.md`](./convention-result.md)).

## Convention Pack lifecycle

The conceptual lifecycle of a Convention Pack, from selection to output, is:

```text
Naming Request + Convention Pack
    -> Context Resolution
        -> Resource Identity + Governance Context
            -> Convention Evaluation (with Resource Definition)
                -> Convention Result
```

A Convention Pack is selected by the Naming Request's `convention` field, but it is an
input to Context Resolution alongside the Naming Request, not a step between them:
Context Resolution is the only processing stage that consumes both. This describes the
conceptual order in which a Convention Pack participates in producing a Convention
Result. It does not describe an implementation, execution runtime, or API.

Convention Pack composition is the primary reuse mechanism in this iteration. This
document does not define a Convention Pack inheritance model; if inheritance is
reintroduced later, it must remain separate from the reusable convention dimensions and
their composition rules.

## Convention Pack naming

Effective Convention Pack identifiers should be clear about which convention dimensions
they compose. Examples of effective, composed Convention Pack identifiers:

```text
corporate-aws-internal
product-a-aws-saas-shared
product-b-aws-saas-trial
product-b-aws-saas-standard
product-b-aws-saas-enterprise
product-b-azure-saas-enterprise
product-b-kubernetes-saas-enterprise
```

These identifiers represent effective, composed conventions — for example,
`product-b-aws-saas-enterprise` composes an AWS Platform Convention, `product-b`'s AWS
Organization Convention, and a Deployment Convention that maps the Enterprise service
tier to dedicated isolation.
They do not encode individual tenant names or dynamically generated deployment scopes:
every Enterprise tenant of `product-b` on AWS is named through the same
`product-b-aws-saas-enterprise` Convention Pack, with the tenant's dedicated deployment
scope supplied as Provisioning Context rather than encoded in the pack's identifier (see
[`context-resolution.md`](./context-resolution.md#evaluation-context)).
See [`policies/deployment-convention.md`](./policies/deployment-convention.md#illustrative-scenarios)
for the scenarios these examples illustrate.

This document does not standardize the exact naming syntax for effective Convention
Pack identifiers; the examples above illustrate the composition, not a required naming
grammar.

## Required attributes

A Convention Pack may declare which Resource Identity and Governance Context attributes
must be available before Convention Evaluation proceeds. Examples include
`organizational.system`, `deployment.environment`, and `functional.resource_type`. This
is the conceptual place where mandatory fields are defined for a given organizational
context — it is not encoded in the Naming Request, Resource Identity, or Governance
Context JSON Schemas, since the same canonical models may have different required
attributes under different Convention Packs.

Specification v1.7 lets a Convention Pack require further attributes for a specific
resource type only (see [Resource-type naming
overrides](#resource-type-naming-overrides-specification-v17)). Specification v1.8
lets it also require `runtime.provider_scope_id`, which is neither a Resource Identity
nor a Governance Context attribute (see [Provider Scope ID naming
component](#provider-scope-id-naming-component-specification-v18)).

## Naming projections

A Convention Pack defines how a resolved canonical identity is projected into a
generated name. Specification v1.0 only described this responsibility in prose;
Specification v1.1 adds the normative rules below — additively, without redefining what
a Convention Pack fundamentally is — so that a generated name is deterministic and does
not depend on an implementation's own, unstated choices (see
[`docs/architecture/convention-evaluation-executability.md`](../docs/architecture/convention-evaluation-executability.md)
for the gap analysis that motivated this addition, and [Specification v1.1: Executable
Naming](./README.md#specification-v11-executable-naming) for the full scope and delta).

### Canonical attribute references

A naming rule refers to a Resource Identity attribute using a **canonical attribute
reference**: a dotted path of the form `<plane>.<attribute>`, where `<plane>` is one of
`organizational`, `deployment`, or `functional`, and `<attribute>` is one of that
plane's attributes, as defined in the closed vocabulary in
[`resource-identity.md#canonical-attribute-references`](./resource-identity.md#canonical-attribute-references).
Governance Context attributes are not part of this vocabulary: Governance Context
participates only in [Metadata projections](#metadata-projections), never in naming, so
a naming rule that references a Governance Context attribute is invalid.

Specification v1.8 adds one naming reference that is not a canonical attribute
reference: `runtime.provider_scope_id` (see [Provider Scope ID naming
component](#provider-scope-id-naming-component-specification-v18)).

### Component ordering

`naming_component_order` declares, as an ordered list of canonical attribute
references, exactly which Resource Identity attributes appear in a generated name, and
in what order. Rendering order always matches declaration order.

- A reference outside the closed canonical attribute vocabulary is invalid, with one
  exception since Specification v1.8: `runtime.provider_scope_id`.
- A reference listed more than once is invalid.
- An absent optional component (one not listed in [Required
  attributes](#required-attributes)) is omitted from the generated name entirely,
  together with the separator that would otherwise surround it.
- An absent required component prevents a name from being generated at all for that
  resource (see [Naming rule execution order](#naming-rule-execution-order) below).
- `naming_component_order` remains optional: when it is absent, or an empty list, no
  naming components are declared, and no name is generated for resources projected
  under that Convention Pack — this matches the existing behavior of the Reference
  Evaluator's resource projection.
- Literal (fixed-text) naming components are not introduced in Specification v1.1: no
  implementation evidence demonstrated a need for one, and introducing one
  speculatively would be inconsistent with this Specification's evidence-driven
  evolution principle (see [`README.md#future-evolution`](./README.md#future-evolution)).
  Specification v1.4 adds only a leading literal, [`prefix`](#prefix-specification-v14),
  demonstrated necessary by hierarchical AWS Systems Manager parameter names.
  Specification v1.8 adds a trailing literal, [`suffix`](#suffix-specification-v18),
  demonstrated necessary by Amazon S3 account regional bucket names.

### Separator

`separator` is a new, optional string a Convention Pack declares to join adjacent
naming components. It may be any string, including the empty string, and is not
restricted to a single character. When `separator` is omitted, its value is the empty
string: naming components are concatenated directly, with nothing inserted between
them. No particular separator (for example `-`) is assumed by the Specification; a
Convention Pack that wants one declares it explicitly, keeping the naming rule itself
platform-independent.

The separator is inserted only between two components that both appear in the final,
already-filtered sequence (see [Naming rule execution
order](#naming-rule-execution-order)): an omitted optional component never leaves a
leading, trailing, or doubled separator, because the join step only runs after absent
optional components have already been removed. The Specification does not sanitize a
naming component's own resolved or abbreviated value: if that value happens to already
contain the separator's exact characters, the rendered name will contain them too —
this is a concern for a resolved attribute value, a Resource Definition constraint, or a
Convention Pack's explicit [character
replacements](#character-replacements-specification-v16), not for separator semantics
themselves.

### Casing

`casing` is a new, optional field selecting one of a small, closed set of casing
transformations applied to each naming component's value:

| Value | Effect |
| --- | --- |
| `preserve` | The component's value is used exactly as resolved (and, if applicable, abbreviated — see [Abbreviations](#abbreviations)); no case transformation is applied. |
| `lower` | The component's value is mapped to lowercase using the Unicode Default Case Conversion algorithm's lowercase mapping, applied without regard to locale. |
| `upper` | The component's value is mapped to uppercase using the Unicode Default Case Conversion algorithm's uppercase mapping, applied without regard to locale. |

`casing` defaults to `preserve` when omitted, so a Convention Pack that does not
declare a casing rule generates names using resolved values exactly as they appear in
Resource Identity. No other casing style (for example `camelCase`, `PascalCase`,
`snake_case`, or title case) is defined in Specification v1.1: none was demonstrated
necessary to make naming deterministically executable, and adding one speculatively
would exceed this version's scope (see [Specification v1.1:
Scope](./README.md#scope)).

The Unicode Default Case Conversion algorithm (Unicode Standard, Chapter 3, "Default
Case Algorithms") is locale-insensitive but is not restricted to one-to-one code point
mappings: it applies every locale-insensitive mapping in both `UnicodeData.txt` and
`SpecialCasing.txt`, so a single input code point can map to more than one output code
point (for example, `ß` U+00DF uppercases to the two-character sequence `SS`, and `İ`
U+0130 lowercases to the two-character sequence `i` + U+0307 COMBINING DOT ABOVE). This
is a deliberately different, broader algorithm than the "Unicode simple case mapping"
referenced by earlier drafts of this section, which is restricted to the strictly
one-to-one mappings in `UnicodeData.txt` alone and would leave code points such as `ß`
unchanged. `casing: lower` and `casing: upper` are defined in terms of Default Case
Conversion, rather than the stricter simple case mapping, because Default Case
Conversion is the Unicode Standard's own general-purpose, locale-independent case
conversion algorithm; requiring the stricter simple mapping instead would silently
exclude well-formed one-to-many mappings such as `ß` → `SS` for no normative reason. See
[`docs/architecture/convention-evaluation-executability.md#casing-semantics`](../docs/architecture/convention-evaluation-executability.md#casing-semantics)
for the cross-runtime, non-normative evidence (ECMA-262, the Unicode Character Encoding
Stability Policies, and the current Reference Evaluator's conformance) that motivated
this choice.

Casing applies to each naming component's final per-component value — after
abbreviation substitution and character replacement, if any (see [Naming rule
execution order](#naming-rule-execution-order)) — never to `separator` itself, which is
always inserted verbatim.

### Abbreviations

`abbreviations` maps a canonical attribute reference to an exact-match table of
resolved values and their abbreviated forms:

```yaml
abbreviations:
  deployment.environment:
    production: prd
    development: dev
  functional.resource_type:
    aws_s3_bucket: s3
```

- The outer key is a canonical attribute reference; an outer key outside the closed
  vocabulary is invalid, the same as an invalid `naming_component_order` entry.
- The inner key is the exact, case-sensitive resolved value of that attribute. Matching
  is exact-string only: no prefix, substring, wildcard, or pattern matching is defined.
- At most one abbreviation can ever apply to a given component, because the mapping is
  keyed uniquely by the pair of attribute and value; there is no ambiguity to resolve
  between competing abbreviations.
- When no mapping exists for a component's attribute, or no entry matches its exact
  resolved value, the component's original resolved value is used unchanged. This is
  the only fallback behavior; it is not itself a warning or a failure.
- Abbreviation is applied before casing (see [Naming rule execution
  order](#naming-rule-execution-order)): an abbreviation's mapped value is itself
  subject to the Convention Pack's `casing` rule, exactly like an unabbreviated resolved
  value, so a Convention Pack only declares one casing rule for the whole name, not one
  per abbreviation entry.
- Abbreviation is also applied before [character
  replacement](#character-replacements-specification-v16), so an inner key always
  matches the original resolved value, and an abbreviated value is itself subject to
  character replacement.

This is a shape change from how Specification v1.0 sketched `abbreviations`, called out
explicitly in [Delta from Specification
v1.0](./README.md#delta-from-specification-v10): v1.0 never made abbreviations
executable, no Reference Evaluator code reads the field today, and no concrete
Convention Pack defines one (see
[`docs/architecture/convention-evaluation-executability.md`](../docs/architecture/convention-evaluation-executability.md)).
Formalizing the field for the first time, rather than reusing an under-specified shape
that was never exercised, is treated as the smaller-risk option.

### Prefix (Specification v1.4)

`prefix` is a new, optional string a Convention Pack declares to place literal text
before the first naming component. When omitted, its value is the empty string.

- `prefix` is inserted verbatim: casing and abbreviations never apply to it, the same
  way they never apply to `separator`.
- `prefix` is prepended only to a generated name. When no name is generated (no
  naming components are declared, or a required naming component is absent), there is
  no name to prefix.
- Specification v1.4 defined no other literal. Specification v1.8 adds
  [`suffix`](#suffix-specification-v18); there is still no literal between components.

Evidence: an AWS Systems Manager parameter in a hierarchy "must include a leading
forward slash character (/)" (see `packages/catalog/src/aws/ssm-parameter.ts`). With
`separator: "/"` alone, a pack can render `lamassu/dev/dns-validation`, which AWS
treats as not fully qualified; `prefix: "/"` renders `/lamassu/dev/dns-validation`.

### Character replacements (Specification v1.6)

`character_replacements` is a new, optional mapping a Convention Pack declares to
substitute individual characters in each naming component's value:

```yaml
character_replacements:
  "_": "-"
```

- Each key is exactly one Unicode code point. An empty key, or a key of more than one
  code point, is invalid.
- Each value is the literal replacement text, inserted verbatim. It may be any string,
  including the empty string.
- Replacement is a single pass over a component's value: every code point is examined
  exactly once, in order, and is replaced by its mapped value when one is declared, or
  kept unchanged otherwise. Replacement output is never examined again, so replacements
  never cascade or recurse, and declaration order never affects the result (for
  example, `{"_": "-", "-": "_"}` swaps the two characters).
- Matching is exact code-point equality: it is case-sensitive, and no Unicode
  normalization is applied before matching.
- Replacement applies to every present naming component's value, wherever that value
  came from: the Naming Request, Evaluation Context, a Convention Pack default, or an
  abbreviation. It runs after abbreviation, so abbreviation entries keep matching the
  original resolved value, and before casing, so casing also applies to replacement
  output (see [Naming rule execution order](#naming-rule-execution-order)).
- Replacement never applies to `separator`, `prefix`, or `suffix`, which stay verbatim. It never
  changes the resolved Resource Identity, Governance Context, Evaluation Context, or tag
  values (see [Tag projections](#tag-projections)): only the generated name is affected.
- A component whose value becomes empty is still present: it is not omitted, and its
  surrounding separators remain. No separator collapsing, trimming, or truncation is
  applied.
- When `character_replacements` is absent or empty, no replacement applies, and the
  generated name is exactly what Specification v1.5 generates.
- When any key is invalid, no name is generated, and each invalid key is reported as a
  validation failure, the same way a duplicate `naming_component_order` reference is
  (see [Component ordering](#component-ordering)).

Character replacement is organizational naming policy, not a platform constraint. It
does not relax or replace any Resource Definition constraint, which still validates the
generated name afterwards. For example, AWS allows `_` in an IAM role name, and the
`aws_iam_role` Resource Definition still declares it; a pack that replaces `_` only
chooses not to use it.

Evidence: `aws-workload-default` rendered `functional.resource_type` verbatim, mixing
its `-` separator with `_` (for example,
`telemetry-platform-ingestion-prod-aws_iam_role`), and passed caller-supplied
underscores through unchanged. The organizational naming policy for AWS infrastructure
names uses `-` only. `abbreviations` cannot express that policy: it matches exact
values only, so it cannot cover caller-supplied values such as
`functional.service: data_ingestion`.

### Resource-type naming overrides (Specification v1.7)

`naming_overrides` is a new, optional mapping a Convention Pack declares to give
specific resource types a different naming projection from the rest of the pack:

```yaml
naming_overrides:
  aws_ssm_parameter:
    naming_component_order:
      - organizational.system
      - deployment.environment
      - functional.service
    separator: "/"
    prefix: "/"
    character_replacements: {}
  aws_s3_bucket:
    naming_component_order:
      - deployment.deployment_scope
      - organizational.system
      - functional.service
      - deployment.environment
      - functional.resource_type
    additional_required_attributes:
      - deployment.deployment_scope
```

- Each key is a resource type: the exact, case-sensitive resolved value of
  `functional.resource_type`. Matching is exact-string only: no prefix, wildcard,
  category, platform, or pattern matching is defined, and no condition on any other
  attribute.
- Each value is an **override**. It may declare only these fields:
  `naming_component_order`, `separator`, `prefix`, `character_replacements`, and
  `additional_required_attributes`, and, since Specification v1.8, `suffix` and
  `abbreviations`. Any other field is invalid.
- At most one override is selected for a resource: the one whose key equals its
  resolved `functional.resource_type`. When `functional.resource_type` is not resolved,
  or no key equals it, no override is selected and the pack-level fields apply
  unchanged.
- An overriding field replaces the pack-level field of the same name as a whole; the
  two are never merged. An override's `naming_component_order` is the complete order
  for that resource type, and its `character_replacements` is the complete mapping, so
  `character_replacements: {}` means no replacement. Its `abbreviations` is likewise the
  complete mapping, so an attribute it leaves out is not abbreviated for that resource
  type. A field the override does not declare keeps its pack-level value.
- An override's `naming_component_order` may be the empty list, in which case no name
  is generated for that resource type (see [Component ordering](#component-ordering)).
- `additional_required_attributes` lists attributes that are required for that
  resource type in addition to the pack's [required attributes](#required-attributes),
  using the same references. An override can add a requirement but can never remove
  one. An absent additional required attribute is reported the same way as any other
  unresolved required attribute.
- Each overriding field follows the validity rules of its pack-level counterpart (see
  [Naming fields](#naming-fields)); `additional_required_attributes` follows
  `required_attributes`. An invalid selected override is reported the same way an
  invalid pack-level field is: no name is generated, and each problem is a validation
  failure.
- Only the selected override affects a result. An override for another resource type,
  valid or not, never changes it. A key that no evaluated resource uses has no effect,
  so a Convention Pack does not need to know which Resource Definitions exist.
- `casing`, tag projections, identity and governance defaults, override policy, and
  context authority rules cannot be overridden: they stay pack-wide. Specification
  v1.7 also kept `abbreviations` pack-wide, because it is already keyed by resolved
  value. Specification v1.8 lets an override declare it, because one resource type may
  need a value in full that the rest of the pack abbreviates (see the evidence under
  [Provider Scope ID naming
  component](#provider-scope-id-naming-component-specification-v18)).
- An override changes only the generated name, and a tag projected from
  `outputs.name`. It never changes the resolved Resource Identity, Governance Context,
  or any other tag value.

A naming override is organizational naming policy, not a platform constraint. It is
keyed by resource type the same way an `abbreviations` table for
`functional.resource_type` already is. It does not declare, relax, or replace any
Resource Definition constraint, which still validates the generated name afterwards.

Evidence: four of the seven concrete Convention Packs exist only because one resource
type needs a different naming projection from the rest of its platform, so a caller
has to select a pack per resource:

| Convention Pack | Resource type | Fields that differ from its base pack |
| --- | --- | --- |
| `aws-ssm-parameter-path` | `aws_ssm_parameter` | `naming_component_order`, `separator`, `prefix`, `character_replacements` |
| `aws-workload-scoped` | `aws_s3_bucket` | `naming_component_order`, `required_attributes` |
| `azure-workload-compact` | `azure_key_vault` | `naming_component_order` |
| `azure-workload-underscore` | `azure_compute_gallery` | `separator` |

Those are the fields an override may declare, with `required_attributes` in its
additive form, `additional_required_attributes`.

### Suffix (Specification v1.8)

`suffix` is a new, optional string a Convention Pack declares to place literal text
after the last naming component. When omitted, its value is the empty string.

- `suffix` is inserted verbatim: casing, abbreviations, and character replacements
  never apply to it, the same way they never apply to `separator` or `prefix`.
- `separator` is not inserted before `suffix`. A pack that wants one includes it in
  the literal, for example `suffix: "-an"`.
- `suffix` is appended only to a generated name. When no name is generated (no naming
  components are declared, or a required naming component is absent), there is no
  name to append it to.
- A [resource-type naming
  override](#resource-type-naming-overrides-specification-v17) may declare `suffix`.
- There is still no literal between components.

The evidence is the same as for the Provider Scope ID naming component below.

### Provider Scope ID naming component (Specification v1.8)

`runtime.provider_scope_id` is a new naming component reference. It resolves to the
Provider Scope ID: the provider-generated technical identifier of the deployment
scope, such as an AWS Account ID, supplied by Runtime Context or Provisioning Context
(see
[`context-resolution.md`](./context-resolution.md#deployment-scope-versus-provider-scope-id)).

- It is the only naming component reference outside Resource Identity. It may be
  listed in `naming_component_order`, in `required_attributes`, and in an override's
  `additional_required_attributes`. It is invalid anywhere else: it is not a
  [metadata source reference](#metadata-source-references) or an `abbreviations` key.
- Only Runtime Context, or its Provisioning Context specialization, supplies it. A
  Naming Request, an `overrides` block, a Convention Pack default, and the shared
  contexts cannot, so there is no precedence to resolve.
- It is classified like any other naming component: an absent optional one is
  omitted with its separator, and an absent required one prevents a name from being
  generated and is reported as an unresolved required attribute.
- No abbreviation applies to it, because `abbreviations` is keyed by canonical
  attribute references. Character replacement and casing apply to its value as to any
  other component.
- The Provider Scope ID is still not part of Resource Identity. It appears in a
  Convention Result only inside the generated name, and a tag projected from
  `outputs.name`.

A Provider Scope ID should still not normally be part of a generated name: it is
opaque and provider-specific, and a logical `deployment.deployment_scope` remains the
right component for a name a person chooses. A Convention Pack lists
`runtime.provider_scope_id` only when the platform itself requires that identifier in
the name.

Evidence: Amazon S3 recommends creating general purpose buckets in the account
regional namespace, where only the owning account can create a name. AWS fixes the
structure of such a name: "a bucket name prefix that you create, and a suffix that
contains your 12-digit AWS account ID, the AWS Region code, and ends with `-an`", and
"you must specify the full AWS Region code" (see
[General purpose bucket naming rules](https://docs.aws.amazon.com/AmazonS3/latest/userguide/bucketnamingrules.html)
and
[Namespaces for general purpose buckets](https://docs.aws.amazon.com/AmazonS3/latest/userguide/gpbucketnamespaces.html)).
No Convention Pack could render it: the Account ID is not a Resource Identity
attribute; a name could not end with the literal `-an`; and `aws-workload-compact`
abbreviates Region codes for the whole pack, which a naming override could not undo
for `aws_s3_bucket` alone.

### Naming rule execution order

Every step below uses the resource's **effective** naming fields: the pack-level
fields, with each field declared by the selected [resource-type naming
override](#resource-type-naming-overrides-specification-v17), if any, replacing its
pack-level counterpart. The effective required attributes are the pack's
`required_attributes` plus the selected override's `additional_required_attributes`.
Without a selected override, the effective fields are the pack-level fields.

A conforming implementation of Specification v1.1 naming rules produces the following
sequence, in this exact order, for every reference declared by
`naming_component_order`:

1. **Resolve** each canonical attribute reference against the resolved Resource
   Identity, and `runtime.provider_scope_id` against the Provider Scope ID (see
   [Provider Scope ID naming
   component](#provider-scope-id-naming-component-specification-v18)).
2. **Classify** each resolved reference: present; absent and optional (omit it and its
   surrounding separator in step 6); or absent and required (see [Required
   attributes](#required-attributes)) — in which case name generation fails for this
   resource: no `name` is produced, reported the same way Convention Evaluation already
   reports any other unresolved required attribute (see
   [`convention-result.md`](./convention-result.md#convention-evaluation-pipeline)).
3. **Apply abbreviation** to every present component's resolved value (see
   [Abbreviations](#abbreviations)).
4. **Apply character replacement** to every present component's, possibly
   abbreviated, value (see [Character
   replacements](#character-replacements-specification-v16)).
5. **Apply casing** to every present component's, possibly abbreviated and replaced,
   value (see [Casing](#casing)).
6. **Omit** every absent-and-optional component from the sequence.
7. **Join** the remaining, ordered per-component values using `separator` (see
   [Separator](#separator)), then prepend `prefix` and append `suffix`, if declared
   (see [Prefix](#prefix-specification-v14) and [Suffix](#suffix-specification-v18)).
8. The joined string is the resource's generated name, validated against the resource's
   Resource Definition constraints exactly as already described in
   [`convention-result.md`](./convention-result.md#convention-evaluation-pipeline).

No other order is conforming: two implementations that, for example, applied casing
before abbreviation could disagree on the generated name for identical input, which
would violate the deterministic-output principle this version exists to satisfy (see
[`README.md#architectural-principles`](../README.md#architectural-principles)).
Specification v1.1 does not change the validation step in point 8, and does not make
every Resource Definition constraint in it executable — see [Specification v1.1
Non-Goals](./README.md#specification-v11-non-goals). Specification v1.6 adds step 4
without reordering any other step. Specification v1.7 changes no step: it only selects
the effective fields the steps use. Specification v1.8 adds one reference to step 1
and the suffix to step 7, without adding or reordering a step.

### Naming fields

| Field | Required | Default | Invalid values |
| --- | --- | --- | --- |
| `naming_component_order` | No | No naming components declared; no name is generated | A reference that is neither a canonical attribute reference nor `runtime.provider_scope_id`; a duplicate reference |
| `separator` | No | `""` (components are concatenated directly) | None beyond being a string |
| `casing` | No | `preserve` | Any value other than `preserve`, `lower`, or `upper` |
| `abbreviations` | No | No abbreviation applies to any component | An outer key outside the canonical attribute vocabulary |
| `prefix` | No | `""` (nothing is prepended) | None beyond being a string |
| `suffix` | No | `""` (nothing is appended) | None beyond being a string |
| `character_replacements` | No | No replacement applies | A key that is not exactly one Unicode code point; a value that is not a string |
| `naming_overrides` | No | No override applies to any resource type | An override field other than `naming_component_order`, `separator`, `prefix`, `suffix`, `abbreviations`, `character_replacements`, or `additional_required_attributes`; an overriding field that is invalid by its pack-level rule |

### Naming rule examples

These are normative test vectors: given the `naming_component_order`, `separator`,
`casing`, and `abbreviations` shown, and the resolved Resource Identity attributes
shown, the generated `name` is exactly as shown.

**Minimal example** — every declared component present, no abbreviation, default
casing and separator:

```yaml
# Convention Pack naming rule
naming_component_order:
  - organizational.system
  - functional.service
  - functional.resource_type
separator: "-"

# Resolved Resource Identity (relevant attributes only)
organizational:
  system: telemetry-platform
functional:
  service: ingestion
  resource_type: aws_s3_bucket

# Generated name
name: telemetry-platform-ingestion-aws_s3_bucket
```

**Optional component absent** — `functional.component` is declared but not resolved for
this resource, so it and its surrounding separator are omitted:

```yaml
naming_component_order:
  - organizational.system
  - functional.service
  - functional.component
  - functional.resource_type
separator: "-"

organizational:
  system: telemetry-platform
functional:
  service: ingestion
  resource_type: aws_s3_bucket
# functional.component is not resolved for this resource

name: telemetry-platform-ingestion-aws_s3_bucket
```

**Abbreviation** — `deployment.environment` has a matching abbreviation entry:

```yaml
naming_component_order:
  - organizational.system
  - deployment.environment
  - functional.resource_type
separator: "-"
abbreviations:
  deployment.environment:
    production: prd

organizational:
  system: telemetry-platform
deployment:
  environment: production
functional:
  resource_type: aws_s3_bucket

name: telemetry-platform-prd-aws_s3_bucket
```

**Casing** — `casing: lower` normalizes an inconsistently-cased resolved value:

```yaml
naming_component_order:
  - organizational.system
  - functional.resource_type
separator: "-"
casing: lower

organizational:
  system: Telemetry-Platform
functional:
  resource_type: aws_s3_bucket

name: telemetry-platform-aws_s3_bucket
```

**Validation without truncation** — the generated name violates the Resource
Definition's `max_length`; Specification v1.1 reports this as a validation failure
instead of silently truncating the name (see [Specification v1.1
Non-Goals](./README.md#specification-v11-non-goals)):

```yaml
naming_component_order:
  - organizational.system
  - functional.service
  - functional.resource_type
separator: "-"

organizational:
  system: telemetry-platform
functional:
  service: ingestion-pipeline-orchestration
  resource_type: aws_s3_bucket

# Resource Definition:
#   max_length: 24
#   length_unit: code_points

name: telemetry-platform-ingestion-pipeline-orchestration-aws_s3_bucket
validation:
  valid: false
  failures:
    - message: "name exceeds max_length of 24 characters"
```

**Prefix** — `prefix` is prepended verbatim after joining, and an absent optional
component leaves no doubled separator:

```yaml
naming_component_order:
  - organizational.system
  - deployment.environment
  - functional.service
  - functional.component
  - deployment.instance
separator: "/"
casing: lower
prefix: "/"
abbreviations:
  deployment.environment:
    development: dev

organizational:
  system: Lamassu
deployment:
  environment: development
  instance: example-com
functional:
  component: dns-validation
# functional.service is not resolved for this resource

name: /lamassu/dev/dns-validation/example-com
```

**Character replacement** — `_` is replaced in every component, including a
caller-supplied value and an abbreviation's output, after abbreviation and before
casing:

```yaml
naming_component_order:
  - organizational.system
  - functional.service
  - deployment.environment
  - functional.resource_type
separator: "-"
casing: lower
abbreviations:
  deployment.environment:
    production: PRD_EU
character_replacements:
  "_": "-"

organizational:
  system: telemetry-platform
deployment:
  environment: production
functional:
  service: Data_Ingestion
  resource_type: aws_iam_role

name: telemetry-platform-data-ingestion-prd-eu-aws-iam-role
```

**Resource-type naming override** — one pack names three resource types. The override
selected by `functional.resource_type` replaces whole pack-level fields, while `casing`
and `abbreviations` stay pack-wide:

```yaml
naming_component_order:
  - organizational.system
  - functional.service
  - deployment.environment
  - functional.resource_type
separator: "-"
casing: lower
abbreviations:
  deployment.environment:
    production: prod
  functional.resource_type:
    aws_iam_role: role
    aws_s3_bucket: s3
character_replacements:
  "_": "-"
naming_overrides:
  aws_s3_bucket:
    naming_component_order:
      - deployment.deployment_scope
      - organizational.system
      - functional.service
      - deployment.environment
      - functional.resource_type
    additional_required_attributes:
      - deployment.deployment_scope
  aws_ssm_parameter:
    naming_component_order:
      - organizational.system
      - deployment.environment
      - functional.service
    separator: "/"
    prefix: "/"
    character_replacements: {}

organizational:
  system: telemetry-platform
deployment:
  deployment_scope: acme-data
  environment: production
functional:
  service: data_ingestion
```

| Resolved `functional.resource_type` | Generated name |
| --- | --- |
| `aws_iam_role` | `telemetry-platform-data-ingestion-prod-role` |
| `aws_s3_bucket` | `acme-data-telemetry-platform-data-ingestion-prod-s3` |
| `aws_ssm_parameter` | `/telemetry-platform/prod/data_ingestion` |

No override is declared for `aws_iam_role`, so the pack-level fields apply. If
`deployment.deployment_scope` were not resolved, the `aws_s3_bucket` resource would
get no name, and `deployment.deployment_scope` would be reported as an unresolved
required attribute; the other two names would be unchanged.

**Provider-mandated suffix** — an override ends one resource type's name with the
Provider Scope ID, the full location, and a literal. Its own `abbreviations` replaces
the pack-level mapping, so the location is not abbreviated in that name:

```yaml
naming_component_order:
  - organizational.system
  - functional.service
  - deployment.environment
  - deployment.location
  - functional.resource_type
separator: "-"
casing: lower
abbreviations:
  deployment.environment:
    production: prod
  deployment.location:
    eu-west-1: euw1
  functional.resource_type:
    aws_iam_role: role
character_replacements:
  "_": "-"
naming_overrides:
  aws_s3_bucket:
    naming_component_order:
      - organizational.system
      - functional.service
      - deployment.environment
      - runtime.provider_scope_id
      - deployment.location
    suffix: "-an"
    abbreviations:
      deployment.environment:
        production: prod
    additional_required_attributes:
      - runtime.provider_scope_id
      - deployment.location

organizational:
  system: telemetry-platform
deployment:
  environment: production
  location: eu-west-1
functional:
  service: data_ingestion

# Runtime Context
provider_scope_id: "123456789012"
```

| Resolved `functional.resource_type` | Generated name |
| --- | --- |
| `aws_iam_role` | `telemetry-platform-data-ingestion-prod-euw1-role` |
| `aws_s3_bucket` | `telemetry-platform-data-ingestion-prod-123456789012-eu-west-1-an` |

If Runtime Context supplied no Provider Scope ID, the `aws_s3_bucket` resource would
get no name, and `runtime.provider_scope_id` would be reported as an unresolved
required attribute; the `aws_iam_role` name would be unchanged.

## Metadata projections

A Convention Pack defines how resolved Resource Identity and Governance Context become
platform-specific metadata, such as AWS Tags, Azure Tags, Kubernetes Labels, and
Kubernetes Annotations, consistent with the metadata projection described in
[`governance-context.md`](./governance-context.md#metadata-projection).

Specification v1.0–v1.2 described this responsibility in prose only. Specification
v1.3 adds the normative rules below for **tags only** — additively, the same way
Specification v1.1 added naming rules — because a Terraform consumer of the
`terraform-external` bridge could not generate the tags it previously configured by
hand (see [Specification v1.3: Executable Tag
Projection](./README.md#specification-v13-executable-tag-projection) for the evidence,
scope, and Non-Goals). Labels and annotations remain conceptual.

### Metadata source references

A tag projection refers to the value it projects using a **metadata source
reference**, from a closed vocabulary:

- every canonical Resource Identity attribute reference (see [Canonical attribute
  references](#canonical-attribute-references));
- `governance.owner`, `governance.managed_by`, `governance.cost_center`, and
  `governance.profile` — the Governance Context attributes (see
  [`governance-context.md`](./governance-context.md#governance-attributes));
- `outputs.name` — the name generated for the resource by [Naming
  projections](#naming-projections), exactly as generated, or no value when no name
  is generated.

A reference outside this vocabulary is invalid. Governance Context references are
valid only in metadata projections; they remain invalid in naming rules.

`outputs.name` is a Convention Output, not a Resource Identity or Governance Context
attribute. It is the only Convention Output a tag may project, because some resource
types have no name argument at all: an AWS Certificate Manager certificate, for
example, is identified only by its ARN and domain name (see
`packages/catalog/src/aws/acm-certificate.ts`), so the AWS `Name` tag is the only
place its generated name can appear. Projecting the generated name keeps that tag
consistent with naming instead of leaving each consumer to copy it by hand.

### Tag projections

`tag_projections` is a new, optional mapping from a tag key to a metadata source
reference:

```yaml
tag_projections:
  Project: organizational.system
  Environment: deployment.environment
  Owner: governance.owner
```

- The tag key is emitted exactly as declared. An empty tag key is invalid.
- The tag value is the source's resolved value, exactly as resolved (for
  `outputs.name`, the name exactly as generated). Abbreviations, character
  replacements, casing, and separator are naming rules only (see [Naming
  projections](#naming-projections)); none of them is applied to a tag value, and no
  other normalization or truncation is applied.
- When the source has no resolved value, the tag is omitted. This is neither a
  validation failure nor a warning: whether an attribute must be available is decided
  only by [Required attributes](#required-attributes).
- Tags are emitted in `tag_projections` declaration order, so the serialized output is
  deterministic.
- A tag projection that declares an empty key or an invalid metadata source reference
  is reported as a validation failure, and that tag is omitted; every other declared
  tag is still projected.
- Tag projection does not depend on naming, except through `outputs.name`: every other
  tag is projected even when no name is generated.
- Projected tags appear in the Convention Result's `outputs.metadata.tags` (see
  [`convention-result.md`](./convention-result.md#convention-outputs)). When
  `tag_projections` is absent or empty, or no declared tag resolves, `outputs.metadata`
  is omitted.
- Tag keys and values are not validated by the Convention Pack. Since Specification
  v1.5, the selected Resource Definition may declare `tag_constraints` (for example,
  key or value length and allowed characters), and Convention Evaluation validates
  the projected tags against them (see
  [`resource-definition.md#tag-constraints`](./resource-definition.md#tag-constraints)).

A `tag_projections` entry is either a metadata source reference, as above, or an
object:

```yaml
tag_projections:
  Name:
    source: outputs.name
    only_when_resource_accepts_no_name: true
```

- `source` is required and is a metadata source reference, exactly like the string
  form.
- `only_when_resource_accepts_no_name` is optional and defaults to `false`. When
  `true`, the tag is projected only when the selected Resource Definition declares
  `accepts_name: false` (see
  [`resource-definition.md#name-acceptance-specification-v13`](./resource-definition.md#name-acceptance-specification-v13));
  otherwise it is omitted, which is neither a validation failure nor a warning. This
  lets a pack carry the generated name in a tag only for resource types that cannot
  carry it as their name.
- No other property is defined. An object without a valid `source` is invalid.

### Tag projection fields

| Field | Required | Default | Invalid values |
| --- | --- | --- | --- |
| `tag_projections` | No | No tags are projected | An empty tag key; a source outside the metadata source reference vocabulary; an object entry without a valid `source` |

### Tag projection examples

These are normative test vectors: given the `tag_projections` and resolved attributes
shown, the projected `tags` are exactly as shown.

**Verbatim values, absent source omitted** — `deployment.environment` is abbreviated
in the name, but not in the tag; `functional.component` is not resolved, so its tag is
omitted:

```yaml
naming_component_order:
  - organizational.system
  - deployment.environment
separator: "-"
casing: lower
abbreviations:
  deployment.environment:
    production: prod
tag_projections:
  Project: organizational.system
  Environment: deployment.environment
  Component: functional.component
  Owner: governance.owner

organizational:
  system: Telemetry-Platform
deployment:
  environment: production
governance:
  owner: platform-team

name: telemetry-platform-prod
tags:
  Project: Telemetry-Platform
  Environment: production
  Owner: platform-team
```

**Generated name** — `outputs.name` projects the name exactly as generated, including
its abbreviation and casing; when a required naming component is absent, no name is
generated and the `Name` tag is omitted:

```yaml
naming_component_order:
  - organizational.system
  - deployment.environment
  - functional.resource_type
separator: "-"
casing: lower
abbreviations:
  deployment.environment:
    production: prod
tag_projections:
  Name: outputs.name
  Environment: deployment.environment

organizational:
  system: telemetry-platform
deployment:
  environment: production
functional:
  resource_type: aws_acm_certificate

name: telemetry-platform-prod-aws_acm_certificate
tags:
  Name: telemetry-platform-prod-aws_acm_certificate
  Environment: production
```

**Only for resources that accept no name** — the same pack names an
`aws_acm_certificate` (Resource Definition `accepts_name: false`) and an
`aws_iam_role` (`accepts_name` omitted, so `true`):

```yaml
tag_projections:
  Name:
    source: outputs.name
    only_when_resource_accepts_no_name: true
  Environment: deployment.environment

# aws_acm_certificate
name: telemetry-platform-prod-aws_acm_certificate
tags:
  Name: telemetry-platform-prod-aws_acm_certificate
  Environment: production

# aws_iam_role
name: telemetry-platform-prod-aws_iam_role
tags:
  Environment: production
```

**Invalid source** — a reference outside the vocabulary is reported, and only that tag
is omitted:

```yaml
tag_projections:
  Project: organizational.system
  Cost: governance.budget

organizational:
  system: telemetry-platform

tags:
  Project: telemetry-platform
validation:
  valid: false
  failures:
    - message: 'tag_projections maps tag key "Cost" to unknown metadata source reference "governance.budget"'
```

## Context authority rules

A Convention Pack declares which Evaluation Context source is considered
authoritative for a specific canonical attribute whenever more than one Evaluation
Context source could supply it. This is different from precedence, which is a fixed,
Specification-wide resolution order (see
[`context-resolution.md`](./context-resolution.md#resolution-precedence)): authority is
attribute-specific organizational policy, declared per Convention Pack, about which
source's value should be trusted once several sources are available. Examples of
attributes a Convention Pack may declare authority rules for:

- `deployment.deployment_scope`;
- `deployment.platform`;
- `deployment.environment`;
- `deployment.location`;
- `organizational.tenant`.

Context authority rules influence resolution only: they determine which Evaluation
Context source Context Resolution trusts for a given attribute, but they never become
part of the resulting [Resource Identity](./resource-identity.md) or
[Governance Context](./governance-context.md) themselves — only the resolved attribute
value they helped select does.

Authority and protection are related but independent: a Convention Pack may declare an
attribute authoritative from a specific source without protecting it from override, or
protect an attribute without needing to declare an explicit authority rule for it (see
[Override policy](#override-policy) below and
[`context-resolution.md`](./context-resolution.md#precedence-authority-and-protection)).

Responsibilities are divided as follows:

- **Convention Pack** declares which Evaluation Context source is authoritative for a
  given attribute, and declares whether that attribute is protected from override.
- **Context Resolution** applies the authority and protection rules a Convention Pack
  declares; it does not decide them itself (see
  [`context-resolution.md`](./context-resolution.md#precedence-authority-and-protection)).
- **Convention Evaluation** validates the resulting resolved model against Resource
  Definition constraints and Specification rules.

## Override policy

A Convention Pack may define which attributes are overridable, which are protected from
being overridden, and what validation policy applies to an allowed override. The
responsibilities are divided as follows:

- **Context Resolution** accepts overrides supplied in a Naming Request's `overrides`
  block (see [`context-resolution.md`](./context-resolution.md#overrides)).
- **Convention Packs** decide whether a given attribute is allowed to be overridden at
  all.
- **Convention Evaluation** validates an allowed override against Resource Definition
  constraints and Specification rules before it is used.

## Versioning

Convention Packs are versioned independently of the Specification itself. Changing a
Convention Pack's required attributes, abbreviations, character replacements, component
ordering, separator, casing, naming overrides, or metadata projections may change the generated name, tags, labels, or
annotations for resources that already exist, which is a potentially breaking change. Convention Packs therefore
follow [Semantic Versioning](https://semver.org/), consistent with how the rest of the
Specification treats naming algorithms, abbreviations, and generated outputs (see
[`AGENTS.md`](../AGENTS.md#compatibility-and-versioning)).

## Out of scope

This document defines the *concept* of a Convention Pack only. It intentionally does
not define:

- actual Convention Packs (for example, `aws-workload-default`);
- concrete Platform Convention, Organization Convention, or Deployment Convention artifacts
  (see [`policies/`](./policies/));
- YAML or JSON syntax for expressing a Convention Pack or any of its composed policy
  dimensions;
- a JSON Schema for Convention Packs or any of its composed policy dimensions;
- an inheritance algorithm;
- a composition or merge algorithm for Platform Convention, Organization Convention, and
  Deployment Convention;
- any implementation.

These are left for a later iteration of the Specification, once the conceptual model has
been validated.

## Where Convention Pack fits

See the canonical pipeline diagram in
[`specification/README.md`](./README.md#architecture). Convention Pack is an input to
Context Resolution, alongside the Naming Request and Evaluation Context — it is not
itself a processing stage. The pipeline has exactly two processing stages, Context
Resolution and Convention Evaluation; every other concept, including Convention Pack, is
a domain model or Specification artifact consumed by one of those two stages.
