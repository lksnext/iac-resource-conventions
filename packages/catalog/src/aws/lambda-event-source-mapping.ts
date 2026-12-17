import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS assigns the identifier. The workload packs carry the generated name in the Name tag.
 * {@link https://docs.aws.amazon.com/lambda/latest/api/API_CreateEventSourceMapping.html}
 */
export const AWS_LAMBDA_EVENT_SOURCE_MAPPING: ResourceDefinition = deepFreeze({
  resource_type: "aws_lambda_event_source_mapping",
  platform: "aws",
  category: "compute",
  accepts_name: false,
  identity_constraints: {
    global: false,
  },
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
