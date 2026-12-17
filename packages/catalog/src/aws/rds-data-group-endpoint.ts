import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { DATABASE_IDENTIFIER } from "./database-name-constraints.js";

/**
 * The generated name supplies DataGroupEndpointName.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateDataGroup.html}
 */
export const AWS_RDS_DATA_GROUP_ENDPOINT: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_data_group_endpoint",
  platform: "aws",
  category: "database",
  identity_constraints: { unique: true, uniqueness_scope: "account, region", global: false },
  rendering_constraints: { ...DATABASE_IDENTIFIER, max_length: 63 },
});
