import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_API_GATEWAY_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies stageName.
 * Covers named stages. The built-in $default stage is selected explicitly by the caller.
 * {@link https://docs.aws.amazon.com/apigatewayv2/latest/api-reference/apis-apiid-stages.html}
 */
export const AWS_APIGATEWAYV2_STAGE: ResourceDefinition = deepFreeze({
  resource_type: "aws_apigatewayv2_stage",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: false,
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
  tag_constraints: AWS_API_GATEWAY_TAG_CONSTRAINTS,
});
