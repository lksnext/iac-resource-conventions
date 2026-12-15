import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IAM_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS IAM virtual MFA device.
 *
 * Source (retrieved 2026-12):
 * {@link https://docs.aws.amazon.com/IAM/latest/APIReference/API_CreateVirtualMFADevice.html}
 * ("CreateVirtualMFADevice").
 *
 * Findings:
 * - **Name** — `VirtualMFADeviceName`: "Length Constraints: Minimum length of 1." and
 *   "Pattern: `[\w+=,.@-]+`". No maximum length is published, so none is modeled.
 *   Evidence: Explicit.
 * - **Uniqueness** — "The name of the virtual MFA device, which must be unique. Use with
 *   path to uniquely identify a virtual MFA device." Modeled as `unique: true`,
 *   `uniqueness_scope: "account"`: a name unique in the account is also unique with
 *   any path. Evidence: Explicit.
 * - **Global** — IAM is global, as for `aws_iam_role`. Evidence: Explicit.
 * - **Path (gap, not modeled)** — the same gap as `aws_iam_role`.
 * - **Tags** — "Tag virtual MFA devices"; {@link AWS_IAM_TAG_CONSTRAINTS} (see
 *   `./tag-constraints.ts`). Evidence: Explicit.
 */
export const AWS_IAM_VIRTUAL_MFA_DEVICE: ResourceDefinition = deepFreeze({
  resource_type: "aws_iam_virtual_mfa_device",
  platform: "aws",
  category: "identity",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account",
    global: true,
  },
  rendering_constraints: {
    min_length: 1,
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
