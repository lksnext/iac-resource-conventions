import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_API_GATEWAY_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies the host label of a custom domain.
 * Workload packs generate one DNS host label. The caller supplies the zone and certificate.
 * {@link https://docs.aws.amazon.com/apigatewayv2/latest/api-reference/domainnames.html}
 */
export const AWS_APIGATEWAYV2_DOMAIN_NAME: ResourceDefinition = deepFreeze({
  resource_type: "aws_apigatewayv2_domain_name",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 63,
    length_unit: "code_points",
    character_constraints: {
      classes: ["ascii_lowercase", "ascii_digits"],
      literals: ["-"],
    },
    starts_with: {
      classes: ["ascii_lowercase", "ascii_digits"],
    },
    ends_with: {
      classes: ["ascii_lowercase", "ascii_digits"],
    },
  },
  tag_constraints: AWS_API_GATEWAY_TAG_CONSTRAINTS,
});
