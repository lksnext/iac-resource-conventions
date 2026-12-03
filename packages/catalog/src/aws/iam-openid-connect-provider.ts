import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IAM_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS IAM OpenID Connect (OIDC) identity provider.
 *
 * Source (retrieved 2026-12, for a serverless API consumer):
 * {@link https://docs.aws.amazon.com/IAM/latest/APIReference/API_CreateOpenIDConnectProvider.html}
 * ("CreateOpenIDConnectProvider").
 *
 * Findings:
 * - **No name to render** — the request accepts no name; a provider is identified by
 *   its `Url`, and "You cannot register the same provider multiple times in a single
 *   AWS account". Declared as `accepts_name: false` with no `rendering_constraints`,
 *   so the generated name is carried as the `Name` tag.
 * - **Global** — the provider is created through `https://iam.amazonaws.com/` and its
 *   ARN (`arn:aws:iam::123456789012:oidc-provider/server.example.com`) has no Region,
 *   the same reasoning as `aws_iam_role` (see `./iam-role.ts`). Modeled as
 *   `global: true`. Evidence: **Derived**.
 * - **Tags** — {@link AWS_IAM_TAG_CONSTRAINTS} (see `./tag-constraints.ts`): at most
 *   50 tags ("Array Members: Maximum number of 50 items") and the IAM `Tag` limits.
 *   Evidence: Explicit.
 */
export const AWS_IAM_OPENID_CONNECT_PROVIDER: ResourceDefinition = deepFreeze({
  resource_type: "aws_iam_openid_connect_provider",
  platform: "aws",
  category: "identity",
  accepts_name: false,
  identity_constraints: { global: true },
  placement_constraints: [{ statement: "global within the deployment scope (AWS account)" }],
  tag_constraints: AWS_IAM_TAG_CONSTRAINTS,
});
