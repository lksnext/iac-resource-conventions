import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon SNS standard topic.
 *
 * `aws_sns_topic` is scoped to **standard topics only**. "For a FIFO (first-in-first-out)
 * topic, the name must end with the `.fifo` suffix", and a period is not otherwise an
 * allowed character, so one static definition cannot represent both kinds — the same
 * `ResourceType` boundary as `aws_sqs_queue` (see `./sqs-queue.ts`).
 *
 * Sources (retrieved 2026-12, for an event-driven workload consumer):
 * - {@link https://docs.aws.amazon.com/sns/latest/api/API_CreateTopic.html}
 *   ("CreateTopic").
 * - {@link https://docs.aws.amazon.com/sns/latest/api/API_TagResource.html}
 *   ("TagResource") and {@link https://docs.aws.amazon.com/sns/latest/api/API_Tag.html}
 *   ("Tag").
 *
 * Findings:
 * - **Uniqueness** — "This action is idempotent, so if the requester already owns a
 *   topic with the specified name, that topic's ARN is returned without creating a new
 *   topic": a name identifies exactly one topic in the account. Modeled as
 *   `unique: true`. Evidence: Explicit. `uniqueness_scope: "account, region"` is
 *   **Derived** from the topic ARN (`arn:aws:sns:us-east-2:123456789012:My-Topic`),
 *   which embeds both.
 * - **Length and allowed characters** — "Topic names must be made up of only uppercase
 *   and lowercase ASCII letters, numbers, underscores, and hyphens, and must be between
 *   1 and 256 characters long." Modeled as `min_length: 1`, `max_length: 256`, and
 *   `character_constraints` of letters, digits, `_`, and `-`. Evidence: Explicit. SNS
 *   publishes no regular expression.
 * - **Length unit** — every allowed character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide.
 * - **Tags** — `CreateTopic`'s `TagLimitExceeded` error: "Can't add more than 50 tags
 *   to a topic"; the `Tag` API gives key 1–128 and value 0–256 characters and publishes
 *   no pattern. Modeled with {@link AWS_TAG_CONSTRAINTS} (see `./tag-constraints.ts`):
 *   the count and lengths are Explicit, the character set and the reserved `aws:` key
 *   prefix come from the general AWS tag requirements. Evidence: **Derived**.
 */
export const AWS_SNS_TOPIC: ResourceDefinition = deepFreeze({
  resource_type: "aws_sns_topic",
  platform: "aws",
  category: "messaging",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region",
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 256,
    length_unit: "code_points",
    allowed_characters_description: "letters, digits, underscores, and hyphens only",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["_", "-"],
    },
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
