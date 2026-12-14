import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * Amazon CloudFront origin access control (OAC).
 *
 * Sources (retrieved 2026-12, for a serverless control plane consumer):
 * - {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_OriginAccessControlConfig.html}
 *   ("OriginAccessControlConfig").
 * - {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateOriginAccessControl.html}
 *   ("CreateOriginAccessControl").
 * - {@link https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/tagging.html}
 *   ("Tagging Amazon CloudFront distributions").
 *
 * Findings:
 * - **Name** — `Name`: "A name to identify the origin access control. You can specify
 *   up to 64 characters." Modeled as `max_length: 64`. No minimum, pattern, or
 *   uniqueness rule is documented, so none is modeled. Evidence: Explicit.
 * - **Length unit** — no alphabet is documented; `code_points` is the repository's
 *   choice for a limit stated in "characters". Evidence: **Derived**.
 * - **Global** — CloudFront is a global service and the OAC quota is per account;
 *   `deployment.location` has no meaning for it. Modeled as `global: true`, as
 *   `aws_cloudfront_distribution`. Evidence: Explicit.
 * - **Tags (none)** — `OriginAccessControlConfig` has no tags, and the tagging guide
 *   lists distributions, functions, and KeyValueStores. No `tag_constraints` is
 *   declared and projected tags must not be applied to it.
 *
 * The 64-character limit is shorter than an `aws-workload-default` name with a Region
 * and the full resource type; `aws-workload-compact` fits.
 */
export const AWS_CLOUDFRONT_ORIGIN_ACCESS_CONTROL: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_origin_access_control",
  platform: "aws",
  category: "networking",
  identity_constraints: { global: true },
  rendering_constraints: {
    max_length: 64,
    length_unit: "code_points",
  },
  placement_constraints: [{ statement: "global within the deployment scope (AWS account)" }],
});
