import type {
  ResourceDefinition,
  ResourceRenderingConstraints,
} from "@lksnext/iac-conventions-core";
import { byResourceType } from "../internal/by-resource-type.js";
import { deepFreeze } from "../internal/deep-freeze.js";
import { ec2Named } from "./ec2-definitions.js";
import { AWS_EC2_IMAGE_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon Machine Images: the EC2 `image` resource, created by `RegisterImage`
 * (`aws_ami`), `CopyImage` (`aws_ami_copy`), and `CreateImage` (`aws_ami_from_instance`).
 * All three operations declare the same `Name` rule, so the three Resource Definitions
 * share it. The generated name supplies `Name`.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_RegisterImage.html}
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_CopyImage.html}
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_CreateImage.html}
 *   ("Constraints: 3-128 alphanumeric characters, parentheses (()), square brackets
 *   ([]), spaces ( ), periods (.), slashes (/), dashes (-), single quotes ('),
 *   at-signs (@), or underscores(_)"). Evidence: Explicit.
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/Using_Tags.html#sharing-tags}
 *   — images are the only EC2 resources that accept `ec2:SharedTag/` keys, so they use
 *   {@link AWS_EC2_IMAGE_TAG_CONSTRAINTS}.
 *
 * An AMI name must be unique within the owning account and Region: `RegisterImage`
 * fails with `InvalidAMIName.Duplicate` for a name that is already in use.
 */
const AMI_NAME: ResourceRenderingConstraints = {
  min_length: 3,
  max_length: 128,
  length_unit: "code_points",
  character_constraints: {
    classes: ["ascii_letters", "ascii_digits"],
    literals: ["(", ")", "[", "]", " ", ".", "/", "-", "'", "@", "_"],
  },
};

function image(resource_type: string): ResourceDefinition {
  return ec2Named(
    resource_type,
    "compute",
    AMI_NAME,
    "account, region",
    AWS_EC2_IMAGE_TAG_CONSTRAINTS,
  );
}

export const AWS_AMI_RESOURCES: Readonly<Record<string, ResourceDefinition>> = deepFreeze(
  byResourceType([image("aws_ami"), image("aws_ami_copy"), image("aws_ami_from_instance")]),
);
