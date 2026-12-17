import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { DATABASE_IDENTIFIER } from "./database-name-constraints.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies DBInstanceIdentifier.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateDBInstance.html}
 */
export const AWS_RDS_CLUSTER_INSTANCE: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_cluster_instance",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  rendering_constraints: { ...DATABASE_IDENTIFIER, max_length: 63 },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
