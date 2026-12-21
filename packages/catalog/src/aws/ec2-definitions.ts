import type {
  ResourceDefinition,
  ResourceRenderingConstraints,
  ResourceTagConstraints,
} from "@lksnext/iac-conventions-core";
import { AWS_EC2_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Builders shared by the Amazon EC2 Resource Definitions (`./ami.ts`, `./ebs.ts`,
 * `./ec2.ts`, `./vpc.ts`). Each file documents its own name sources.
 */

export type Ec2Category = "compute" | "networking" | "storage";

/** EC2 documents "Up to 255 characters" for several names, with no alphabet. */
export const EC2_NAME_MAX_255 = { max_length: 255, length_unit: "code_points" } as const;

/** EC2 documents "Up to 255 ASCII characters" for key pair and placement group names. */
export const EC2_ASCII_NAME_MAX_255: ResourceRenderingConstraints = {
  ...EC2_NAME_MAX_255,
  allowed_characters_description: "any ASCII character",
  character_constraints: {
    literals: Array.from({ length: 128 }, (_, code) => String.fromCharCode(code)),
  },
};

/** A Resource Definition whose provider accepts the generated name natively. */
export function ec2Named(
  resource_type: string,
  category: Ec2Category,
  rendering_constraints?: ResourceRenderingConstraints,
  uniqueness_scope?: string,
  tag_constraints: ResourceTagConstraints = AWS_EC2_TAG_CONSTRAINTS,
): ResourceDefinition {
  return {
    resource_type,
    platform: "aws",
    category,
    identity_constraints: {
      global: false,
      ...(uniqueness_scope && { unique: true, uniqueness_scope }),
    },
    ...(rendering_constraints && { rendering_constraints }),
    tag_constraints,
  };
}

/**
 * Resource Definitions for EC2 resources that AWS identifies by a generated ID and
 * that accept no caller-supplied name (`accepts_name: false`, Specification v1.3), so
 * the workload packs project the generated name as the `Name` tag.
 * {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_TagSpecification.html}
 */
export function ec2Tagged(category: Ec2Category, types: readonly string[]): ResourceDefinition[] {
  return types.map((resource_type) => ({
    resource_type,
    platform: "aws",
    category,
    accepts_name: false,
    identity_constraints: { global: false },
    tag_constraints: AWS_EC2_TAG_CONSTRAINTS,
  }));
}

export function byResourceType(
  definitions: readonly ResourceDefinition[],
): Record<string, ResourceDefinition> {
  return Object.fromEntries(
    definitions.map((definition) => [definition.resource_type, definition]),
  );
}
