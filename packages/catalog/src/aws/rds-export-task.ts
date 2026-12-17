import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies ExportTaskIdentifier.
 * {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_StartExportTask.html}
 */
export const AWS_RDS_EXPORT_TASK: ResourceDefinition = deepFreeze({
  resource_type: "aws_rds_export_task",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
});
