import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_API_GATEWAY_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies name.
 * {@link https://docs.aws.amazon.com/apigateway/latest/api/API_CreateApiKey.html}
 * {@link https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-api-usage-plans.html}
 */
export const AWS_API_GATEWAY_API_KEY: ResourceDefinition = deepFreeze({
  resource_type: "aws_api_gateway_api_key",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: false,
  },
  rendering_constraints: {
    max_length: 1024,
    length_unit: "code_points",
  },
  tag_constraints: AWS_API_GATEWAY_TAG_CONSTRAINTS,
});
