import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { DYNAMODB_NAME } from "./database-name-constraints.js";

/**
 * The generated name supplies BackupName.
 * {@link https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_CreateBackup.html}
 */
export const AWS_DYNAMODB_BACKUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_dynamodb_backup",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  rendering_constraints: DYNAMODB_NAME,
});
