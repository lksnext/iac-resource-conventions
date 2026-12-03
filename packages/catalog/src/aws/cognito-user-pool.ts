import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_COGNITO_NAME_CONSTRAINTS } from "./cognito-name-constraints.js";
import { AWS_COGNITO_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon Cognito user pool.
 *
 * Source (retrieved 2026-12, for a serverless control plane consumer):
 * {@link https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_CreateUserPool.html}
 * ("CreateUserPool").
 *
 * Findings:
 * - **Name** — `PoolName`, "A friendly name for your user pool"; see
 *   {@link AWS_COGNITO_NAME_CONSTRAINTS} (`./cognito-name-constraints.ts`).
 * - **Uniqueness (not modeled)** — no uniqueness requirement is documented for
 *   `PoolName`; a user pool is identified by its generated `Id` (for example
 *   `us-east-1_EXAMPLE`). `unique` is therefore omitted rather than guessed.
 * - **Regional** — the `Id` and the ARN
 *   (`arn:aws:cognito-idp:us-east-1:123456789012:userpool/us-east-1_EXAMPLE`) both
 *   embed the Region. Modeled as `global: false`. Evidence: **Derived**.
 * - **Tags** — `UserPoolTags`; {@link AWS_COGNITO_TAG_CONSTRAINTS} (see
 *   `./tag-constraints.ts`).
 */
export const AWS_COGNITO_USER_POOL: ResourceDefinition = deepFreeze({
  resource_type: "aws_cognito_user_pool",
  platform: "aws",
  category: "identity",
  identity_constraints: { global: false },
  rendering_constraints: AWS_COGNITO_NAME_CONSTRAINTS,
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_COGNITO_TAG_CONSTRAINTS,
});
