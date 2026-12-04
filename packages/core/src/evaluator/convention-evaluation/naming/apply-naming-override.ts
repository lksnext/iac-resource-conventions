import type { ConventionPack, ConventionPackNamingOverride } from "../../../model/index.js";

const OVERRIDE_FIELDS: ReadonlySet<string> = new Set<keyof ConventionPackNamingOverride>([
  "naming_component_order",
  "separator",
  "prefix",
  "suffix",
  "abbreviations",
  "character_replacements",
  "additional_required_attributes",
]);

export interface EffectiveConventionPack {
  /** The pack with the selected override applied; the same object when none is selected. */
  readonly conventionPack: ConventionPack;

  /** Fields of the selected override that an override may not declare, in declaration order. */
  readonly unsupportedOverrideFields: ReadonlyArray<string>;
}

/**
 * Applies the `naming_overrides` entry whose key equals `resourceType` (Specification
 * v1.7, with the v1.8 `suffix` and `abbreviations` fields; see
 * `specification/convention-pack.md#resource-type-naming-overrides-specification-v17`).
 */
export function applyNamingOverride(
  conventionPack: ConventionPack,
  resourceType: string | undefined,
): EffectiveConventionPack {
  const overrides = conventionPack.naming_overrides;
  // Object.hasOwn keeps a resource type such as "constructor" from matching an inherited property.
  const override =
    resourceType !== undefined && overrides !== undefined && Object.hasOwn(overrides, resourceType)
      ? overrides[resourceType]
      : undefined;

  if (override === undefined) {
    return { conventionPack, unsupportedOverrideFields: [] };
  }

  const {
    naming_component_order,
    separator,
    prefix,
    suffix,
    abbreviations,
    character_replacements,
  } = override;
  const required = conventionPack.required_attributes ?? [];
  const additional = (override.additional_required_attributes ?? []).filter(
    (attribute, index, all) => !required.includes(attribute) && all.indexOf(attribute) === index,
  );

  return {
    conventionPack: {
      ...conventionPack,
      ...(naming_component_order === undefined ? {} : { naming_component_order }),
      ...(separator === undefined ? {} : { separator }),
      ...(prefix === undefined ? {} : { prefix }),
      ...(suffix === undefined ? {} : { suffix }),
      ...(abbreviations === undefined ? {} : { abbreviations }),
      ...(character_replacements === undefined ? {} : { character_replacements }),
      required_attributes: [...required, ...additional],
    },
    unsupportedOverrideFields: Object.keys(override).filter((field) => !OVERRIDE_FIELDS.has(field)),
  };
}
