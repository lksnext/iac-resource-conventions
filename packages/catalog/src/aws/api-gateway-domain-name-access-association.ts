import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_API_GATEWAY_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS assigns the identifier. The workload packs carry the generated name in the Name tag.
 * {@link https://docs.aws.amazon.com/apigateway/latest/api/API_CreateDomainNameAccessAssociation.html}
 */
export const AWS_API_GATEWAY_DOMAIN_NAME_ACCESS_ASSOCIATION: ResourceDefinition = deepFreeze({
  resource_type: "aws_api_gateway_domain_name_access_association",
  platform: "aws",
  category: "networking",
  accepts_name: false,
  identity_constraints: {
    global: false,
  },
  tag_constraints: AWS_API_GATEWAY_TAG_CONSTRAINTS,
});
