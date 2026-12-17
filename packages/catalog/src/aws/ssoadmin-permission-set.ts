import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IDENTITY_CENTER_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * IAM Identity Center Name for CreatePermissionSet. The permission set belongs to the
 * instance identified by InstanceArn.
 * {@link https://docs.aws.amazon.com/singlesignon/latest/APIReference/API_CreatePermissionSet.html}
 * {@link https://docs.aws.amazon.com/singlesignon/latest/userguide/howtocreatepermissionset.html}
 */
export const AWS_SSOADMIN_PERMISSION_SET: ResourceDefinition = deepFreeze({
  resource_type: "aws_ssoadmin_permission_set",
  platform: "aws",
  category: "identity",
  identity_constraints: { unique: true, uniqueness_scope: "IAM Identity Center instance" },
  rendering_constraints: {
    min_length: 1,
    max_length: 32,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["_", "+", "=", ",", ".", "@", "-"],
    },
  },
  tag_constraints: AWS_IDENTITY_CENTER_TAG_CONSTRAINTS,
});
