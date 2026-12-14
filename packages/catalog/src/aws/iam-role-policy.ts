import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * AWS IAM inline policy embedded in a role.
 *
 * Sources (retrieved 2026-12, for a serverless control plane consumer):
 * - {@link https://docs.aws.amazon.com/IAM/latest/APIReference/API_PutRolePolicy.html}
 *   ("PutRolePolicy").
 * - {@link https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_iam-quotas.html}
 *   ("IAM and AWS STS quotas").
 * - {@link https://docs.aws.amazon.com/IAM/latest/UserGuide/id_tags.html}
 *   ("Tags for AWS Identity and Access Management resources").
 *
 * Findings:
 * - **Name** — `PolicyName`: "Length Constraints: Minimum length of 1. Maximum length
 *   of 128." and "Pattern: `[\w+=,.@-]+`"; the quotas page adds that an inline policy
 *   name cannot contain `\`, `/`, `*`, `?`, or whitespace, none of which the pattern
 *   admits. The same alphabet as `aws_iam_role`. Evidence: Explicit.
 * - **Uniqueness** — inline policy names "must be unique to the user, group, or role
 *   they're embedded in." Modeled as `unique: true`, `uniqueness_scope: "role"`.
 *   Evidence: Explicit.
 * - **Global** — IAM is global; the policy lives in its role, which is never created
 *   in a Region. Modeled as `global: true`. Evidence: Explicit.
 * - **Tags (none)** — IAM tags users, roles, customer managed policies, identity
 *   providers, instance profiles, server certificates, and virtual MFA devices; an
 *   inline policy is part of its role and `PutRolePolicy` takes no tags.
 */
export const AWS_IAM_ROLE_POLICY: ResourceDefinition = deepFreeze({
  resource_type: "aws_iam_role_policy",
  platform: "aws",
  category: "identity",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "role",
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
  placement_constraints: [{ statement: "global; embedded in its IAM role" }],
});
