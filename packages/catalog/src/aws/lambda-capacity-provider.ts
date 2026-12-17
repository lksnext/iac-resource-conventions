import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies CapacityProviderName.
 * {@link https://docs.aws.amazon.com/lambda/latest/api/API_CreateCapacityProvider.html}
 */
export const AWS_LAMBDA_CAPACITY_PROVIDER: ResourceDefinition = deepFreeze({
  resource_type: "aws_lambda_capacity_provider",
  platform: "aws",
  category: "compute",
  identity_constraints: {
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 140,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["-", "_"],
    },
  },
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
