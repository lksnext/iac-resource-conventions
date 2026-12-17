import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { DATABASE_IDENTIFIER } from "./database-name-constraints.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies DBClusterIdentifier.
 * Aurora DB clusters have a 63-character identifier limit.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateDBCluster.html}
 */
export const AWS_RDS_CLUSTER: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_cluster",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  rendering_constraints: { ...DATABASE_IDENTIFIER, max_length: 63 },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
