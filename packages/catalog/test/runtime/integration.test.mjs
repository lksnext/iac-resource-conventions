// End-to-end integration test proving the intended package boundary (Milestone 3.1):
//
//   resource_type -> catalog lookup -> ResourceDefinition -> evaluate() -> ConventionResult
//
// The catalog performs only the lookup; `evaluate()` is unaware the definition came
// from a catalog at all — it is called exactly the same way
// packages/core/test/runtime/evaluate.test.mjs already calls it, with an explicitly
// looked-up `resource_definition`. This proves catalog lookup happens outside
// `evaluate()`, per docs/architecture/resource-definition-catalog.md.
//
// Milestone 4.2 extends this with a second flow proving a caller no longer needs to
// construct a ConventionPack by hand:
//
//   convention id -> catalog lookup -> ConventionPack
//   resource_type -> catalog lookup -> ResourceDefinition
//     -> evaluate() -> ConventionResult
//
// Both lookups happen outside `evaluate()`, using only this package's public API — see
// docs/architecture/convention-pack-catalog.md#cli-relationship.

import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluate } from "@lksnext/iac-conventions-core";
import { getConventionPack, getResourceDefinition, listResourceTypes } from "../../dist/index.js";

// --- Catalog boundary (resource-type independent) ----------------------------------------

test("integration: a catalog-looked-up ResourceDefinition can be passed to evaluate()", () => {
  const resourceDefinition = getResourceDefinition("aws_s3_bucket");
  assert.ok(resourceDefinition, "expected the catalog to know aws_s3_bucket");

  const result = evaluate({
    naming_request: {
      convention: "test-pack",
      resource_type: "aws_s3_bucket",
      functional: { service: "ingestion" },
    },
    convention_pack: {
      id: "test-pack",
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "functional.resource_type",
      ],
      separator: "-",
    },
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
    },
    resource_definition: resourceDefinition,
  });

  assert.equal(result.outputs.name, "telemetry-platform-ingestion-aws_s3_bucket");
});

test("integration: a catalog definition's max_length/length_unit constrains evaluate()'s validation", () => {
  const resourceDefinition = getResourceDefinition("aws_s3_bucket");
  assert.ok(resourceDefinition, "expected the catalog to know aws_s3_bucket");
  assert.equal(resourceDefinition.rendering_constraints.max_length, 63);
  assert.equal(resourceDefinition.rendering_constraints.length_unit, "code_points");

  const result = evaluate({
    naming_request: {
      convention: "test-pack",
      resource_type: "aws_s3_bucket",
      functional: { service: "a".repeat(70) },
    },
    convention_pack: {
      id: "test-pack",
      naming_component_order: ["functional.service"],
      separator: "",
    },
    evaluation_context: {},
    resource_definition: resourceDefinition,
  });

  assert.deepEqual(result.validation.failures, [
    { message: "name exceeds max_length of 63 characters", code: "max-length" },
  ]);
});

test("integration: a catalog-looked-up ConventionPack and ResourceDefinition can both be passed to evaluate()", () => {
  const conventionPack = getConventionPack("aws-workload-default");
  assert.ok(conventionPack, "expected the catalog to know aws-workload-default");

  const resourceDefinition = getResourceDefinition("aws_iam_role");
  assert.ok(resourceDefinition, "expected the catalog to know aws_iam_role");

  const result = evaluate({
    naming_request: {
      convention: "aws-workload-default",
      resource_type: "aws_iam_role",
      functional: { service: "ingestion" },
    },
    convention_pack: conventionPack,
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
      shared_deployment_context: { environment: "production" },
    },
    resource_definition: resourceDefinition,
  });

  assert.equal(result.outputs.name, "telemetry-platform-ingestion-prod-aws-iam-role");
  assert.equal(result.validation.valid, true);
});

// --- AWS: all resource types -------------------------------------------------------------

/** Resource types whose limit the fixture's system and service exceed, per Convention Pack. */
const TOO_LONG_FOR_FIXTURE = {
  aws_rds_blue_green_deployment: ["aws-workload-default"],
  aws_rds_multi_az_cluster: ["aws-workload-default"],

  aws_cloudfront_connection_function: ["aws-workload-default"],

  aws_ssoadmin_permission_set: ["aws-workload-default", "aws-workload-compact"],
  aws_lb: ["aws-workload-default", "aws-workload-compact"],
  aws_cloudfront_origin_access_control: ["aws-workload-default"],
  aws_kinesis_firehose_delivery_stream: ["aws-workload-default"],
};
const fitsFixture = (resourceType, convention) =>
  !(TOO_LONG_FOR_FIXTURE[resourceType] ?? []).includes(convention);

const ACCOUNT_ID = "123456789012";
const FIXTURE_BUCKET_NAME = "telemetry-platform-ingestion-prod-123456789012-eu-west-1-an";

/** Only an aws_s3_bucket name needs the account ID and a Region; the other fixture names omit a Region. */
function fixtureContext(resourceType) {
  const isBucket = resourceType === "aws_s3_bucket";

  return {
    shared_organizational_context: { system: "telemetry-platform" },
    shared_deployment_context: {
      environment: "production",
      ...(isBucket ? { location: "eu-west-1" } : {}),
    },
    ...(isBucket ? { runtime_context: { provider_scope_id: ACCOUNT_ID } } : {}),
  };
}

const databaseService = {
  aws_rds_tenant_database: "sales",
  aws_rds_custom_db_engine_version: "19.sales_1",
};

function evaluateDefault(resourceType, service = databaseService[resourceType] ?? "ingestion") {
  return evaluate({
    naming_request: {
      convention: "aws-workload-default",
      resource_type: resourceType,
      functional: { service },
    },
    convention_pack: getConventionPack("aws-workload-default"),
    evaluation_context: fixtureContext(resourceType),
    resource_definition: getResourceDefinition(resourceType),
  });
}

function evaluateCompact(resourceType, service = databaseService[resourceType] ?? "ingestion") {
  return evaluate({
    naming_request: {
      convention: "aws-workload-compact",
      resource_type: resourceType,
      functional: { service },
    },
    convention_pack: getConventionPack("aws-workload-compact"),
    evaluation_context: fixtureContext(resourceType),
    resource_definition: getResourceDefinition(resourceType),
  });
}

function evaluateTagged(resourceType, governance) {
  return evaluate({
    naming_request: {
      convention: "aws-workload-compact",
      resource_type: resourceType,
      functional: { service: "ingestion" },
      governance,
    },
    convention_pack: getConventionPack("aws-workload-compact"),
    evaluation_context: fixtureContext(resourceType),
    resource_definition: getResourceDefinition(resourceType),
  });
}

function assertEnforcesMaxLength(resourceType, limit) {
  const { max_length } = getResourceDefinition(resourceType).rendering_constraints;
  const baseLength = evaluateDefault(resourceType, "x").outputs.name.length;
  const atLimit = evaluateDefault(resourceType, "x".repeat(limit - baseLength + 1));
  const tooLong = evaluateDefault(resourceType, "x".repeat(limit - baseLength + 2));

  assert.equal(max_length, limit, resourceType);
  assert.equal(atLimit.outputs.name.length, limit, resourceType);
  assert.equal(atLimit.validation.valid, true, resourceType);
  assert.ok(
    tooLong.validation.failures.some((failure) => failure.code === "max-length"),
    `${resourceType}: expected max-length`,
  );
}

test("integration: aws-workload-default names every AWS resource type in the catalog", () => {
  const expected = {
    aws_acm_certificate: "telemetry-platform-ingestion-prod-aws-acm-certificate",
    aws_ami: "telemetry-platform-ingestion-prod-aws-ami",
    aws_ami_copy: "telemetry-platform-ingestion-prod-aws-ami-copy",
    aws_ami_from_instance: "telemetry-platform-ingestion-prod-aws-ami-from-instance",
    aws_api_gateway_api_key: "telemetry-platform-ingestion-prod-aws-api-gateway-api-key",
    aws_api_gateway_authorizer: "telemetry-platform-ingestion-prod-aws-api-gateway-authorizer",
    aws_api_gateway_client_certificate:
      "telemetry-platform-ingestion-prod-aws-api-gateway-client-certificate",
    aws_api_gateway_domain_name: "telemetry-platform-ingestion-prod-aws-api-gateway-domain-name",
    aws_api_gateway_domain_name_access_association:
      "telemetry-platform-ingestion-prod-aws-api-gateway-domain-name-access-association",
    // cspell:disable-next-line -- the API model name has no separators.
    aws_api_gateway_model: "telemetryplatformingestionprodawsapigatewaymodel",
    aws_api_gateway_request_validator:
      "telemetry-platform-ingestion-prod-aws-api-gateway-request-validator",
    aws_api_gateway_rest_api: "telemetry-platform-ingestion-prod-aws-api-gateway-rest-api",
    aws_api_gateway_stage: "prod",
    aws_api_gateway_usage_plan: "telemetry-platform-ingestion-prod-aws-api-gateway-usage-plan",
    aws_api_gateway_vpc_link: "telemetry-platform-ingestion-prod-aws-api-gateway-vpc-link",
    aws_apigatewayv2_api: "telemetry-platform-ingestion-prod-aws-apigatewayv2-api",
    aws_apigatewayv2_authorizer: "telemetry-platform-ingestion-prod-aws-apigatewayv2-authorizer",
    aws_apigatewayv2_domain_name: "telemetry-platform-ingestion-prod-aws-apigatewayv2-domain-name",
    // cspell:disable-next-line -- the API model name has no separators.
    aws_apigatewayv2_model: "telemetryplatformingestionprodawsapigatewayv2model",
    aws_apigatewayv2_portal: "telemetry-platform-ingestion-prod-aws-apigatewayv2-portal",
    aws_apigatewayv2_portal_product:
      "telemetry-platform-ingestion-prod-aws-apigatewayv2-portal-product",
    aws_apigatewayv2_stage: "prod",
    aws_apigatewayv2_vpc_link: "telemetry-platform-ingestion-prod-aws-apigatewayv2-vpc-link",
    aws_cloudfront_anycast_ip_list:
      "telemetry-platform-ingestion-prod-aws-cloudfront-anycast-ip-list",
    aws_cloudfront_cache_policy: "telemetry-platform-ingestion-prod-aws-cloudfront-cache-policy",
    aws_cloudfront_connection_function:
      "telemetry-platform-ingestion-prod-aws-cloudfront-connection-function",
    aws_cloudfront_connection_group:
      "telemetry-platform-ingestion-prod-aws-cloudfront-connection-group",
    aws_cloudfront_distribution: "telemetry-platform-ingestion-prod-aws-cloudfront-distribution",
    aws_cloudfront_distribution_tenant:
      "telemetry-platform-ingestion-prod-aws-cloudfront-distribution-tenant",
    aws_cloudfront_field_level_encryption_profile:
      "telemetry-platform-ingestion-prod-aws-cloudfront-field-level-encryption-profile",
    aws_cloudfront_function: "telemetry-platform-ingestion-prod-aws-cloudfront-function",
    aws_cloudfront_key_group: "telemetry-platform-ingestion-prod-aws-cloudfront-key-group",
    aws_cloudfront_key_value_store:
      "telemetry-platform-ingestion-prod-aws-cloudfront-key-value-store",
    aws_cloudfront_multitenant_distribution:
      "telemetry-platform-ingestion-prod-aws-cloudfront-multitenant-distribution",
    aws_cloudfront_origin_access_control:
      "telemetry-platform-ingestion-prod-aws-cloudfront-origin-access-control",
    aws_cloudfront_origin_request_policy:
      "telemetry-platform-ingestion-prod-aws-cloudfront-origin-request-policy",
    aws_cloudfront_public_key: "telemetry-platform-ingestion-prod-aws-cloudfront-public-key",
    aws_cloudfront_realtime_log_config:
      "telemetry-platform-ingestion-prod-aws-cloudfront-realtime-log-config",
    aws_cloudfront_response_headers_policy:
      "telemetry-platform-ingestion-prod-aws-cloudfront-response-headers-policy",
    aws_cloudfront_trust_store: "telemetry-platform-ingestion-prod-aws-cloudfront-trust-store",
    aws_cloudfront_vpc_origin: "telemetry-platform-ingestion-prod-aws-cloudfront-vpc-origin",
    aws_cloudwatch_log_group: "telemetry-platform-ingestion-prod-aws-cloudwatch-log-group",
    aws_cloudwatch_metric_alarm: "telemetry-platform-ingestion-prod-aws-cloudwatch-metric-alarm",
    aws_cognito_identity_pool: "telemetry-platform-ingestion-prod-aws-cognito-identity-pool",
    aws_cognito_user_group: "telemetry-platform-ingestion-prod-aws-cognito-user-group",
    aws_cognito_user_pool: "telemetry-platform-ingestion-prod-aws-cognito-user-pool",
    aws_cognito_user_pool_client: "telemetry-platform-ingestion-prod-aws-cognito-user-pool-client",
    aws_cognito_user_pool_domain: "telemetry-platform-ingestion-prod",
    aws_customer_gateway: "telemetry-platform-ingestion-prod-aws-customer-gateway",
    aws_dax_cluster: "ingestion-prod",
    aws_dax_parameter_group: "telemetry-platform-ingestion-prod-aws-dax-parameter-group",
    aws_dax_subnet_group: "telemetry-platform-ingestion-prod-aws-dax-subnet-group",
    aws_db_cluster_snapshot: "telemetry-platform-ingestion-prod-aws-db-cluster-snapshot",
    aws_db_event_subscription: "telemetry-platform-ingestion-prod-aws-db-event-subscription",
    aws_db_instance: "telemetry-platform-ingestion-prod-aws-db-instance",
    aws_db_instance_automated_backup:
      "telemetry-platform-ingestion-prod-aws-db-instance-automated-backup",
    aws_db_option_group: "telemetry-platform-ingestion-prod-aws-db-option-group",
    aws_db_parameter_group: "telemetry-platform-ingestion-prod-aws-db-parameter-group",
    aws_db_proxy: "telemetry-platform-ingestion-prod-aws-db-proxy",
    aws_db_proxy_default_target_group:
      "telemetry-platform-ingestion-prod-aws-db-proxy-default-target-group",
    aws_db_proxy_endpoint: "telemetry-platform-ingestion-prod-aws-db-proxy-endpoint",
    aws_db_security_group: "telemetry-platform-ingestion-prod-aws-db-security-group",
    aws_db_snapshot: "telemetry-platform-ingestion-prod-aws-db-snapshot",
    aws_db_snapshot_copy: "telemetry-platform-ingestion-prod-aws-db-snapshot-copy",
    aws_db_snapshot_tenant_database:
      "telemetry-platform-ingestion-prod-aws-db-snapshot-tenant-database",
    aws_db_subnet_group: "telemetry-platform-ingestion-prod-aws-db-subnet-group",
    aws_default_network_acl: "telemetry-platform-ingestion-prod-aws-default-network-acl",
    aws_default_route_table: "telemetry-platform-ingestion-prod-aws-default-route-table",
    aws_default_security_group: "telemetry-platform-ingestion-prod-aws-default-security-group",
    aws_default_subnet: "telemetry-platform-ingestion-prod-aws-default-subnet",
    aws_default_vpc: "telemetry-platform-ingestion-prod-aws-default-vpc",
    aws_default_vpc_dhcp_options: "telemetry-platform-ingestion-prod-aws-default-vpc-dhcp-options",
    aws_dsql_cluster: "telemetry-platform-ingestion-prod-aws-dsql-cluster",
    aws_dsql_stream: "telemetry-platform-ingestion-prod-aws-dsql-stream",
    aws_dynamodb_backup: "telemetry-platform-ingestion-prod-aws-dynamodb-backup",
    aws_dynamodb_global_secondary_index:
      "telemetry-platform-ingestion-prod-aws-dynamodb-global-secondary-index",
    aws_dynamodb_global_table: "telemetry-platform-ingestion-prod-aws-dynamodb-global-table",
    aws_dynamodb_local_secondary_index:
      "telemetry-platform-ingestion-prod-aws-dynamodb-local-secondary-index",
    aws_dynamodb_table: "telemetry-platform-ingestion-prod-aws-dynamodb-table",
    aws_dynamodb_table_replica: "telemetry-platform-ingestion-prod-aws-dynamodb-table-replica",
    aws_ebs_snapshot: "telemetry-platform-ingestion-prod-aws-ebs-snapshot",
    aws_ebs_snapshot_copy: "telemetry-platform-ingestion-prod-aws-ebs-snapshot-copy",
    aws_ebs_snapshot_import: "telemetry-platform-ingestion-prod-aws-ebs-snapshot-import",
    aws_ebs_volume: "telemetry-platform-ingestion-prod-aws-ebs-volume",
    aws_ebs_volume_copy: "telemetry-platform-ingestion-prod-aws-ebs-volume-copy",
    aws_ec2_application_status_check:
      "telemetry-platform-ingestion-prod-aws-ec2-application-status-check",
    aws_ec2_capacity_block_reservation:
      "telemetry-platform-ingestion-prod-aws-ec2-capacity-block-reservation",
    aws_ec2_capacity_manager_data_export:
      "telemetry-platform-ingestion-prod-aws-ec2-capacity-manager-data-export",
    aws_ec2_capacity_reservation: "telemetry-platform-ingestion-prod-aws-ec2-capacity-reservation",
    aws_ec2_capacity_reservation_fleet:
      "telemetry-platform-ingestion-prod-aws-ec2-capacity-reservation-fleet",
    aws_ec2_carrier_gateway: "telemetry-platform-ingestion-prod-aws-ec2-carrier-gateway",
    aws_ec2_client_vpn_endpoint: "telemetry-platform-ingestion-prod-aws-ec2-client-vpn-endpoint",
    aws_ec2_fleet: "telemetry-platform-ingestion-prod-aws-ec2-fleet",
    aws_ec2_fpga_image: "telemetry-platform-ingestion-prod-aws-ec2-fpga-image",
    aws_ec2_host: "telemetry-platform-ingestion-prod-aws-ec2-host",
    aws_ec2_instance_connect_endpoint:
      "telemetry-platform-ingestion-prod-aws-ec2-instance-connect-endpoint",
    aws_ec2_instance_event_window:
      "telemetry-platform-ingestion-prod-aws-ec2-instance-event-window",
    aws_ec2_local_gateway_route_table:
      "telemetry-platform-ingestion-prod-aws-ec2-local-gateway-route-table",
    aws_ec2_local_gateway_route_table_virtual_interface_group_association:
      "telemetry-platform-ingestion-prod-aws-ec2-local-gateway-route-table-virtual-interface-group-association",
    aws_ec2_local_gateway_route_table_vpc_association:
      "telemetry-platform-ingestion-prod-aws-ec2-local-gateway-route-table-vpc-association",
    aws_ec2_local_gateway_virtual_interface:
      "telemetry-platform-ingestion-prod-aws-ec2-local-gateway-virtual-interface",
    aws_ec2_local_gateway_virtual_interface_group:
      "telemetry-platform-ingestion-prod-aws-ec2-local-gateway-virtual-interface-group",
    aws_ec2_managed_prefix_list: "telemetry-platform-ingestion-prod-aws-ec2-managed-prefix-list",
    aws_ec2_network_insights_access_scope:
      "telemetry-platform-ingestion-prod-aws-ec2-network-insights-access-scope",
    aws_ec2_network_insights_access_scope_analysis:
      "telemetry-platform-ingestion-prod-aws-ec2-network-insights-access-scope-analysis",
    aws_ec2_network_insights_analysis:
      "telemetry-platform-ingestion-prod-aws-ec2-network-insights-analysis",
    aws_ec2_network_insights_path:
      "telemetry-platform-ingestion-prod-aws-ec2-network-insights-path",
    aws_ec2_networking_flex_cost_allocation_policy:
      "telemetry-platform-ingestion-prod-aws-ec2-networking-flex-cost-allocation-policy",
    aws_ec2_public_ipv4_pool: "telemetry-platform-ingestion-prod-aws-ec2-public-ipv4-pool",
    aws_ec2_secondary_network: "telemetry-platform-ingestion-prod-aws-ec2-secondary-network",
    aws_ec2_secondary_subnet: "telemetry-platform-ingestion-prod-aws-ec2-secondary-subnet",
    aws_ec2_subnet_cidr_reservation:
      "telemetry-platform-ingestion-prod-aws-ec2-subnet-cidr-reservation",
    aws_ec2_traffic_mirror_filter:
      "telemetry-platform-ingestion-prod-aws-ec2-traffic-mirror-filter",
    aws_ec2_traffic_mirror_filter_rule:
      "telemetry-platform-ingestion-prod-aws-ec2-traffic-mirror-filter-rule",
    aws_ec2_traffic_mirror_session:
      "telemetry-platform-ingestion-prod-aws-ec2-traffic-mirror-session",
    aws_ec2_traffic_mirror_target:
      "telemetry-platform-ingestion-prod-aws-ec2-traffic-mirror-target",
    aws_ec2_transit_gateway: "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway",
    aws_ec2_transit_gateway_attachment:
      "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway-attachment",
    aws_ec2_transit_gateway_connect:
      "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway-connect",
    aws_ec2_transit_gateway_connect_peer:
      "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway-connect-peer",
    aws_ec2_transit_gateway_metering_policy:
      "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway-metering-policy",
    aws_ec2_transit_gateway_multicast_domain:
      "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway-multicast-domain",
    aws_ec2_transit_gateway_network_function_attachment:
      "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway-network-function-attachment",
    aws_ec2_transit_gateway_peering_attachment:
      "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway-peering-attachment",
    aws_ec2_transit_gateway_peering_attachment_accepter:
      "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway-peering-attachment-accepter",
    aws_ec2_transit_gateway_policy_table:
      "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway-policy-table",
    aws_ec2_transit_gateway_route_table:
      "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway-route-table",
    aws_ec2_transit_gateway_vpc_attachment:
      "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway-vpc-attachment",
    aws_ec2_transit_gateway_vpc_attachment_accepter:
      "telemetry-platform-ingestion-prod-aws-ec2-transit-gateway-vpc-attachment-accepter",
    aws_ecr_repository: "telemetry-platform/ingestion",
    aws_ecs_capacity_provider: "telemetry-platform-ingestion-prod-aws-ecs-capacity-provider",
    aws_ecs_cluster: "telemetry-platform-ingestion-prod-aws-ecs-cluster",
    aws_ecs_express_gateway_service:
      "telemetry-platform-ingestion-prod-aws-ecs-express-gateway-service",
    aws_ecs_service: "telemetry-platform-ingestion-prod-aws-ecs-service",
    aws_ecs_task_definition: "telemetry-platform-ingestion-prod-aws-ecs-task-definition",
    aws_ecs_task_set: "telemetry-platform-ingestion-prod-aws-ecs-task-set",
    aws_egress_only_internet_gateway:
      "telemetry-platform-ingestion-prod-aws-egress-only-internet-gateway",
    aws_eip: "telemetry-platform-ingestion-prod-aws-eip",
    aws_eks_access_entry: "telemetry-platform-ingestion-prod-aws-eks-access-entry",
    aws_eks_addon: "telemetry-platform-ingestion-prod-aws-eks-addon",
    aws_eks_capability: "telemetry-platform-ingestion-prod-aws-eks-capability",
    aws_eks_cluster: "telemetry-platform-ingestion-prod-aws-eks-cluster",
    aws_eks_fargate_profile: "telemetry-platform-ingestion-prod-aws-eks-fargate-profile",
    aws_eks_identity_provider_config:
      "telemetry-platform-ingestion-prod-aws-eks-identity-provider-config",
    aws_eks_node_group: "telemetry-platform-ingestion-prod-aws-eks-node-group",
    aws_eks_pod_identity_association:
      "telemetry-platform-ingestion-prod-aws-eks-pod-identity-association",
    aws_flow_log: "telemetry-platform-ingestion-prod-aws-flow-log",
    aws_iam_group: "telemetry-platform-ingestion-prod-aws-iam-group",
    aws_iam_group_policy: "telemetry-platform-ingestion-prod-aws-iam-group-policy",
    aws_iam_instance_profile: "telemetry-platform-ingestion-prod-aws-iam-instance-profile",
    aws_iam_openid_connect_provider:
      "telemetry-platform-ingestion-prod-aws-iam-openid-connect-provider",
    aws_iam_policy: "telemetry-platform-ingestion-prod-aws-iam-policy",
    aws_iam_role: "telemetry-platform-ingestion-prod-aws-iam-role",
    aws_iam_role_policy: "telemetry-platform-ingestion-prod-aws-iam-role-policy",
    aws_iam_saml_provider: "telemetry-platform-ingestion-prod-aws-iam-saml-provider",
    aws_iam_server_certificate: "telemetry-platform-ingestion-prod-aws-iam-server-certificate",
    aws_iam_user: "telemetry-platform-ingestion-prod-aws-iam-user",
    aws_iam_user_policy: "telemetry-platform-ingestion-prod-aws-iam-user-policy",
    aws_iam_virtual_mfa_device: "telemetry-platform-ingestion-prod-aws-iam-virtual-mfa-device",
    aws_identitystore_group: "telemetry-platform-ingestion-prod-aws-identitystore-group",
    aws_identitystore_user: "telemetry-platform-ingestion-prod-aws-identitystore-user",
    aws_instance: "telemetry-platform-ingestion-prod-aws-instance",
    aws_internet_gateway: "telemetry-platform-ingestion-prod-aws-internet-gateway",
    aws_key_pair: "telemetry-platform-ingestion-prod-aws-key-pair",
    aws_kinesis_firehose_delivery_stream:
      "telemetry-platform-ingestion-prod-aws-kinesis-firehose-delivery-stream",
    aws_kinesis_stream: "telemetry-platform-ingestion-prod-aws-kinesis-stream",
    aws_kinesisanalyticsv2_application:
      "telemetry-platform-ingestion-prod-aws-kinesisanalyticsv2-application",
    aws_kms_alias: "alias/telemetry-platform-ingestion-prod",
    aws_kms_key: "telemetry-platform-ingestion-prod-aws-kms-key",
    aws_lambda_alias: "telemetry-platform-ingestion-prod-aws-lambda-alias",
    aws_lambda_capacity_provider: "telemetry-platform-ingestion-prod-aws-lambda-capacity-provider",
    aws_lambda_code_signing_config:
      "telemetry-platform-ingestion-prod-aws-lambda-code-signing-config",
    aws_lambda_event_source_mapping:
      "telemetry-platform-ingestion-prod-aws-lambda-event-source-mapping",
    aws_lambda_function: "telemetry-platform-ingestion-prod-aws-lambda-function",
    aws_lambda_layer: "telemetry-platform-ingestion-prod-aws-lambda-layer",
    aws_lambda_layer_version: "telemetry-platform-ingestion-prod-aws-lambda-layer-version",
    aws_lambda_layer_version_permission:
      "telemetry-platform-ingestion-prod-aws-lambda-layer-version-permission",
    aws_lambda_microvm_image: "telemetry-platform-ingestion-prod-aws-lambda-microvm-image",
    aws_lambda_network_connector: "telemetry-platform-ingestion-prod-aws-lambda-network-connector",
    aws_lambda_permission: "telemetry-platform-ingestion-prod-aws-lambda-permission",
    aws_lambda_runtime: "telemetry-platform-ingestion-prod-aws-lambda-runtime",
    aws_lambda_runtime_alias: "telemetry-platform-ingestion-prod-aws-lambda-runtime-alias",
    aws_lambda_runtime_version: "telemetry-platform-ingestion-prod-aws-lambda-runtime-version",
    aws_lambda_web_function: "telemetry-platform-ingestion-prod-aws-lambda-web-function",
    aws_lambda_web_function_endpoint:
      "telemetry-platform-ingestion-prod-aws-lambda-web-function-endpoint",
    aws_launch_template: "telemetry-platform-ingestion-prod-aws-launch-template",
    aws_lb: "telemetry-platform-ingestion-prod-aws-lb",
    aws_nat_gateway: "telemetry-platform-ingestion-prod-aws-nat-gateway",
    aws_network_acl: "telemetry-platform-ingestion-prod-aws-network-acl",
    aws_network_interface: "telemetry-platform-ingestion-prod-aws-network-interface",
    aws_placement_group: "telemetry-platform-ingestion-prod-aws-placement-group",
    aws_rds_blue_green_deployment:
      "telemetry-platform-ingestion-prod-aws-rds-blue-green-deployment",
    aws_rds_branch: "telemetry-platform-ingestion-prod-aws-rds-branch",
    aws_rds_capacity_reservation: "telemetry-platform-ingestion-prod-aws-rds-capacity-reservation",
    aws_rds_cluster: "telemetry-platform-ingestion-prod-aws-rds-cluster",
    aws_rds_cluster_automated_backup:
      "telemetry-platform-ingestion-prod-aws-rds-cluster-automated-backup",
    aws_rds_cluster_endpoint: "telemetry-platform-ingestion-prod-aws-rds-cluster-endpoint",
    aws_rds_cluster_group: "telemetry-platform-ingestion-prod-aws-rds-cluster-group",
    aws_rds_cluster_group_automated_backup:
      "telemetry-platform-ingestion-prod-aws-rds-cluster-group-automated-backup",
    aws_rds_cluster_group_snapshot:
      "telemetry-platform-ingestion-prod-aws-rds-cluster-group-snapshot",
    aws_rds_cluster_instance: "telemetry-platform-ingestion-prod-aws-rds-cluster-instance",
    aws_rds_cluster_parameter_group:
      "telemetry-platform-ingestion-prod-aws-rds-cluster-parameter-group",
    aws_rds_cluster_snapshot_copy:
      "telemetry-platform-ingestion-prod-aws-rds-cluster-snapshot-copy",
    aws_rds_custom_db_engine_version: "19.sales_1",
    aws_rds_data_group: "ingestion",
    aws_rds_data_group_endpoint: "telemetry-platform-ingestion-prod-aws-rds-data-group-endpoint",
    aws_rds_export_task: "telemetry-platform-ingestion-prod-aws-rds-export-task",
    aws_rds_global_cluster: "telemetry-platform-ingestion-prod-aws-rds-global-cluster",
    aws_rds_integration: "telemetry-platform-ingestion-prod-aws-rds-integration",
    aws_rds_multi_az_cluster: "telemetry-platform-ingestion-prod-aws-rds-multi-az-cluster",
    aws_rds_reserved_instance: "telemetry-platform-ingestion-prod-aws-rds-reserved-instance",
    aws_rds_shard_group: "telemetry-platform-ingestion-prod-aws-rds-shard-group",
    aws_rds_tenant_database: "sales",
    aws_route_table: "telemetry-platform-ingestion-prod-aws-route-table",
    aws_s3_bucket: FIXTURE_BUCKET_NAME,
    aws_secretsmanager_secret: "telemetry-platform/prod/ingestion",
    aws_security_group: "telemetry-platform-ingestion-prod-aws-security-group",
    aws_sns_platform_application: "telemetry-platform-ingestion-prod-aws-sns-platform-application",
    aws_sns_topic: "telemetry-platform-ingestion-prod-aws-sns-topic",
    aws_sns_topic_fifo: "telemetry-platform-ingestion-prod-aws-sns-topic.fifo",
    aws_spot_fleet_request: "telemetry-platform-ingestion-prod-aws-spot-fleet-request",
    aws_spot_instance_request: "telemetry-platform-ingestion-prod-aws-spot-instance-request",
    aws_sqs_queue: "telemetry-platform-ingestion-prod-aws-sqs-queue",
    aws_sqs_queue_fifo: "telemetry-platform-ingestion-prod-aws-sqs-queue.fifo",
    aws_ssm_parameter: "/telemetry-platform/prod/ingestion",
    aws_sso_instance: "telemetry-platform-ingestion-prod-aws-sso-instance",
    aws_ssoadmin_application: "telemetry-platform-ingestion-prod-aws-ssoadmin-application",
    aws_ssoadmin_permission_set: "telemetry-platform-ingestion-prod-aws-ssoadmin-permission-set",
    aws_ssoadmin_trusted_token_issuer:
      "telemetry-platform-ingestion-prod-aws-ssoadmin-trusted-token-issuer",
    aws_subnet: "telemetry-platform-ingestion-prod-aws-subnet",
    aws_verifiedaccess_endpoint: "telemetry-platform-ingestion-prod-aws-verifiedaccess-endpoint",
    aws_verifiedaccess_group: "telemetry-platform-ingestion-prod-aws-verifiedaccess-group",
    aws_verifiedaccess_instance: "telemetry-platform-ingestion-prod-aws-verifiedaccess-instance",
    aws_verifiedaccess_trust_provider:
      "telemetry-platform-ingestion-prod-aws-verifiedaccess-trust-provider",
    aws_vpc: "telemetry-platform-ingestion-prod-aws-vpc",
    aws_vpc_block_public_access_exclusion:
      "telemetry-platform-ingestion-prod-aws-vpc-block-public-access-exclusion",
    aws_vpc_dhcp_options: "telemetry-platform-ingestion-prod-aws-vpc-dhcp-options",
    aws_vpc_encryption_control: "telemetry-platform-ingestion-prod-aws-vpc-encryption-control",
    aws_vpc_endpoint: "telemetry-platform-ingestion-prod-aws-vpc-endpoint",
    aws_vpc_endpoint_service: "telemetry-platform-ingestion-prod-aws-vpc-endpoint-service",
    aws_vpc_ipam: "telemetry-platform-ingestion-prod-aws-vpc-ipam",
    aws_vpc_ipam_external_resource_verification_token:
      "telemetry-platform-ingestion-prod-aws-vpc-ipam-external-resource-verification-token",
    aws_vpc_ipam_internet_registry_association:
      "telemetry-platform-ingestion-prod-aws-vpc-ipam-internet-registry-association",
    aws_vpc_ipam_pool: "telemetry-platform-ingestion-prod-aws-vpc-ipam-pool",
    aws_vpc_ipam_pool_cidr_allocation:
      "telemetry-platform-ingestion-prod-aws-vpc-ipam-pool-cidr-allocation",
    aws_vpc_ipam_prefix_list_resolver:
      "telemetry-platform-ingestion-prod-aws-vpc-ipam-prefix-list-resolver",
    aws_vpc_ipam_prefix_list_resolver_target:
      "telemetry-platform-ingestion-prod-aws-vpc-ipam-prefix-list-resolver-target",
    aws_vpc_ipam_resource_discovery:
      "telemetry-platform-ingestion-prod-aws-vpc-ipam-resource-discovery",
    aws_vpc_ipam_resource_discovery_association:
      "telemetry-platform-ingestion-prod-aws-vpc-ipam-resource-discovery-association",
    aws_vpc_ipam_scope: "telemetry-platform-ingestion-prod-aws-vpc-ipam-scope",
    aws_vpc_peering_connection: "telemetry-platform-ingestion-prod-aws-vpc-peering-connection",
    aws_vpc_peering_connection_accepter:
      "telemetry-platform-ingestion-prod-aws-vpc-peering-connection-accepter",
    aws_vpc_route_server: "telemetry-platform-ingestion-prod-aws-vpc-route-server",
    aws_vpc_route_server_endpoint:
      "telemetry-platform-ingestion-prod-aws-vpc-route-server-endpoint",
    aws_vpc_route_server_peer: "telemetry-platform-ingestion-prod-aws-vpc-route-server-peer",
    aws_vpc_security_group_egress_rule:
      "telemetry-platform-ingestion-prod-aws-vpc-security-group-egress-rule",
    aws_vpc_security_group_ingress_rule:
      "telemetry-platform-ingestion-prod-aws-vpc-security-group-ingress-rule",
    aws_vpn_concentrator: "telemetry-platform-ingestion-prod-aws-vpn-concentrator",
    aws_vpn_connection: "telemetry-platform-ingestion-prod-aws-vpn-connection",
    aws_vpn_gateway: "telemetry-platform-ingestion-prod-aws-vpn-gateway",
  };
  const awsTypes = listResourceTypes().filter((type) => type.startsWith("aws_"));
  assert.deepEqual(awsTypes, Object.keys(expected), "update this table for new AWS types");

  for (const [resourceType, name] of Object.entries(expected)) {
    const result = evaluateDefault(resourceType);

    assert.equal(result.outputs.name, name, resourceType);
    assert.equal(
      result.validation.valid,
      fitsFixture(resourceType, "aws-workload-default"),
      resourceType,
    );
  }
});

test("integration: aws-workload-compact abbreviates every AWS resource type in the catalog", () => {
  const expected = {
    aws_acm_certificate: "telemetry-platform-ingestion-prod-acm",
    aws_ami: "telemetry-platform-ingestion-prod-ami",
    aws_ami_copy: "telemetry-platform-ingestion-prod-amicopy",
    aws_ami_from_instance: "telemetry-platform-ingestion-prod-amiinst",
    aws_api_gateway_api_key: "telemetry-platform-ingestion-prod-apikey",
    aws_api_gateway_authorizer: "telemetry-platform-ingestion-prod-authorizer",
    aws_api_gateway_client_certificate: "telemetry-platform-ingestion-prod-clientcert",
    aws_api_gateway_domain_name: "telemetry-platform-ingestion-prod-domainv1",
    aws_api_gateway_domain_name_access_association: "telemetry-platform-ingestion-prod-domainassoc",
    // cspell:disable-next-line -- the API model name has no separators.
    aws_api_gateway_model: "telemetryplatformingestionprodmodel",
    aws_api_gateway_request_validator: "telemetry-platform-ingestion-prod-validator",
    aws_api_gateway_rest_api: "telemetry-platform-ingestion-prod-api",
    aws_api_gateway_stage: "prod",
    aws_api_gateway_usage_plan: "telemetry-platform-ingestion-prod-plan",
    aws_api_gateway_vpc_link: "telemetry-platform-ingestion-prod-vpclink",
    aws_apigatewayv2_api: "telemetry-platform-ingestion-prod-apiv2",
    aws_apigatewayv2_authorizer: "telemetry-platform-ingestion-prod-authv2",
    aws_apigatewayv2_domain_name: "telemetry-platform-ingestion-prod-domainv2",
    // cspell:disable-next-line -- the API model name has no separators.
    aws_apigatewayv2_model: "telemetryplatformingestionprodmodelv2",
    aws_apigatewayv2_portal: "telemetry-platform-ingestion-prod-portal",
    aws_apigatewayv2_portal_product: "telemetry-platform-ingestion-prod-product",
    aws_apigatewayv2_stage: "prod",
    aws_apigatewayv2_vpc_link: "telemetry-platform-ingestion-prod-linkv2",
    aws_cloudfront_anycast_ip_list: "telemetry-platform-ingestion-prod-anycast",
    aws_cloudfront_cache_policy: "telemetry-platform-ingestion-prod-cache",
    aws_cloudfront_connection_function: "telemetry-platform-ingestion-prod-connfn",
    aws_cloudfront_connection_group: "telemetry-platform-ingestion-prod-conngrp",
    aws_cloudfront_distribution: "telemetry-platform-ingestion-prod-cf",
    aws_cloudfront_distribution_tenant: "telemetry-platform-ingestion-prod-tenant",
    aws_cloudfront_field_level_encryption_profile: "telemetry-platform-ingestion-prod-fleprofile",
    aws_cloudfront_function: "telemetry-platform-ingestion-prod-cffn",
    aws_cloudfront_key_group: "telemetry-platform-ingestion-prod-keygrp",
    aws_cloudfront_key_value_store: "telemetry-platform-ingestion-prod-kvs",
    aws_cloudfront_multitenant_distribution: "telemetry-platform-ingestion-prod-mtcf",
    aws_cloudfront_origin_access_control: "telemetry-platform-ingestion-prod-oac",
    aws_cloudfront_origin_request_policy: "telemetry-platform-ingestion-prod-originreq",
    aws_cloudfront_public_key: "telemetry-platform-ingestion-prod-pubkey",
    aws_cloudfront_realtime_log_config: "telemetry-platform-ingestion-prod-rtlog",
    aws_cloudfront_response_headers_policy: "telemetry-platform-ingestion-prod-headers",
    aws_cloudfront_trust_store: "telemetry-platform-ingestion-prod-trust",
    aws_cloudfront_vpc_origin: "telemetry-platform-ingestion-prod-origin",
    aws_cloudwatch_log_group: "telemetry-platform-ingestion-prod-log",
    aws_cloudwatch_metric_alarm: "telemetry-platform-ingestion-prod-alarm",
    aws_cognito_identity_pool: "telemetry-platform-ingestion-prod-identitypool",
    aws_cognito_user_group: "telemetry-platform-ingestion-prod-group",
    aws_cognito_user_pool: "telemetry-platform-ingestion-prod-userpool",
    aws_cognito_user_pool_client: "telemetry-platform-ingestion-prod-client",
    aws_cognito_user_pool_domain: "telemetry-platform-ingestion-prod",
    aws_customer_gateway: "telemetry-platform-ingestion-prod-cgw",
    aws_dax_cluster: "ingestion-prod",
    aws_dax_parameter_group: "telemetry-platform-ingestion-prod-daxparam",
    aws_dax_subnet_group: "telemetry-platform-ingestion-prod-daxsubnet",
    aws_db_cluster_snapshot: "telemetry-platform-ingestion-prod-clustersnap",
    aws_db_event_subscription: "telemetry-platform-ingestion-prod-dbevent",
    aws_db_instance: "telemetry-platform-ingestion-prod-dbi",
    aws_db_instance_automated_backup: "telemetry-platform-ingestion-prod-autobackup",
    aws_db_option_group: "telemetry-platform-ingestion-prod-dboption",
    aws_db_parameter_group: "telemetry-platform-ingestion-prod-dbparam",
    aws_db_proxy: "telemetry-platform-ingestion-prod-dbproxy",
    aws_db_proxy_default_target_group: "telemetry-platform-ingestion-prod-proxytarget",
    aws_db_proxy_endpoint: "telemetry-platform-ingestion-prod-proxyep",
    aws_db_security_group: "telemetry-platform-ingestion-prod-dbsecurity",
    aws_db_snapshot: "telemetry-platform-ingestion-prod-snap",
    aws_db_snapshot_copy: "telemetry-platform-ingestion-prod-snapcopy",
    aws_db_snapshot_tenant_database: "telemetry-platform-ingestion-prod-tenantsnap",
    aws_db_subnet_group: "telemetry-platform-ingestion-prod-dbsubnet",
    aws_default_network_acl: "telemetry-platform-ingestion-prod-defaultacl",
    aws_default_route_table: "telemetry-platform-ingestion-prod-defaultrtb",
    aws_default_security_group: "telemetry-platform-ingestion-prod-defaultsg",
    aws_default_subnet: "telemetry-platform-ingestion-prod-defaultsubnet",
    aws_default_vpc: "telemetry-platform-ingestion-prod-defaultvpc",
    aws_default_vpc_dhcp_options: "telemetry-platform-ingestion-prod-defaultdhcp",
    aws_dsql_cluster: "telemetry-platform-ingestion-prod-dsql",
    aws_dsql_stream: "telemetry-platform-ingestion-prod-dsqlstream",
    aws_dynamodb_backup: "telemetry-platform-ingestion-prod-ddbbackup",
    aws_dynamodb_global_secondary_index: "telemetry-platform-ingestion-prod-gsi",
    aws_dynamodb_global_table: "telemetry-platform-ingestion-prod-globalddb",
    aws_dynamodb_local_secondary_index: "telemetry-platform-ingestion-prod-lsi",
    aws_dynamodb_table: "telemetry-platform-ingestion-prod-ddb",
    aws_dynamodb_table_replica: "telemetry-platform-ingestion-prod-replica",
    aws_ebs_snapshot: "telemetry-platform-ingestion-prod-ebssnap",
    aws_ebs_snapshot_copy: "telemetry-platform-ingestion-prod-ebssnapcopy",
    aws_ebs_snapshot_import: "telemetry-platform-ingestion-prod-ebssnapimport",
    aws_ebs_volume: "telemetry-platform-ingestion-prod-ebs",
    aws_ebs_volume_copy: "telemetry-platform-ingestion-prod-ebscopy",
    aws_ec2_application_status_check: "telemetry-platform-ingestion-prod-appcheck",
    aws_ec2_capacity_block_reservation: "telemetry-platform-ingestion-prod-capblock",
    aws_ec2_capacity_manager_data_export: "telemetry-platform-ingestion-prod-capexport",
    aws_ec2_capacity_reservation: "telemetry-platform-ingestion-prod-capres",
    aws_ec2_capacity_reservation_fleet: "telemetry-platform-ingestion-prod-capfleet",
    aws_ec2_carrier_gateway: "telemetry-platform-ingestion-prod-cagw",
    aws_ec2_client_vpn_endpoint: "telemetry-platform-ingestion-prod-cvpn",
    aws_ec2_fleet: "telemetry-platform-ingestion-prod-fleet",
    aws_ec2_fpga_image: "telemetry-platform-ingestion-prod-afi",
    aws_ec2_host: "telemetry-platform-ingestion-prod-host",
    aws_ec2_instance_connect_endpoint: "telemetry-platform-ingestion-prod-eice",
    aws_ec2_instance_event_window: "telemetry-platform-ingestion-prod-eventwindow",
    aws_ec2_local_gateway_route_table: "telemetry-platform-ingestion-prod-lgwrtb",
    aws_ec2_local_gateway_route_table_virtual_interface_group_association:
      "telemetry-platform-ingestion-prod-lgwvifgrpassoc",
    aws_ec2_local_gateway_route_table_vpc_association:
      "telemetry-platform-ingestion-prod-lgwvpcassoc",
    aws_ec2_local_gateway_virtual_interface: "telemetry-platform-ingestion-prod-lgwvif",
    aws_ec2_local_gateway_virtual_interface_group: "telemetry-platform-ingestion-prod-lgwvifgrp",
    aws_ec2_managed_prefix_list: "telemetry-platform-ingestion-prod-pl",
    aws_ec2_network_insights_access_scope: "telemetry-platform-ingestion-prod-niscope",
    aws_ec2_network_insights_access_scope_analysis:
      "telemetry-platform-ingestion-prod-niscopeanalysis",
    aws_ec2_network_insights_analysis: "telemetry-platform-ingestion-prod-nianalysis",
    aws_ec2_network_insights_path: "telemetry-platform-ingestion-prod-nipath",
    aws_ec2_networking_flex_cost_allocation_policy: "telemetry-platform-ingestion-prod-fcapolicy",
    aws_ec2_public_ipv4_pool: "telemetry-platform-ingestion-prod-ipv4pool",
    aws_ec2_secondary_network: "telemetry-platform-ingestion-prod-secnet",
    aws_ec2_secondary_subnet: "telemetry-platform-ingestion-prod-secsubnet",
    aws_ec2_subnet_cidr_reservation: "telemetry-platform-ingestion-prod-cidrres",
    aws_ec2_traffic_mirror_filter: "telemetry-platform-ingestion-prod-tmfilter",
    aws_ec2_traffic_mirror_filter_rule: "telemetry-platform-ingestion-prod-tmrule",
    aws_ec2_traffic_mirror_session: "telemetry-platform-ingestion-prod-tmsession",
    aws_ec2_traffic_mirror_target: "telemetry-platform-ingestion-prod-tmtarget",
    aws_ec2_transit_gateway: "telemetry-platform-ingestion-prod-tgw",
    aws_ec2_transit_gateway_attachment: "telemetry-platform-ingestion-prod-tgwattach",
    aws_ec2_transit_gateway_connect: "telemetry-platform-ingestion-prod-tgwconnect",
    aws_ec2_transit_gateway_connect_peer: "telemetry-platform-ingestion-prod-tgwpeer",
    aws_ec2_transit_gateway_metering_policy: "telemetry-platform-ingestion-prod-tgwmetering",
    aws_ec2_transit_gateway_multicast_domain: "telemetry-platform-ingestion-prod-tgwmcast",
    aws_ec2_transit_gateway_network_function_attachment: "telemetry-platform-ingestion-prod-tgwnfa",
    aws_ec2_transit_gateway_peering_attachment: "telemetry-platform-ingestion-prod-tgwpeering",
    aws_ec2_transit_gateway_peering_attachment_accepter:
      "telemetry-platform-ingestion-prod-tgwpeeringaccept",
    aws_ec2_transit_gateway_policy_table: "telemetry-platform-ingestion-prod-tgwpolicy",
    aws_ec2_transit_gateway_route_table: "telemetry-platform-ingestion-prod-tgwrtb",
    aws_ec2_transit_gateway_vpc_attachment: "telemetry-platform-ingestion-prod-tgwvpc",
    aws_ec2_transit_gateway_vpc_attachment_accepter:
      "telemetry-platform-ingestion-prod-tgwvpcaccept",
    aws_ecr_repository: "telemetry-platform/ingestion",
    aws_ecs_capacity_provider: "telemetry-platform-ingestion-prod-ecscp",
    aws_ecs_cluster: "telemetry-platform-ingestion-prod-ecs",
    aws_ecs_express_gateway_service: "telemetry-platform-ingestion-prod-ecsexpress",
    aws_ecs_service: "telemetry-platform-ingestion-prod-ecssvc",
    aws_ecs_task_definition: "telemetry-platform-ingestion-prod-task",
    aws_ecs_task_set: "telemetry-platform-ingestion-prod-taskset",
    aws_egress_only_internet_gateway: "telemetry-platform-ingestion-prod-eigw",
    aws_eip: "telemetry-platform-ingestion-prod-eip",
    aws_eks_access_entry: "telemetry-platform-ingestion-prod-eksaccess",
    aws_eks_addon: "telemetry-platform-ingestion-prod-addon",
    aws_eks_capability: "telemetry-platform-ingestion-prod-ekscap",
    aws_eks_cluster: "telemetry-platform-ingestion-prod-eks",
    aws_eks_fargate_profile: "telemetry-platform-ingestion-prod-fargate",
    aws_eks_identity_provider_config: "telemetry-platform-ingestion-prod-eksidp",
    aws_eks_node_group: "telemetry-platform-ingestion-prod-nodegroup",
    aws_eks_pod_identity_association: "telemetry-platform-ingestion-prod-podidentity",
    aws_flow_log: "telemetry-platform-ingestion-prod-flowlog",
    aws_iam_group: "telemetry-platform-ingestion-prod-iamgroup",
    aws_iam_group_policy: "telemetry-platform-ingestion-prod-grouppolicy",
    aws_iam_instance_profile: "telemetry-platform-ingestion-prod-profile",
    aws_iam_openid_connect_provider: "telemetry-platform-ingestion-prod-oidc",
    aws_iam_policy: "telemetry-platform-ingestion-prod-policy",
    aws_iam_role: "telemetry-platform-ingestion-prod-role",
    aws_iam_role_policy: "telemetry-platform-ingestion-prod-rolepolicy",
    aws_iam_saml_provider: "telemetry-platform-ingestion-prod-saml",
    aws_iam_server_certificate: "telemetry-platform-ingestion-prod-servercert",
    aws_iam_user: "telemetry-platform-ingestion-prod-user",
    aws_iam_user_policy: "telemetry-platform-ingestion-prod-userpolicy",
    aws_iam_virtual_mfa_device: "telemetry-platform-ingestion-prod-mfa",
    aws_identitystore_group: "telemetry-platform-ingestion-prod-idgroup",
    aws_identitystore_user: "telemetry-platform-ingestion-prod-iduser",
    aws_instance: "telemetry-platform-ingestion-prod-ec2",
    aws_internet_gateway: "telemetry-platform-ingestion-prod-igw",
    aws_key_pair: "telemetry-platform-ingestion-prod-keypair",
    aws_kinesis_firehose_delivery_stream: "telemetry-platform-ingestion-prod-firehose",
    aws_kinesis_stream: "telemetry-platform-ingestion-prod-kinesis",
    aws_kinesisanalyticsv2_application: "telemetry-platform-ingestion-prod-flink",
    aws_kms_alias: "alias/telemetry-platform-ingestion-prod",
    aws_kms_key: "telemetry-platform-ingestion-prod-kms",
    aws_lambda_alias: "telemetry-platform-ingestion-prod-alias",
    aws_lambda_capacity_provider: "telemetry-platform-ingestion-prod-capacity",
    aws_lambda_code_signing_config: "telemetry-platform-ingestion-prod-signing",
    aws_lambda_event_source_mapping: "telemetry-platform-ingestion-prod-esm",
    aws_lambda_function: "telemetry-platform-ingestion-prod-lambda",
    aws_lambda_layer: "telemetry-platform-ingestion-prod-fnlayer",
    aws_lambda_layer_version: "telemetry-platform-ingestion-prod-layer",
    aws_lambda_layer_version_permission: "telemetry-platform-ingestion-prod-layersid",
    aws_lambda_microvm_image: "telemetry-platform-ingestion-prod-vmimage",
    aws_lambda_network_connector: "telemetry-platform-ingestion-prod-netconn",
    aws_lambda_permission: "telemetry-platform-ingestion-prod-sid",
    aws_lambda_runtime: "telemetry-platform-ingestion-prod-runtime",
    aws_lambda_runtime_alias: "telemetry-platform-ingestion-prod-rtalias",
    aws_lambda_runtime_version: "telemetry-platform-ingestion-prod-rtver",
    aws_lambda_web_function: "telemetry-platform-ingestion-prod-webfn",
    aws_lambda_web_function_endpoint: "telemetry-platform-ingestion-prod-webep",
    aws_launch_template: "telemetry-platform-ingestion-prod-lt",
    aws_lb: "telemetry-platform-ingestion-prod-lb",
    aws_nat_gateway: "telemetry-platform-ingestion-prod-nat",
    aws_network_acl: "telemetry-platform-ingestion-prod-nacl",
    aws_network_interface: "telemetry-platform-ingestion-prod-eni",
    aws_placement_group: "telemetry-platform-ingestion-prod-pg",
    aws_rds_blue_green_deployment: "telemetry-platform-ingestion-prod-bluegreen",
    aws_rds_branch: "telemetry-platform-ingestion-prod-dbbranch",
    aws_rds_capacity_reservation: "telemetry-platform-ingestion-prod-dbcapacity",
    aws_rds_cluster: "telemetry-platform-ingestion-prod-aurora",
    aws_rds_cluster_automated_backup: "telemetry-platform-ingestion-prod-clusterbackup",
    aws_rds_cluster_endpoint: "telemetry-platform-ingestion-prod-clusterep",
    aws_rds_cluster_group: "telemetry-platform-ingestion-prod-dbgroup",
    aws_rds_cluster_group_automated_backup: "telemetry-platform-ingestion-prod-groupbackup",
    aws_rds_cluster_group_snapshot: "telemetry-platform-ingestion-prod-groupsnap",
    aws_rds_cluster_instance: "telemetry-platform-ingestion-prod-auroradb",
    aws_rds_cluster_parameter_group: "telemetry-platform-ingestion-prod-clusterparam",
    aws_rds_cluster_snapshot_copy: "telemetry-platform-ingestion-prod-clustersnapcopy",
    aws_rds_custom_db_engine_version: "19.sales_1",
    aws_rds_data_group: "ingestion",
    aws_rds_data_group_endpoint: "telemetry-platform-ingestion-prod-dataep",
    aws_rds_export_task: "telemetry-platform-ingestion-prod-dbexport",
    aws_rds_global_cluster: "telemetry-platform-ingestion-prod-globaldb",
    aws_rds_integration: "telemetry-platform-ingestion-prod-dbintegration",
    aws_rds_multi_az_cluster: "telemetry-platform-ingestion-prod-multiaz",
    aws_rds_reserved_instance: "telemetry-platform-ingestion-prod-reserveddb",
    aws_rds_shard_group: "telemetry-platform-ingestion-prod-shard",
    aws_rds_tenant_database: "sales",
    aws_route_table: "telemetry-platform-ingestion-prod-rtb",
    aws_s3_bucket: FIXTURE_BUCKET_NAME,
    aws_secretsmanager_secret: "telemetry-platform/prod/ingestion",
    aws_security_group: "telemetry-platform-ingestion-prod-sg",
    aws_sns_platform_application: "telemetry-platform-ingestion-prod-snsapp",
    aws_sns_topic: "telemetry-platform-ingestion-prod-sns",
    aws_sns_topic_fifo: "telemetry-platform-ingestion-prod-sns.fifo",
    aws_spot_fleet_request: "telemetry-platform-ingestion-prod-spotfleet",
    aws_spot_instance_request: "telemetry-platform-ingestion-prod-spot",
    aws_sqs_queue: "telemetry-platform-ingestion-prod-sqs",
    aws_sqs_queue_fifo: "telemetry-platform-ingestion-prod-sqs.fifo",
    aws_ssm_parameter: "/telemetry-platform/prod/ingestion",
    aws_sso_instance: "telemetry-platform-ingestion-prod-sso",
    aws_ssoadmin_application: "telemetry-platform-ingestion-prod-ssoapp",
    aws_ssoadmin_permission_set: "telemetry-platform-ingestion-prod-pset",
    aws_ssoadmin_trusted_token_issuer: "telemetry-platform-ingestion-prod-issuer",
    aws_subnet: "telemetry-platform-ingestion-prod-subnet",
    aws_verifiedaccess_endpoint: "telemetry-platform-ingestion-prod-vaendpoint",
    aws_verifiedaccess_group: "telemetry-platform-ingestion-prod-vagroup",
    aws_verifiedaccess_instance: "telemetry-platform-ingestion-prod-vainstance",
    aws_verifiedaccess_trust_provider: "telemetry-platform-ingestion-prod-vatrust",
    aws_vpc: "telemetry-platform-ingestion-prod-vpc",
    aws_vpc_block_public_access_exclusion: "telemetry-platform-ingestion-prod-vpcbpa",
    aws_vpc_dhcp_options: "telemetry-platform-ingestion-prod-dhcp",
    aws_vpc_encryption_control: "telemetry-platform-ingestion-prod-vpcenc",
    aws_vpc_endpoint: "telemetry-platform-ingestion-prod-vpce",
    aws_vpc_endpoint_service: "telemetry-platform-ingestion-prod-vpces",
    aws_vpc_ipam: "telemetry-platform-ingestion-prod-ipam",
    aws_vpc_ipam_external_resource_verification_token:
      "telemetry-platform-ingestion-prod-ipamtoken",
    aws_vpc_ipam_internet_registry_association: "telemetry-platform-ingestion-prod-ipamirr",
    aws_vpc_ipam_pool: "telemetry-platform-ingestion-prod-ipampool",
    aws_vpc_ipam_pool_cidr_allocation: "telemetry-platform-ingestion-prod-ipamalloc",
    aws_vpc_ipam_prefix_list_resolver: "telemetry-platform-ingestion-prod-ipamplr",
    aws_vpc_ipam_prefix_list_resolver_target: "telemetry-platform-ingestion-prod-ipamplrtarget",
    aws_vpc_ipam_resource_discovery: "telemetry-platform-ingestion-prod-ipamrd",
    aws_vpc_ipam_resource_discovery_association: "telemetry-platform-ingestion-prod-ipamrdassoc",
    aws_vpc_ipam_scope: "telemetry-platform-ingestion-prod-ipamscope",
    aws_vpc_peering_connection: "telemetry-platform-ingestion-prod-pcx",
    aws_vpc_peering_connection_accepter: "telemetry-platform-ingestion-prod-pcxaccept",
    aws_vpc_route_server: "telemetry-platform-ingestion-prod-routeserver",
    aws_vpc_route_server_endpoint: "telemetry-platform-ingestion-prod-rsendpoint",
    aws_vpc_route_server_peer: "telemetry-platform-ingestion-prod-rspeer",
    aws_vpc_security_group_egress_rule: "telemetry-platform-ingestion-prod-sgegress",
    aws_vpc_security_group_ingress_rule: "telemetry-platform-ingestion-prod-sgingress",
    aws_vpn_concentrator: "telemetry-platform-ingestion-prod-vpnconc",
    aws_vpn_connection: "telemetry-platform-ingestion-prod-vpn",
    aws_vpn_gateway: "telemetry-platform-ingestion-prod-vgw",
  };
  const awsTypes = listResourceTypes().filter((type) => type.startsWith("aws_"));
  assert.deepEqual(awsTypes, Object.keys(expected), "update this table for new AWS types");

  for (const [resourceType, name] of Object.entries(expected)) {
    const result = evaluateCompact(resourceType);
    assert.equal(result.outputs.name, name, resourceType);
    assert.equal(
      result.validation.valid,
      fitsFixture(resourceType, "aws-workload-compact"),
      resourceType,
    );
  }
  assert.equal(
    evaluateCompact("aws_acm_certificate").outputs.metadata.tags.Name,
    "telemetry-platform-ingestion-prod-acm",
  );
});

test("integration: AWS workload packs name ECR repositories by system, service, and optional component", () => {
  const evaluateEcr = (convention, component) =>
    evaluate({
      naming_request: {
        convention,
        resource_type: "aws_ecr_repository",
        functional: {
          service: "backend",
          ...(component === undefined ? {} : { component }),
        },
      },
      convention_pack: getConventionPack(convention),
      evaluation_context: {
        shared_organizational_context: { system: "cloud" },
        shared_deployment_context: { environment: "production" },
      },
      resource_definition: getResourceDefinition("aws_ecr_repository"),
    });

  for (const convention of ["aws-workload-default", "aws-workload-compact"]) {
    const repository = evaluateEcr(convention);
    const componentRepository = evaluateEcr(convention, "api");

    assert.equal(repository.outputs.name, "cloud/backend");
    assert.equal(repository.validation.valid, true);
    assert.equal(componentRepository.outputs.name, "cloud/backend/api");
    assert.equal(componentRepository.validation.valid, true);
    assert.equal(componentRepository.resource_identity.deployment.environment, "production");
    assert.equal(componentRepository.outputs.metadata.tags.Environment, "production");
  }

  const missingService = evaluate({
    naming_request: {
      convention: "aws-workload-default",
      resource_type: "aws_ecr_repository",
    },
    convention_pack: getConventionPack("aws-workload-default"),
    evaluation_context: {
      shared_organizational_context: { system: "cloud" },
      shared_deployment_context: { environment: "production" },
    },
    resource_definition: getResourceDefinition("aws_ecr_repository"),
  });
  assert.equal(missingService.outputs.name, undefined);
  assert.ok(
    missingService.validation.failures.some((failure) =>
      failure.message.includes("functional.service"),
    ),
  );
});

test("integration: aws_ecr_repository validates its name length, alphabet, and first and last characters", () => {
  const result = evaluateDefault("aws_ecr_repository");
  const definition = getResourceDefinition("aws_ecr_repository");

  assert.equal(definition.rendering_constraints.min_length, 2);
  assert.equal(definition.rendering_constraints.max_length, 256);
  assert.equal(result.validation.valid, true);
  assert.equal(evaluateLiteralName("aws_ecr_repository", "cloud/backend").validation.valid, true);
  assert.ok(failureCodes(evaluateLiteralName("aws_ecr_repository", "a")).includes("min-length"));
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_ecr_repository", "Cloud/backend")), [
    "character-constraint",
    "starts-with",
  ]);
  for (const name of ["cloud/backend-", "cloud/backend/"]) {
    assert.deepEqual(failureCodes(evaluateLiteralName("aws_ecr_repository", name)), ["ends-with"]);
  }
  assert.ok(
    evaluateLiteralName("aws_ecr_repository", "a".repeat(257)).validation.failures.some(
      (failure) => failure.code === "max-length",
    ),
  );
});

test("integration: aws-workload-compact abbreviates AWS Region codes, and aws-workload-default does not", () => {
  const evaluateIn = (convention, location) =>
    evaluate({
      naming_request: { convention, resource_type: "aws_iam_role" },
      convention_pack: getConventionPack(convention),
      evaluation_context: {
        shared_organizational_context: { system: "telemetry-platform" },
        shared_deployment_context: { environment: "production", location },
      },
      resource_definition: getResourceDefinition("aws_iam_role"),
    });

  const compact = evaluateIn("aws-workload-compact", "eu-west-1");
  assert.equal(compact.outputs.name, "telemetry-platform-prod-euw1-role");
  assert.equal(compact.resource_identity.deployment.location, "eu-west-1");
  assert.equal(compact.validation.valid, true);

  assert.equal(
    evaluateIn("aws-workload-compact", "us-gov-west-1").outputs.name,
    "telemetry-platform-prod-usgw1-role",
  );
  assert.equal(
    evaluateIn("aws-workload-compact", "xx-future-9").outputs.name,
    "telemetry-platform-prod-xx-future-9-role",
  );
  assert.equal(
    evaluateIn("aws-workload-default", "eu-west-1").outputs.name,
    "telemetry-platform-prod-eu-west-1-aws-iam-role",
  );
});

test("integration: aws-workload-default and aws-workload-compact replace _ in caller-supplied values", () => {
  const defaultResult = evaluateDefault("aws_iam_role", "data_ingestion");
  const compactResult = evaluateCompact("aws_iam_role", "data_ingestion");

  assert.equal(defaultResult.outputs.name, "telemetry-platform-data-ingestion-prod-aws-iam-role");
  assert.equal(compactResult.outputs.name, "telemetry-platform-data-ingestion-prod-role");
  for (const result of [defaultResult, compactResult]) {
    assert.equal(result.validation.valid, true);
    assert.equal(result.resource_identity.functional.service, "data_ingestion");
    assert.equal(result.resource_identity.functional.resource_type, "aws_iam_role");
    assert.equal(result.outputs.metadata.tags.Service, "data_ingestion");
  }
});

test("integration: AWS Resource Definitions still declare _ wherever AWS allows it", () => {
  const literals = (resourceType) =>
    getResourceDefinition(resourceType).rendering_constraints.character_constraints.literals;

  for (const resourceType of [
    "aws_api_gateway_stage",
    "aws_cloudwatch_log_group",
    "aws_cloudwatch_metric_alarm",
    "aws_cognito_user_group",
    "aws_cognito_user_pool",
    "aws_dynamodb_table",
    "aws_iam_group",
    "aws_iam_group_policy",
    "aws_iam_instance_profile",
    "aws_iam_policy",
    "aws_iam_role",
    "aws_iam_role_policy",
    "aws_iam_saml_provider",
    "aws_iam_server_certificate",
    "aws_iam_user",
    "aws_iam_user_policy",
    "aws_iam_virtual_mfa_device",
    "aws_kinesis_firehose_delivery_stream",
    "aws_kinesis_stream",
    "aws_kinesisanalyticsv2_application",
    "aws_kms_alias",
    "aws_lambda_function",
    "aws_lambda_layer_version",
    "aws_secretsmanager_secret",
    "aws_sns_topic",
    "aws_sqs_queue",
    "aws_ssm_parameter",
  ]) {
    assert.ok(literals(resourceType).includes("_"), resourceType);
  }
  assert.ok(!literals("aws_s3_bucket").includes("_"));
  assert.ok(!literals("aws_cognito_user_pool_domain").includes("_"));
});

// --- aws_acm_certificate -----------------------------------------------------------------

test("integration: aws-workload-default adds the Name tag for aws_acm_certificate, which accepts no name", () => {
  const result = evaluate({
    naming_request: {
      convention: "aws-workload-default",
      resource_type: "aws_acm_certificate",
      functional: { service: "ingestion" },
      governance: { owner: "platform-team" },
    },
    convention_pack: getConventionPack("aws-workload-default"),
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
      shared_deployment_context: { environment: "production" },
    },
    resource_definition: getResourceDefinition("aws_acm_certificate"),
  });

  assert.deepEqual(result.outputs.metadata.tags, {
    Name: "telemetry-platform-ingestion-prod-aws-acm-certificate",
    Project: "telemetry-platform",
    Environment: "production",
    Service: "ingestion",
    Owner: "platform-team",
  });
});

test("integration: aws-workload-compact names Lamassu's edge, control panel API, and PKI API certificates", () => {
  const certificates = [
    {
      functional: { component: "edge" },
      location: "us-east-1",
      tags: { Name: "lamassu-cloud-prod-use1-edge-acm", Component: "edge" },
    },
    {
      functional: { service: "control-panel", component: "api" },
      location: "eu-west-1",
      tags: {
        Name: "lamassu-cloud-control-panel-prod-euw1-api-acm",
        Service: "control-panel",
        Component: "api",
      },
    },
    {
      functional: { service: "pki", component: "api" },
      location: "eu-west-1",
      tags: { Name: "lamassu-cloud-pki-prod-euw1-api-acm", Service: "pki", Component: "api" },
    },
  ];

  for (const { functional, location, tags } of certificates) {
    const result = evaluate({
      naming_request: {
        convention: "aws-workload-compact",
        resource_type: "aws_acm_certificate",
        functional,
      },
      convention_pack: getConventionPack("aws-workload-compact"),
      evaluation_context: {
        shared_organizational_context: { organization: "lamassu", system: "lamassu-cloud" },
        shared_deployment_context: { environment: "prod", location },
      },
      resource_definition: getResourceDefinition("aws_acm_certificate"),
    });

    assert.equal(result.resource_identity.organizational.organization, "lamassu", tags.Name);
    assert.equal(result.validation.valid, true, tags.Name);
    assert.deepEqual(
      result.outputs.metadata.tags,
      { ...tags, Project: "lamassu-cloud", Environment: "prod" },
      tags.Name,
    );
  }
});

// --- aws_api_gateway_rest_api, aws_apigatewayv2_api --------------------------------------

const failureCodes = (result) => result.validation.failures.map((failure) => failure.code);

/** Evaluates a pack whose name is exactly `name`, to exercise one resource type's name constraints. */
function evaluateLiteralName(resourceType, name) {
  return evaluate({
    naming_request: {
      convention: "test-pack",
      resource_type: resourceType,
      functional: { service: name },
    },
    convention_pack: {
      id: "test-pack",
      naming_component_order: ["functional.service"],
      separator: "",
    },
    evaluation_context: {},
    resource_definition: getResourceDefinition(resourceType),
  });
}

const API_GATEWAY_TYPES = ["aws_api_gateway_rest_api", "aws_apigatewayv2_api"];

/** For limits above 256, where assertEnforcesMaxLength's service value would break the tag value limit. */
function assertEnforcesLiteralMaxLength(resourceType, limit) {
  assert.equal(getResourceDefinition(resourceType).rendering_constraints.max_length, limit);
  assert.equal(evaluateLiteralName(resourceType, "x".repeat(limit)).validation.valid, true);
  assert.deepEqual(failureCodes(evaluateLiteralName(resourceType, "x".repeat(limit + 1))), [
    "max-length",
  ]);
}

test("integration: API Gateway APIs declare no name constraints, so a long name stays valid", () => {
  for (const resourceType of API_GATEWAY_TYPES) {
    const result = evaluateDefault(resourceType, "x".repeat(200));

    assert.equal(getResourceDefinition(resourceType).rendering_constraints, undefined);
    assert.equal(result.validation.valid, true, resourceType);
  }
});

test("integration: API Gateway APIs validate tag characters and lengths", () => {
  for (const resourceType of API_GATEWAY_TYPES) {
    assert.equal(
      evaluateTagged(resourceType, { owner: "platform team" }).validation.valid,
      true,
      resourceType,
    );
    assert.deepEqual(
      failureCodes(evaluateTagged(resourceType, { owner: "team#1" })),
      ["tag-value-character"],
      resourceType,
    );
    assert.deepEqual(
      failureCodes(evaluateTagged(resourceType, { owner: "o".repeat(257) })),
      ["tag-value-length"],
      resourceType,
    );
  }
});

// --- aws_api_gateway_authorizer, aws_api_gateway_stage -------------------------------------

test("integration: aws_api_gateway_authorizer declares no name or tag constraints", () => {
  const definition = getResourceDefinition("aws_api_gateway_authorizer");

  assert.equal(definition.rendering_constraints, undefined);
  assert.equal(definition.tag_constraints, undefined);
  assert.equal(
    evaluateDefault("aws_api_gateway_authorizer", "x".repeat(200)).validation.valid,
    true,
  );
});

function evaluateStage(convention, instance) {
  return evaluate({
    naming_request: {
      convention,
      resource_type: "aws_api_gateway_stage",
      functional: { service: "ingestion", component: "public" },
      ...(instance === undefined ? {} : { deployment: { instance } }),
      governance: { owner: "platform-team" },
    },
    convention_pack: getConventionPack(convention),
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
      shared_deployment_context: {
        environment: "production",
        location: "eu-west-1",
        deployment_scope: "acme-data",
      },
    },
    resource_definition: getResourceDefinition("aws_api_gateway_stage"),
  });
}

const AWS_WORKLOAD_PACKS = ["aws-workload-default", "aws-workload-compact", "aws-workload-scoped"];

test("integration: the AWS workload packs name an aws_api_gateway_stage after the environment, with the optional instance", () => {
  for (const convention of AWS_WORKLOAD_PACKS) {
    const stage = evaluateStage(convention);
    const versioned = evaluateStage(convention, "v2");

    assert.equal(stage.outputs.name, "prod", convention);
    assert.equal(versioned.outputs.name, "prod-v2", convention);
    for (const result of [stage, versioned]) {
      assert.equal(result.validation.valid, true, convention);
      assert.equal(result.resource_identity.organizational.system, "telemetry-platform");
      assert.equal(result.resource_identity.deployment.environment, "production");
      assert.equal(result.resource_identity.deployment.location, "eu-west-1");
      assert.equal(result.resource_identity.functional.service, "ingestion");
      assert.deepEqual(result.outputs.metadata.tags, {
        Project: "telemetry-platform",
        Environment: "production",
        Service: "ingestion",
        Component: "public",
        Owner: "platform-team",
      });
    }
    assert.equal(versioned.resource_identity.deployment.instance, "v2");
  }
});

test("integration: aws_api_gateway_stage enforces its 128-character maximum and alphabet", () => {
  assert.equal(
    getResourceDefinition("aws_api_gateway_stage").rendering_constraints.max_length,
    128,
  );
  assert.equal(evaluateStage("aws-workload-default", "x".repeat(123)).outputs.name.length, 128);
  assert.equal(evaluateStage("aws-workload-default", "x".repeat(123)).validation.valid, true);
  assert.deepEqual(failureCodes(evaluateStage("aws-workload-default", "x".repeat(124))), [
    "max-length",
  ]);
  assert.equal(evaluateLiteralName("aws_api_gateway_stage", "v1_beta").validation.valid, true);
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_api_gateway_stage", "v1.beta")), [
    "character-constraint",
  ]);
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_api_gateway_stage", "$default")), [
    "character-constraint",
  ]);
});

// --- aws_cloudfront_distribution, aws_iam_openid_connect_provider, aws_kms_key -----------

test("integration: a resource type that accepts no name gets the generated name as the Name tag", () => {
  const expected = {
    aws_cloudfront_distribution: "telemetry-platform-ingestion-prod-cf",
    aws_iam_openid_connect_provider: "telemetry-platform-ingestion-prod-oidc",
    aws_kms_key: "telemetry-platform-ingestion-prod-kms",
  };

  for (const [resourceType, name] of Object.entries(expected)) {
    const result = evaluateCompact(resourceType);

    assert.equal(getResourceDefinition(resourceType).accepts_name, false, resourceType);
    assert.equal(result.outputs.metadata.tags.Name, name, resourceType);
    assert.equal(result.validation.valid, true, resourceType);
  }
});

// --- aws_cloudfront_origin_access_control ---------------------------------------------

test("integration: aws_cloudfront_origin_access_control enforces its 64-character maximum and declares no tag constraints", () => {
  assertEnforcesMaxLength("aws_cloudfront_origin_access_control", 64);
  assert.equal(
    getResourceDefinition("aws_cloudfront_origin_access_control").tag_constraints,
    undefined,
  );
  assert.equal(
    evaluateLiteralName("aws_cloudfront_origin_access_control", "x".repeat(64)).validation.valid,
    true,
  );
  assert.deepEqual(
    failureCodes(evaluateLiteralName("aws_cloudfront_origin_access_control", "x".repeat(65))),
    ["max-length"],
  );
});

test("integration: an aws_cloudfront_origin_access_control name with a Region is too long for aws-workload-default but not for aws-workload-compact", () => {
  const evaluateWithRegion = (convention) =>
    evaluate({
      naming_request: {
        convention,
        resource_type: "aws_cloudfront_origin_access_control",
        functional: { service: "ingestion" },
      },
      convention_pack: getConventionPack(convention),
      evaluation_context: {
        shared_organizational_context: { system: "telemetry-platform" },
        shared_deployment_context: { environment: "production", location: "eu-west-1" },
      },
      resource_definition: getResourceDefinition("aws_cloudfront_origin_access_control"),
    });
  const defaultResult = evaluateWithRegion("aws-workload-default");
  const compact = evaluateWithRegion("aws-workload-compact");

  assert.equal(
    defaultResult.outputs.name,
    "telemetry-platform-ingestion-prod-eu-west-1-aws-cloudfront-origin-access-control",
  );
  assert.deepEqual(failureCodes(defaultResult), ["max-length"]);
  assert.equal(compact.outputs.name, "telemetry-platform-ingestion-prod-euw1-oac");
  assert.equal(compact.validation.valid, true);
});

// --- aws_cloudwatch_log_group ------------------------------------------------------------

test("integration: aws_cloudwatch_log_group enforces its 512-character maximum", () => {
  assertEnforcesLiteralMaxLength("aws_cloudwatch_log_group", 512);
});

test("integration: aws_cloudwatch_log_group forbids the aws/ prefix but accepts /aws/lambda paths", () => {
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_cloudwatch_log_group", "aws/lambda/fn")), [
    "forbidden-prefix",
  ]);
  assert.equal(
    evaluateLiteralName("aws_cloudwatch_log_group", "/aws/lambda/fn").validation.valid,
    true,
  );
});

// --- aws_cloudwatch_metric_alarm ----------------------------------------------------------

test("integration: aws_cloudwatch_metric_alarm enforces its 255-character maximum and accepts spaces", () => {
  assertEnforcesLiteralMaxLength("aws_cloudwatch_metric_alarm", 255);
  assert.equal(
    evaluateLiteralName("aws_cloudwatch_metric_alarm", "Ingestion 5xx errors (prod)").validation
      .valid,
    true,
  );
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_cloudwatch_metric_alarm", "a\tb")), [
    "character-constraint",
  ]);
  assert.equal(
    evaluateTagged("aws_cloudwatch_metric_alarm", { owner: "platform team" }).validation.valid,
    true,
  );
});

// --- aws_cognito_identity_pool, aws_cognito_user_pool, aws_cognito_user_pool_client -------

const COGNITO_TYPES = [
  "aws_cognito_identity_pool",
  "aws_cognito_user_pool",
  "aws_cognito_user_pool_client",
];

test("integration: every Cognito resource type enforces its 128-character maximum", () => {
  for (const resourceType of COGNITO_TYPES) {
    assertEnforcesMaxLength(resourceType, 128);
  }
});

test("integration: every Cognito resource type rejects a character outside the published pattern", () => {
  for (const resourceType of COGNITO_TYPES) {
    assert.deepEqual(
      failureCodes(evaluateDefault(resourceType, "a/b")),
      ["character-constraint"],
      resourceType,
    );
  }
});

test("integration: Cognito pool tags are ASCII-only, and an app client declares no tag constraints", () => {
  for (const resourceType of ["aws_cognito_identity_pool", "aws_cognito_user_pool"]) {
    assert.deepEqual(
      failureCodes(evaluateTagged(resourceType, { owner: "caf\u00e9" })),
      ["tag-value-character"],
      resourceType,
    );
    assert.equal(
      evaluateTagged(resourceType, { owner: "platform team" }).validation.valid,
      true,
      resourceType,
    );
  }
  assert.equal(getResourceDefinition("aws_cognito_user_pool_client").tag_constraints, undefined);
});

// --- aws_cognito_user_group, aws_cognito_user_pool_domain ---------------------------------

test("integration: aws_cognito_user_group enforces its 128-character maximum, rejects whitespace, and declares no tag constraints", () => {
  assertEnforcesMaxLength("aws_cognito_user_group", 128);
  assert.equal(
    evaluateLiteralName("aws_cognito_user_group", "caf\u00e9-admins_v2").validation.valid,
    true,
  );
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_cognito_user_group", "platform admins")), [
    "character-constraint",
  ]);
  assert.equal(getResourceDefinition("aws_cognito_user_group").tag_constraints, undefined);
});

function evaluateDomain(convention, request = {}) {
  return evaluate({
    naming_request: {
      convention,
      resource_type: "aws_cognito_user_pool_domain",
      functional: { service: "ingestion" },
      ...request,
    },
    convention_pack: getConventionPack(convention),
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
      shared_deployment_context: {
        environment: "production",
        location: "eu-west-1",
        deployment_scope: "acme-data",
      },
    },
    resource_definition: getResourceDefinition("aws_cognito_user_pool_domain"),
  });
}

test("integration: the AWS workload packs name an aws_cognito_user_pool_domain prefix without the Region or resource type", () => {
  const expected = {
    "aws-workload-default": "telemetry-platform-ingestion-prod",
    "aws-workload-compact": "telemetry-platform-ingestion-prod",
    "aws-workload-scoped": "acme-data-telemetry-platform-ingestion-prod",
  };

  for (const [convention, name] of Object.entries(expected)) {
    const prefix = evaluateDomain(convention);
    const withInstance = evaluateDomain(convention, {
      functional: { service: "ingestion", component: "Admin_Portal" },
      deployment: { instance: "blue" },
    });

    assert.equal(prefix.outputs.name, name, convention);
    assert.equal(prefix.validation.valid, true, convention);
    assert.equal(
      withInstance.outputs.name,
      `${name.slice(0, -5)}-admin-portal-prod-blue`,
      convention,
    );
    assert.equal(withInstance.validation.valid, true, convention);
    assert.equal(prefix.resource_identity.deployment.location, "eu-west-1", convention);
    assert.equal(withInstance.resource_identity.functional.component, "Admin_Portal", convention);
  }
  assert.equal(getResourceDefinition("aws_cognito_user_pool_domain").tag_constraints, undefined);
});

test("integration: aws_cognito_user_pool_domain enforces the 63-character, lowercase, hyphen-delimited prefix rules", () => {
  assertEnforcesMaxLength("aws_cognito_user_pool_domain", 63);
  assert.equal(evaluateLiteralName("aws_cognito_user_pool_domain", "a").validation.valid, true);
  assert.deepEqual(
    failureCodes(evaluateLiteralName("aws_cognito_user_pool_domain", "auth-Portal")),
    ["character-constraint"],
  );
  assert.deepEqual(
    failureCodes(evaluateLiteralName("aws_cognito_user_pool_domain", "auth.example")),
    ["character-constraint"],
  );
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_cognito_user_pool_domain", "-auth")), [
    "starts-with",
  ]);
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_cognito_user_pool_domain", "auth-")), [
    "ends-with",
  ]);
});

// --- aws_dynamodb_table ------------------------------------------------------------------

test("integration: aws_dynamodb_table enforces its 255-character maximum", () => {
  assertEnforcesMaxLength("aws_dynamodb_table", 255);
});

test("integration: aws_dynamodb_table reports a name shorter than three characters", () => {
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_dynamodb_table", "ab")), ["min-length"]);
});

test("integration: aws_dynamodb_table tags reject @, which the shared AWS tag constraints accept", () => {
  const governance = { owner: "team@example.com" };

  assert.deepEqual(failureCodes(evaluateTagged("aws_dynamodb_table", governance)), [
    "tag-value-character",
  ]);
  assert.equal(evaluateTagged("aws_s3_bucket", governance).validation.valid, true);
});

// --- aws_iam_policy, aws_iam_role_policy, aws_iam_user_policy, aws_iam_group_policy ------

test("integration: IAM policies enforce their 128-character maximum and the IAM name alphabet", () => {
  for (const resourceType of [
    "aws_iam_policy",
    "aws_iam_role_policy",
    "aws_iam_user_policy",
    "aws_iam_group_policy",
  ]) {
    assertEnforcesMaxLength(resourceType, 128);
    assert.equal(evaluateDefault(resourceType, "a.b+c@d").validation.valid, true, resourceType);
    assert.deepEqual(
      failureCodes(evaluateDefault(resourceType, "a/b")),
      ["character-constraint"],
      resourceType,
    );
  }
  assert.equal(
    getResourceDefinition("aws_iam_policy").identity_constraints.uniqueness_scope,
    "account",
  );
  for (const [resourceType, scope] of [
    ["aws_iam_role_policy", "role"],
    ["aws_iam_user_policy", "user"],
    ["aws_iam_group_policy", "group"],
  ]) {
    const definition = getResourceDefinition(resourceType);
    assert.equal(definition.identity_constraints.uniqueness_scope, scope, resourceType);
    assert.equal(definition.tag_constraints, undefined, resourceType);
  }
});

// --- aws_iam_role ------------------------------------------------------------------------

test("integration: aws_iam_role enforces its 64-character maximum", () => {
  assertEnforcesMaxLength("aws_iam_role", 64);
});

test("integration: aws_iam_role accepts a period in its name", () => {
  assert.equal(evaluateDefault("aws_iam_role", "a.b").validation.valid, true);
});

// --- IAM users, groups, instance profiles, and identity resources ------------------------

test("integration: IAM users, groups, and instance profiles enforce their maximum lengths", () => {
  assertEnforcesMaxLength("aws_iam_user", 64);
  assertEnforcesMaxLength("aws_iam_group", 128);
  assertEnforcesMaxLength("aws_iam_instance_profile", 128);
  assertEnforcesMaxLength("aws_iam_server_certificate", 128);
  assertEnforcesMaxLength("aws_iam_saml_provider", 128);
  for (const resourceType of ["aws_iam_user", "aws_iam_group", "aws_iam_instance_profile"]) {
    const { identity_constraints } = getResourceDefinition(resourceType);
    assert.equal(identity_constraints.uniqueness_scope, "account", resourceType);
    assert.equal(identity_constraints.global, true, resourceType);
    assert.equal(evaluateDefault(resourceType, "a.b+c@d").validation.valid, true, resourceType);
  }
  assert.equal(getResourceDefinition("aws_iam_group").tag_constraints, undefined);
});

test("integration: aws_iam_saml_provider follows its published pattern, which is narrower than IAM's", () => {
  assert.equal(evaluateDefault("aws_iam_saml_provider", "a.b_c").validation.valid, true);
  assert.deepEqual(failureCodes(evaluateDefault("aws_iam_saml_provider", "a+b")), [
    "character-constraint",
  ]);
  assert.deepEqual(failureCodes(evaluateDefault("aws_iam_saml_provider", "a@b")), [
    "character-constraint",
  ]);
});

test("integration: aws_iam_virtual_mfa_device publishes no maximum length", () => {
  const { rendering_constraints } = getResourceDefinition("aws_iam_virtual_mfa_device");

  assert.equal(rendering_constraints.max_length, undefined);
  assert.equal(rendering_constraints.min_length, 1);
  assert.equal(
    evaluateDefault("aws_iam_virtual_mfa_device", "x".repeat(200)).validation.valid,
    true,
  );
});

test("integration: IAM, SQS, DynamoDB, and API Gateway reserve the aws: prefix for tag values", () => {
  const governance = { managed_by: "aws:cloudformation" };

  for (const resourceType of [
    "aws_iam_role",
    "aws_iam_openid_connect_provider",
    "aws_iam_policy",
    "aws_iam_user",
    "aws_iam_instance_profile",
    "aws_iam_saml_provider",
    "aws_iam_server_certificate",
    "aws_iam_virtual_mfa_device",
    "aws_sqs_queue",
    "aws_dynamodb_table",
    ...API_GATEWAY_TYPES,
    "aws_api_gateway_stage",
  ]) {
    assert.deepEqual(
      failureCodes(evaluateTagged(resourceType, governance)),
      ["tag-value-forbidden-prefix"],
      resourceType,
    );
  }
  assert.equal(evaluateTagged("aws_s3_bucket", governance).validation.valid, true);
});

// --- aws_kms_alias -----------------------------------------------------------------------

test("integration: aws_kms_alias enforces its 256-character maximum", () => {
  assertEnforcesMaxLength("aws_kms_alias", 256);
});

test("integration: aws_kms_alias forbids the alias/aws/ prefix and declares no tag constraints", () => {
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_kms_alias", "alias/aws/key")), [
    "forbidden-prefix",
  ]);
  assert.equal(evaluateLiteralName("aws_kms_alias", "alias/app/key").validation.valid, true);
  assert.equal(getResourceDefinition("aws_kms_alias").tag_constraints, undefined);
});

test("integration: the AWS workload packs start an aws_kms_alias name with alias/ and omit the resource type", () => {
  const evaluateAlias = (convention) =>
    evaluate({
      naming_request: {
        convention,
        resource_type: "aws_kms_alias",
        functional: { service: "ingestion", component: "signing_key" },
      },
      convention_pack: getConventionPack(convention),
      evaluation_context: {
        shared_organizational_context: { system: "telemetry-platform" },
        shared_deployment_context: { environment: "production", location: "eu-west-1" },
      },
      resource_definition: getResourceDefinition("aws_kms_alias"),
    });
  const defaultResult = evaluateAlias("aws-workload-default");
  const compact = evaluateAlias("aws-workload-compact");

  assert.equal(
    defaultResult.outputs.name,
    "alias/telemetry-platform-ingestion-prod-eu-west-1-signing-key",
  );
  assert.equal(compact.outputs.name, "alias/telemetry-platform-ingestion-prod-euw1-signing-key");
  assert.equal(defaultResult.validation.valid, true);
  assert.equal(compact.validation.valid, true);
  assert.equal(
    evaluateScoped("acme-data", "aws_kms_alias").outputs.name,
    "acme-data-telemetry-platform-ingestion-prod-euw1-alias",
  );
});

// --- aws_lambda_function -----------------------------------------------------------------

test("integration: aws_lambda_function enforces its 64-character maximum", () => {
  assertEnforcesMaxLength("aws_lambda_function", 64);
});

test("integration: aws_lambda_function rejects a period in its name", () => {
  const result = evaluateDefault("aws_lambda_function", "a.b");

  assert.ok(result.validation.failures.some((failure) => failure.code === "character-constraint"));
});

// --- aws_lb ------------------------------------------------------------------------------

test("integration: aws_lb enforces its 32-character maximum", () => {
  assertEnforcesMaxLength("aws_lb", 32);
});

test("integration: aws_lb reports a 36-character compact name as too long, and a 31-character one as valid", () => {
  const tooLong = evaluateCompact("aws_lb");
  const withoutService = evaluate({
    naming_request: { convention: "aws-workload-compact", resource_type: "aws_lb" },
    convention_pack: getConventionPack("aws-workload-compact"),
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
      shared_deployment_context: { environment: "production", location: "eu-west-1" },
    },
    resource_definition: getResourceDefinition("aws_lb"),
  });

  assert.equal(tooLong.outputs.name, "telemetry-platform-ingestion-prod-lb");
  assert.deepEqual(failureCodes(tooLong), ["max-length"]);
  assert.equal(withoutService.outputs.name, "telemetry-platform-prod-euw1-lb");
  assert.equal(withoutService.validation.valid, true);
});

test("integration: aws_lb rejects other symbols, a leading or trailing hyphen, and the internal- prefix", () => {
  const codes = (name) => failureCodes(evaluateLiteralName("aws_lb", name));

  assert.deepEqual(codes("api_public"), ["character-constraint"]);
  assert.deepEqual(codes("-api"), ["starts-with"]);
  assert.deepEqual(codes("api-"), ["ends-with"]);
  assert.deepEqual(codes("internal-api"), ["forbidden-prefix"]);
  assert.equal(evaluateLiteralName("aws_lb", "api-internal").validation.valid, true);
});

test("integration: aws_lb reserves the aws: prefix for tag values", () => {
  const result = evaluateTagged("aws_lb", { managed_by: "aws:cloudformation" });

  assert.ok(failureCodes(result).includes("tag-value-forbidden-prefix"));
});

// --- aws_s3_bucket -----------------------------------------------------------------------

test("integration: aws_s3_bucket rejects every prefix and suffix AWS reserves", () => {
  const codes = (name) => failureCodes(evaluateLiteralName("aws_s3_bucket", name));

  for (const name of ["xn--data", "sthree-data", "amzn-s3-demo-data"]) {
    assert.deepEqual(codes(name), ["forbidden-prefix"], name);
  }
  for (const name of ["data-s3alias", "data--ol-s3", "data.mrap", "data--x-s3", "data--table-s3"]) {
    assert.deepEqual(codes(name), ["forbidden-suffix"], name);
  }
  assert.equal(evaluateLiteralName("aws_s3_bucket", "data-table-s3").validation.valid, true);
});

test("integration: aws-workload-default reproduces the artifact's worked tag example", () => {
  const result = evaluate({
    naming_request: {
      convention: "aws-workload-default",
      resource_type: "aws_sqs_queue",
      functional: { service: "ingestion" },
      governance: { owner: "platform-team" },
    },
    convention_pack: getConventionPack("aws-workload-default"),
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
      shared_deployment_context: { environment: "production" },
    },
    resource_definition: getResourceDefinition("aws_sqs_queue"),
  });

  assert.equal(result.outputs.name, "telemetry-platform-ingestion-prod-aws-sqs-queue");
  assert.equal(result.validation.valid, true);
  assert.deepEqual(result.outputs.metadata, {
    tags: {
      Project: "telemetry-platform",
      Environment: "production",
      Service: "ingestion",
      Owner: "platform-team",
    },
  });
});

test("integration: both AWS workload packs name an aws_s3_bucket in the account regional namespace", () => {
  const compact = evaluateCompact("aws_s3_bucket");
  const defaultResult = evaluateDefault("aws_s3_bucket");

  assert.equal(compact.outputs.name, FIXTURE_BUCKET_NAME);
  assert.equal(compact.validation.valid, true);
  assert.equal(defaultResult.outputs.name, FIXTURE_BUCKET_NAME);
  assert.equal(defaultResult.validation.valid, true);
  assert.equal(JSON.stringify(compact.resource_identity).includes(ACCOUNT_ID), false);
  assert.equal(JSON.stringify(compact.outputs.metadata).includes(ACCOUNT_ID), false);
});

function evaluateScoped(
  deploymentScope,
  resourceType = "aws_s3_bucket",
  convention = "aws-workload-scoped",
) {
  return evaluate({
    naming_request: {
      convention,
      resource_type: resourceType,
      functional: { service: "ingestion" },
    },
    convention_pack: getConventionPack(convention),
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
      shared_deployment_context: {
        environment: "production",
        location: "eu-west-1",
        ...(deploymentScope === undefined ? {} : { deployment_scope: deploymentScope }),
      },
    },
    resource_definition: getResourceDefinition(resourceType),
  });
}

test("integration: aws-workload-scoped puts the AWS account alias first in an aws_s3_bucket name", () => {
  const data = evaluateScoped("acme-data");
  const analytics = evaluateScoped("acme-analytics");

  assert.equal(data.outputs.name, "acme-data-telemetry-platform-ingestion-prod-euw1-s3");
  assert.equal(data.validation.valid, true);
  assert.equal(data.resource_identity.deployment.deployment_scope, "acme-data");
  assert.equal(analytics.outputs.name, "acme-analytics-telemetry-platform-ingestion-prod-euw1-s3");
  assert.deepEqual(data.outputs.metadata, analytics.outputs.metadata);
});

test("integration: aws-workload-scoped is invalid without a deployment_scope", () => {
  const result = evaluateScoped(undefined);

  assert.equal(result.validation.valid, false);
  assert.ok(
    result.validation.failures.some((failure) =>
      failure.message.includes("deployment.deployment_scope"),
    ),
    JSON.stringify(result.validation.failures),
  );
});

test("integration: aws-workload-scoped names an aws_ecr_repository without the account alias, which it still requires", () => {
  const result = evaluateScoped("acme-data", "aws_ecr_repository");

  assert.equal(result.outputs.name, "telemetry-platform/ingestion");
  assert.equal(result.validation.valid, true);
  assert.equal(evaluateScoped(undefined, "aws_ecr_repository").validation.valid, false);
});

test("integration: aws-workload-scoped reports an aws_s3_bucket name that a long alias pushes past 63 characters", () => {
  const result = evaluateScoped("acme-data-platform-production-account");

  assert.ok(result.outputs.name.length > 63);
  assert.deepEqual(
    result.validation.failures.map((failure) => failure.code),
    ["max-length"],
  );
});

test("integration: aws-workload-scoped keeps the alias in every other name, including flat aws_ssm_parameter and aws_secretsmanager_secret names", () => {
  assert.equal(
    evaluateScoped("acme-data", "aws_iam_role").outputs.name,
    "acme-data-telemetry-platform-ingestion-prod-euw1-role",
  );
  assert.equal(
    evaluateScoped("acme-data", "aws_ssm_parameter").outputs.name,
    "acme-data-telemetry-platform-ingestion-prod-euw1-param",
  );
  assert.equal(
    evaluateScoped("acme-data", "aws_secretsmanager_secret").outputs.name,
    "acme-data-telemetry-platform-ingestion-prod-euw1-secret",
  );
});

function evaluateBucket(
  convention,
  { accountId = ACCOUNT_ID, location = "eu-west-1", service = "ingestion" } = {},
) {
  return evaluate({
    naming_request: {
      convention,
      resource_type: "aws_s3_bucket",
      functional: { service },
    },
    convention_pack: getConventionPack(convention),
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
      shared_deployment_context: {
        environment: "production",
        deployment_scope: "acme-data",
        ...(location === null ? {} : { location }),
      },
      ...(accountId === null ? {} : { runtime_context: { provider_scope_id: accountId } }),
    },
    resource_definition: getResourceDefinition("aws_s3_bucket"),
  });
}

const BASE_AWS_PACKS = ["aws-workload-default", "aws-workload-compact"];

test("integration: the AWS workload packs end an aws_s3_bucket name with the account ID, the full Region code, and -an", () => {
  for (const convention of BASE_AWS_PACKS) {
    assert.equal(evaluateBucket(convention).outputs.name, FIXTURE_BUCKET_NAME, convention);
    assert.equal(
      evaluateBucket(convention, { accountId: "210987654321", location: "us-gov-west-1" }).outputs
        .name,
      "telemetry-platform-ingestion-prod-210987654321-us-gov-west-1-an",
      convention,
    );
  }
  assert.deepEqual(
    evaluateBucket("aws-workload-compact").outputs.metadata,
    evaluateScoped("acme-data").outputs.metadata,
  );
});

test("integration: the AWS workload packs report an aws_s3_bucket name longer than 63 characters", () => {
  for (const convention of BASE_AWS_PACKS) {
    const result = evaluateBucket(convention, { service: "ingestion-pipeline" });

    assert.equal(result.outputs.name.length, 68, convention);
    assert.deepEqual(
      result.validation.failures.map((failure) => failure.code),
      ["max-length"],
      convention,
    );
  }
});

test("integration: the AWS workload packs require the account ID and a Region for an aws_s3_bucket only", () => {
  const unresolved = (result) =>
    result.validation.failures.map((failure) => failure.message.match(/"([^"]+)"/)[1]);

  for (const convention of BASE_AWS_PACKS) {
    const noAccount = evaluateBucket(convention, { accountId: null });
    const noRegion = evaluateBucket(convention, { location: null });

    assert.equal(noAccount.outputs.name, undefined, convention);
    assert.deepEqual(unresolved(noAccount), ["runtime.provider_scope_id"], convention);
    assert.equal(noRegion.outputs.name, undefined, convention);
    assert.deepEqual(unresolved(noRegion), ["deployment.location"], convention);
    assert.equal(evaluateScoped(undefined, "aws_iam_role", convention).validation.valid, true);
  }
  assert.equal(
    evaluateScoped("acme-data", "aws_iam_role", "aws-workload-compact").outputs.name,
    "telemetry-platform-ingestion-prod-euw1-role",
  );
});

test("integration: AWS tag constraints accept non-ASCII values and report invalid characters and lengths", () => {
  assert.equal(
    evaluateTagged("aws_s3_bucket", { owner: "caf\u00e9 \u00f1u" }).validation.valid,
    true,
  );

  const invalid = evaluateTagged("aws_s3_bucket", {
    owner: "team#1",
    cost_center: "c".repeat(257),
  });
  assert.deepEqual(
    invalid.validation.failures.map((failure) => failure.code),
    ["tag-value-character", "tag-value-length"],
  );
});

// --- aws_secretsmanager_secret -----------------------------------------------------------

test("integration: aws_secretsmanager_secret enforces its 512-character maximum", () => {
  assertEnforcesLiteralMaxLength("aws_secretsmanager_secret", 512);
});

test("integration: aws_secretsmanager_secret accepts a path-like name and rejects other symbols", () => {
  assert.equal(
    evaluateLiteralName("aws_secretsmanager_secret", "app/prod/signing-key").validation.valid,
    true,
  );
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_secretsmanager_secret", "app#key")), [
    "character-constraint",
  ]);
});

test("integration: the AWS workload packs name an aws_secretsmanager_secret as a path that does not end in a hyphen and six characters", () => {
  const evaluateSecret = (convention, instance) =>
    evaluate({
      naming_request: {
        convention,
        resource_type: "aws_secretsmanager_secret",
        functional: { service: "ingestion", component: "worker" },
        ...(instance === undefined ? {} : { deployment: { instance } }),
      },
      convention_pack: getConventionPack(convention),
      evaluation_context: {
        shared_organizational_context: { system: "telemetry-platform" },
        shared_deployment_context: { environment: "production", location: "eu-west-1" },
      },
      resource_definition: getResourceDefinition("aws_secretsmanager_secret"),
    });

  for (const convention of BASE_AWS_PACKS) {
    const result = evaluateSecret(convention);

    assert.equal(result.outputs.name, "telemetry-platform/prod/ingestion/worker", convention);
    assert.equal(result.validation.valid, true, convention);
    assert.doesNotMatch(result.outputs.name, /-.{6}$/, convention);
    assert.equal(result.outputs.metadata.tags.Environment, "production", convention);
    assert.equal(
      evaluateSecret(convention, "db_credentials").outputs.name,
      "telemetry-platform/prod/ingestion/worker/db_credentials",
      convention,
    );
  }
});

// --- aws_sqs_queue -----------------------------------------------------------------------

test("integration: aws_sqs_queue enforces its 80-character maximum", () => {
  assertEnforcesMaxLength("aws_sqs_queue", 80);
});

test("integration: aws_sqs_queue rejects a period, so a FIFO queue name is out of scope", () => {
  assert.deepEqual(failureCodes(evaluateDefault("aws_sqs_queue", "a.b")), ["character-constraint"]);
});

test("integration: a dead-letter queue is an aws_sqs_queue with its own functional component", () => {
  const evaluateQueue = (convention, component) =>
    evaluate({
      naming_request: {
        convention,
        resource_type: "aws_sqs_queue",
        functional: { service: "ingestion", ...(component === undefined ? {} : { component }) },
      },
      convention_pack: getConventionPack(convention),
      evaluation_context: fixtureContext("aws_sqs_queue"),
      resource_definition: getResourceDefinition("aws_sqs_queue"),
    });

  const expected = {
    "aws-workload-default": [
      "telemetry-platform-ingestion-prod-aws-sqs-queue",
      "telemetry-platform-ingestion-prod-dlq-aws-sqs-queue",
    ],
    "aws-workload-compact": [
      "telemetry-platform-ingestion-prod-sqs",
      "telemetry-platform-ingestion-prod-dlq-sqs",
    ],
  };
  for (const [convention, [sourceName, dlqName]] of Object.entries(expected)) {
    const source = evaluateQueue(convention);
    const dlq = evaluateQueue(convention, "dlq");

    assert.equal(source.outputs.name, sourceName, convention);
    assert.equal(dlq.outputs.name, dlqName, convention);
    assert.equal(dlq.validation.valid, true, convention);
    assert.equal(dlq.resource_identity.functional.resource_type, "aws_sqs_queue", convention);
    assert.equal(dlq.outputs.metadata.tags.Component, "dlq", convention);
    assert.equal(dlq.outputs.metadata.tags.Service, source.outputs.metadata.tags.Service);
  }
});

// --- FIFO queues and topics --------------------------------------------------------------

test("integration: the AWS workload packs end a FIFO queue or topic name with .fifo", () => {
  const expected = {
    aws_sqs_queue_fifo: {
      default: "telemetry-platform-ingestion-prod-aws-sqs-queue.fifo",
      compact: "telemetry-platform-ingestion-prod-sqs.fifo",
      standard: "aws_sqs_queue",
    },
    aws_sns_topic_fifo: {
      default: "telemetry-platform-ingestion-prod-aws-sns-topic.fifo",
      compact: "telemetry-platform-ingestion-prod-sns.fifo",
      standard: "aws_sns_topic",
    },
  };
  for (const [resourceType, names] of Object.entries(expected)) {
    const defaultResult = evaluateDefault(resourceType);
    const compact = evaluateCompact(resourceType);

    assert.equal(defaultResult.outputs.name, names.default, resourceType);
    assert.equal(compact.outputs.name, names.compact, resourceType);
    assert.equal(defaultResult.validation.valid, true, resourceType);
    assert.equal(compact.validation.valid, true, resourceType);
    // The FIFO name is its standard counterpart's name plus the suffix.
    assert.equal(
      defaultResult.outputs.name,
      `${evaluateDefault(names.standard).outputs.name}.fifo`,
    );
    assert.equal(compact.outputs.name, `${evaluateCompact(names.standard).outputs.name}.fifo`);
    assert.equal(defaultResult.resource_identity.functional.resource_type, resourceType);
  }
});

test("integration: a FIFO queue or topic name counts its .fifo suffix toward the maximum length", () => {
  assertEnforcesMaxLength("aws_sqs_queue_fifo", 80);
  assertEnforcesMaxLength("aws_sns_topic_fifo", 256);
});

test("integration: the FIFO definitions accept a period but do not require the suffix", () => {
  for (const resourceType of ["aws_sqs_queue_fifo", "aws_sns_topic_fifo"]) {
    assert.equal(evaluateLiteralName(resourceType, "orders.fifo").validation.valid, true);
    // Gap: no constraint represents a required suffix (see the definition's source comment).
    assert.equal(evaluateLiteralName(resourceType, "orders").validation.valid, true);
    assert.deepEqual(failureCodes(evaluateLiteralName(resourceType, "orders/fifo")), [
      "character-constraint",
    ]);
  }
});

test("integration: aws-workload-scoped names a FIFO queue without the .fifo suffix", () => {
  const result = evaluateScoped("acme-data", "aws_sqs_queue_fifo");
  assert.equal(result.outputs.name, "acme-data-telemetry-platform-ingestion-prod-euw1-sqs");
});

// --- Amazon SNS platform application -----------------------------------------------------

test("integration: aws_sns_platform_application accepts periods, enforces 256 characters, and declares no tag constraints", () => {
  assertEnforcesMaxLength("aws_sns_platform_application", 256);
  assert.equal(
    evaluateLiteralName("aws_sns_platform_application", "com.example.app-1_2").validation.valid,
    true,
  );
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_sns_platform_application", "app/1")), [
    "character-constraint",
  ]);
  assert.equal(getResourceDefinition("aws_sns_platform_application").tag_constraints, undefined);
});

// --- Amazon ECS and Amazon EKS -----------------------------------------------------------

test("integration: the named ECS resource types share one 255-character alphabet", () => {
  for (const resourceType of [
    "aws_ecs_capacity_provider",
    "aws_ecs_cluster",
    "aws_ecs_express_gateway_service",
    "aws_ecs_service",
    "aws_ecs_task_definition",
  ]) {
    assertEnforcesMaxLength(resourceType, 255);
    assert.equal(evaluateLiteralName(resourceType, "Orders_api-v2").validation.valid, true);
    assert.deepEqual(
      failureCodes(evaluateLiteralName(resourceType, "orders.api")),
      ["character-constraint"],
      resourceType,
    );
  }
});

test("integration: aws_ecs_capacity_provider rejects the aws, ecs, and fargate prefixes", () => {
  for (const name of ["aws-cp", "ecs-cp", "fargate-cp", "ecs1"]) {
    assert.deepEqual(failureCodes(evaluateLiteralName("aws_ecs_capacity_provider", name)), [
      "forbidden-prefix",
    ]);
  }
  assert.equal(evaluateLiteralName("aws_ecs_capacity_provider", "cp-ecs").validation.valid, true);
  // A system named like a forbidden prefix is reported, not silently renamed.
  const result = evaluate({
    naming_request: {
      convention: "aws-workload-compact",
      resource_type: "aws_ecs_capacity_provider",
      functional: { service: "ingestion" },
    },
    convention_pack: getConventionPack("aws-workload-compact"),
    evaluation_context: {
      shared_organizational_context: { system: "ecs-platform" },
      shared_deployment_context: { environment: "production" },
    },
    resource_definition: getResourceDefinition("aws_ecs_capacity_provider"),
  });
  assert.equal(result.outputs.name, "ecs-platform-ingestion-prod-ecscp");
  assert.deepEqual(failureCodes(result), ["forbidden-prefix"]);
});

test("integration: aws_eks_cluster and aws_eks_node_group enforce their lengths and first character", () => {
  assertEnforcesMaxLength("aws_eks_cluster", 100);
  assertEnforcesMaxLength("aws_eks_node_group", 63);
  for (const resourceType of ["aws_eks_cluster", "aws_eks_node_group"]) {
    assert.equal(evaluateLiteralName(resourceType, "9Prod_cluster-1").validation.valid, true);
    assert.deepEqual(
      failureCodes(evaluateLiteralName(resourceType, "-prod")),
      ["starts-with"],
      resourceType,
    );
    assert.deepEqual(
      failureCodes(evaluateLiteralName(resourceType, "prod.1")),
      ["character-constraint"],
      resourceType,
    );
  }
  assert.ok(failureCodes(evaluateLiteralName("aws_eks_cluster", "")).includes("min-length"));
});

test("integration: aws_eks_capability validates its alphabet and publishes no maximum length", () => {
  const { rendering_constraints } = getResourceDefinition("aws_eks_capability");
  assert.equal(rendering_constraints.max_length, undefined);
  assert.equal(evaluateDefault("aws_eks_capability", "x".repeat(200)).validation.valid, true);
  assert.deepEqual(failureCodes(evaluateLiteralName("aws_eks_capability", "argo.cd")), [
    "character-constraint",
  ]);
});

test("integration: the EKS Fargate profile and identity provider config names have no documented limit", () => {
  for (const resourceType of ["aws_eks_fargate_profile", "aws_eks_identity_provider_config"]) {
    assert.equal(getResourceDefinition(resourceType).rendering_constraints, undefined);
    assert.equal(
      getResourceDefinition(resourceType).identity_constraints.uniqueness_scope,
      "cluster",
    );
    assert.equal(evaluateDefault(resourceType, "x".repeat(200)).validation.valid, true);
  }
});

test("integration: the workload packs label ECS task sets and EKS add-ons, Pod Identity associations, and access entries with the Name tag", () => {
  for (const resourceType of [
    "aws_ecs_task_set",
    "aws_eks_access_entry",
    "aws_eks_addon",
    "aws_eks_pod_identity_association",
  ]) {
    assert.equal(getResourceDefinition(resourceType).accepts_name, false, resourceType);
    const result = evaluateTagged(resourceType, { owner: "ops" });
    assert.equal(result.validation.valid, true, resourceType);
    assert.equal(result.outputs.metadata.tags.Name, result.outputs.name, resourceType);
  }
  assert.equal(
    evaluateTagged("aws_ecs_cluster", { owner: "ops" }).outputs.metadata.tags.Name,
    undefined,
  );
});

test("integration: ECS and EKS reserve the aws: prefix for tag keys and values", () => {
  for (const resourceType of [
    "aws_ecs_cluster",
    "aws_ecs_task_set",
    "aws_eks_cluster",
    "aws_eks_addon",
  ]) {
    assert.deepEqual(
      failureCodes(evaluateTagged(resourceType, { managed_by: "aws:cloudformation" })),
      ["tag-value-forbidden-prefix"],
      resourceType,
    );
    assert.deepEqual(
      getResourceDefinition(resourceType).tag_constraints.key.forbidden_prefixes,
      ["aws:"],
      resourceType,
    );
  }
});

// --- Event-driven workload slice ---------------------------------------------------------

test("integration: the event-driven resource types enforce their published maximum lengths", () => {
  assertEnforcesMaxLength("aws_lambda_layer_version", 140);
  assertEnforcesMaxLength("aws_kinesis_stream", 128);
  assertEnforcesMaxLength("aws_kinesis_firehose_delivery_stream", 64);
  assertEnforcesMaxLength("aws_kinesisanalyticsv2_application", 128);
  assertEnforcesMaxLength("aws_sns_topic", 256);
});

test("integration: aws_sns_topic rejects a period, so a FIFO topic name is out of scope", () => {
  assert.deepEqual(failureCodes(evaluateDefault("aws_sns_topic", "a.b")), ["character-constraint"]);
});

test("integration: the Kinesis stream, Firehose stream, and Flink application accept a period", () => {
  for (const resourceType of [
    "aws_kinesis_stream",
    "aws_kinesis_firehose_delivery_stream",
    "aws_kinesisanalyticsv2_application",
  ]) {
    assert.equal(evaluateCompact(resourceType, "a.b").validation.valid, true, resourceType);
  }
});

test("integration: aws_kinesis_firehose_delivery_stream's 64-character limit fits the compact pack only", () => {
  const compact = evaluateCompact("aws_kinesis_firehose_delivery_stream");
  const byDefault = evaluateDefault("aws_kinesis_firehose_delivery_stream");

  assert.equal(compact.outputs.name.length, 42);
  assert.equal(compact.validation.valid, true);
  assert.equal(byDefault.outputs.name.length, 70);
  assert.deepEqual(failureCodes(byDefault), ["max-length"]);
});

test("integration: Kinesis and Firehose tag values follow their own published character sets", () => {
  const owner = "Platform Team (Europe)";
  assert.deepEqual(failureCodes(evaluateTagged("aws_kinesis_stream", { owner })), [
    "tag-value-character",
  ]);
  assert.equal(
    evaluateTagged("aws_kinesis_stream", { owner: "platform@example.com" }).validation.valid,
    true,
  );
  assert.deepEqual(failureCodes(evaluateTagged("aws_kinesis_stream", { owner: "a:b" })), [
    "tag-value-character",
  ]);
  assert.equal(
    evaluateTagged("aws_kinesis_firehose_delivery_stream", { owner: "100%:a" }).validation.valid,
    true,
  );
  assert.deepEqual(failureCodes(evaluateTagged("aws_sns_topic", { owner: "100%" })), [
    "tag-value-character",
  ]);
});

// --- aws_ssm_parameter -------------------------------------------------------------------

function evaluateSsmParameter(system, component) {
  return evaluate({
    naming_request: {
      convention: "aws-workload-default",
      resource_type: "aws_ssm_parameter",
      functional: { component },
    },
    convention_pack: getConventionPack("aws-workload-default"),
    evaluation_context: {
      shared_organizational_context: { system },
      shared_deployment_context: { environment: "dev" },
    },
    resource_definition: getResourceDefinition("aws_ssm_parameter"),
  });
}

/** The deprecated path pack, and the packs whose aws_ssm_parameter override replaces it. */
const SSM_PATH_CONVENTIONS = [
  "aws-ssm-parameter-path",
  "aws-workload-default",
  "aws-workload-compact",
];

function evaluateSsmParameterPath(system, instance, convention = "aws-ssm-parameter-path") {
  return evaluate({
    naming_request: {
      convention,
      resource_type: "aws_ssm_parameter",
      functional: { component: "dns-validation" },
      deployment: { instance },
    },
    convention_pack: getConventionPack(convention),
    evaluation_context: {
      shared_organizational_context: { system },
      shared_deployment_context: { environment: "development" },
    },
    resource_definition: getResourceDefinition("aws_ssm_parameter"),
  });
}

test("integration: aws-workload-default renders an aws_ssm_parameter name as a path", () => {
  const result = evaluateSsmParameter("lamassu", "dns-validation");

  assert.equal(result.outputs.name, "/lamassu/dev/dns-validation");
  assert.equal(result.validation.valid, true);
});

test("integration: an aws_ssm_parameter name with a reserved aws/ssm prefix is invalid in any letter case", () => {
  for (const system of ["aws-tools", "AWS-Tools", "ssm-store", "SsM-store"]) {
    const result = evaluateSsmParameter(system, "dns-validation");

    assert.equal(result.validation.valid, false, system);
    assert.ok(
      result.validation.failures.some((failure) => failure.code === "forbidden-prefix"),
      `${system}: expected a forbidden-prefix failure`,
    );
  }
});

test("integration: aws_ssm_parameter rejects characters outside a-zA-Z0-9_.-/", () => {
  const result = evaluateSsmParameter("lamassu", "dns validation");

  assert.equal(result.validation.valid, false);
  assert.ok(result.validation.failures.some((failure) => failure.code === "character-constraint"));
});

test("integration: aws_ssm_parameter forbids every letter-case spelling of aws and ssm, with and without a leading slash", () => {
  const prefixes =
    getResourceDefinition("aws_ssm_parameter").rendering_constraints.forbidden_prefixes;

  assert.equal(prefixes.length, 32);
  for (const prefix of ["aws", "AWS", "aWs", "ssm", "SSM", "/aws", "/AwS", "/ssm", "/SSM"]) {
    assert.ok(prefixes.includes(prefix), prefix);
  }
});

test("integration: aws-ssm-parameter-path and the AWS workload packs reproduce the consumer's hierarchical parameter name", () => {
  for (const convention of SSM_PATH_CONVENTIONS) {
    const result = evaluateSsmParameterPath("lamassu", "example-com", convention);

    assert.equal(result.outputs.name, "/lamassu/dev/dns-validation/example-com", convention);
    assert.equal(result.validation.valid, true, convention);
    assert.deepEqual(
      result.outputs.metadata.tags,
      { Project: "lamassu", Environment: "development", Component: "dns-validation" },
      convention,
    );
  }
});

test("integration: aws-ssm-parameter-path and the AWS workload packs report a reserved /aws path prefix", () => {
  for (const convention of SSM_PATH_CONVENTIONS) {
    const result = evaluateSsmParameterPath("aws-tools", "example-com", convention);

    assert.equal(result.outputs.name, "/aws-tools/dev/dns-validation/example-com", convention);
    assert.ok(
      result.validation.failures.some((failure) => failure.code === "forbidden-prefix"),
      convention,
    );
  }
});

test("integration: aws-ssm-parameter-path and the AWS workload packs keep _ in caller-supplied path values", () => {
  for (const convention of SSM_PATH_CONVENTIONS) {
    const result = evaluateSsmParameterPath("lamassu", "example_com", convention);

    assert.equal(result.outputs.name, "/lamassu/dev/dns-validation/example_com", convention);
    assert.equal(result.validation.valid, true, convention);
  }
});

test("integration: aws_ssm_parameter reports a path deeper than fifteen levels", () => {
  const deep = evaluateSsmParameterPath("lamassu", "l4/l5/l6/l7/l8/l9/l10/l11/l12/l13/l14/l15/l16");
  const atLimit = evaluateSsmParameterPath("lamassu", "l4/l5/l6/l7/l8/l9/l10/l11/l12/l13/l14/l15");

  assert.ok(deep.validation.failures.some((failure) => failure.code === "max-segments"));
  assert.equal(atLimit.validation.valid, true);
});

test("integration: aws_ssm_parameter reports a name longer than its derived 955-character maximum", () => {
  const atLimit = evaluateSsmParameterPath(
    "lamassu",
    "x".repeat(955 - "/lamassu/dev/dns-validation/".length),
  );
  const tooLong = evaluateSsmParameterPath(
    "lamassu",
    "x".repeat(956 - "/lamassu/dev/dns-validation/".length),
  );

  assert.equal(atLimit.outputs.name.length, 955);
  assert.equal(atLimit.validation.valid, true);
  assert.ok(tooLong.validation.failures.some((failure) => failure.code === "max-length"));
});

// --- azure_resource_group ----------------------------------------------------------------

test("integration: azure-workload-default names an azure_resource_group", () => {
  const conventionPack = getConventionPack("azure-workload-default");
  assert.ok(conventionPack, "expected the catalog to know azure-workload-default");

  const resourceDefinition = getResourceDefinition("azure_resource_group");
  assert.ok(resourceDefinition, "expected the catalog to know azure_resource_group");

  const result = evaluate({
    naming_request: {
      convention: "azure-workload-default",
      resource_type: "azure_resource_group",
      functional: { service: "platform" },
    },
    convention_pack: conventionPack,
    evaluation_context: {
      shared_organizational_context: { system: "workload" },
      shared_deployment_context: { environment: "production", location: "westeurope" },
    },
    resource_definition: resourceDefinition,
  });

  assert.equal(result.outputs.name, "rg-workload-platform-prod-weu");
  assert.equal(result.validation.valid, true);
});

// --- azure_key_vault ---------------------------------------------------------------------

test("integration: azure-workload-compact keeps azure_key_vault within its 24-character maximum", () => {
  const conventionPack = getConventionPack("azure-workload-compact");
  assert.ok(conventionPack, "expected the catalog to know azure-workload-compact");

  const resourceDefinition = getResourceDefinition("azure_key_vault");
  assert.ok(resourceDefinition, "expected the catalog to know azure_key_vault");

  const result = evaluate({
    naming_request: {
      convention: "azure-workload-compact",
      resource_type: "azure_key_vault",
    },
    convention_pack: conventionPack,
    evaluation_context: {
      shared_organizational_context: { system: "workload" },
      shared_deployment_context: { environment: "production" },
    },
    resource_definition: resourceDefinition,
  });

  assert.equal(result.outputs.name, "kv-workload-prod");
  assert.equal(result.validation.valid, true);
});

// --- azure_compute_gallery ---------------------------------------------------------------

test("integration: azure-workload-underscore produces a hyphen-free name for azure_compute_gallery", () => {
  const conventionPack = getConventionPack("azure-workload-underscore");
  assert.ok(conventionPack, "expected the catalog to know azure-workload-underscore");

  const resourceDefinition = getResourceDefinition("azure_compute_gallery");
  assert.ok(resourceDefinition, "expected the catalog to know azure_compute_gallery");

  const result = evaluate({
    naming_request: {
      convention: "azure-workload-underscore",
      resource_type: "azure_compute_gallery",
    },
    convention_pack: conventionPack,
    evaluation_context: {
      shared_organizational_context: { system: "workload" },
      shared_deployment_context: { environment: "production" },
    },
    resource_definition: resourceDefinition,
  });

  assert.equal(result.outputs.name, "gal_workload_prod");
  assert.equal(result.validation.valid, true);
  assert.ok(!result.outputs.name.includes("-"), "expected no hyphens in a compute gallery name");
});

// --- Azure tags ---------------------------------------------------------------------------

// The limit tests need arbitrary tag keys and values, so they evaluate a pack with custom projections.
function evaluateAzureTagged(resourceType, governance, extraTagKeys = []) {
  return evaluate({
    naming_request: {
      convention: "azure-tagging-test",
      resource_type: resourceType,
      functional: { service: "platform" },
      governance,
    },
    convention_pack: {
      ...getConventionPack("azure-workload-default"),
      id: "azure-tagging-test",
      tag_projections: {
        Owner: "governance.owner",
        ...Object.fromEntries(extraTagKeys.map((key) => [key, "organizational.system"])),
      },
    },
    evaluation_context: {
      shared_organizational_context: { system: "workload" },
      shared_deployment_context: { environment: "production", location: "westeurope" },
    },
    resource_definition: getResourceDefinition(resourceType),
  });
}

function evaluateAzure(convention, resourceType, { request = {}, context = {} } = {}) {
  return evaluate({
    naming_request: { convention, resource_type: resourceType, ...request },
    convention_pack: getConventionPack(convention),
    evaluation_context: {
      shared_organizational_context: { system: "workload" },
      shared_deployment_context: { environment: "production", location: "westeurope" },
      ...context,
    },
    resource_definition: getResourceDefinition(resourceType),
  });
}

test("integration: Azure resources enforce the 256-character tag value limit and accept any character", () => {
  for (const resourceType of [
    "azure_resource_group",
    "azure_virtual_network",
    "azure_log_analytics_workspace",
  ]) {
    const atLimit = evaluateAzureTagged(resourceType, { owner: "o".repeat(256) });
    const tooLong = evaluateAzureTagged(resourceType, { owner: "o".repeat(257) });
    const punctuated = evaluateAzureTagged(resourceType, {
      owner: "Platform Team (Europe) <ops@example.com>",
    });

    assert.equal(atLimit.validation.valid, true, resourceType);
    assert.deepEqual(failureCodes(tooLong), ["tag-value-length"], resourceType);
    assert.equal(punctuated.validation.valid, true, resourceType);
    assert.equal(
      punctuated.outputs.metadata.tags.Owner,
      "Platform Team (Europe) <ops@example.com>",
    );
  }
});

test("integration: the Azure packs project lowercase CAF-style tags with the resolved, unabbreviated values", () => {
  const expected = {
    app: "workload",
    env: "production",
    region: "westeurope",
    service: "platform",
    component: "Ingress_Gateway",
    businessunit: "payments",
    owner: "platform-team",
    managedby: "terraform",
    costcenter: "cc-42",
  };
  const options = {
    request: {
      functional: { service: "platform", component: "Ingress_Gateway" },
      governance: { owner: "platform-team", managed_by: "terraform", cost_center: "cc-42" },
    },
    context: {
      shared_organizational_context: {
        organization: "acme",
        business_unit: "payments",
        system: "workload",
      },
      shared_deployment_context: {
        environment: "production",
        location: "westeurope",
        deployment_scope: "sub-payments-prod",
      },
    },
  };

  const byPack = {
    "azure-workload-default": evaluateAzure(
      "azure-workload-default",
      "azure_resource_group",
      options,
    ),
    "azure-workload-compact": evaluateAzure("azure-workload-compact", "azure_key_vault", options),
    "azure-workload-underscore": evaluateAzure(
      "azure-workload-underscore",
      "azure_compute_gallery",
      options,
    ),
  };
  for (const [convention, result] of Object.entries(byPack)) {
    assert.deepEqual(result.outputs.metadata.tags, expected, convention);
    assert.equal(result.validation.valid, true, convention);
    // The name abbreviates and lowercases; the tags keep the resolved values.
    assert.ok(result.outputs.name.includes("prod"), convention);
    assert.ok(!result.outputs.name.includes("production"), convention);
  }
  assert.equal(byPack["azure-workload-default"].outputs.name, "rg-workload-platform-prod-weu");
  assert.equal(
    byPack["azure-workload-default"].resource_identity.organizational.organization,
    "acme",
  );
  assert.equal(
    byPack["azure-workload-default"].resource_identity.deployment.deployment_scope,
    "sub-payments-prod",
  );
});

test("integration: an Azure tag whose attribute is unresolved is omitted, and a Name tag is never added", () => {
  const minimal = evaluateAzure("azure-workload-default", "azure_resource_group");

  assert.deepEqual(minimal.outputs.metadata.tags, {
    app: "workload",
    env: "production",
    region: "westeurope",
  });
  assert.equal(minimal.validation.valid, true);
  for (const resourceType of listResourceTypes().filter((type) => type.startsWith("azure_"))) {
    assert.equal(getResourceDefinition(resourceType).accepts_name, undefined, resourceType);
    assert.ok(
      !("Name" in evaluateAzure("azure-workload-default", resourceType).outputs.metadata.tags),
      resourceType,
    );
  }
});

test("integration: Azure resources enforce the 512-character tag key limit and the 50-tag maximum", () => {
  const longKey = "k".repeat(512);
  assert.equal(evaluateAzureTagged("azure_virtual_network", {}, [longKey]).validation.valid, true);
  assert.deepEqual(
    failureCodes(evaluateAzureTagged("azure_virtual_network", {}, [`${longKey}k`])),
    ["tag-key-length"],
  );

  const keys = (count) => Array.from({ length: count }, (_, i) => `Key${i}`);
  assert.equal(evaluateAzureTagged("azure_virtual_network", {}, keys(50)).validation.valid, true);
  assert.deepEqual(failureCodes(evaluateAzureTagged("azure_virtual_network", {}, keys(51))), [
    "tag-count",
  ]);
});

test("integration: an azure_subnet declares no tag constraints, so its projected tags are not validated", () => {
  const result = evaluateAzureTagged("azure_subnet", { owner: "o".repeat(300) });

  assert.equal(getResourceDefinition("azure_subnet").tag_constraints, undefined);
  assert.equal(result.validation.valid, true);
  assert.equal(result.outputs.metadata.tags.Owner.length, 300);
});

test("integration: the Azure packs project a subnet's tags too, since the model has no tag-support capability", () => {
  // A subnet has no tags property in Azure. The pack cannot know that, so it projects the
  // tags, and the caller must not apply them; a subnet declares no tag_constraints.
  const subnet = evaluateAzure("azure-workload-default", "azure_subnet", {
    request: { governance: { owner: "platform-team" } },
  });

  assert.equal(getResourceDefinition("azure_subnet").tag_constraints, undefined);
  assert.equal(subnet.validation.valid, true);
  assert.equal(subnet.outputs.metadata.tags.owner, "platform-team");
});

test("IAM Identity Center enforces the name length for each API field", () => {
  assertEnforcesLiteralMaxLength("aws_identitystore_group", 1024);
  assertEnforcesLiteralMaxLength("aws_identitystore_user", 128);
  assertEnforcesLiteralMaxLength("aws_sso_instance", 255);
  assertEnforcesLiteralMaxLength("aws_ssoadmin_application", 100);
  assertEnforcesLiteralMaxLength("aws_ssoadmin_permission_set", 32);
  assertEnforcesLiteralMaxLength("aws_ssoadmin_trusted_token_issuer", 255);
});

test("IAM Identity Center distinguishes application names from restricted administrative names", () => {
  const name = "Finance / Reports";
  assert.equal(evaluateLiteralName("aws_ssoadmin_application", name).validation.valid, true);
  for (const resourceType of [
    "aws_sso_instance",
    "aws_ssoadmin_permission_set",
    "aws_ssoadmin_trusted_token_issuer",
  ]) {
    assert.equal(evaluateLiteralName(resourceType, "Finance_2+Ops").validation.valid, true);
    assert.equal(evaluateLiteralName(resourceType, name).validation.valid, false);
  }
  assert.deepEqual(failureCodes(evaluateTagged("aws_ssoadmin_application", { owner: "team#1" })), [
    "tag-value-character",
  ]);
});

test("resources identified by AWS carry the generated name in a direct Name tag", () => {
  for (const resourceType of [
    "aws_cloudfront_multitenant_distribution",
    "aws_api_gateway_client_certificate",
    "aws_api_gateway_domain_name_access_association",
    "aws_lambda_code_signing_config",
    "aws_lambda_event_source_mapping",
    "aws_dynamodb_table_replica",
    "aws_db_instance_automated_backup",
    "aws_rds_cluster_automated_backup",
    "aws_rds_cluster_group_automated_backup",
    "aws_db_snapshot_tenant_database",

    "aws_db_proxy_default_target_group",
    "aws_dsql_cluster",
    "aws_dsql_stream",
  ]) {
    assert.equal(getResourceDefinition(resourceType).accepts_name, false);
    const { outputs, validation } = evaluateCompact(resourceType);
    assert.equal(validation.valid, true);
    assert.equal(outputs.metadata.tags.Name, outputs.name);
  }
});

test("CloudFront validates tenant boundaries and the function name limit", () => {
  assertEnforcesLiteralMaxLength("aws_cloudfront_function", 64);
  for (const name of ["ab", "-ab", "ab.", "a_b"]) {
    assert.equal(
      evaluateLiteralName("aws_cloudfront_distribution_tenant", name).validation.valid,
      false,
    );
  }
  assert.equal(
    evaluateLiteralName("aws_cloudfront_distribution_tenant", "a.b").validation.valid,
    true,
  );
});

test("API Gateway models use only alphanumerics and domains produce one DNS label", () => {
  for (const type of ["aws_api_gateway_model", "aws_apigatewayv2_model"]) {
    assert.match(evaluateCompact(type, "data_api-v2").outputs.name, /^[a-z0-9]+$/);
    assert.equal(evaluateLiteralName(type, "payload-v2").validation.valid, false);
  }
  for (const type of ["aws_api_gateway_domain_name", "aws_apigatewayv2_domain_name"]) {
    assertEnforcesLiteralMaxLength(type, 63);
    assert.equal(evaluateLiteralName(type, "-api").validation.valid, false);
  }
});

test("Lambda statement IDs and runtime names enforce different alphabets", () => {
  assertEnforcesLiteralMaxLength("aws_lambda_permission", 100);
  assert.equal(evaluateLiteralName("aws_lambda_permission", "Allow_1").validation.valid, true);
  assert.equal(evaluateLiteralName("aws_lambda_runtime", "Allow_1").validation.valid, false);
  assert.equal(evaluateLiteralName("aws_lambda_runtime", "app.v2").validation.valid, true);
  assert.equal(evaluateLiteralName("aws_lambda_runtime", "app.").validation.valid, false);
});

test("DynamoDB indexes and backups accept table-name characters and enforce both bounds", () => {
  for (const type of [
    "aws_dynamodb_global_secondary_index",
    "aws_dynamodb_local_secondary_index",
    "aws_dynamodb_backup",
    "aws_dynamodb_global_table",
  ]) {
    assertEnforcesLiteralMaxLength(type, 255);
    assert.equal(evaluateLiteralName(type, "A_b.1-2").validation.valid, true);
    for (const name of ["ab", "bad/name"]) {
      assert.equal(evaluateLiteralName(type, name).validation.valid, false);
    }
  }
});

test("RDS and Aurora enforce the limits of each identifier", () => {
  for (const [type, limit] of [
    ["aws_rds_cluster", 63],
    ["aws_rds_multi_az_cluster", 52],
    ["aws_db_snapshot", 255],
    ["aws_db_cluster_snapshot", 63],
    ["aws_db_event_subscription", 254],
    ["aws_rds_custom_db_engine_version", 60],
    ["aws_dax_cluster", 20],
    ["aws_rds_tenant_database", 8],
    ["aws_rds_data_group", 36],
  ])
    assertEnforcesLiteralMaxLength(type, limit);
  for (const name of ["1cluster", "cluster_", "cluster-"]) {
    assert.equal(evaluateLiteralName("aws_rds_cluster", name).validation.valid, false);
  }
  for (const name of ["1sales", "sale-s"]) {
    assert.equal(evaluateLiteralName("aws_rds_tenant_database", name).validation.valid, false);
  }
  for (const name of ["dbcr-test", "UPPER", Array(17).fill("a").join("-")]) {
    assert.equal(evaluateLiteralName("aws_rds_capacity_reservation", name).validation.valid, false);
  }
  assert.equal(
    evaluateLiteralName("aws_rds_capacity_reservation", "db-small-1").validation.valid,
    true,
  );
});

test("RDS reserves service tag prefixes and DSQL uses its own tag alphabet", () => {
  for (const owner of ["rds:team", "aws:team"]) {
    assert.deepEqual(failureCodes(evaluateTagged("aws_db_instance", { owner })), [
      "tag-value-forbidden-prefix",
    ]);
  }
  assert.equal(evaluateTagged("aws_db_instance", { owner: "café" }).validation.valid, true);
  assert.deepEqual(failureCodes(evaluateTagged("aws_dsql_stream", { owner: "café" })), [
    "tag-value-character",
  ]);
});

test("AMI registration, copy and instance images share the EC2 image name contract", () => {
  for (const type of ["aws_ami", "aws_ami_copy", "aws_ami_from_instance"]) {
    assertEnforcesLiteralMaxLength(type, 128);
    assert.equal(evaluateLiteralName(type, "os [x86]/v2.1@prod").validation.valid, true);
    for (const name of ["ab", "image:2", "image*"]) {
      assert.equal(evaluateLiteralName(type, name).validation.valid, false);
    }
    assert.deepEqual(getResourceDefinition(type).tag_constraints.key.forbidden_prefixes, ["aws:"]);
  }
});

test("EC2 enforces resource-specific native name alphabets and reserved prefixes", () => {
  for (const [type, name] of [
    ["aws_security_group", "sg-generated"],
    ["aws_launch_template", "template with spaces"],
    ["aws_ec2_managed_prefix_list", "com.amazonaws.service"],
    ["aws_key_pair", "café"],
    ["aws_placement_group", "café"],
  ])
    assert.equal(evaluateLiteralName(type, name).validation.valid, false, type);
  assert.equal(evaluateLiteralName("aws_security_group", "app (port 443)").validation.valid, true);
  assertEnforcesLiteralMaxLength("aws_launch_template", 128);
});

test("workload packs label VPC, EC2 and EBS resources with service-assigned IDs", () => {
  for (const type of [
    "aws_vpc",
    "aws_subnet",
    "aws_instance",
    "aws_default_security_group",
    "aws_ebs_volume",
    "aws_ebs_snapshot",
    "aws_vpc_peering_connection_accepter",
    "aws_ec2_transit_gateway_vpc_attachment_accepter",
  ]) {
    assert.equal(getResourceDefinition(type).accepts_name, false);
    const result = evaluateTagged(type, { owner: "ops#1" });
    assert.equal(result.validation.valid, true, type);
    assert.equal(result.outputs.metadata.tags.Name, result.outputs.name);
    assert.deepEqual(getResourceDefinition(type).tag_constraints.key.forbidden_prefixes, [
      "aws:",
      "ec2:SharedTag/",
    ]);
  }
});
