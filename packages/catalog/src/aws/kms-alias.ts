import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * AWS KMS alias.
 *
 * Sources (retrieved 2026-12, for a serverless API consumer):
 * - {@link https://docs.aws.amazon.com/kms/latest/APIReference/API_CreateAlias.html}
 *   ("CreateAlias").
 * - {@link https://docs.aws.amazon.com/kms/latest/developerguide/tagging-keys.html}
 *   ("Tags in AWS KMS").
 *
 * This definition models the full `AliasName`, including its `alias/` prefix.
 *
 * Findings:
 * - **Uniqueness / regional** — "The alias must be unique in the account and Region,
 *   but you can have aliases with the same name in different Regions." Modeled as
 *   `unique: true`, `uniqueness_scope: "account, region"`, `global: false`.
 *   Evidence: Explicit.
 * - **Length** — "The `AliasName` value must be string of 1-256 characters."
 *   Evidence: Explicit.
 * - **Length unit** — every allowed character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide.
 * - **Allowed characters** — "It can contain only alphanumeric characters, forward
 *   slashes (/), underscores (_), and dashes (-)", also published as the pattern
 *   `^alias/[a-zA-Z0-9/_-]+$`. Evidence: Explicit.
 * - **Reserved prefix** — "The alias name cannot begin with `alias/aws/`."
 *   Modeled as `forbidden_prefixes: ["alias/aws/"]`. Evidence: Explicit.
 * - **Required `alias/` prefix (gap, not modeled)** — "This value must begin with
 *   `alias/` followed by a name". No constraint represents a required multi-character
 *   prefix, so a generated name without it is still reported valid. The AWS workload
 *   Convention Packs generate it with `prefix: "alias/"` (see
 *   `specification/convention-packs/aws-workload-default.md#kms-alias-naming-override`);
 *   a consumer of another pack must prepend `alias/` itself.
 * - **Tags (none)** — "You cannot tag aliases". No `tag_constraints` is declared and
 *   projected tags must not be applied to an alias.
 */
export const AWS_KMS_ALIAS: ResourceDefinition = deepFreeze({
  resource_type: "aws_kms_alias",
  platform: "aws",
  category: "security",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region",
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 256,
    length_unit: "code_points",
    allowed_characters_description:
      "letters, digits, forward slashes, underscores, and hyphens only",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["/", "_", "-"],
    },
    forbidden_prefixes: ["alias/aws/"],
  },
  placement_constraints: [{ statement: "regional; created in the Region of its KMS key" }],
});
