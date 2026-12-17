import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Apply the generated name to the Name tag.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_DBClusterGroupAutomatedBackup.html}
 * {@link https://docs.aws.amazon.com/service-authorization/latest/reference/list_amazonrds.html#amazonrds-AddTagsToResource}
 */
export const AWS_RDS_CLUSTER_GROUP_AUTOMATED_BACKUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_cluster_group_automated_backup",
  platform: "aws",
  category: "database",
  accepts_name: false,
  identity_constraints: { global: false },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
