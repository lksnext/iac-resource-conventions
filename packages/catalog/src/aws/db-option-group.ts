import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { DATABASE_IDENTIFIER } from "./database-name-constraints.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies OptionGroupName.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateOptionGroup.html}
 */
export const AWS_DB_OPTION_GROUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_db_option_group",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  rendering_constraints: { ...DATABASE_IDENTIFIER, max_length: 255 },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
