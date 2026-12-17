import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies EngineVersion.
 * Supply the complete engine-specific version string, including its numeric prefix.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateCustomDBEngineVersion.html}
 */
export const AWS_RDS_CUSTOM_DB_ENGINE_VERSION: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_custom_db_engine_version",
  platform: "aws",
  category: "database",
  identity_constraints: { unique: true, uniqueness_scope: "account, region", global: false },
  rendering_constraints: {
    min_length: 1,
    max_length: 60,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_lowercase", "ascii_digits"],
      literals: ["_", ".", "-"],
    },
  },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
