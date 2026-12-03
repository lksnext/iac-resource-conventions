import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_API_GATEWAY_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon API Gateway REST API.
 *
 * `aws_api_gateway_rest_api` is scoped to REST APIs only. HTTP and WebSocket APIs are
 * created by a different API (API Gateway V2) and would need their own `ResourceType`.
 *
 * Source (retrieved 2026-12, for a serverless control plane consumer):
 * {@link https://docs.aws.amazon.com/apigateway/latest/api/API_CreateRestApi.html}
 * ("CreateRestApi").
 *
 * Findings:
 * - **Name (no constraints published)** — `name` is "The name of the RestApi. Type:
 *   String. Required: Yes", with no length or pattern. No `rendering_constraints` is
 *   declared rather than inventing a limit, so any generated name is reported valid.
 * - **Uniqueness (not modeled)** — no uniqueness requirement is documented for `name`;
 *   the generated `id` "is unique across all of your APIs in API Gateway".
 * - **Regional** — the API is created through a Regional endpoint
 *   (`apigateway.us-east-1.amazonaws.com`) and invoked at
 *   `https://{api_id}.execute-api.{region}.amazonaws.com`; this also holds for an
 *   edge-optimized endpoint type. Modeled as `global: false`. Evidence: **Derived**.
 * - **Tags** — {@link AWS_API_GATEWAY_TAG_CONSTRAINTS} (see `./tag-constraints.ts`).
 */
export const AWS_API_GATEWAY_REST_API: ResourceDefinition = deepFreeze({
  resource_type: "aws_api_gateway_rest_api",
  platform: "aws",
  category: "networking",
  identity_constraints: { global: false },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_API_GATEWAY_TAG_CONSTRAINTS,
});
