import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_COGNITO_NAME_CONSTRAINTS } from "./cognito-name-constraints.js";

/**
 * Amazon Cognito user pool app client.
 *
 * Sources (retrieved 2026-12, for a serverless control plane consumer):
 * - {@link https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_CreateUserPoolClient.html}
 *   ("CreateUserPoolClient").
 * - {@link https://docs.aws.amazon.com/cognito/latest/developerguide/tagging.html#tagging-supported-resources}
 *   ("Supported resources in Amazon Cognito").
 *
 * Findings:
 * - **Name** — `ClientName`, "A friendly name for the app client"; see
 *   {@link AWS_COGNITO_NAME_CONSTRAINTS} (`./cognito-name-constraints.ts`).
 * - **Uniqueness (not modeled)** — no uniqueness requirement is documented for
 *   `ClientName`; an app client is identified by its generated `ClientId`.
 * - **Placement** — an app client is created in an existing user pool (`UserPoolId`
 *   is required), so it lives in that pool's Region. Modeled as `global: false` and
 *   a statement-only placement constraint, because the relationship to another
 *   resource is not a Resource Identity attribute. Evidence: **Derived**.
 * - **Tags (none)** — "The following resources in Amazon Cognito support tagging:
 *   User pools, Identity pools." An app client cannot be tagged, so no
 *   `tag_constraints` is declared and projected tags must not be applied to it.
 */
export const AWS_COGNITO_USER_POOL_CLIENT: ResourceDefinition = deepFreeze({
  resource_type: "aws_cognito_user_pool_client",
  platform: "aws",
  category: "identity",
  identity_constraints: { global: false },
  rendering_constraints: AWS_COGNITO_NAME_CONSTRAINTS,
  placement_constraints: [{ statement: "regional; created in the Region of its user pool" }],
});
