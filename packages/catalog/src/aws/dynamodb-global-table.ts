import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { DYNAMODB_NAME } from "./database-name-constraints.js";

/**
 * The generated name supplies GlobalTableName.
 * Use the same table name in every replica Region.
 * {@link https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_CreateGlobalTable.html}
 */
export const AWS_DYNAMODB_GLOBAL_TABLE: ResourceDefinition = deepFreeze({
  resource_type: "aws_dynamodb_global_table",
  platform: "aws",
  category: "database",
  identity_constraints: { global: true },
  rendering_constraints: DYNAMODB_NAME,
});
