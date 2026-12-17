import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies Name.
 * {@link https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-lambda-microvmimage.html}
 */
export const AWS_LAMBDA_MICROVM_IMAGE: ResourceDefinition = deepFreeze({
  resource_type: "aws_lambda_microvm_image",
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
  },
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
