import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IDENTITY_CENTER_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * IAM Identity Center Name for CreateTrustedTokenIssuer. The issuer configuration belongs to
 * the instance identified by InstanceArn.
 * {@link https://docs.aws.amazon.com/singlesignon/latest/APIReference/API_CreateTrustedTokenIssuer.html}
 */
export const AWS_SSOADMIN_TRUSTED_TOKEN_ISSUER: ResourceDefinition = deepFreeze({
  resource_type: "aws_ssoadmin_trusted_token_issuer",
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
