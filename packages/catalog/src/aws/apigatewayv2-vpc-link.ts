import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_API_GATEWAY_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies name.
 * {@link https://docs.aws.amazon.com/apigatewayv2/latest/api-reference/vpclinks.html}
 */
export const AWS_APIGATEWAYV2_VPC_LINK: ResourceDefinition = deepFreeze({
  resource_type: "aws_apigatewayv2_vpc_link",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: false,
  },
  tag_constraints: AWS_API_GATEWAY_TAG_CONSTRAINTS,
});
