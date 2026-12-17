import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { DATABASE_IDENTIFIER } from "./database-name-constraints.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies DBSnapshotIdentifier.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateDBSnapshot.html}
 */
export const AWS_DB_SNAPSHOT: ResourceDefinition = deepFreeze({
  resource_type: "aws_db_snapshot",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  rendering_constraints: { ...DATABASE_IDENTIFIER, max_length: 255 },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
