import type { ConventionPack } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * `aws-workload-default` — an effective Convention Pack for AWS workload accounts,
 * composing an AWS Platform Convention, an AWS workload-account Organization
 * Convention, and an Internal Workload Deployment Convention.
 *
 * This value implements, and must remain faithful to, the normative Specification
 * Artifact at `specification/convention-packs/aws-workload-default.md`. That document
 * remains the normative source; this executable value is its implementation, proven
 * faithful by `test/runtime/convention-pack-catalog.test.mjs`'s fidelity tests — it is
 * not a second, independent source of truth (see
 * docs/architecture/convention-pack-catalog.md#specificationruntime-fidelity).
 *
 * Field-by-field mapping to the artifact:
 * - `identity_defaults.deployment.platform: "aws"` — "Identity defaults": `platform`
 *   defaults to `aws`.
 * - `required_attributes` — "Required attributes": `organizational.system`,
 *   `deployment.environment`, `functional.resource_type`.
 * - `naming_component_order`, `separator`, `casing`, `abbreviations`,
 *   `character_replacements` — "Naming projection", reproduced verbatim from the
 *   artifact's own YAML example (`character_replacements`: Specification v1.6).
 * - `naming_overrides` — "API Gateway stage naming override", "Cognito user pool
 *   domain naming override", "ECR repository naming override", "KMS alias naming
 *   override", "S3 bucket naming override", "FIFO queue and topic naming override",
 *   "Secrets Manager secret naming override", and "SSM parameter naming override",
 *   reproduced verbatim from the artifact's own YAML examples (Specification v1.7; the
 *   S3 bucket and FIFO overrides also use Specification v1.8).
 * - `override_policy.protected_attributes` — "Override policy": `organization` and
 *   `deployment_scope` must not normally be overridden.
 * - `override_policy.overridable_attributes` — "Override policy": `location` may be
 *   overridden for legacy resources.
 * - `tag_projections` — "Metadata projection", reproduced verbatim from the
 *   artifact's own YAML example (Specification v1.3).
 *
 * The artifact does not state a concrete default Governance Profile, so
 * `governance_defaults` and `context_authority_rules` are intentionally omitted here
 * rather than invented.
 */
export const AWS_WORKLOAD_DEFAULT: ConventionPack = deepFreeze({
  id: "aws-workload-default",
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
  },
  character_replacements: { _: "-" },
  naming_overrides: {
    aws_dax_cluster: {
      naming_component_order: [
        "functional.service",
        "deployment.environment",
        "deployment.instance",
      ],
      additional_required_attributes: ["functional.service"],
    },
    aws_rds_custom_db_engine_version: {
      naming_component_order: ["functional.service"],
      additional_required_attributes: ["functional.service"],
      character_replacements: {},
    },
    aws_rds_data_group: {
      naming_component_order: ["functional.service"],
      additional_required_attributes: ["functional.service"],
    },
    aws_rds_tenant_database: {
      naming_component_order: ["functional.service"],
      additional_required_attributes: ["functional.service"],
    },
    aws_api_gateway_model: { separator: "", character_replacements: { _: "", "-": "" } },
    aws_apigatewayv2_model: { separator: "", character_replacements: { _: "", "-": "" } },
    aws_apigatewayv2_stage: {
      naming_component_order: ["deployment.environment", "deployment.instance"],
    },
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
    aws_sns_topic_fifo: {
      suffix: ".fifo",
      abbreviations: {
        "deployment.environment": {
          production: "prod",
          staging: "stg",
          development: "dev",
        },
        "functional.resource_type": { aws_sns_topic_fifo: "aws-sns-topic" },
      },
    },
    aws_sqs_queue_fifo: {
      suffix: ".fifo",
      abbreviations: {
        "deployment.environment": {
          production: "prod",
          staging: "stg",
          development: "dev",
        },
        "functional.resource_type": { aws_sqs_queue_fifo: "aws-sqs-queue" },
      },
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
