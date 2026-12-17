import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies Name.
 * The runtime name starts and ends with a lowercase ASCII letter or digit.
 * {@link https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-lambda-runtime.html}
 */
export const AWS_LAMBDA_RUNTIME: ResourceDefinition = deepFreeze({
  resource_type: "aws_lambda_runtime",
  platform: "aws",
  category: "compute",
  identity_constraints: {
    global: false,
  },
  rendering_constraints: {
    min_length: 2,
    max_length: 128,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_lowercase", "ascii_digits"],
      literals: ["_", ".", "-"],
    },
    starts_with: {
      classes: ["ascii_lowercase", "ascii_digits"],
    },
    ends_with: {
      classes: ["ascii_lowercase", "ascii_digits"],
    },
  },
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
