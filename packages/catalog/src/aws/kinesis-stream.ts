import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_KINESIS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon Kinesis data stream.
 *
 * Sources (retrieved 2026-12, for an event-driven workload consumer):
 * - {@link https://docs.aws.amazon.com/kinesis/latest/APIReference/API_CreateStream.html}
 *   ("CreateStream").
 * - {@link https://docs.aws.amazon.com/streams/latest/dev/tagging.html}
 *   ("Tag your resources in Amazon Kinesis Data Streams").
 *
 * Findings:
 * - **Uniqueness / regional** — "The stream name is scoped to the AWS account used by
 *   the application that creates the stream. It is also scoped by AWS Region. That is,
 *   two streams in two different AWS accounts can have the same name. Two streams in
 *   the same AWS account but in two different Regions can also have the same name."
 *   Modeled as `unique: true`, `uniqueness_scope: "account, region"`, `global: false`.
 *   Evidence: Explicit.
 * - **Length** — "Length Constraints: Minimum length of 1. Maximum length of 128."
 *   Modeled as `min_length: 1`, `max_length: 128`. Evidence: Explicit.
 * - **Length unit** — every allowed character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide.
 * - **Allowed characters** — the published pattern `[a-zA-Z0-9_.-]+`: letters, digits,
 *   underscores, periods, and hyphens. Evidence: Explicit.
 * - **Tags** — {@link AWS_KINESIS_TAG_CONSTRAINTS} (see `./tag-constraints.ts`): the
 *   developer guide's character set omits `:`.
 */
export const AWS_KINESIS_STREAM: ResourceDefinition = deepFreeze({
  resource_type: "aws_kinesis_stream",
  platform: "aws",
  category: "streaming",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region",
    global: false,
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
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_KINESIS_TAG_CONSTRAINTS,
});
