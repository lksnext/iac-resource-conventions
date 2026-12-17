import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS assigns the identifier. The workload packs carry the generated name in the Name tag.
 * {@link https://docs.aws.amazon.com/lambda/latest/api/API_CreateCodeSigningConfig.html}
 */
export const AWS_LAMBDA_CODE_SIGNING_CONFIG: ResourceDefinition = deepFreeze({
  resource_type: "aws_lambda_code_signing_config",
  platform: "aws",
  category: "compute",
  accepts_name: false,
  identity_constraints: {
    global: false,
  },
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
