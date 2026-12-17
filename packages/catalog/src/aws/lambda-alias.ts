import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies Name.
 * AWS also rejects an entirely numeric alias. The current constraint vocabulary cannot express that rule.
 * {@link https://docs.aws.amazon.com/lambda/latest/api/API_CreateAlias.html}
 */
export const AWS_LAMBDA_ALIAS: ResourceDefinition = deepFreeze({
  resource_type: "aws_lambda_alias",
  platform: "aws",
  category: "compute",
  identity_constraints: {
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 128,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["-", "_"],
    },
  },
});
