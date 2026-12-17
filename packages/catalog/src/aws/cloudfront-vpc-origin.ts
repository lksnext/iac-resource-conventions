import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies VpcOriginEndpointConfig.Name.
 * {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateVpcOrigin.html}
 */
export const AWS_CLOUDFRONT_VPC_ORIGIN: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_vpc_origin",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: true,
  },
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
