import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * AWS IAM inline policy embedded in a user.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/IAM/latest/APIReference/API_PutUserPolicy.html}
 *   ("PutUserPolicy").
 * - {@link https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_iam-quotas.html}
 *   ("IAM and AWS STS quotas").
 *
 * Findings:
 * - **Name** — `PolicyName`: "Length Constraints: Minimum length of 1. Maximum length
 *   of 128." and "Pattern: `[\w+=,.@-]+`", as for `aws_iam_role_policy` (see
 *   `./iam-role-policy.ts`). Evidence: Explicit.
 * - **Uniqueness** — inline policy names "must be unique to the user, group, or role
 *   they're embedded in." Modeled as `unique: true`, `uniqueness_scope: "user"`.
 *   Evidence: Explicit.
 * - **Global** — IAM is global; the policy lives in its user. Evidence: Explicit.
 * - **Tags (none)** — an inline policy is part of its user and `PutUserPolicy` takes
 *   no tags.
 */
export const AWS_IAM_USER_POLICY: ResourceDefinition = deepFreeze({
  resource_type: "aws_iam_user_policy",
  platform: "aws",
  category: "identity",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "user",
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
  placement_constraints: [{ statement: "global; embedded in its IAM user" }],
});
