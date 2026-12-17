import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_API_GATEWAY_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies name.
 * {@link https://docs.aws.amazon.com/apigateway/latest/api/API_CreateVpcLink.html}
 */
export const AWS_API_GATEWAY_VPC_LINK: ResourceDefinition = deepFreeze({
  resource_type: "aws_api_gateway_vpc_link",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: false,
  },
  tag_constraints: AWS_API_GATEWAY_TAG_CONSTRAINTS,
});
