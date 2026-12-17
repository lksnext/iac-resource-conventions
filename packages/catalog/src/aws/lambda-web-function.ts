import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies FunctionName.
 * Both ends of the bare function name must be alphanumeric.
 * {@link https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-lambda-webfunction.html}
 */
export const AWS_LAMBDA_WEB_FUNCTION: ResourceDefinition = deepFreeze({
  resource_type: "aws_lambda_web_function",
  platform: "aws",
  category: "compute",
  identity_constraints: {
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 64,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["-", "_"],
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
