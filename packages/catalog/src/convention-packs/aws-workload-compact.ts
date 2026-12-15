import type { ConventionPack } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * `aws-workload-compact` — `aws-workload-default` (see `./aws-workload-default.ts`) with
 * `functional.resource_type` and AWS Region codes (`deployment.location`) abbreviated,
 * so names are shorter.
 *
 * This value implements, and must remain faithful to, the normative Specification
 * Artifact at `specification/convention-packs/aws-workload-compact.md`.
 *
 * Field-by-field mapping to the artifact:
 * - every field except `id` and `abbreviations` — identical to `aws-workload-default`.
 * - `abbreviations` — "Naming projection", reproduced verbatim from the artifact's own
 *   YAML example.
 */
export const AWS_WORKLOAD_COMPACT: ConventionPack = deepFreeze({
  id: "aws-workload-compact",
  identity_defaults: {
    deployment: { platform: "aws" },
  },
  required_attributes: [
    "organizational.system",
    "deployment.environment",
    "functional.resource_type",
  ],
  naming_component_order: [
    "organizational.system",
    "functional.service",
    "deployment.environment",
    "deployment.location",
    "functional.component",
    "functional.resource_type",
    "deployment.instance",
  ],
  separator: "-",
  casing: "lower",
  abbreviations: {
    "deployment.environment": {
      production: "prod",
      staging: "stg",
      development: "dev",
    },
    "deployment.location": {
      "af-south-1": "afs1",
      "ap-east-1": "ape1",
      "ap-east-2": "ape2",
      "ap-northeast-1": "apne1",
      "ap-northeast-2": "apne2",
      "ap-northeast-3": "apne3",
      "ap-south-1": "aps1",
      "ap-south-2": "aps2",
      "ap-southeast-1": "apse1",
      "ap-southeast-2": "apse2",
      "ap-southeast-3": "apse3",
      "ap-southeast-4": "apse4",
      "ap-southeast-5": "apse5",
      "ap-southeast-6": "apse6",
      "ap-southeast-7": "apse7",
      "ca-central-1": "cac1",
      "ca-west-1": "caw1",
      "cn-north-1": "cnn1",
      "cn-northwest-1": "cnnw1",
      "eu-central-1": "euc1",
      "eu-central-2": "euc2",
      "eu-north-1": "eun1",
      "eu-south-1": "eus1",
      "eu-south-2": "eus2",
      "eu-west-1": "euw1",
      "eu-west-2": "euw2",
      "eu-west-3": "euw3",
      "il-central-1": "ilc1",
      "me-central-1": "mec1",
      "me-south-1": "mes1",
      "mx-central-1": "mxc1",
      "sa-east-1": "sae1",
      "us-east-1": "use1",
      "us-east-2": "use2",
      "us-gov-east-1": "usge1",
      "us-gov-west-1": "usgw1",
      "us-west-1": "usw1",
      "us-west-2": "usw2",
    },
    "functional.resource_type": {
      aws_acm_certificate: "acm",
      aws_api_gateway_authorizer: "authorizer",
      aws_api_gateway_rest_api: "api",
      aws_api_gateway_stage: "stage",
      aws_apigatewayv2_api: "apiv2",
      aws_cloudfront_distribution: "cf",
      aws_cloudfront_origin_access_control: "oac",
      aws_cloudwatch_log_group: "log",
      aws_cloudwatch_metric_alarm: "alarm",
      aws_cognito_identity_pool: "identitypool",
      aws_cognito_user_group: "group",
      aws_cognito_user_pool: "userpool",
      aws_cognito_user_pool_client: "client",
      aws_cognito_user_pool_domain: "domain",
      aws_dynamodb_table: "ddb",
      aws_iam_openid_connect_provider: "oidc",
      aws_iam_policy: "policy",
      aws_iam_role: "role",
      aws_iam_role_policy: "rolepolicy",
      aws_kinesis_firehose_delivery_stream: "firehose",
      aws_kinesis_stream: "kinesis",
      aws_kinesisanalyticsv2_application: "flink",
      aws_kms_alias: "alias",
      aws_kms_key: "kms",
      aws_lambda_function: "lambda",
      aws_lambda_layer_version: "layer",
      aws_lb: "lb",
      aws_s3_bucket: "s3",
      aws_secretsmanager_secret: "secret",
      aws_sns_topic: "sns",
      aws_sqs_queue: "sqs",
      aws_ssm_parameter: "param",
    },
  },
  character_replacements: { _: "-" },
  naming_overrides: {
    aws_api_gateway_stage: {
      naming_component_order: ["deployment.environment", "deployment.instance"],
    },
    aws_cognito_user_pool_domain: {
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "functional.component",
        "deployment.environment",
        "deployment.instance",
      ],
    },
    aws_ecr_repository: {
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "functional.component",
      ],
      separator: "/",
      additional_required_attributes: ["functional.service"],
    },
    aws_kms_alias: {
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "deployment.environment",
        "deployment.location",
        "functional.component",
        "deployment.instance",
      ],
      prefix: "alias/",
    },
    aws_s3_bucket: {
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "deployment.environment",
        "functional.component",
        "deployment.instance",
        "runtime.provider_scope_id",
        "deployment.location",
      ],
      suffix: "-an",
      abbreviations: {
        "deployment.environment": {
          production: "prod",
          staging: "stg",
          development: "dev",
        },
      },
      additional_required_attributes: ["runtime.provider_scope_id", "deployment.location"],
    },
    aws_secretsmanager_secret: {
      naming_component_order: [
        "organizational.system",
        "deployment.environment",
        "functional.service",
        "functional.component",
        "deployment.instance",
      ],
      separator: "/",
      character_replacements: {},
    },
    aws_ssm_parameter: {
      naming_component_order: [
        "organizational.system",
        "deployment.environment",
        "functional.service",
        "functional.component",
        "deployment.instance",
      ],
      separator: "/",
      prefix: "/",
      character_replacements: {},
    },
  },
  override_policy: {
    protected_attributes: ["organizational.organization", "deployment.deployment_scope"],
    overridable_attributes: ["deployment.location"],
  },
  tag_projections: {
    Name: { source: "outputs.name", only_when_resource_accepts_no_name: true },
    Project: "organizational.system",
    Environment: "deployment.environment",
    Service: "functional.service",
    Component: "functional.component",
    Owner: "governance.owner",
    ManagedBy: "governance.managed_by",
    CostCenter: "governance.cost_center",
  },
});
