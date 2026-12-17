import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies KeyGroupConfig.Name.
 * {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateKeyGroup.html}
 */
export const AWS_CLOUDFRONT_KEY_GROUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_key_group",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: true,
  },
});
