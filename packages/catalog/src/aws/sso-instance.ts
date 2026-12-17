import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IDENTITY_CENTER_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * IAM Identity Center Name for CreateInstance. The optional name, when supplied, must match
 * a nonempty pattern. CreateInstance creates an account instance.
 * {@link https://docs.aws.amazon.com/singlesignon/latest/APIReference/API_CreateInstance.html}
 */
export const AWS_SSO_INSTANCE: ResourceDefinition = deepFreeze({
  resource_type: "aws_sso_instance",
  platform: "aws",
  category: "identity",
  rendering_constraints: {
    min_length: 1,
    max_length: 255,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["_", "+", "=", ",", ".", "@", "-"],
    },
  },
  tag_constraints: AWS_IDENTITY_CENTER_TAG_CONSTRAINTS,
});
