import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_DYNAMODB_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon DynamoDB table.
 *
 * Sources (retrieved 2026-12, for a serverless control plane consumer):
 * - {@link https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_CreateTable.html}
 *   ("CreateTable").
 * - {@link https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.NamingRulesDataTypes.html#HowItWorks.NamingRules}
 *   ("Naming rules").
 *
 * Findings:
 * - **Uniqueness / regional** — "In an AWS account, table names must be unique within
 *   each Region. That is, you can have two tables with same name if you create the
 *   tables in different Regions." Modeled as `unique: true`,
 *   `uniqueness_scope: "account, region"`, `global: false`. Evidence: Explicit.
 * - **Length** — "Table names and index names must be between 3 and 255 characters
 *   long". Modeled as `min_length: 3`, `max_length: 255`. Evidence: Explicit.
 *   (`CreateTable` documents `TableName` as 1–1024 characters only because the
 *   parameter also accepts a table ARN.)
 * - **Length unit** — every allowed character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide; `code_points` is used for the same reason as
 *   `aws_s3_bucket` (see `./s3-bucket.ts`).
 * - **Allowed characters** — "can contain only the following characters: `a-z`,
 *   `A-Z`, `0-9`, `_` (underscore), `-` (dash), `.` (dot)". Evidence: Explicit.
 * - **Case sensitivity** — "All names must be encoded using UTF-8, and are
 *   case-sensitive." No model field represents this; recorded here only.
 * - **Tags** — {@link AWS_DYNAMODB_TAG_CONSTRAINTS} (see `./tag-constraints.ts`).
 */
export const AWS_DYNAMODB_TABLE: ResourceDefinition = deepFreeze({
  resource_type: "aws_dynamodb_table",
  platform: "aws",
  category: "database",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region",
    global: false,
  },
  rendering_constraints: {
    min_length: 3,
    max_length: 255,
    length_unit: "code_points",
    allowed_characters_description: "letters, digits, underscores, hyphens, and periods only",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["_", "-", "."],
    },
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_DYNAMODB_TAG_CONSTRAINTS,
});
