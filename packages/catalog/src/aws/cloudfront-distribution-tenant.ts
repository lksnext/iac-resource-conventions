import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies Name.
 * Both ends of the tenant name must be alphanumeric.
 * {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateDistributionTenant.html}
 */
export const AWS_CLOUDFRONT_DISTRIBUTION_TENANT: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_distribution_tenant",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: true,
    unique: true,
    uniqueness_scope: "account",
  },
  rendering_constraints: {
    min_length: 3,
    max_length: 128,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["-", "."],
    },
    starts_with: {
      classes: ["ascii_letters", "ascii_digits"],
    },
    ends_with: {
      classes: ["ascii_letters", "ascii_digits"],
    },
  },
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
