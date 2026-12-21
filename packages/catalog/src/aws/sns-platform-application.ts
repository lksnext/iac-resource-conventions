import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * Amazon SNS platform application, for mobile push notifications.
 *
 * Source (retrieved 2026-12):
 * {@link https://docs.aws.amazon.com/sns/latest/api/API_CreatePlatformApplication.html}
 * ("CreatePlatformApplication").
 *
 * Findings:
 * - **Length and allowed characters** — "Application names must be made up of only
 *   uppercase and lowercase ASCII letters, numbers, underscores, hyphens, and periods,
 *   and must be between 1 and 256 characters long." Evidence: Explicit. SNS publishes
 *   no regular expression.
 * - **Uniqueness** — the application ARN
 *   (`arn:aws:sns:us-west-2:123456789012:app/GCM/my-app`) embeds the account, the
 *   Region, and the platform, so a name identifies one application within them.
 *   Evidence: **Derived**.
 * - **Length unit** — every allowed character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide.
 * - **Tags (none)** — `CreatePlatformApplication` accepts no `Tags` parameter and
 *   Terraform's `aws_sns_platform_application` has no `tags` argument. No
 *   `tag_constraints` is declared and projected tags must not be applied.
 */
export const AWS_SNS_PLATFORM_APPLICATION: ResourceDefinition = deepFreeze({
  resource_type: "aws_sns_platform_application",
  platform: "aws",
  category: "messaging",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region, platform",
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 256,
    length_unit: "code_points",
    allowed_characters_description: "letters, digits, underscores, hyphens, and periods only",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["_", "-", "."],
    },
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
});
