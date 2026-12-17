import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies name.
 * {@link https://docs.aws.amazon.com/apigateway/latest/api/API_CreateModel.html}
 */
export const AWS_API_GATEWAY_MODEL: ResourceDefinition = deepFreeze({
  resource_type: "aws_api_gateway_model",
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
