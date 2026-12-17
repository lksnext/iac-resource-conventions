import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { DATABASE_IDENTIFIER } from "./database-name-constraints.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies GlobalClusterIdentifier.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateGlobalCluster.html}
 * {@link https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-rds-globalcluster.html}
 */
export const AWS_RDS_GLOBAL_CLUSTER: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_global_cluster",
  platform: "aws",
  category: "database",
  identity_constraints: { global: true },
  rendering_constraints: { ...DATABASE_IDENTIFIER, max_length: 63 },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
