import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies Name.
 * {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateConnectionGroup.html}
 */
export const AWS_CLOUDFRONT_CONNECTION_GROUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_connection_group",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: true,
    unique: true,
    uniqueness_scope: "account",
  },
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
