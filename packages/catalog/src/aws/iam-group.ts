import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * AWS IAM group.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/IAM/latest/APIReference/API_CreateGroup.html}
 *   ("CreateGroup").
 * - {@link https://docs.aws.amazon.com/IAM/latest/UserGuide/id_tags.html}
 *   ("Tags for AWS Identity and Access Management resources").
 *
 * Findings:
 * - **Name** — `GroupName`: "Length Constraints: Minimum length of 1. Maximum length
 *   of 128." and "Pattern: `[\w+=,.@-]+`". Evidence: Explicit.
 * - **Uniqueness** — "IAM user, group, role, and policy names must be unique within
 *   the account. Names are not distinguished by case." Modeled as `unique: true`,
 *   `uniqueness_scope: "account"`. Evidence: Explicit.
 * - **Global** — IAM is global, as for `aws_iam_role`. Evidence: Explicit.
 * - **Path (gap, not modeled)** — the same gap as `aws_iam_role`.
 * - **Tags (none)** — "You can tag most IAM resources, but not groups", and
 *   `CreateGroup` takes no tags.
 */
export const AWS_IAM_GROUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_iam_group",
  platform: "aws",
  category: "identity",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account",
    global: true,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 128,
    length_unit: "code_points",
    allowed_characters_description:
      "alphanumeric characters plus '+', '=', ',', '.', '@', '_', and '-'",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["+", "=", ",", ".", "@", "_", "-"],
    },
  },
  placement_constraints: [{ statement: "global within the deployment scope (AWS account)" }],
});
