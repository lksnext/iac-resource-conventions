import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IAM_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS IAM customer managed policy.
 *
 * Sources (retrieved 2026-12, for a serverless control plane consumer):
 * - {@link https://docs.aws.amazon.com/IAM/latest/APIReference/API_CreatePolicy.html}
 *   ("CreatePolicy").
 * - {@link https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_iam-quotas.html}
 *   ("IAM and AWS STS quotas").
 * - {@link https://docs.aws.amazon.com/IAM/latest/UserGuide/id_tags_customer-managed-policies.html}
 *   ("Tagging customer managed policies").
 *
 * Findings:
 * - **Name** — `PolicyName`: "Length Constraints: Minimum length of 1. Maximum length
 *   of 128." and "Pattern: `[\w+=,.@-]+`", the same alphabet as an IAM role name (see
 *   `./iam-role.ts`). Evidence: Explicit.
 * - **Uniqueness** — "IAM user, group, role, and policy names must be unique within
 *   the account. They aren't distinguished by case." Modeled as `unique: true`,
 *   `uniqueness_scope: "account"`; case-insensitivity is prose only, as for roles.
 *   Evidence: Explicit.
 * - **Global** — IAM has one global endpoint and account-wide quotas; a managed policy
 *   is never created in a Region, so `deployment.location` has no meaning for it.
 *   Modeled as `global: true`, as `aws_iam_role`. Evidence: Explicit.
 * - **Path (gap, not modeled)** — a policy also has a `Path` of up to 512 characters,
 *   which `ResourceDefinition` cannot represent; the same gap as `aws_iam_role`.
 * - **Tags** — {@link AWS_IAM_TAG_CONSTRAINTS} (see `./tag-constraints.ts`): at most
 *   50, and IAM reserves `aws:` for tag values too. Evidence: Explicit.
 */
export const AWS_IAM_POLICY: ResourceDefinition = deepFreeze({
  resource_type: "aws_iam_policy",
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
  tag_constraints: AWS_IAM_TAG_CONSTRAINTS,
});
