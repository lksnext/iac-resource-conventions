import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_API_GATEWAY_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon API Gateway V2 API (HTTP or WebSocket).
 *
 * Sources (retrieved 2026-12, for a serverless API consumer):
 * - {@link https://docs.aws.amazon.com/apigatewayv2/latest/api-reference/apis.html}
 *   ("Apis", `CreateApiInput`).
 * - {@link https://docs.aws.amazon.com/apigateway/latest/developerguide/limits.html}
 *   ("Amazon API Gateway quotas").
 *
 * Findings:
 * - **Name (no constraints published)** — `name` is "string | True | The name of the
 *   API", with no length or pattern. No `rendering_constraints` is declared rather
 *   than inventing a limit, so any generated name is reported valid; the same finding
 *   as `aws_api_gateway_rest_api` (see `./api-gateway-rest-api.ts`).
 * - **Uniqueness (not modeled)** — no uniqueness requirement is documented for `name`.
 * - **Regional** — the API endpoint is "of the form
 *   {api-id}.execute-api.{region}.amazonaws.com", and "The following quotas apply per
 *   account, per Region". Modeled as `global: false`. Evidence: **Derived**.
 * - **Tags** — {@link AWS_API_GATEWAY_TAG_CONSTRAINTS} (see `./tag-constraints.ts`).
 */
export const AWS_APIGATEWAYV2_API: ResourceDefinition = deepFreeze({
  resource_type: "aws_apigatewayv2_api",
  platform: "aws",
  category: "networking",
  identity_constraints: { global: false },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_API_GATEWAY_TAG_CONSTRAINTS,
});
