import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS assigns the identifier. The workload packs carry the generated name in the Name tag.
 * {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateDistributionWithTags.html}
 */
export const AWS_CLOUDFRONT_MULTITENANT_DISTRIBUTION: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_multitenant_distribution",
  platform: "aws",
  category: "networking",
  accepts_name: false,
  identity_constraints: {
    global: true,
  },
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
