import type { ResourceTagConstraints } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * Azure tag limits shared by every taggable Azure Resource Definition in this catalog
 * (Specification v1.5; see `specification/resource-definition.md#tag-constraints`).
 *
 * Sources (retrieved 2026-12):
 * - {@link https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/tag-resources}
 *   ("Use tags to organize your Azure resources", Limitations) — "Each resource,
 *   resource group, and subscription can have a maximum of 50 tag name-value pairs.";
 *   "The tag name has a limit of 512 characters and the tag value has a limit of 256
 *   characters. For storage accounts, the tag name has a limit of 128 characters and
 *   the tag value has a limit of 256 characters."; "Tag names can't contain these
 *   characters: `<`, `>`, `%`, `&`, `\`, `?`, `/`"; "Tag names are case-insensitive
 *   for operations."; "Tag values are case-sensitive."
 * - {@link https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/tag-support}
 *   ("Tag support for Azure resources") — which resource types accept tags; each
 *   definition cites its own row.
 *
 * Findings:
 * - **Count and lengths** — `max_count: 50`, key `max_length: 512`, value
 *   `max_length: 256`. Evidence: Explicit. `code_points` models "characters". The
 *   storage-account key limit of 128 applies to a resource type not in this catalog.
 *   Key `min_length: 1` is **Derived**: no minimum is published, but an empty name is
 *   not a tag.
 * - **Forbidden characters (gap, not modeled)** — Azure forbids seven characters in
 *   a tag name and none in a value, a deny-list; `ResourceNameCharacterSet` is an
 *   allow-list, and any allow-list narrow enough to exclude the seven would also reject
 *   names Azure accepts. No `character_constraints` is declared, so a projected key
 *   containing one of them is not reported (see
 *   `docs/architecture/resource-definition-catalog-conformance.md`). The keys the Azure
 *   workload packs project (`Project`, `Environment`, ...) contain none of them.
 * - **Case** — key case-insensitivity has no model field and is recorded here only;
 *   the packs project each key once, so no two keys differ by case alone.
 * - **No reserved prefix** — unlike AWS's `aws:`, Azure documents no reserved tag-name
 *   prefix, so no `forbidden_prefixes` is declared.
 */
export const AZURE_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: {
    min_length: 1,
    max_length: 512,
    length_unit: "code_points",
  },
  value: {
    max_length: 256,
    length_unit: "code_points",
  },
});
