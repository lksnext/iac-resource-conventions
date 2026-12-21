import type {
  ResourceDefinition,
  ResourceRenderingConstraints,
} from "@lksnext/iac-conventions-core";
import { byResourceType } from "../internal/by-resource-type.js";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IAM_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon ECS: clusters, services, task definition families, capacity providers, Express
 * Mode gateway services, and task sets.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/AmazonECS/latest/APIReference/API_CreateCluster.html}
 *   (`clusterName`: "Up to 255 letters (uppercase and lowercase), numbers, underscores,
 *   and hyphens are allowed"). Evidence: Explicit. The cluster ARN
 *   (`arn:aws:ecs:us-west-2:123456789012:cluster/MyCluster`) embeds the account and
 *   Region, so `uniqueness_scope: "account, region"` is **Derived**.
 * - {@link https://docs.aws.amazon.com/AmazonECS/latest/APIReference/API_CreateService.html}
 *   (`serviceName`: the same alphabet and limit; "Service names must be unique within a
 *   cluster"). Evidence: Explicit.
 * - {@link https://docs.aws.amazon.com/AmazonECS/latest/APIReference/API_RegisterTaskDefinition.html}
 *   (`family`: the same alphabet and limit). A family groups every revision of a task
 *   definition, and its ARN embeds the account and Region, so the family name is modeled
 *   like the cluster name. Evidence: Explicit (alphabet), **Derived** (scope).
 * - {@link https://docs.aws.amazon.com/AmazonECS/latest/APIReference/API_CreateCapacityProvider.html}
 *   (`name`: the same alphabet and limit; "The name can't be prefixed with `aws`, `ecs`,
 *   or `fargate`"). Modeled as `forbidden_prefixes`; the packs render lowercase names,
 *   so the lowercase prefixes catch every name they generate. Evidence: Explicit.
 * - {@link https://docs.aws.amazon.com/AmazonECS/latest/APIReference/API_CreateExpressGatewayService.html}
 *   (`serviceName`: the same alphabet and limit; "must be unique within the specified
 *   cluster"). Evidence: Explicit.
 * - {@link https://docs.aws.amazon.com/AmazonECS/latest/APIReference/API_CreateTaskSet.html}
 *   — a task set has no caller-supplied name (`externalId` is "non-unique") and is
 *   identified by an ECS-assigned ID; it accepts up to 50 tags, so the workload packs
 *   project the generated name as the `Name` tag.
 * - {@link https://docs.aws.amazon.com/AmazonECS/latest/APIReference/API_Tag.html} and
 *   {@link https://docs.aws.amazon.com/AmazonECS/latest/developerguide/ecs-using-tags.html#tag-restrictions}
 *   — key 1–128 and value 0–256 characters, pattern `[\p{L}\p{Z}\p{N}_.:/=+\-@]*`, "A
 *   maximum of 50 tags", and the `aws:` prefix reserved for keys and values, which is
 *   exactly {@link AWS_IAM_TAG_CONSTRAINTS}. Evidence: Explicit.
 *
 * No minimum length is documented for any ECS name. Every allowed character is
 * single-byte ASCII, so `code_points` and `utf8_bytes` coincide.
 */
const ECS_NAME: ResourceRenderingConstraints = {
  max_length: 255,
  length_unit: "code_points",
  allowed_characters_description: "letters, digits, underscores, and hyphens only",
  character_constraints: {
    classes: ["ascii_letters", "ascii_digits"],
    literals: ["_", "-"],
  },
};

function ecsNamed(
  resource_type: string,
  uniqueness_scope: string,
  rendering_constraints: ResourceRenderingConstraints = ECS_NAME,
): ResourceDefinition {
  return {
    resource_type,
    platform: "aws",
    category: "compute",
    identity_constraints: { unique: true, uniqueness_scope, global: false },
    rendering_constraints,
    placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
    tag_constraints: AWS_IAM_TAG_CONSTRAINTS,
  };
}

export const AWS_ECS_RESOURCES: Readonly<Record<string, ResourceDefinition>> = deepFreeze(
  byResourceType([
    ecsNamed("aws_ecs_capacity_provider", "account, region", {
      ...ECS_NAME,
      forbidden_prefixes: ["aws", "ecs", "fargate"],
    }),
    ecsNamed("aws_ecs_cluster", "account, region"),
    ecsNamed("aws_ecs_express_gateway_service", "cluster"),
    ecsNamed("aws_ecs_service", "cluster"),
    ecsNamed("aws_ecs_task_definition", "account, region"),
    {
      resource_type: "aws_ecs_task_set",
      platform: "aws",
      category: "compute",
      accepts_name: false,
      identity_constraints: { global: false },
      placement_constraints: [{ statement: "regional; created in its service's cluster" }],
      tag_constraints: AWS_IAM_TAG_CONSTRAINTS,
    },
  ]),
);
