import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_API_GATEWAY_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * The generated name supplies portalContent.displayName.
 * {@link https://docs.aws.amazon.com/apigatewayv2/latest/api-reference/portals.html}
 */
export const AWS_APIGATEWAYV2_PORTAL: ResourceDefinition = deepFreeze({
  resource_type: "aws_apigatewayv2_portal",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    global: false,
  },
  rendering_constraints: {
    min_length: 3,
    max_length: 255,
    length_unit: "code_points",
  },
  tag_constraints: AWS_API_GATEWAY_TAG_CONSTRAINTS,
});
