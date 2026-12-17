import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IDENTITY_CENTER_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * IAM Identity Center Name for CreateApplication. CreateApplication creates a customer-
 * managed OAuth application.
 * {@link https://docs.aws.amazon.com/singlesignon/latest/APIReference/API_CreateApplication.html}
 */
export const AWS_SSOADMIN_APPLICATION: ResourceDefinition = deepFreeze({
  resource_type: "aws_ssoadmin_application",
  platform: "aws",
  category: "identity",
  rendering_constraints: {
    min_length: 1,
    max_length: 100,
    length_unit: "code_points",
  },
  tag_constraints: AWS_IDENTITY_CENTER_TAG_CONSTRAINTS,
});
