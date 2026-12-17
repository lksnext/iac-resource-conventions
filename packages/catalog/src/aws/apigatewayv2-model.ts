import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies name.
 * {@link https://docs.aws.amazon.com/apigatewayv2/latest/api-reference/apis-apiid-models.html}
 */
export const AWS_APIGATEWAYV2_MODEL: ResourceDefinition = deepFreeze({
  resource_type: "aws_apigatewayv2_model",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
    },
  },
});
