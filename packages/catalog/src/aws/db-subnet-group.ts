import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies DBSubnetGroupName.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateDBSubnetGroup.html}
 */
export const AWS_DB_SUBNET_GROUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_db_subnet_group",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  rendering_constraints: {
    min_length: 1,
    max_length: 255,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: [".", "_", " ", "-"],
    },
    starts_with: { classes: ["ascii_letters"] },
  },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
