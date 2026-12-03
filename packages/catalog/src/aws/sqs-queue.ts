import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IAM_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon SQS standard queue.
 *
 * `aws_sqs_queue` is scoped to **standard queues only**. "A FIFO queue name must end
 * with the `.fifo` suffix", and a period is not otherwise an allowed character, so one
 * static definition cannot represent both kinds (the same `ResourceType` boundary as
 * `aws_s3_bucket`; see `./s3-bucket.ts`). A FIFO queue would need its own
 * `ResourceType`.
 *
 * Sources (retrieved 2026-12, for a serverless control plane consumer):
 * - {@link https://docs.aws.amazon.com/AWSSimpleQueueService/latest/APIReference/API_CreateQueue.html}
 *   ("CreateQueue").
 * - {@link https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/quotas-queues.html}
 *   ("Amazon SQS standard queue quotas").
 *
 * Findings:
 * - **Uniqueness** — a queue name must be "unique within the scope of your queues",
 *   and `QueueNameExists` is returned for "a queue with this name" created with
 *   different attributes. Modeled as `unique: true`. Evidence: Explicit.
 *   `uniqueness_scope: "account, region"` is **Derived** from the queue URL
 *   (`https://sqs.us-east-1.amazonaws.com/177715257436/MyQueue`), which embeds both.
 * - **Length** — "A queue name can have up to 80 characters." Modeled as
 *   `max_length: 80`; no minimum is documented. Evidence: Explicit.
 * - **Length unit** — every allowed character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide.
 * - **Allowed characters** — "alphanumeric characters, hyphens (`-`), and underscores
 *   (`_`)". Evidence: Explicit.
 * - **Case sensitivity** — "Queue names are case-sensitive." Recorded here only.
 * - **Tags** — {@link AWS_IAM_TAG_CONSTRAINTS} (see `./tag-constraints.ts`): key up to
 *   128 and value up to 256 Unicode characters, "Unicode alphanumeric characters in
 *   UTF-8 and whitespaces" plus `_ . : / = + - @`, and "The tag Key or Value must not
 *   include the reserved prefix aws:". Evidence: Explicit. The 50-tag maximum is the
 *   general AWS limit; SQS itself only says "We don't recommend adding more than 50
 *   tags to a queue". Evidence: **Derived**.
 */
export const AWS_SQS_QUEUE: ResourceDefinition = deepFreeze({
  resource_type: "aws_sqs_queue",
  platform: "aws",
  category: "messaging",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region",
    global: false,
  },
  rendering_constraints: {
    max_length: 80,
    length_unit: "code_points",
    allowed_characters_description: "letters, digits, hyphens, and underscores only",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["-", "_"],
    },
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_IAM_TAG_CONSTRAINTS,
});
