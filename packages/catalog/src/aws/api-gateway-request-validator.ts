import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies name.
 * {@link https://docs.aws.amazon.com/apigateway/latest/api/API_CreateRequestValidator.html}
 */
export const AWS_API_GATEWAY_REQUEST_VALIDATOR: ResourceDefinition = deepFreeze({
  resource_type: "aws_api_gateway_request_validator",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: false,
  },
});
