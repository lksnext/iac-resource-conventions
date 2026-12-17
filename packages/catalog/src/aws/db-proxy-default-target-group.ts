import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Apply the generated name to the Name tag.
 * {@link https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-rds-dbproxytargetgroup.html}
 */
export const AWS_DB_PROXY_DEFAULT_TARGET_GROUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_db_proxy_default_target_group",
  platform: "aws",
  category: "database",
  accepts_name: false,
  identity_constraints: { global: false },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
