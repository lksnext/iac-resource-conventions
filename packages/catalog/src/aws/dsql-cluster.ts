import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_DSQL_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Apply the generated name to the Name tag.
 * {@link https://docs.aws.amazon.com/aurora-dsql/latest/APIReference/API_CreateCluster.html}
 */
export const AWS_DSQL_CLUSTER: ResourceDefinition = deepFreeze({
  resource_type: "aws_dsql_cluster",
  platform: "aws",
  category: "database",
  accepts_name: false,
  identity_constraints: { global: false },
  tag_constraints: AWS_DSQL_TAG_CONSTRAINTS,
});
