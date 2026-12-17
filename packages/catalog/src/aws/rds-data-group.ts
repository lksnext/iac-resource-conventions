import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies DataGroupName.
 * The Aurora PostgreSQL data group name is alphanumeric.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateDataGroup.html}
 */
export const AWS_RDS_DATA_GROUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_data_group",
  platform: "aws",
  category: "database",
  identity_constraints: { unique: true, uniqueness_scope: "DB cluster", global: false },
  rendering_constraints: {
    min_length: 1,
    max_length: 36,
    length_unit: "code_points",
    character_constraints: { classes: ["ascii_letters", "ascii_digits"] },
    starts_with: { classes: ["ascii_letters"] },
  },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
