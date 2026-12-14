import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * Amazon API Gateway REST API authorizer (Lambda or Cognito user pool authorizer).
 *
 * Sources (retrieved 2026-12, for a serverless control plane consumer):
 * - {@link https://docs.aws.amazon.com/apigateway/latest/api/API_CreateAuthorizer.html}
 *   ("CreateAuthorizer").
 * - {@link https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-tagging-supported-resources.html}
 *   ("API Gateway resources that can be tagged").
 *
 * Findings:
 * - **Name** — `name`: "The name of the authorizer." Required, typed `String`, with no
 *   length, pattern, or uniqueness documented, so no `rendering_constraints` is
 *   declared, as for `aws_api_gateway_rest_api`. Evidence: Explicit (absence).
 * - **Placement** — an authorizer belongs to a REST API (`restApiId` is required), so it
 *   lives in that API's Region; `global: false`. Evidence: Explicit.
 * - **Tags (none)** — tags cannot be set on an authorizer; it inherits its REST API's
 *   tags for authorization only. No `tag_constraints` is declared.
 */
export const AWS_API_GATEWAY_AUTHORIZER: ResourceDefinition = deepFreeze({
  resource_type: "aws_api_gateway_authorizer",
  platform: "aws",
  category: "networking",
  identity_constraints: { global: false },
  placement_constraints: [{ statement: "regional; created in the Region of its REST API" }],
});
