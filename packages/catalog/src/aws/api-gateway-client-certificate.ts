import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_API_GATEWAY_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS assigns the identifier. The workload packs carry the generated name in the Name tag.
 * {@link https://docs.aws.amazon.com/apigateway/latest/api/API_GenerateClientCertificate.html}
 */
export const AWS_API_GATEWAY_CLIENT_CERTIFICATE: ResourceDefinition = deepFreeze({
  resource_type: "aws_api_gateway_client_certificate",
  platform: "aws",
  category: "networking",
  accepts_name: false,
  identity_constraints: {
    global: false,
  },
  tag_constraints: AWS_API_GATEWAY_TAG_CONSTRAINTS,
});
