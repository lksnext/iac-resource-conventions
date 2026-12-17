import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies FieldLevelEncryptionProfileConfig.Name.
 * {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateFieldLevelEncryptionProfile.html}
 * {@link https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/field-level-encryption.html}
 */
export const AWS_CLOUDFRONT_FIELD_LEVEL_ENCRYPTION_PROFILE: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_field_level_encryption_profile",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: true,
    unique: true,
    uniqueness_scope: "account",
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 128,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["-", "_"],
    },
  },
});
