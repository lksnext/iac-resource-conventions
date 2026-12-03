import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS KMS customer managed key.
 *
 * Sources (retrieved 2026-12, for a serverless API consumer):
 * - {@link https://docs.aws.amazon.com/kms/latest/APIReference/API_CreateKey.html}
 *   ("CreateKey").
 * - {@link https://docs.aws.amazon.com/kms/latest/APIReference/API_Tag.html} ("Tag").
 * - {@link https://docs.aws.amazon.com/kms/latest/developerguide/tagging-keys.html}
 *   ("Tags in AWS KMS").
 *
 * Findings:
 * - **No name to render** — `CreateKey` accepts no name (only `Description`, `Tags`,
 *   and key configuration); a key is identified by its generated key ID, and a
 *   friendly name is a separate `aws_kms_alias` (see `./kms-alias.ts`). Declared as
 *   `accepts_name: false` with no `rendering_constraints`, so the generated name is
 *   carried as the `Name` tag.
 * - **Regional** — "Creates a unique customer managed KMS key in your AWS account and
 *   Region." Modeled as `global: false`. Evidence: Explicit. A multi-Region key is
 *   still created in one Region.
 * - **Tags** — {@link AWS_TAG_CONSTRAINTS} (see `./tag-constraints.ts`). KMS documents
 *   "Each resource can have up to 50 user-created tags", key length 1–128, and value
 *   length 0–256 (Explicit). It publishes no character set or `aws:` rule of its own,
 *   so those come from the general AWS tag requirements (**Derived**).
 */
export const AWS_KMS_KEY: ResourceDefinition = deepFreeze({
  resource_type: "aws_kms_key",
  platform: "aws",
  category: "security",
  accepts_name: false,
  identity_constraints: { global: false },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
