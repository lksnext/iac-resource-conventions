import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { byResourceType } from "../internal/by-resource-type.js";
import { deepFreeze } from "../internal/deep-freeze.js";
import { ec2Tagged } from "./ec2-definitions.js";

/**
 * Amazon EBS volumes and snapshots. EC2 assigns `vol-` and `snap-` identifiers and
 * accepts no name, so the workload packs project the generated name as the `Name` tag.
 * The `*_copy` and `*_import` entries create the same `volume` and `snapshot` resource
 * types through `CopyVolume`, `CopySnapshot`, and `ImportSnapshot`.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_CreateVolume.html}
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_CreateSnapshot.html}
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_TagSpecification.html}
 *   (`snapshot`, `volume`).
 */
export const AWS_EBS_RESOURCES: Readonly<Record<string, ResourceDefinition>> = deepFreeze(
  byResourceType(
    ec2Tagged("storage", [
      "aws_ebs_snapshot",
      "aws_ebs_snapshot_copy",
      "aws_ebs_snapshot_import",
      "aws_ebs_volume",
      "aws_ebs_volume_copy",
    ]),
  ),
);
