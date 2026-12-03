import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon CloudWatch Logs log group.
 *
 * Source (retrieved 2026-12, for a serverless API consumer):
 * {@link https://docs.aws.amazon.com/AmazonCloudWatchLogs/latest/APIReference/API_CreateLogGroup.html}
 * ("CreateLogGroup").
 *
 * Findings:
 * - **Uniqueness / regional** — "Log group names must be unique within a Region for an
 *   AWS account." Modeled as `unique: true`, `uniqueness_scope: "account, region"`,
 *   `global: false`. Evidence: Explicit.
 * - **Length** — "Log group names can be between 1 and 512 characters long."
 *   Evidence: Explicit.
 * - **Length unit** — every allowed character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide.
 * - **Allowed characters** — "a-z, A-Z, 0-9, '_' (underscore), '-' (hyphen), '/'
 *   (forward slash), '.' (period), and '#' (number sign)", also published as the
 *   pattern `[\.\-_/#A-Za-z0-9]+`. Evidence: Explicit.
 * - **Reserved prefix** — "Log group names can't start with the string `aws/`".
 *   Modeled as `forbidden_prefixes: ["aws/"]`. Evidence: Explicit. A name starting
 *   with `/aws/`, such as the `/aws/lambda/<function>` group Lambda writes to, does
 *   not start with `aws/` and stays valid.
 * - **Tags** — {@link AWS_TAG_CONSTRAINTS} (see `./tag-constraints.ts`). `CreateLogGroup`
 *   documents at most 50 tags, key length 1–128, value length up to 256, and the
 *   pattern `[\p{L}\p{Z}\p{N}_.:/=+\-@]`. Evidence: Explicit.
 */
export const AWS_CLOUDWATCH_LOG_GROUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudwatch_log_group",
  platform: "aws",
  category: "monitoring",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region",
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 512,
    length_unit: "code_points",
    allowed_characters_description:
      "letters, digits, underscores, hyphens, forward slashes, periods, and number signs only",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["_", "-", "/", ".", "#"],
    },
    forbidden_prefixes: ["aws/"],
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
