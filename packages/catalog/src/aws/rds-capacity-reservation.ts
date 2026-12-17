import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies DBCapacityReservationName.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateDBCapacityReservation.html}
 */
export const AWS_RDS_CAPACITY_RESERVATION: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_capacity_reservation",
  platform: "aws",
  category: "database",
  identity_constraints: { unique: true, uniqueness_scope: "account, region", global: false },
  rendering_constraints: {
    min_length: 1,
    max_length: 63,
    length_unit: "code_points",
    character_constraints: { classes: ["ascii_lowercase", "ascii_digits"], literals: ["-"] },
    starts_with: { classes: ["ascii_lowercase"] },
    ends_with: { classes: ["ascii_lowercase", "ascii_digits"] },
    forbidden_prefixes: ["dbcr-"],
    max_segments: { delimiter: "-", max: 16 },
  },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
