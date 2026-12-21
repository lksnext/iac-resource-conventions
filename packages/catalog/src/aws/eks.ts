import type {
  ResourceDefinition,
  ResourceRenderingConstraints,
} from "@lksnext/iac-conventions-core";
import { byResourceType } from "../internal/by-resource-type.js";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IAM_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon EKS: clusters, managed node groups, Fargate profiles, capabilities, identity
 * provider configurations, add-ons, Pod Identity associations, and access entries.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/eks/latest/APIReference/API_CreateCluster.html}
 *   (`name`: "Minimum length of 1. Maximum length of 100.", pattern
 *   `^[0-9A-Za-z][A-Za-z0-9\-_]*`; "unique within the AWS account and Region").
 *   Evidence: Explicit.
 * - {@link https://docs.aws.amazon.com/eks/latest/userguide/create-managed-node-group.html}
 *   (`nodegroupName`: "can't be longer than 63 characters. It must start with a letter
 *   or digit, but can also include hyphens and underscores for the remaining
 *   characters"; "Enter a unique name for your managed node group"). The API reference
 *   documents no limit, so the user guide is the source. Evidence: Explicit; the
 *   per-cluster scope is **Derived** from the node group ARN, which embeds the cluster.
 * - {@link https://docs.aws.amazon.com/eks/latest/userguide/fargate-profile.html}
 *   (`fargateProfileName`: "enter a unique name for your Fargate profile"; no alphabet
 *   or limit is documented, so no `rendering_constraints` are declared). The scope is
 *   **Derived** from the profile ARN, which embeds the cluster.
 * - {@link https://docs.aws.amazon.com/eks/latest/APIReference/API_CreateCapability.html}
 *   (`capabilityName`: "unique within the cluster"; "can contain alphanumeric
 *   characters, hyphens, and underscores"; no limit documented). Evidence: Explicit.
 * - {@link https://docs.aws.amazon.com/eks/latest/APIReference/API_OidcIdentityProviderConfigRequest.html}
 *   (`identityProviderConfigName`: a caller-supplied name with no documented limit, so
 *   no `rendering_constraints` are declared).
 * - {@link https://docs.aws.amazon.com/eks/latest/APIReference/API_CreateAddon.html}
 *   (`addonName` "must match one of the names returned by `DescribeAddonVersions`", so
 *   it is a catalog selection, not a generated name),
 *   {@link https://docs.aws.amazon.com/eks/latest/APIReference/API_CreatePodIdentityAssociation.html}
 *   and {@link https://docs.aws.amazon.com/eks/latest/APIReference/API_CreateAccessEntry.html}
 *   (identified by the service account or principal ARN; no name) — all three accept
 *   tags, so the workload packs project the generated name as the `Name` tag.
 * - {@link https://docs.aws.amazon.com/eks/latest/APIReference/API_TagResource.html} and
 *   {@link https://docs.aws.amazon.com/eks/latest/userguide/eks-using-tags.html#tag-restrictions}
 *   — up to 50 tags, key 1–128 and value up to 256 characters, and the `aws:` prefix
 *   reserved for keys and values: {@link AWS_IAM_TAG_CONSTRAINTS}. EKS publishes no tag
 *   pattern, so the character set is **Derived** from the general AWS tag rule.
 *
 * Every allowed character is single-byte ASCII, so `code_points` and `utf8_bytes`
 * coincide.
 */
const EKS_ALPHABET = {
  classes: ["ascii_letters", "ascii_digits"],
  literals: ["-", "_"],
} as const;

const EKS_NAME_START = { classes: ["ascii_letters", "ascii_digits"] } as const;

const EKS_ALPHABET_DESCRIPTION = "letters, digits, hyphens, and underscores only";

const EKS_CLUSTER_NAME: ResourceRenderingConstraints = {
  min_length: 1,
  max_length: 100,
  length_unit: "code_points",
  allowed_characters_description: EKS_ALPHABET_DESCRIPTION,
  character_constraints: EKS_ALPHABET,
  starts_with: EKS_NAME_START,
};

const EKS_NODE_GROUP_NAME: ResourceRenderingConstraints = {
  max_length: 63,
  length_unit: "code_points",
  allowed_characters_description: EKS_ALPHABET_DESCRIPTION,
  character_constraints: EKS_ALPHABET,
  starts_with: EKS_NAME_START,
};

const EKS_CAPABILITY_NAME: ResourceRenderingConstraints = {
  allowed_characters_description: EKS_ALPHABET_DESCRIPTION,
  character_constraints: EKS_ALPHABET,
};

function eksNamed(
  resource_type: string,
  uniqueness_scope: string,
  rendering_constraints?: ResourceRenderingConstraints,
): ResourceDefinition {
  return {
    resource_type,
    platform: "aws",
    category: "compute",
    identity_constraints: { unique: true, uniqueness_scope, global: false },
    ...(rendering_constraints && { rendering_constraints }),
    placement_constraints: [
      {
        statement:
          uniqueness_scope === "cluster"
            ? "regional; created in its EKS cluster"
            : "regional; location chosen by the deployment",
      },
    ],
    tag_constraints: AWS_IAM_TAG_CONSTRAINTS,
  };
}

function eksTagged(resource_type: string): ResourceDefinition {
  return {
    resource_type,
    platform: "aws",
    category: "compute",
    accepts_name: false,
    identity_constraints: { global: false },
    placement_constraints: [{ statement: "regional; created in its EKS cluster" }],
    tag_constraints: AWS_IAM_TAG_CONSTRAINTS,
  };
}

export const AWS_EKS_RESOURCES: Readonly<Record<string, ResourceDefinition>> = deepFreeze(
  byResourceType([
    eksTagged("aws_eks_access_entry"),
    eksTagged("aws_eks_addon"),
    eksNamed("aws_eks_capability", "cluster", EKS_CAPABILITY_NAME),
    eksNamed("aws_eks_cluster", "account, region", EKS_CLUSTER_NAME),
    eksNamed("aws_eks_fargate_profile", "cluster"),
    eksNamed("aws_eks_identity_provider_config", "cluster"),
    eksNamed("aws_eks_node_group", "cluster", EKS_NODE_GROUP_NAME),
    eksTagged("aws_eks_pod_identity_association"),
  ]),
);
