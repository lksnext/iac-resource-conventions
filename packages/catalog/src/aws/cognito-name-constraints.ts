import type { ResourceRenderingConstraints } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The name constraints shared by Amazon Cognito user pools (`PoolName`), user pool
 * app clients (`ClientName`), and identity pools (`IdentityPoolName`).
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_CreateUserPool.html}
 * - {@link https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_CreateUserPoolClient.html}
 * - {@link https://docs.aws.amazon.com/cognitoidentity/latest/APIReference/API_CreateIdentityPool.html}
 *
 * Each documents its name as "Length Constraints: Minimum length of 1. Maximum length
 * of 128." and "Pattern: `[\w\s+=,.@-]+`".
 *
 * Findings:
 * - **Length** — `min_length: 1`, `max_length: 128`. Evidence: Explicit.
 * - **Allowed characters** — `\w` is modeled as `ascii_letters`, `ascii_digits`, and
 *   `_`; the `+ = , . @ -` literals are taken from the pattern. Evidence: Explicit.
 *   `\s` is modeled as the space character only: tabs and line breaks also match
 *   `\s`, but are left out as a deliberately narrower set. Evidence: **Derived**.
 * - **Length unit** — every modeled character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide.
 */
export const AWS_COGNITO_NAME_CONSTRAINTS: ResourceRenderingConstraints = deepFreeze({
  min_length: 1,
  max_length: 128,
  length_unit: "code_points",
  allowed_characters_description:
    "letters, digits, spaces, and '_', '+', '=', ',', '.', '@', and '-'",
  character_constraints: {
    classes: ["ascii_letters", "ascii_digits"],
    literals: ["_", " ", "+", "=", ",", ".", "@", "-"],
  },
});
