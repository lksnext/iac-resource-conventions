import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_DYNAMODB_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Apply the generated name to the Name tag.
 * {@link https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_UpdateTable.html}
 * {@link https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Tagging.html}
 */
export const AWS_DYNAMODB_TABLE_REPLICA: ResourceDefinition = deepFreeze({
  resource_type: "aws_dynamodb_table_replica",
  platform: "aws",
  category: "database",
  accepts_name: false,
  identity_constraints: { global: false },
  tag_constraints: AWS_DYNAMODB_TAG_CONSTRAINTS,
});
