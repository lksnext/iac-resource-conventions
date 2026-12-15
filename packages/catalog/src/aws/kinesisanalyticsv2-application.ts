import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon Managed Service for Apache Flink application (the Kinesis Data Analytics v2
 * API, which the Terraform resource type is named after). Deprecated SQL applications
 * on the v1 API are out of scope.
 *
 * Sources (retrieved 2026-12, for an event-driven workload consumer):
 * - {@link https://docs.aws.amazon.com/managed-flink/latest/apiv2/API_CreateApplication.html}
 *   ("CreateApplication").
 * - {@link https://docs.aws.amazon.com/managed-flink/latest/apiv2/API_Tag.html} ("Tag").
 * - {@link https://docs.aws.amazon.com/managed-flink/latest/java/how-tagging.html}
 *   ("Use tagging").
 *
 * Findings:
 * - **Uniqueness / regional** — `CreateApplication` returns `ResourceInUseException`
 *   and identifies an application by an ARN that embeds the Region and account.
 *   Modeled as `unique: true`, `uniqueness_scope: "account, region"`, `global: false`.
 *   Evidence: **Derived** — no single sentence states the scope.
 * - **Length** — `ApplicationName`: "Length Constraints: Minimum length of 1. Maximum
 *   length of 128." Modeled as `min_length: 1`, `max_length: 128`. Evidence: Explicit.
 * - **Length unit** — every allowed character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide.
 * - **Allowed characters** — the published pattern `[a-zA-Z0-9_.-]+`: letters, digits,
 *   underscores, periods, and hyphens. Evidence: Explicit.
 * - **Tags** — "The maximum number of user-defined application tags is 50"; the `Tag`
 *   API gives key 1–128 and value 0–256 characters and publishes no pattern. Modeled
 *   with {@link AWS_TAG_CONSTRAINTS} (see `./tag-constraints.ts`): lengths and count
 *   are Explicit, the character set and the reserved `aws:` key prefix come from the
 *   general AWS tag requirements. Evidence: **Derived**.
 */
export const AWS_KINESISANALYTICSV2_APPLICATION: ResourceDefinition = deepFreeze({
  resource_type: "aws_kinesisanalyticsv2_application",
  platform: "aws",
  category: "analytics",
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
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
