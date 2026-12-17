import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { DATABASE_IDENTIFIER } from "./database-name-constraints.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies BlueGreenDeploymentName.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateBlueGreenDeployment.html}
 */
export const AWS_RDS_BLUE_GREEN_DEPLOYMENT: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_blue_green_deployment",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  rendering_constraints: { ...DATABASE_IDENTIFIER, max_length: 60 },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
