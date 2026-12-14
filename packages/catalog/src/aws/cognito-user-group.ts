import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * Amazon Cognito user pool group.
 *
 * Sources (retrieved 2026-12, for a serverless control plane consumer):
 * - {@link https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_CreateGroup.html}
 *   ("CreateGroup").
 * - {@link https://docs.aws.amazon.com/cognito/latest/developerguide/tagging.html#tagging-supported-resources}
 *   ("Supported resources in Amazon Cognito").
 *
 * Findings:
 * - **Name** — `GroupName`: "Length Constraints: Minimum length of 1. Maximum length
 *   of 128." and "Pattern: `[\p{L}\p{M}\p{S}\p{N}\p{P}]+`": Unicode letters, marks,
 *   symbols, numbers, and punctuation. Modeled as `unicode_letters` and
 *   `unicode_numbers` plus the ASCII punctuation and symbols a generated name can
 *   contain. Evidence: Explicit for the classes; **Derived** for the literal set, which
 *   is narrower than `\p{S}\p{P}` (non-ASCII punctuation is left out) and omits
 *   `\p{M}` (combining marks), which `ResourceNameCharacterClass` cannot express.
 *   Whitespace is not in the pattern, so a group name cannot contain a space.
 * - **Length unit** — the pattern admits multi-byte characters and the API counts
 *   characters, so `code_points`. Evidence: **Derived**.
 * - **Uniqueness** — "This name must be unique in your user pool." Modeled as
 *   `unique: true`, `uniqueness_scope: "user pool"`. Evidence: Explicit.
 * - **Placement** — a group is created in an existing user pool (`UserPoolId` is
 *   required), so it lives in that pool's Region; `global: false`.
 * - **Tags (none)** — only user pools and identity pools support tagging.
 */
export const AWS_COGNITO_USER_GROUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_cognito_user_group",
  platform: "aws",
  category: "identity",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "user pool",
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 128,
    length_unit: "code_points",
    allowed_characters_description:
      "letters, numbers, punctuation, and symbols, with no whitespace",
    character_constraints: {
      classes: ["unicode_letters", "unicode_numbers"],
      literals: ["_", "-", ".", "+", "=", ",", "@", ":", "/", "!", "#", "$", "%", "&", "*", "~"],
    },
  },
  placement_constraints: [{ statement: "regional; created in the Region of its user pool" }],
});
