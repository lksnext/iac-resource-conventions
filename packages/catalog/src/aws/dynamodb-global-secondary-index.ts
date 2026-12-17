import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { DYNAMODB_NAME } from "./database-name-constraints.js";

/**
 * The generated name supplies IndexName.
 * {@link https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_GlobalSecondaryIndex.html}
 */
export const AWS_DYNAMODB_GLOBAL_SECONDARY_INDEX: ResourceDefinition = deepFreeze({
  resource_type: "aws_dynamodb_global_secondary_index",
  platform: "aws",
  category: "database",
  identity_constraints: { unique: true, uniqueness_scope: "table", global: false },
  rendering_constraints: DYNAMODB_NAME,
});
