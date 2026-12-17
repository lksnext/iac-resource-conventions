import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies ParameterGroupName.
 * {@link https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_dax_CreateParameterGroup.html}
 * {@link https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-dax-cluster.html}
 */
export const AWS_DAX_PARAMETER_GROUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_dax_parameter_group",
  platform: "aws",
  category: "database",
  identity_constraints: { global: false },
  rendering_constraints: { min_length: 1, max_length: 255, length_unit: "code_points" },
});
