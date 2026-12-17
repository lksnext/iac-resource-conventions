import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies Name.
 * {@link https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_CreateRealtimeLogConfig.html}
 */
export const AWS_CLOUDFRONT_REALTIME_LOG_CONFIG: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudfront_realtime_log_config",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: true,
    unique: true,
    uniqueness_scope: "account",
  },
});
