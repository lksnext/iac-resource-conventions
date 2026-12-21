import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { byResourceType } from "../internal/by-resource-type.js";
import { deepFreeze } from "../internal/deep-freeze.js";
import { EC2_ASCII_NAME_MAX_255, ec2Named, ec2Tagged } from "./ec2-definitions.js";

/**
 * Amazon EC2 compute resources: instances, capacity, fleets, hosts, launch templates,
 * key pairs, and placement groups. AMIs are in `./ami.ts`, EBS in `./ebs.ts`, and
 * networking in `./vpc.ts`.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_CreateLaunchTemplate.html}
 *   (`LaunchTemplateName`: "Minimum length of 3. Maximum length of 128. Pattern:
 *   `[a-zA-Z0-9\(\)\.\-/_]+`"). Evidence: Explicit.
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_CreateKeyPair.html}
 *   (`KeyName`: "Constraints: Up to 255 ASCII characters"). Evidence: Explicit; the name
 *   must be unique in the account and Region (`InvalidKeyPair.Duplicate`).
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_CreatePlacementGroup.html}
 *   (`GroupName`: "Constraints: Up to 255 ASCII characters"; "must be unique within the
 *   scope of your account for the Region"). Evidence: Explicit.
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_CreateFpgaImage.html}
 *   (`Name`: "A name for the AFI") and
 *   {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_CreateInstanceEventWindow.html}
 *   (`Name`: "The name of the event window") — a name is accepted, but no limit is
 *   documented, so no `rendering_constraints` are declared.
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_TagSpecification.html}
 *   — the remaining resources are identified by an EC2-assigned ID and accept no name;
 *   the workload packs project the generated name as the `Name` tag.
 */
const definitions: ResourceDefinition[] = [
  ec2Named("aws_ec2_fpga_image", "compute"),
  ec2Named("aws_ec2_instance_event_window", "compute"),
  ec2Named("aws_key_pair", "compute", EC2_ASCII_NAME_MAX_255, "account, region"),
  ec2Named("aws_launch_template", "compute", {
    min_length: 3,
    max_length: 128,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["(", ")", ".", "-", "/", "_"],
    },
  }),
  ec2Named("aws_placement_group", "compute", EC2_ASCII_NAME_MAX_255, "account, region"),
  ...ec2Tagged("compute", [
    "aws_ec2_application_status_check",
    "aws_ec2_capacity_block_reservation",
    "aws_ec2_capacity_manager_data_export",
    "aws_ec2_capacity_reservation",
    "aws_ec2_capacity_reservation_fleet",
    "aws_ec2_fleet",
    "aws_ec2_host",
    "aws_instance",
    "aws_spot_fleet_request",
    "aws_spot_instance_request",
  ]),
];

export const AWS_EC2_RESOURCES: Readonly<Record<string, ResourceDefinition>> = deepFreeze(
  byResourceType(definitions),
);
