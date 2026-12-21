// Runtime tests for the Resource Definition Catalog's lookup API and definition
// integrity (Milestone 3.1: Catalog Architecture & Contracts; strengthened by
// Milestone 3.3: Catalog Validation & Model Conformance). See
// docs/architecture/resource-definition-catalog.md,
// docs/architecture/resource-definition-catalog-conformance.md, and
// specification/resource-definition.md.
//
// `getResourceDefinition`/`listResourceTypes` are imported from the built package root
// (`dist/index.js`), the same way packages/core/test/runtime/evaluate.test.mjs reaches
// into core's own `dist/index.js` for its one public runtime export.

import assert from "node:assert/strict";
import { test } from "node:test";
import { getResourceDefinition, listResourceTypes } from "../../dist/index.js";

// --- Lookup semantics ---------------------------------------------------------------

test("a known resource type returns its ResourceDefinition", () => {
  const definition = getResourceDefinition("aws_s3_bucket");

  assert.ok(definition, "expected a definition for a known resource type");
  assert.equal(definition.resource_type, "aws_s3_bucket");
  assert.equal(definition.platform, "aws");
});

test("an unknown resource type returns undefined, not an exception", () => {
  assert.equal(getResourceDefinition("no_such_resource_type"), undefined);
});

test("lookup is deterministic across repeated calls", () => {
  assert.deepEqual(getResourceDefinition("aws_s3_bucket"), getResourceDefinition("aws_s3_bucket"));
});

// --- Immutability ---------------------------------------------------------------------

test("a returned ResourceDefinition cannot be mutated by the caller", () => {
  const definition = getResourceDefinition("aws_s3_bucket");

  assert.throws(() => {
    definition.platform = "azure";
  });
});

test("a returned ResourceDefinition's nested rendering_constraints cannot be mutated", () => {
  const definition = getResourceDefinition("aws_s3_bucket");

  assert.throws(() => {
    definition.rendering_constraints.max_length = 1;
  });
  assert.equal(definition.rendering_constraints.max_length, 63);
});

test("a returned ResourceDefinition's nested identity_constraints cannot be mutated", () => {
  const definition = getResourceDefinition("aws_iam_role");

  assert.throws(() => {
    definition.identity_constraints.global = false;
  });
  assert.equal(definition.identity_constraints.global, true);
});

test("a returned ResourceDefinition's placement_constraints array cannot be mutated", () => {
  const definition = getResourceDefinition("aws_acm_certificate");
  const originalLength = definition.placement_constraints.length;

  assert.throws(() => {
    definition.placement_constraints.push("fabricated constraint");
  });
  assert.equal(definition.placement_constraints.length, originalLength);

  assert.throws(() => {
    definition.placement_constraints[0] = "fabricated constraint";
  });
});

// --- Listing --------------------------------------------------------------------------

test("listResourceTypes returns exactly the expected catalog entries in lexical order", () => {
  assert.deepEqual(listResourceTypes(), [
    "aws_acm_certificate",
    "aws_ami",
    "aws_ami_copy",
    "aws_ami_from_instance",
    "aws_api_gateway_api_key",
    "aws_api_gateway_authorizer",
    "aws_api_gateway_client_certificate",
    "aws_api_gateway_domain_name",
    "aws_api_gateway_domain_name_access_association",
    "aws_api_gateway_model",
    "aws_api_gateway_request_validator",
    "aws_api_gateway_rest_api",
    "aws_api_gateway_stage",
    "aws_api_gateway_usage_plan",
    "aws_api_gateway_vpc_link",
    "aws_apigatewayv2_api",
    "aws_apigatewayv2_authorizer",
    "aws_apigatewayv2_domain_name",
    "aws_apigatewayv2_model",
    "aws_apigatewayv2_portal",
    "aws_apigatewayv2_portal_product",
    "aws_apigatewayv2_stage",
    "aws_apigatewayv2_vpc_link",
    "aws_cloudfront_anycast_ip_list",
    "aws_cloudfront_cache_policy",
    "aws_cloudfront_connection_function",
    "aws_cloudfront_connection_group",
    "aws_cloudfront_distribution",
    "aws_cloudfront_distribution_tenant",
    "aws_cloudfront_field_level_encryption_profile",
    "aws_cloudfront_function",
    "aws_cloudfront_key_group",
    "aws_cloudfront_key_value_store",
    "aws_cloudfront_multitenant_distribution",
    "aws_cloudfront_origin_access_control",
    "aws_cloudfront_origin_request_policy",
    "aws_cloudfront_public_key",
    "aws_cloudfront_realtime_log_config",
    "aws_cloudfront_response_headers_policy",
    "aws_cloudfront_trust_store",
    "aws_cloudfront_vpc_origin",
    "aws_cloudwatch_log_group",
    "aws_cloudwatch_metric_alarm",
    "aws_cognito_identity_pool",
    "aws_cognito_user_group",
    "aws_cognito_user_pool",
    "aws_cognito_user_pool_client",
    "aws_cognito_user_pool_domain",
    "aws_customer_gateway",
    "aws_dax_cluster",
    "aws_dax_parameter_group",
    "aws_dax_subnet_group",
    "aws_db_cluster_snapshot",
    "aws_db_event_subscription",
    "aws_db_instance",
    "aws_db_instance_automated_backup",
    "aws_db_option_group",
    "aws_db_parameter_group",
    "aws_db_proxy",
    "aws_db_proxy_default_target_group",
    "aws_db_proxy_endpoint",
    "aws_db_security_group",
    "aws_db_snapshot",
    "aws_db_snapshot_copy",
    "aws_db_snapshot_tenant_database",
    "aws_db_subnet_group",
    "aws_default_network_acl",
    "aws_default_route_table",
    "aws_default_security_group",
    "aws_default_subnet",
    "aws_default_vpc",
    "aws_default_vpc_dhcp_options",
    "aws_dsql_cluster",
    "aws_dsql_stream",
    "aws_dynamodb_backup",
    "aws_dynamodb_global_secondary_index",
    "aws_dynamodb_global_table",
    "aws_dynamodb_local_secondary_index",
    "aws_dynamodb_table",
    "aws_dynamodb_table_replica",
    "aws_ebs_snapshot",
    "aws_ebs_snapshot_copy",
    "aws_ebs_snapshot_import",
    "aws_ebs_volume",
    "aws_ebs_volume_copy",
    "aws_ec2_application_status_check",
    "aws_ec2_capacity_block_reservation",
    "aws_ec2_capacity_manager_data_export",
    "aws_ec2_capacity_reservation",
    "aws_ec2_capacity_reservation_fleet",
    "aws_ec2_carrier_gateway",
    "aws_ec2_client_vpn_endpoint",
    "aws_ec2_fleet",
    "aws_ec2_fpga_image",
    "aws_ec2_host",
    "aws_ec2_instance_connect_endpoint",
    "aws_ec2_instance_event_window",
    "aws_ec2_local_gateway_route_table",
    "aws_ec2_local_gateway_route_table_virtual_interface_group_association",
    "aws_ec2_local_gateway_route_table_vpc_association",
    "aws_ec2_local_gateway_virtual_interface",
    "aws_ec2_local_gateway_virtual_interface_group",
    "aws_ec2_managed_prefix_list",
    "aws_ec2_network_insights_access_scope",
    "aws_ec2_network_insights_access_scope_analysis",
    "aws_ec2_network_insights_analysis",
    "aws_ec2_network_insights_path",
    "aws_ec2_networking_flex_cost_allocation_policy",
    "aws_ec2_public_ipv4_pool",
    "aws_ec2_secondary_network",
    "aws_ec2_secondary_subnet",
    "aws_ec2_subnet_cidr_reservation",
    "aws_ec2_traffic_mirror_filter",
    "aws_ec2_traffic_mirror_filter_rule",
    "aws_ec2_traffic_mirror_session",
    "aws_ec2_traffic_mirror_target",
    "aws_ec2_transit_gateway",
    "aws_ec2_transit_gateway_attachment",
    "aws_ec2_transit_gateway_connect",
    "aws_ec2_transit_gateway_connect_peer",
    "aws_ec2_transit_gateway_metering_policy",
    "aws_ec2_transit_gateway_multicast_domain",
    "aws_ec2_transit_gateway_network_function_attachment",
    "aws_ec2_transit_gateway_peering_attachment",
    "aws_ec2_transit_gateway_peering_attachment_accepter",
    "aws_ec2_transit_gateway_policy_table",
    "aws_ec2_transit_gateway_route_table",
    "aws_ec2_transit_gateway_vpc_attachment",
    "aws_ec2_transit_gateway_vpc_attachment_accepter",
    "aws_ecr_repository",
    "aws_ecs_capacity_provider",
    "aws_ecs_cluster",
    "aws_ecs_express_gateway_service",
    "aws_ecs_service",
    "aws_ecs_task_definition",
    "aws_ecs_task_set",
    "aws_egress_only_internet_gateway",
    "aws_eip",
    "aws_eks_access_entry",
    "aws_eks_addon",
    "aws_eks_capability",
    "aws_eks_cluster",
    "aws_eks_fargate_profile",
    "aws_eks_identity_provider_config",
    "aws_eks_node_group",
    "aws_eks_pod_identity_association",
    "aws_flow_log",
    "aws_iam_group",
    "aws_iam_group_policy",
    "aws_iam_instance_profile",
    "aws_iam_openid_connect_provider",
    "aws_iam_policy",
    "aws_iam_role",
    "aws_iam_role_policy",
    "aws_iam_saml_provider",
    "aws_iam_server_certificate",
    "aws_iam_user",
    "aws_iam_user_policy",
    "aws_iam_virtual_mfa_device",
    "aws_identitystore_group",
    "aws_identitystore_user",
    "aws_instance",
    "aws_internet_gateway",
    "aws_key_pair",
    "aws_kinesis_firehose_delivery_stream",
    "aws_kinesis_stream",
    "aws_kinesisanalyticsv2_application",
    "aws_kms_alias",
    "aws_kms_key",
    "aws_lambda_alias",
    "aws_lambda_capacity_provider",
    "aws_lambda_code_signing_config",
    "aws_lambda_event_source_mapping",
    "aws_lambda_function",
    "aws_lambda_layer",
    "aws_lambda_layer_version",
    "aws_lambda_layer_version_permission",
    "aws_lambda_microvm_image",
    "aws_lambda_network_connector",
    "aws_lambda_permission",
    "aws_lambda_runtime",
    "aws_lambda_runtime_alias",
    "aws_lambda_runtime_version",
    "aws_lambda_web_function",
    "aws_lambda_web_function_endpoint",
    "aws_launch_template",
    "aws_lb",
    "aws_nat_gateway",
    "aws_network_acl",
    "aws_network_interface",
    "aws_placement_group",
    "aws_rds_blue_green_deployment",
    "aws_rds_branch",
    "aws_rds_capacity_reservation",
    "aws_rds_cluster",
    "aws_rds_cluster_automated_backup",
    "aws_rds_cluster_endpoint",
    "aws_rds_cluster_group",
    "aws_rds_cluster_group_automated_backup",
    "aws_rds_cluster_group_snapshot",
    "aws_rds_cluster_instance",
    "aws_rds_cluster_parameter_group",
    "aws_rds_cluster_snapshot_copy",
    "aws_rds_custom_db_engine_version",
    "aws_rds_data_group",
    "aws_rds_data_group_endpoint",
    "aws_rds_export_task",
    "aws_rds_global_cluster",
    "aws_rds_integration",
    "aws_rds_multi_az_cluster",
    "aws_rds_reserved_instance",
    "aws_rds_shard_group",
    "aws_rds_tenant_database",
    "aws_route_table",
    "aws_s3_bucket",
    "aws_secretsmanager_secret",
    "aws_security_group",
    "aws_sns_platform_application",
    "aws_sns_topic",
    "aws_sns_topic_fifo",
    "aws_spot_fleet_request",
    "aws_spot_instance_request",
    "aws_sqs_queue",
    "aws_sqs_queue_fifo",
    "aws_ssm_parameter",
    "aws_sso_instance",
    "aws_ssoadmin_application",
    "aws_ssoadmin_permission_set",
    "aws_ssoadmin_trusted_token_issuer",
    "aws_subnet",
    "aws_verifiedaccess_endpoint",
    "aws_verifiedaccess_group",
    "aws_verifiedaccess_instance",
    "aws_verifiedaccess_trust_provider",
    "aws_vpc",
    "aws_vpc_block_public_access_exclusion",
    "aws_vpc_dhcp_options",
    "aws_vpc_encryption_control",
    "aws_vpc_endpoint",
    "aws_vpc_endpoint_service",
    "aws_vpc_ipam",
    "aws_vpc_ipam_external_resource_verification_token",
    "aws_vpc_ipam_internet_registry_association",
    "aws_vpc_ipam_pool",
    "aws_vpc_ipam_pool_cidr_allocation",
    "aws_vpc_ipam_prefix_list_resolver",
    "aws_vpc_ipam_prefix_list_resolver_target",
    "aws_vpc_ipam_resource_discovery",
    "aws_vpc_ipam_resource_discovery_association",
    "aws_vpc_ipam_scope",
    "aws_vpc_peering_connection",
    "aws_vpc_peering_connection_accepter",
    "aws_vpc_route_server",
    "aws_vpc_route_server_endpoint",
    "aws_vpc_route_server_peer",
    "aws_vpc_security_group_egress_rule",
    "aws_vpc_security_group_ingress_rule",
    "aws_vpn_concentrator",
    "aws_vpn_connection",
    "aws_vpn_gateway",
    "azure_compute_gallery",
    "azure_key_vault",
    "azure_linux_virtual_machine",
    "azure_log_analytics_workspace",
    "azure_network_security_group",
    "azure_postgresql_flexible_server",
    "azure_resource_group",
    "azure_subnet",
    "azure_virtual_network",
  ]);
});

test("listResourceTypes is deterministic across repeated calls", () => {
  assert.deepEqual(listResourceTypes(), listResourceTypes());
});

// --- Definition integrity ------------------------------------------------------------
//
// Structural conformance invariants (field-level validity, length-bound pairing,
// character-set/placement shape, catalog-key/resource_type/duplicate checks) are
// covered by the shared internal validator instead of being re-implemented here — see
// test/runtime/conformance.test.mjs and
// packages/catalog/src/internal/validate-resource-definition.ts. Only invariants that
// are specific to this file's own lookup/listing behavior remain below.

test("every catalog key matches its own definition's resource_type", () => {
  for (const resourceType of listResourceTypes()) {
    const definition = getResourceDefinition(resourceType);

    assert.equal(
      definition.resource_type,
      resourceType,
      `catalog key "${resourceType}" must match definition.resource_type`,
    );
  }
});
