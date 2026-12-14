import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * Amazon Cognito user pool domain: the prefix of a Cognito-managed sign-in domain,
 * `https://<prefix>.auth.<region>.amazoncognito.com`.
 *
 * Sources (retrieved 2026-12, for a serverless control plane consumer):
 * - {@link https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_CreateUserPoolDomain.html}
 *   ("CreateUserPoolDomain").
 * - {@link https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-assign-domain-prefix.html}
 *   ("Using the Amazon Cognito hosted UI domain prefix").
 * - {@link https://docs.aws.amazon.com/cognito/latest/developerguide/tagging.html#tagging-supported-resources}
 *   ("Supported resources in Amazon Cognito").
 *
 * Findings:
 * - **Name** — `Domain`: "Length Constraints: Minimum length of 1. Maximum length of
 *   63." and "Pattern: `^[a-z0-9](?:[a-z0-9\-]{0,61}[a-z0-9])?$`". Modeled as
 *   `min_length: 1`, `max_length: 63`, `ascii_lowercase` + `ascii_digits` plus the `-`
 *   literal, and `starts_with`/`ends_with` without the hyphen. Evidence: Explicit.
 * - **Prefix only** — `Domain` is also where a custom domain (`auth.example.com`) is
 *   supplied; a custom domain is a DNS name the caller owns, not a generated name, and
 *   is out of scope. This definition models the Cognito-managed prefix.
 * - **Uniqueness** — the guide asks for "an available domain prefix". The prefix is a
 *   label of an AWS-owned regional domain, so it must be unique among every account's
 *   prefixes in the Region. Modeled as `unique: true`, `uniqueness_scope: "region, all
 *   accounts"`. Evidence: **Derived**; the pages state no scope. A valid name is not a
 *   guarantee that the prefix is available.
 * - **Reserved words (gap, not modeled)** — the Cognito console rejects a prefix that
 *   contains `aws`, `amazon`, or `cognito`. The cited pages do not document it, and
 *   `ResourceDefinition` models forbidden prefixes and suffixes, not forbidden
 *   substrings, so it is recorded here only (see
 *   `docs/architecture/resource-definition-catalog-conformance.md`).
 * - **Placement** — the domain belongs to a user pool and its hostname carries the
 *   Region, so `global: false`. Evidence: Explicit.
 * - **Tags (none)** — only user pools and identity pools support tagging.
 */
export const AWS_COGNITO_USER_POOL_DOMAIN: ResourceDefinition = deepFreeze({
  resource_type: "aws_cognito_user_pool_domain",
  platform: "aws",
  category: "identity",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "region, all accounts",
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 63,
    length_unit: "code_points",
    allowed_characters_description:
      "lowercase letters, digits, and hyphens; must begin and end with a letter or digit",
    character_constraints: {
      classes: ["ascii_lowercase", "ascii_digits"],
      literals: ["-"],
    },
    starts_with: { classes: ["ascii_lowercase", "ascii_digits"] },
    ends_with: { classes: ["ascii_lowercase", "ascii_digits"] },
  },
  placement_constraints: [{ statement: "regional; created in the Region of its user pool" }],
});
