import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies Name.
 * {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateConnectionFunction.html}
 */
export const AWS_CLOUDFRONT_CONNECTION_FUNCTION: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_connection_function",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: true,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 64,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["-", "_"],
    },
  },
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
