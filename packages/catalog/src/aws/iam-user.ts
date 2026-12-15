import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IAM_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS IAM user.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/IAM/latest/APIReference/API_CreateUser.html}
 *   ("CreateUser").
 * - {@link https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_iam-quotas.html}
 *   ("IAM and AWS STS quotas").
 *
 * Findings:
 * - **Name** — `UserName`: "Length Constraints: Minimum length of 1. Maximum length of
 *   64." and "Pattern: `[\w+=,.@-]+`"; the quotas page also gives "User name | 64
 *   characters". The same alphabet as an IAM role name (see `./iam-role.ts`).
 *   Evidence: Explicit.
 * - **Uniqueness** — "IAM user, group, role, and policy names must be unique within
 *   the account. Names are not distinguished by case." Modeled as `unique: true`,
 *   `uniqueness_scope: "account"`; case-insensitivity is prose only, as for roles.
 *   Evidence: Explicit.
 * - **Global** — IAM is global, as for `aws_iam_role`. Evidence: Explicit.
 * - **Path (gap, not modeled)** — a user also has a `Path` of up to 512 characters;
 *   the same gap as `aws_iam_role`.
 * - **Tags** — {@link AWS_IAM_TAG_CONSTRAINTS} (see `./tag-constraints.ts`). IAM user
 *   tag keys are not case-sensitive, which no model field represents.
 *   Evidence: Explicit.
 */
export const AWS_IAM_USER: ResourceDefinition = deepFreeze({
  resource_type: "aws_iam_user",
  platform: "aws",
  category: "identity",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account",
    global: true,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 64,
    length_unit: "code_points",
    allowed_characters_description:
      "alphanumeric characters plus '+', '=', ',', '.', '@', '_', and '-'",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["+", "=", ",", ".", "@", "_", "-"],
    },
  },
  placement_constraints: [{ statement: "global within the deployment scope (AWS account)" }],
  tag_constraints: AWS_IAM_TAG_CONSTRAINTS,
});
