import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * The generated name supplies EndpointName.
 * {@link https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-lambda-webfunctionendpoint.html}
 */
export const AWS_LAMBDA_WEB_FUNCTION_ENDPOINT: ResourceDefinition = deepFreeze({
  resource_type: "aws_lambda_web_function_endpoint",
  platform: "aws",
  category: "compute",
  identity_constraints: {
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 256,
    length_unit: "code_points",
  },
});
