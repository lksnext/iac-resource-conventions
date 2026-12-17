import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies name.
 * {@link https://docs.aws.amazon.com/apigatewayv2/latest/api-reference/apis-apiid-authorizers.html}
 */
export const AWS_APIGATEWAYV2_AUTHORIZER: ResourceDefinition = deepFreeze({
  resource_type: "aws_apigatewayv2_authorizer",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: false,
  },
});
