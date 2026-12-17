import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies Name.
 * {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateTrustStore.html}
 */
export const AWS_CLOUDFRONT_TRUST_STORE: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_trust_store",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: true,
  },
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
