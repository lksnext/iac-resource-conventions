import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies ReservedDBInstanceId.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_PurchaseReservedDBInstancesOffering.html}
 */
export const AWS_RDS_RESERVED_INSTANCE: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_reserved_instance",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
