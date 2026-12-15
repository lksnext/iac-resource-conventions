import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IAM_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS IAM SAML identity provider.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/IAM/latest/APIReference/API_CreateSAMLProvider.html}
 *   ("CreateSAMLProvider").
 * - {@link https://docs.aws.amazon.com/IAM/latest/UserGuide/id_tags.html}
 *   ("Tags for AWS Identity and Access Management resources").
 *
 * Findings:
 * - **Name** — `Name`: "Length Constraints: Minimum length of 1. Maximum length of
 *   128." and "Pattern: `[\w._-]+`". Evidence: Explicit. The parameter's prose also
 *   lists `+ = , @`, which the pattern rejects; the narrower pattern is modeled, so a
 *   name it accepts is accepted by both.
 * - **Uniqueness** — the provider's ARN is `arn:aws:iam::<account>:saml-provider/<name>`,
 *   with no Region and no path, so the name alone identifies it in the account.
 *   Modeled as `unique: true`, `uniqueness_scope: "account"`. Evidence: **Derived**.
 * - **Global** — IAM is global, as for `aws_iam_role`. Evidence: Explicit.
 * - **Tags** — "Tag IAM SAML identity providers"; {@link AWS_IAM_TAG_CONSTRAINTS}
 *   (see `./tag-constraints.ts`). Evidence: Explicit.
 */
export const AWS_IAM_SAML_PROVIDER: ResourceDefinition = deepFreeze({
  resource_type: "aws_iam_saml_provider",
  platform: "aws",
  category: "identity",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account",
    global: true,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 128,
    length_unit: "code_points",
    allowed_characters_description: "letters, digits, underscores, periods, and hyphens only",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["_", ".", "-"],
    },
  },
  placement_constraints: [{ statement: "global within the deployment scope (AWS account)" }],
  tag_constraints: AWS_IAM_TAG_CONSTRAINTS,
});
