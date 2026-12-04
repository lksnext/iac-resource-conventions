import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS Secrets Manager secret.
 *
 * Sources (retrieved 2026-12, for a serverless API consumer):
 * - {@link https://docs.aws.amazon.com/secretsmanager/latest/apireference/API_CreateSecret.html}
 *   ("CreateSecret").
 * - {@link https://docs.aws.amazon.com/secretsmanager/latest/apireference/API_Tag.html}
 *   ("Tag").
 * - {@link https://docs.aws.amazon.com/secretsmanager/latest/userguide/reference_limits.html}
 *   ("AWS Secrets Manager quotas").
 *
 * Findings:
 * - **Uniqueness** — `ResourceExistsException` ("A resource with the ID you requested
 *   already exists") is returned for a duplicate name. Modeled as `unique: true`.
 *   `uniqueness_scope: "account, region"` is **Derived** from the quota "The maximum
 *   number of secrets in each AWS Region of this AWS account" and the ARN
 *   (`arn:aws:secretsmanager:us-west-2:123456789012:secret:...`).
 * - **Length** — `Name` "Length Constraints: Minimum length of 1. Maximum length of
 *   512." Evidence: Explicit.
 * - **Length unit** — every allowed character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide.
 * - **Allowed characters** — "The secret name can contain ASCII letters, numbers, and
 *   the following characters: /_+=.@-". Evidence: Explicit.
 * - **Random-suffix lookalike (gap, not modeled)** — "Do not end your secret name with
 *   a hyphen followed by six characters", because Secrets Manager appends such a
 *   suffix to the ARN. This is a documented warning, not an enforced rule, and no
 *   constraint represents a pattern-based suffix. The AWS workload Convention Packs
 *   avoid it by generating a `/`-separated name (see
 *   `specification/convention-packs/aws-workload-default.md#secrets-manager-secret-naming-override`).
 * - **Tags** — {@link AWS_TAG_CONSTRAINTS} (see `./tag-constraints.ts`). The `Tag`
 *   type documents key length 1–128 and value length 0–256 (Explicit); for the other
 *   limits `CreateSecret` defers to the general AWS tag requirements (**Derived**).
 */
export const AWS_SECRETSMANAGER_SECRET: ResourceDefinition = deepFreeze({
  resource_type: "aws_secretsmanager_secret",
  platform: "aws",
  category: "security",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region",
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 512,
    length_unit: "code_points",
    allowed_characters_description: "ASCII letters, digits, and '/', '_', '+', '=', '.', '@', '-'",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["/", "_", "+", "=", ".", "@", "-"],
    },
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
