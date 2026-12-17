import type { ConventionPack } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_WORKLOAD_COMPACT } from "./aws-workload-compact.js";

/**
 * `aws-workload-scoped` — `aws-workload-compact` (see `./aws-workload-compact.ts`) with
 * `deployment.deployment_scope` (the AWS account alias) required and placed first in
 * the name, for resource types whose names must be unique beyond one account.
 *
 * This value implements, and must remain faithful to, the normative Specification
 * Artifact at `specification/convention-packs/aws-workload-scoped.md`.
 *
 * Field-by-field mapping to the artifact:
 * - `required_attributes` — "Required attributes": those of `aws-workload-compact`,
 *   plus `deployment.deployment_scope`.
 * - `naming_component_order` — "Naming projection": that of `aws-workload-compact`,
 *   preceded by `deployment.deployment_scope`.
 * - `naming_overrides` — "ECR repository naming override", so the pack keeps
 *   generating the names it generated before `aws-workload-compact` gained its
 *   `aws_kms_alias`, `aws_s3_bucket`, `aws_secretsmanager_secret`, and
 *   `aws_ssm_parameter` overrides; plus the "API Gateway stage naming override" and
 *   the "Cognito user pool domain naming override" of resource types added after
 *   that, the latter with `deployment.deployment_scope` first. Neither changes a
 *   name the pack generated before.
 * - every other field except `id` — identical to `aws-workload-compact`, so it is
 *   taken from that pack rather than restated.
 *
 * @deprecated Use `aws-workload-compact`, whose `aws_s3_bucket` naming override names
 * a bucket in the account regional namespace instead of adding the account alias to
 * every name. That bucket name differs from the one this pack generates.
 */
export const AWS_WORKLOAD_SCOPED: ConventionPack = deepFreeze({
  ...AWS_WORKLOAD_COMPACT,
  id: "aws-workload-scoped",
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
        "deployment.deployment_scope",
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
  },
  required_attributes: [
    ...(AWS_WORKLOAD_COMPACT.required_attributes ?? []),
    "deployment.deployment_scope",
  ],
  naming_component_order: [
    "deployment.deployment_scope",
    ...(AWS_WORKLOAD_COMPACT.naming_component_order ?? []),
  ],
});
