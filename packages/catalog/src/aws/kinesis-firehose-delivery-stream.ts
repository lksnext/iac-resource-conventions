import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_FIREHOSE_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon Data Firehose stream (formerly a Kinesis Data Firehose delivery stream; the
 * Terraform resource type keeps the former name).
 *
 * Source (retrieved 2026-12, for an event-driven workload consumer):
 * {@link https://docs.aws.amazon.com/firehose/latest/APIReference/API_CreateDeliveryStream.html}
 * ("CreateDeliveryStream").
 *
 * Findings:
 * - **Uniqueness / regional** — "This name must be unique per AWS account in the same
 *   AWS Region. If the Firehose streams are in different accounts or different
 *   Regions, you can have multiple Firehose streams with the same name." Modeled as
 *   `unique: true`, `uniqueness_scope: "account, region"`, `global: false`.
 *   Evidence: Explicit.
 * - **Length** — "Length Constraints: Minimum length of 1. Maximum length of 64."
 *   Modeled as `min_length: 1`, `max_length: 64`. Evidence: Explicit.
 * - **Length unit** — every allowed character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide.
 * - **Allowed characters** — the published pattern `[a-zA-Z0-9_.-]+`: letters, digits,
 *   underscores, periods, and hyphens. Evidence: Explicit.
 * - **Tags** — {@link AWS_FIREHOSE_TAG_CONSTRAINTS} (see `./tag-constraints.ts`): the
 *   `Tag` API's patterns add `%` to the shared character set.
 */
export const AWS_KINESIS_FIREHOSE_DELIVERY_STREAM: ResourceDefinition = deepFreeze({
  resource_type: "aws_kinesis_firehose_delivery_stream",
  platform: "aws",
  category: "streaming",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region",
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 64,
    length_unit: "code_points",
    allowed_characters_description: "letters, digits, underscores, periods, and hyphens only",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["_", ".", "-"],
    },
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_FIREHOSE_TAG_CONSTRAINTS,
});
