import type { ConventionPack } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The Azure tag projection shared by `azure-workload-default`, `azure-workload-compact`,
 * and `azure-workload-underscore` (Specification v1.3 `tag_projections`), reproduced
 * verbatim from the "Metadata projection" section of
 * `specification/convention-packs/azure-workload-default.md`, which the other two
 * artifacts declare identical to. One value keeps the three packs from drifting.
 *
 * Keys are lowercase, as Microsoft's Cloud Adoption Framework recommends for tag names
 * (they are case-insensitive for operations); values are the resolved attributes,
 * unabbreviated. There is no `Name` tag: every Azure resource type in the catalog accepts
 * a name. The protected attributes (`organizational.organization`,
 * `deployment.deployment_scope`) are not projected.
 */
export const AZURE_TAG_PROJECTIONS: NonNullable<ConventionPack["tag_projections"]> = deepFreeze({
  app: "organizational.system",
  env: "deployment.environment",
  region: "deployment.location",
  service: "functional.service",
  component: "functional.component",
  businessunit: "organizational.business_unit",
  owner: "governance.owner",
  managedby: "governance.managed_by",
  costcenter: "governance.cost_center",
});
