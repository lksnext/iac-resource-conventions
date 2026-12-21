import type { ResourceDefinition } from "@lksnext/iac-conventions-core";

/** Keys a list of Resource Definitions by `resource_type`, for spreading into the catalog. */
export function byResourceType(
  definitions: readonly ResourceDefinition[],
): Record<string, ResourceDefinition> {
  return Object.fromEntries(
    definitions.map((definition) => [definition.resource_type, definition]),
  );
}
