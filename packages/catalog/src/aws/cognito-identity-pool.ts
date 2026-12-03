import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_COGNITO_NAME_CONSTRAINTS } from "./cognito-name-constraints.js";
import { AWS_COGNITO_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon Cognito identity pool.
 *
 * Source (retrieved 2026-12, for a serverless control plane consumer):
 * {@link https://docs.aws.amazon.com/cognitoidentity/latest/APIReference/API_CreateIdentityPool.html}
 * ("CreateIdentityPool").
 *
 * Findings:
 * - **Name** — `IdentityPoolName`, "A string that you provide"; see
 *   {@link AWS_COGNITO_NAME_CONSTRAINTS} (`./cognito-name-constraints.ts`).
 * - **Uniqueness (not modeled)** — no uniqueness requirement is documented for
 *   `IdentityPoolName`; an identity pool is identified by its generated
 *   `IdentityPoolId`.
 * - **Regional** — `IdentityPoolId` is "An identity pool ID in the format
 *   REGION:GUID". Modeled as `global: false`. Evidence: **Derived**.
 * - **Tags** — `IdentityPoolTags`; {@link AWS_COGNITO_TAG_CONSTRAINTS} (see
 *   `./tag-constraints.ts`).
 */
export const AWS_COGNITO_IDENTITY_POOL: ResourceDefinition = deepFreeze({
  resource_type: "aws_cognito_identity_pool",
  platform: "aws",
  category: "identity",
  identity_constraints: { global: false },
  rendering_constraints: AWS_COGNITO_NAME_CONSTRAINTS,
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_COGNITO_TAG_CONSTRAINTS,
});
