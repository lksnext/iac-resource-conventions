import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies ResponseHeadersPolicyConfig.Name.
 * {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateResponseHeadersPolicy.html}
 */
export const AWS_CLOUDFRONT_RESPONSE_HEADERS_POLICY: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_response_headers_policy",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: true,
    unique: true,
    uniqueness_scope: "account",
  },
});
