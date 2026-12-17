import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies Name.
 * {@link https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-lambda-runtimeversion.html}
 */
export const AWS_LAMBDA_RUNTIME_VERSION: ResourceDefinition = deepFreeze({
  resource_type: "aws_lambda_runtime_version",
  platform: "aws",
  category: "compute",
  identity_constraints: {
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 128,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["_", ".", "-"],
    },
    starts_with: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["_"],
    },
    ends_with: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["_"],
    },
  },
});
