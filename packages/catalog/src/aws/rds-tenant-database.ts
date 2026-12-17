import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies TenantDBName.
 * Use the Oracle DBName constraints from CreateDBInstance.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateTenantDatabase.html}
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateDBInstance.html}
 */
export const AWS_RDS_TENANT_DATABASE: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_tenant_database",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  rendering_constraints: {
    min_length: 1,
    max_length: 8,
    length_unit: "code_points",
    character_constraints: { classes: ["ascii_letters", "ascii_digits"] },
    starts_with: { classes: ["ascii_letters"] },
  },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
