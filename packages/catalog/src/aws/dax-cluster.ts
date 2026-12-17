import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { DATABASE_IDENTIFIER } from "./database-name-constraints.js";
import { AWS_DAX_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies ClusterName.
 * {@link https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_dax_CreateCluster.html}
 */
export const AWS_DAX_CLUSTER: ResourceDefinition = deepFreeze({
  resource_type: "aws_dax_cluster",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  rendering_constraints: { ...DATABASE_IDENTIFIER, max_length: 20 },
  tag_constraints: AWS_DAX_TAG_CONSTRAINTS,
});
