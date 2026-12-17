import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies StatementId.
 * {@link https://docs.aws.amazon.com/lambda/latest/api/API_AddPermission.html}
 */
export const AWS_LAMBDA_PERMISSION: ResourceDefinition = deepFreeze({
  resource_type: "aws_lambda_permission",
  platform: "aws",
  category: "compute",
  identity_constraints: {
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 100,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["-", "_"],
    },
  },
});
