import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies DBClusterEndpointIdentifier.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateDBClusterEndpoint.html}
 * {@link https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-rds-dbclusterendpoint.html}
 */
export const AWS_RDS_CLUSTER_ENDPOINT: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_cluster_endpoint",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  rendering_constraints: {
    min_length: 1,
    max_length: 63,
    length_unit: "code_points",
    character_constraints: { classes: ["ascii_lowercase", "ascii_digits"], literals: ["-"] },
    starts_with: { classes: ["ascii_lowercase"] },
    ends_with: { classes: ["ascii_lowercase", "ascii_digits"] },
  },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
