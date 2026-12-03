import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon CloudFront distribution.
 *
 * Sources (retrieved 2026-12, for a serverless control plane consumer):
 * - {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateDistributionWithTags.html}
 *   ("CreateDistributionWithTags").
 * - {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_Tag.html}
 *   ("Tag").
 * - {@link https://docs.aws.amazon.com/general/latest/gr/cf_region.html}
 *   ("Amazon CloudFront endpoints and quotas").
 *
 * Findings:
 * - **No name to render** — `DistributionConfig` accepts no name; a distribution is
 *   identified by its generated `Id` ("For example: `E1U5RQF7T870K0`") and addressed
 *   by its domain name. Declared as `accepts_name: false` with no
 *   `rendering_constraints`, the same shape as `aws_acm_certificate` (see
 *   `./acm-certificate.ts`), so the generated name is carried as the `Name` tag.
 * - **Global** — a single `cloudfront.amazonaws.com` endpoint is listed, under US East
 *   (N. Virginia) only, and a distribution is never created "in" a Region of the
 *   caller's choice. Modeled as `global: true`, the same reasoning as `aws_iam_role`
 *   (see `./iam-role.ts`). Evidence: **Derived**.
 * - **Tags** — {@link AWS_TAG_CONSTRAINTS} (see `./tag-constraints.ts`). The `Tag`
 *   type documents key length 1–128, value length 0–256, and the pattern
 *   `[\p{L}\p{Z}\p{N}_.:/=+\-@]*`; the quota "Tags that can be added to a
 *   distribution" is 50. Evidence: Explicit.
 */
export const AWS_CLOUDFRONT_DISTRIBUTION: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_distribution",
  platform: "aws",
  category: "networking",
  accepts_name: false,
  identity_constraints: { global: true },
  placement_constraints: [{ statement: "global within the deployment scope (AWS account)" }],
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
