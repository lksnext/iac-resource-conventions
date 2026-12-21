import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IAM_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon SQS FIFO queue.
 *
 * `aws_sqs_queue_fifo` is a catalog resource type, not a Terraform one: Terraform
 * creates a FIFO queue with `aws_sqs_queue` and `fifo_queue = true`. The catalog needs
 * a separate `ResourceType` because "A FIFO queue name must end with the `.fifo`
 * suffix", and a period is not otherwise an allowed character, so one static definition
 * cannot represent both kinds (see `./sqs-queue.ts`). The AWS workload Convention Packs
 * generate the suffix with `suffix: ".fifo"` (see
 * `specification/convention-packs/aws-workload-default.md#fifo-queue-and-topic-naming-override`).
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/AWSSimpleQueueService/latest/APIReference/API_CreateQueue.html}
 *   ("CreateQueue").
 * - {@link https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/creating-sqs-fifo-queues.html}
 *   ("Creating an Amazon SQS FIFO queue").
 *
 * Findings:
 * - **Uniqueness, length unit, tags, and case sensitivity** — as for `aws_sqs_queue`.
 * - **Length** — "A queue name can have up to 80 characters", and "The suffix counts
 *   towards the 80-character queue name quota", so `max_length: 80` applies to the
 *   full name including `.fifo`. Evidence: Explicit.
 * - **Allowed characters** — "alphanumeric characters, hyphens (`-`), and underscores
 *   (`_`)", plus the period of the required suffix. The model allows `.` anywhere.
 *   Evidence: Explicit.
 * - **Required `.fifo` suffix (gap, not modeled)** — no constraint represents a
 *   required suffix, so a generated name without it is still reported valid; a
 *   consumer of a pack without the `suffix` must append `.fifo` itself.
 */
export const AWS_SQS_QUEUE_FIFO: ResourceDefinition = deepFreeze({
  resource_type: "aws_sqs_queue_fifo",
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
    allowed_characters_description:
      "letters, digits, hyphens, and underscores, ending with the .fifo suffix",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["-", "_", "."],
    },
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_IAM_TAG_CONSTRAINTS,
});
