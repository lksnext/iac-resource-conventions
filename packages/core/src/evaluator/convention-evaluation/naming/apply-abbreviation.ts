import type { ConventionPack, NamingComponentReference } from "../../../model/index.js";
import { PROVIDER_SCOPE_ID_REFERENCE } from "../../resource-projection/index.js";

export function applyAbbreviation(
  attribute: NamingComponentReference,
  value: string,
  abbreviations: ConventionPack["abbreviations"],
): string {
  // `abbreviations` is keyed by canonical attribute references, so none applies to the Provider Scope ID.
  if (attribute === PROVIDER_SCOPE_ID_REFERENCE) {
    return value;
  }
  // Object.hasOwn keeps a value such as "constructor" from matching an inherited property.
  const table =
    abbreviations !== undefined && Object.hasOwn(abbreviations, attribute)
      ? abbreviations[attribute]
      : undefined;
  const abbreviation =
    table !== undefined && Object.hasOwn(table, value) ? table[value] : undefined;
  return abbreviation ?? value;
}
