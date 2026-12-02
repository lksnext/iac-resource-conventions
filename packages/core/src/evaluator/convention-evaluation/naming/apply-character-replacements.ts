import type { ConventionPack } from "../../../model/index.js";

/** Replaces each mapped code point of `value` in a single pass; output is never rescanned. */
export function applyCharacterReplacements(
  value: string,
  replacements: ConventionPack["character_replacements"],
): string {
  if (replacements === undefined) {
    return value;
  }

  let result = "";
  for (const codePoint of value) {
    result += Object.hasOwn(replacements, codePoint) ? replacements[codePoint] : codePoint;
  }
  return result;
}

/** Keys that are not exactly one Unicode code point, in declaration order. */
export function findInvalidCharacterReplacementKeys(
  replacements: ConventionPack["character_replacements"],
): ReadonlyArray<string> {
  return Object.keys(replacements ?? {}).filter((key) => [...key].length !== 1);
}
