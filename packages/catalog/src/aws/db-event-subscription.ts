import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_RDS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies SubscriptionName.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CreateEventSubscription.html}
 */
export const AWS_DB_EVENT_SUBSCRIPTION: ResourceDefinition = deepFreeze({
  resource_type: "aws_db_event_subscription",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  rendering_constraints: { min_length: 1, max_length: 254, length_unit: "code_points" },
  tag_constraints: AWS_RDS_TAG_CONSTRAINTS,
});
