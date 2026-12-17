import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_API_GATEWAY_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon API Gateway REST API stage.
 *
 * Sources (retrieved 2026-12, for a serverless control plane consumer):
 * - {@link https://docs.aws.amazon.com/apigateway/latest/api/API_CreateStage.html}
 *   ("CreateStage").
 * - {@link https://docs.aws.amazon.com/apigateway/latest/developerguide/set-up-stages.html}
 *   ("Setting up a stage for a REST API").
 * - {@link https://docs.aws.amazon.com/apigateway/latest/developerguide/limits.html}
 *   ("Amazon API Gateway quotas and important notes").
 *
 * Findings:
 * - **Name** — `stageName`: "Stage names can only contain alphanumeric characters,
 *   hyphens, and underscores. Maximum length is 128 characters." Modeled as
 *   `max_length: 128`, `ascii_letters` + `ascii_digits` plus the `-` and `_` literals.
 *   No minimum is documented. Evidence: Explicit.
 * - **Uniqueness** — a stage is addressed by `restApiId` and `stageName`, so two stages
 *   of one API cannot share a name. Modeled as `unique: true`, `uniqueness_scope:
 *   "REST API"`. Evidence: **Derived**.
 * - **Role of the name** — "A stage is a named reference to a deployment", and the
 *   stage name is the first path segment of the invoke URL,
 *   `https://<api-id>.execute-api.<region>.amazonaws.com/<stage>`; AWS uses `prod` as
 *   its example. The AWS workload packs therefore name a stage after the environment
 *   (see `../convention-packs/aws-workload-default.ts`).
 * - **Placement** — a stage belongs to a REST API, so it lives in that API's Region;
 *   `global: false`. Evidence: Explicit.
 * - **Tags** — {@link AWS_API_GATEWAY_TAG_CONSTRAINTS} (see `./tag-constraints.ts`);
 *   `CreateStage` accepts tags, at most 50. Evidence: Explicit.
 * - **API Gateway v2 (separate definition)** — an HTTP or WebSocket API stage
 *   (`aws_apigatewayv2_stage`) has its own rules, including the reserved `$default`
 *   stage, and is a separate resource type.
 */
export const AWS_API_GATEWAY_STAGE: ResourceDefinition = deepFreeze({
  resource_type: "aws_api_gateway_stage",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "REST API",
    global: false,
  },
  rendering_constraints: {
    max_length: 128,
    length_unit: "code_points",
    allowed_characters_description: "alphanumeric characters, hyphens, and underscores",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["-", "_"],
    },
  },
  placement_constraints: [{ statement: "regional; created in the Region of its REST API" }],
  tag_constraints: AWS_API_GATEWAY_TAG_CONSTRAINTS,
});
