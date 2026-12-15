import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IAM_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS IAM instance profile (the container that passes an IAM role to an EC2 instance).
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/IAM/latest/APIReference/API_CreateInstanceProfile.html}
 *   ("CreateInstanceProfile").
 * - {@link https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_iam-quotas.html}
 *   ("IAM and AWS STS quotas").
 *
 * Findings:
 * - **Name** — `InstanceProfileName`: "Length Constraints: Minimum length of 1. Maximum
 *   length of 128." and "Pattern: `[\w+=,.@-]+`". Evidence: Explicit.
 * - **Uniqueness** — "Names of users, groups, roles, and instance profiles must be
 *   unique within the account. They aren't distinguished by case." Modeled as
 *   `unique: true`, `uniqueness_scope: "account"`. Evidence: Explicit.
 * - **Global** — IAM is global, as for `aws_iam_role`. Evidence: Explicit.
 * - **Path (gap, not modeled)** — the same gap as `aws_iam_role`.
 * - **Tags** — {@link AWS_IAM_TAG_CONSTRAINTS} (see `./tag-constraints.ts`).
 *   Evidence: Explicit.
 */
export const AWS_IAM_INSTANCE_PROFILE: ResourceDefinition = deepFreeze({
  resource_type: "aws_iam_instance_profile",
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
