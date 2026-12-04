import type {
  ConventionOutputs,
  ConventionPack,
  ConventionResult,
  ConventionValidation,
  ConventionValidationFailure,
} from "../../model/index.js";
import type { ConventionEvaluationInput } from "../contracts/convention-evaluation-input.js";
import { projectResource } from "../resource-projection/index.js";
import { projectTags } from "./metadata/index.js";
import {
  applyNamingOverride,
  evaluateName,
  findInvalidCharacterReplacementKeys,
} from "./naming/index.js";
import { resolveRequiredAttributeReference } from "./resolve-attribute-reference.js";
import {
  validatePlacementConstraints,
  validateRenderingConstraints,
  validateTagConstraints,
} from "./resource-constraints/index.js";

/**
 * Finds every canonical attribute reference that `naming_component_order` lists more
 * than once, per `specification/convention-pack.md#naming-projections` ("A reference
 * listed more than once is invalid."). Each duplicated reference is reported exactly
 * once, in the order its second occurrence is encountered while scanning `order`
 * left-to-right, so the result — and therefore every `ConventionValidationFailure`
 * derived from it — is deterministic for a given `order`.
 */
function findDuplicateNamingComponentOrderReferences(
  order: ReadonlyArray<string>,
): ReadonlyArray<string> {
  const seen = new Set<string>();
  const duplicates: string[] = [];

  for (const attribute of order) {
    if (seen.has(attribute)) {
      if (!duplicates.includes(attribute)) {
        duplicates.push(attribute);
      }
      continue;
    }
    seen.add(attribute);
  }

  return duplicates;
}

function explain(
  conventionPack: ConventionPack,
  requiredAttributes: ReadonlyArray<string>,
  missing: ReadonlyArray<string>,
  duplicateNamingReferences: ReadonlyArray<string>,
  invalidReplacementKeys: ReadonlyArray<string>,
  namingOverrideFailures: ReadonlyArray<ConventionValidationFailure>,
  renderingConstraintFailures: ReadonlyArray<ConventionValidationFailure>,
  placementConstraintFailures: ReadonlyArray<ConventionValidationFailure>,
  tagProjectionFailures: ReadonlyArray<ConventionValidationFailure>,
): string {
  const requiredAttributesSummary =
    requiredAttributes.length === 0
      ? `Convention pack "${conventionPack.id}" declares no required attributes.`
      : missing.length === 0
        ? `All ${requiredAttributes.length} required attribute(s) declared by convention pack "${conventionPack.id}" were resolved.`
        : `${missing.length} of ${requiredAttributes.length} required attribute(s) declared by ` +
          `convention pack "${conventionPack.id}" could not be resolved: ${missing.join(", ")}.`;

  const duplicateNamingReferencesSummary =
    duplicateNamingReferences.length === 0
      ? ""
      : ` The naming_component_order declared by convention pack "${conventionPack.id}" lists ` +
        `the following canonical attribute reference(s) more than once, so no name was ` +
        `generated: ${duplicateNamingReferences.join(", ")}.`;

  const invalidReplacementKeysSummary =
    invalidReplacementKeys.length === 0
      ? ""
      : ` The character_replacements declared by convention pack "${conventionPack.id}" ` +
        `has key(s) that are not exactly one Unicode code point, so no name was ` +
        `generated: ${invalidReplacementKeys.map((key) => JSON.stringify(key)).join(", ")}.`;

  const namingOverrideSummary =
    namingOverrideFailures.length === 0
      ? ""
      : ` ${namingOverrideFailures.map((failure) => failure.message).join(" ")} No name was generated.`;

  const renderingConstraintSummary =
    renderingConstraintFailures.length === 0
      ? ""
      : ` ${renderingConstraintFailures.map((failure) => failure.message).join(". ")}.`;

  const placementConstraintSummary =
    placementConstraintFailures.length === 0
      ? ""
      : ` ${placementConstraintFailures.map((failure) => failure.message).join(". ")}.`;

  const tagProjectionSummary =
    tagProjectionFailures.length === 0
      ? ""
      : ` ${tagProjectionFailures
          .map(({ message }) => (message.endsWith(".") ? message : `${message}.`))
          .join(" ")}`;

  return `${requiredAttributesSummary}${duplicateNamingReferencesSummary}${invalidReplacementKeysSummary}${namingOverrideSummary}${renderingConstraintSummary}${placementConstraintSummary}${tagProjectionSummary}`;
}

/**
 * Applies the Convention Evaluation rules that are actually executable against the
 * current frozen Specification and the current Executable Domain Model, and assembles
 * the resulting `ConventionResult` (see `specification/convention-result.md`).
 *
 * **Implemented rule: required-attribute completeness.** `specification/convention-
 * pack.md#required-attributes` states that a Convention Pack's `required_attributes`
 * "must be available before Convention Evaluation can proceed." This function checks
 * every declared required attribute against the resolved `ContextResolutionResult` and
 * reports each unresolved one as a `ConventionValidationFailure`. This is independent of
 * — not a duplicate of — Context Resolution's own `unresolved-required-attribute`
 * diagnostics (see `../context-resolution/diagnostics.ts`): `ContextResolutionResult`
 * does not carry those diagnostics forward (it has only `resource_identity` and
 * `governance_context`), so Convention Evaluation re-checks completeness itself, at its
 * own pipeline stage, producing its own `ConventionResult`-shaped outcome rather than
 * reusing a diagnostic type documented as specific to Context Resolution (see
 * `../context-resolution/diagnostics.ts`).
 *
 * Per `specification/convention-result.md#convention-evaluation-pipeline`, "Produce
 * Convention Result" is reached even when validation fails: this function never throws
 * for a missing required attribute, it reports `validation.valid: false` instead (see
 * `docs/architecture/reference-evaluator.md#validation-and-diagnostics`). This resolves
 * the deferred question recorded in
 * `docs/architecture/reference-evaluator.md#deferred-decisions` ("Required-but-
 * unresolvable attribute handling"): a `ConventionResult` is still produced, with
 * `validation.valid: false`.
 *
 * **Implemented rule: executable naming (Specification v1.1).** `projectResource` (see
 * `../resource-projection/index.js`) orders and resolves naming components, then
 * `evaluateName` (see `./naming/index.js`) applies abbreviation, character replacement
 * (Specification v1.6), casing, and separator joining to produce `outputs.name`, per
 * `specification/convention-pack.md#naming-projections`. `outputs.name` is left
 * `undefined` when the Convention Pack declares no naming components, or when a
 * declared required naming component has no resolved value.
 *
 * **Implemented rule: duplicate naming component order rejection (Specification
 * v1.1).** `specification/convention-pack.md#naming-projections` states "A reference
 * listed more than once is invalid." `findDuplicateNamingComponentOrderReferences`
 * detects every canonical attribute reference `naming_component_order` declares more
 * than once. When any are found, `projectResource` and `evaluateName` are never
 * invoked — so the same canonical attribute is never projected twice into
 * `outputs.name` — and each duplicated reference is reported as its own
 * `ConventionValidationFailure`, alongside any unresolved required attributes.
 *
 * **Implemented rule: invalid character replacement key rejection (Specification
 * v1.6).** A `character_replacements` key that is not exactly one Unicode code point
 * blocks name generation the same way, and each is reported as its own failure.
 *
 * **Implemented rule: resource-type naming overrides (Specification v1.7).**
 * `applyNamingOverride` selects the `naming_overrides` entry whose key equals the
 * resolved `functional.resource_type`, and every rule below reads the resulting
 * effective pack. A field an override may not declare blocks name generation and is
 * reported as its own failure.
 *
 * **Implemented rule: provider-mandated name suffixes (Specification v1.8).**
 * `projectResource` resolves `runtime.provider_scope_id` from the Provider Scope ID
 * retained in the resolved context, `evaluateName` appends `suffix`, and an override
 * may replace `abbreviations` and `suffix`.
 *
 * **Implemented rule: executable Resource Definition constraints (Specification
 * v1.2).** `validateRenderingConstraints` and `validatePlacementConstraints` (see
 * `./resource-constraints/index.js`) implement every constraint family Specification
 * v1.2 defines precisely enough to execute: `min_length`, `max_length`,
 * `character_constraints`, `starts_with`, `ends_with`, `forbidden_prefixes`,
 * `forbidden_suffixes`, and executable Placement Constraint `rule`s, in the
 * Specification's own normative deterministic order (see
 * `specification/resource-definition.md#constraint-validation-order-specification-v12`).
 * None of these checks transforms the generated name or the resolved Resource
 * Identity — every violation is reported, unmodified.
 *
 * **Implemented rule: executable tag projection (Specification v1.3).** `projectTags`
 * (see `./metadata/index.js`) projects `tag_projections` into `outputs.metadata.tags`,
 * per `specification/convention-pack.md#tag-projections`. An empty tag key or an
 * unknown metadata source reference is reported as a `ConventionValidationFailure`.
 *
 * **Deliberately not implemented — the current frozen Specification and Executable
 * Domain Model do not yet define the concrete rule, only its concept in prose (see
 * `docs/architecture/reference-evaluator.md#convention-evaluation-rules-implemented`
 * for the full inventory and Specification citations):**
 * - normalization (`ResourceRenderingConstraints.normalization` is free text, not a
 *   machine-executable rule);
 * - truncation and hashing (no field or normative rule defines either anywhere in the
 *   Specification or domain model);
 * - label and annotation projection (Specification v1.3 defines tags only);
 * - the ACM/CloudFront-shaped conditional Placement Constraint half remains
 *   `statement`-only in the catalog — no canonical relationship attribute exists (see
 *   `specification/resource-definition.md#the-conditional-input-problem`);
 * - collision handling — `ResourceDefinition.identity_constraints` describes whether
 *   uniqueness is required, but proving it requires knowledge external to the
 *   evaluator (a registry), which this function must not consult.
 *
 * `outputs.metadata` is present only when at least one tag was projected. `warnings` is
 * never populated, since every currently-implementable warning-worthy transformation
 * (truncation, normalization) is itself unimplemented.
 *
 * Pure and deterministic: the same `input` always produces a structurally equivalent
 * `ConventionResult`; `input` (and everything it references) is never mutated.
 */
export function evaluateConvention(input: ConventionEvaluationInput): ConventionResult {
  const { resolved_context: resolvedContext, resource_definition: resourceDefinition } = input;
  const resourceType = resolvedContext.resource_identity.functional?.resource_type;
  const { conventionPack, unsupportedOverrideFields } = applyNamingOverride(
    input.convention_pack,
    resourceType,
  );
  const requiredAttributes = conventionPack.required_attributes ?? [];
  const namingComponentOrder = conventionPack.naming_component_order ?? [];
  const duplicateNamingReferences =
    findDuplicateNamingComponentOrderReferences(namingComponentOrder);
  const invalidReplacementKeys = findInvalidCharacterReplacementKeys(
    conventionPack.character_replacements,
  );

  const name =
    duplicateNamingReferences.length === 0 &&
    invalidReplacementKeys.length === 0 &&
    unsupportedOverrideFields.length === 0
      ? evaluateName(
          projectResource(
            resolvedContext.resource_identity,
            conventionPack,
            resolvedContext.provider_scope_id,
          ),
          conventionPack,
        )
      : undefined;

  // An unknown required attribute reference never resolves, so it is reported as unresolved.
  const missing = requiredAttributes.filter(
    (attribute) => resolveRequiredAttributeReference(resolvedContext, attribute) === undefined,
  );

  const renderingConstraintFailures = validateRenderingConstraints(name, resourceDefinition);
  const placementConstraintFailures = validatePlacementConstraints(
    resolvedContext.resource_identity,
    resourceDefinition,
  );
  const tagProjection = projectTags(resolvedContext, conventionPack, resourceDefinition, name);
  const tagConstraintFailures = validateTagConstraints(tagProjection.tags, resourceDefinition);
  const namingOverrideFailures = unsupportedOverrideFields.map(
    (field): ConventionValidationFailure => ({
      message: `naming_overrides declared by convention pack "${conventionPack.id}" has field "${field}" in its override for resource type "${resourceType}", which an override cannot declare.`,
    }),
  );

  const failures: ConventionValidationFailure[] = [
    ...missing.map(
      (attribute): ConventionValidationFailure => ({
        message: `Required attribute "${attribute}" declared by convention pack "${conventionPack.id}" has no resolved value.`,
      }),
    ),
    ...duplicateNamingReferences.map(
      (attribute): ConventionValidationFailure => ({
        message: `naming_component_order declared by convention pack "${conventionPack.id}" lists canonical attribute reference "${attribute}" more than once.`,
      }),
    ),
    ...invalidReplacementKeys.map(
      (key): ConventionValidationFailure => ({
        message: `character_replacements declared by convention pack "${conventionPack.id}" has key ${JSON.stringify(key)}, which is not exactly one Unicode code point.`,
      }),
    ),
    ...namingOverrideFailures,
    ...renderingConstraintFailures,
    ...placementConstraintFailures,
    ...tagProjection.failures,
    ...tagConstraintFailures,
  ];

  const validation: ConventionValidation =
    failures.length === 0 ? { valid: true } : { valid: false, failures };

  const outputs: ConventionOutputs = {
    ...(name === undefined ? {} : { name }),
    ...(tagProjection.tags === undefined ? {} : { metadata: { tags: tagProjection.tags } }),
  };

  return {
    resource_identity: resolvedContext.resource_identity,
    governance_context: resolvedContext.governance_context,
    outputs,
    validation,
    explanation: explain(
      conventionPack,
      requiredAttributes,
      missing,
      duplicateNamingReferences,
      invalidReplacementKeys,
      namingOverrideFailures,
      renderingConstraintFailures,
      placementConstraintFailures,
      [...tagProjection.failures, ...tagConstraintFailures],
    ),
  };
}
