import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies OriginRequestPolicyConfig.Name.
 * {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateOriginRequestPolicy.html}
 */
export const AWS_CLOUDFRONT_ORIGIN_REQUEST_POLICY: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_origin_request_policy",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: true,
    unique: true,
    uniqueness_scope: "account",
  },
});
