import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon SNS FIFO topic.
 *
 * `aws_sns_topic_fifo` is a catalog resource type, not a Terraform one: Terraform
 * creates a FIFO topic with `aws_sns_topic` and `fifo_topic = true`. The catalog needs
 * a separate `ResourceType` because "For a FIFO (first-in-first-out) topic, the name
 * must end with the `.fifo` suffix", and a period is not otherwise an allowed character
 * (see `./sns-topic.ts`). The AWS workload Convention Packs generate the suffix with
 * `suffix: ".fifo"` (see
 * `specification/convention-packs/aws-workload-default.md#fifo-queue-and-topic-naming-override`).
 *
 * Source (retrieved 2026-12):
 * {@link https://docs.aws.amazon.com/sns/latest/api/API_CreateTopic.html} ("CreateTopic").
 *
 * Findings:
 * - **Uniqueness, length unit, and tags** — as for `aws_sns_topic`.
 * - **Length** — "must be between 1 and 256 characters long" applies to the full name,
 *   so `max_length: 256` includes `.fifo`. Evidence: Explicit.
 * - **Allowed characters** — "uppercase and lowercase ASCII letters, numbers,
 *   underscores, and hyphens", plus the period of the required suffix. The model allows
 *   `.` anywhere. Evidence: Explicit.
 * - **Required `.fifo` suffix (gap, not modeled)** — no constraint represents a
 *   required suffix, so a generated name without it is still reported valid; a
 *   consumer of a pack without the `suffix` must append `.fifo` itself.
 */
export const AWS_SNS_TOPIC_FIFO: ResourceDefinition = deepFreeze({
  resource_type: "aws_sns_topic_fifo",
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
    allowed_characters_description:
      "letters, digits, underscores, and hyphens, ending with the .fifo suffix",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["_", "-", "."],
    },
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
