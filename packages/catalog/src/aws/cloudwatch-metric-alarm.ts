import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon CloudWatch metric alarm.
 *
 * Sources (retrieved 2026-12, for a serverless control plane consumer):
 * - {@link https://docs.aws.amazon.com/AmazonCloudWatch/latest/APIReference/API_PutMetricAlarm.html}
 *   ("PutMetricAlarm").
 *
 * Findings:
 * - **Name** — `AlarmName`: "Length Constraints: Minimum length of 1. Maximum length
 *   of 255." and "The name must contain only UTF-8 characters, and can't contain ASCII
 *   control characters". Modeled as `min_length: 1`, `max_length: 255`; the alphabet is
 *   modeled as Unicode letters, numbers, and separators plus the ASCII punctuation a
 *   generated name can contain, which is narrower than "any UTF-8 character" and
 *   excludes the control characters. Evidence: Explicit for the lengths; **Derived**
 *   for the alphabet.
 * - **Uniqueness** — "This name must be unique within the Region." Modeled as
 *   `unique: true`, `uniqueness_scope: "account, region"`, `global: false`. Evidence:
 *   Explicit.
 * - **Tags** — {@link AWS_TAG_CONSTRAINTS} (see `./tag-constraints.ts`);
 *   `PutMetricAlarm` accepts tags, "up to 50". Evidence: Explicit.
 */
export const AWS_CLOUDWATCH_METRIC_ALARM: ResourceDefinition = deepFreeze({
  resource_type: "aws_cloudwatch_metric_alarm",
  platform: "aws",
  category: "monitoring",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region",
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 255,
    length_unit: "code_points",
    allowed_characters_description:
      "letters, numbers, spaces, and punctuation, with no ASCII control characters",
    character_constraints: {
      classes: ["unicode_letters", "unicode_numbers", "unicode_separators"],
      literals: ["_", "-", ".", "/", ":", "+", "=", ",", "@", "#", "(", ")", "[", "]", "%"],
    },
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
