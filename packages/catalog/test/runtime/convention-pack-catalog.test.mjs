// Runtime tests for the Convention Pack Catalog's lookup API and pack integrity
// (Milestone 4.2: Executable Convention Pack Catalog). See
// docs/architecture/convention-pack-catalog.md and specification/convention-pack.md.
//
// `getConventionPack`/`listConventionPackIds` are imported from the built package root
// (`dist/index.js`), the same way `test/runtime/catalog.test.mjs` reaches into this
// package's own `dist/index.js` for its Resource Definition lookup API.

import assert from "node:assert/strict";
import { test } from "node:test";
import { getConventionPack, listConventionPackIds } from "../../dist/index.js";

// --- Lookup semantics ---------------------------------------------------------------

test("a known convention pack id returns its ConventionPack", () => {
  const pack = getConventionPack("aws-workload-default");

  assert.ok(pack, "expected a ConventionPack for a known id");
  assert.equal(pack.id, "aws-workload-default");
});

test("an unknown convention pack id returns undefined, not an exception", () => {
  assert.equal(getConventionPack("no-such-convention-pack"), undefined);
});

test("lookup is deterministic across repeated calls", () => {
  assert.deepEqual(
    getConventionPack("aws-workload-default"),
    getConventionPack("aws-workload-default"),
  );
});

// --- Immutability ---------------------------------------------------------------------

test("a returned ConventionPack cannot be mutated by the caller", () => {
  const pack = getConventionPack("aws-workload-default");

  assert.throws(() => {
    pack.id = "tampered";
  });
});

test("a returned ConventionPack's naming_component_order array cannot be mutated", () => {
  const pack = getConventionPack("aws-workload-default");
  const originalLength = pack.naming_component_order.length;

  assert.throws(() => {
    pack.naming_component_order.push("functional.service");
  });
  assert.equal(pack.naming_component_order.length, originalLength);
});

test("a returned ConventionPack's nested abbreviations map cannot be mutated", () => {
  const pack = getConventionPack("aws-workload-default");

  assert.throws(() => {
    pack.abbreviations["deployment.environment"].production = "tampered";
  });
  assert.equal(pack.abbreviations["deployment.environment"].production, "prod");
});

test("a returned ConventionPack's nested override_policy lists cannot be mutated", () => {
  const pack = getConventionPack("aws-workload-default");

  assert.throws(() => {
    pack.override_policy.protected_attributes.push("tampered");
  });
});

test("a returned ConventionPack's nested identity_defaults cannot be mutated", () => {
  const pack = getConventionPack("aws-workload-default");

  assert.throws(() => {
    pack.identity_defaults.deployment.platform = "azure";
  });
  assert.equal(pack.identity_defaults.deployment.platform, "aws");
});

// --- Listing --------------------------------------------------------------------------

test("listConventionPackIds returns exactly the expected catalog entries in lexical order", () => {
  assert.deepEqual(listConventionPackIds(), [
    "aws-ssm-parameter-path",
    "aws-workload-compact",
    "aws-workload-default",
    "aws-workload-scoped",
    "azure-workload-compact",
    "azure-workload-default",
    "azure-workload-underscore",
  ]);
});

test("listConventionPackIds is deterministic across repeated calls", () => {
  assert.deepEqual(listConventionPackIds(), listConventionPackIds());
});

// --- Registration integrity ------------------------------------------------------------

test("every catalog key matches its own pack's id", () => {
  for (const conventionPackId of listConventionPackIds()) {
    const pack = getConventionPack(conventionPackId);

    assert.equal(pack.id, conventionPackId, `catalog key "${conventionPackId}" must match pack.id`);
  }
});

// --- Fidelity: aws-workload-default matches specification/convention-packs/aws-workload-default.md ---
//
// These assertions are derived directly from the normative artifact's own prose and
// YAML example, not parsed from the Markdown file itself (see
// docs/architecture/convention-pack-catalog.md#specificationruntime-fidelity). The
// Specification artifact remains the normative source; this test proves the
// executable value stays faithful to it.

test("aws-workload-default: id matches the artifact's selector value", () => {
  const pack = getConventionPack("aws-workload-default");
  assert.equal(pack.id, "aws-workload-default");
});

test("aws-workload-default: identity_defaults.deployment.platform defaults to aws", () => {
  const pack = getConventionPack("aws-workload-default");
  assert.equal(pack.identity_defaults.deployment.platform, "aws");
});

test("aws-workload-default: required_attributes matches the artifact's Required attributes section", () => {
  const pack = getConventionPack("aws-workload-default");
  assert.deepEqual(pack.required_attributes, [
    "organizational.system",
    "deployment.environment",
    "functional.resource_type",
  ]);
});

test("aws-workload-default: naming_component_order matches the artifact's Naming projection example", () => {
  const pack = getConventionPack("aws-workload-default");
  assert.deepEqual(pack.naming_component_order, [
    "organizational.system",
    "functional.service",
    "deployment.environment",
    "deployment.location",
    "functional.component",
    "functional.resource_type",
    "deployment.instance",
  ]);
});

test("aws-workload-default: separator and casing match the artifact's Naming projection example", () => {
  const pack = getConventionPack("aws-workload-default");
  assert.equal(pack.separator, "-");
  assert.equal(pack.casing, "lower");
});

test("aws-workload-default: abbreviations match the artifact's Naming projection example", () => {
  const pack = getConventionPack("aws-workload-default");
  assert.deepEqual(pack.abbreviations, {
    "deployment.environment": {
      production: "prod",
      staging: "stg",
      development: "dev",
    },
  });
});

test("aws-workload-default: character_replacements match the artifact's Naming projection example", () => {
  assert.deepEqual(getConventionPack("aws-workload-default").character_replacements, { _: "-" });
});

test("aws-workload-default: API Gateway stage override names a stage after the environment and instance", () => {
  assert.deepEqual(
    getConventionPack("aws-workload-default").naming_overrides.aws_api_gateway_stage,
    {
      naming_component_order: ["deployment.environment", "deployment.instance"],
    },
  );
});

test("aws-workload-default: Cognito user pool domain override omits the location and resource type", () => {
  const pack = getConventionPack("aws-workload-default");
  assert.deepEqual(pack.naming_overrides.aws_cognito_user_pool_domain, {
    naming_component_order: [
      "organizational.system",
      "functional.service",
      "functional.component",
      "deployment.environment",
      "deployment.instance",
    ],
  });
});

test("aws-workload-default: ECR override matches the artifact's resource-type naming policy", () => {
  assert.deepEqual(getConventionPack("aws-workload-default").naming_overrides.aws_ecr_repository, {
    naming_component_order: ["organizational.system", "functional.service", "functional.component"],
    separator: "/",
    additional_required_attributes: ["functional.service"],
  });
});

test("aws-workload-default: S3 bucket override matches the artifact's resource-type naming policy", () => {
  const pack = getConventionPack("aws-workload-default");
  assert.deepEqual(pack.naming_overrides.aws_s3_bucket, {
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
      "deployment.environment": { production: "prod", staging: "stg", development: "dev" },
    },
    additional_required_attributes: ["runtime.provider_scope_id", "deployment.location"],
  });
});

test("aws-workload-default: KMS alias override matches the artifact's resource-type naming policy", () => {
  assert.deepEqual(getConventionPack("aws-workload-default").naming_overrides.aws_kms_alias, {
    naming_component_order: [
      "organizational.system",
      "functional.service",
      "deployment.environment",
      "deployment.location",
      "functional.component",
      "deployment.instance",
    ],
    prefix: "alias/",
  });
});

test("aws-workload-default: FIFO queue and topic overrides match the artifact's resource-type naming policy", () => {
  const pack = getConventionPack("aws-workload-default");
  const environment = { production: "prod", staging: "stg", development: "dev" };
  assert.deepEqual(pack.naming_overrides.aws_sqs_queue_fifo, {
    suffix: ".fifo",
    abbreviations: {
      "deployment.environment": environment,
      "functional.resource_type": { aws_sqs_queue_fifo: "aws-sqs-queue" },
    },
  });
  assert.deepEqual(pack.naming_overrides.aws_sns_topic_fifo, {
    suffix: ".fifo",
    abbreviations: {
      "deployment.environment": environment,
      "functional.resource_type": { aws_sns_topic_fifo: "aws-sns-topic" },
    },
  });
});

test("aws-workload-default: Secrets Manager secret override matches the artifact's resource-type naming policy", () => {
  const pack = getConventionPack("aws-workload-default");
  assert.deepEqual(pack.naming_overrides.aws_secretsmanager_secret, {
    naming_component_order: [
      "organizational.system",
      "deployment.environment",
      "functional.service",
      "functional.component",
      "deployment.instance",
    ],
    separator: "/",
    character_replacements: {},
  });
});

test("aws-workload-default: SSM parameter override matches the artifact's resource-type naming policy", () => {
  const pack = getConventionPack("aws-workload-default");
  assert.deepEqual(pack.naming_overrides.aws_ssm_parameter, {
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
  });
  assert.deepEqual(Object.keys(pack.naming_overrides), [
    "aws_dax_cluster",
    "aws_rds_custom_db_engine_version",
    "aws_rds_data_group",
    "aws_rds_tenant_database",

    "aws_api_gateway_model",
    "aws_apigatewayv2_model",
    "aws_apigatewayv2_stage",
    "aws_api_gateway_stage",
    "aws_cognito_user_pool_domain",
    "aws_ecr_repository",
    "aws_kms_alias",
    "aws_s3_bucket",
    "aws_sns_topic_fifo",
    "aws_sqs_queue_fifo",
    "aws_secretsmanager_secret",
    "aws_ssm_parameter",
  ]);
});

test("aws-workload-default: override_policy matches the artifact's Override policy section", () => {
  const pack = getConventionPack("aws-workload-default");
  assert.deepEqual(pack.override_policy, {
    protected_attributes: ["organizational.organization", "deployment.deployment_scope"],
    overridable_attributes: ["deployment.location"],
  });
});

test("aws-workload-default: tag_projections match the artifact's Metadata projection example, in order", () => {
  const pack = getConventionPack("aws-workload-default");
  assert.deepEqual(Object.entries(pack.tag_projections), [
    ["Name", { source: "outputs.name", only_when_resource_accepts_no_name: true }],
    ["Project", "organizational.system"],
    ["Environment", "deployment.environment"],
    ["Service", "functional.service"],
    ["Component", "functional.component"],
    ["Owner", "governance.owner"],
    ["ManagedBy", "governance.managed_by"],
    ["CostCenter", "governance.cost_center"],
  ]);
});

test("aws-workload-default: the artifact's worked naming example reproduces telemetry-platform-ingestion-prod-aws-sqs-queue", () => {
  // Reproduces the artifact's own worked example: "a production aws_sqs_queue resource
  // for the ingestion service of the telemetry-platform system, with no location,
  // component, or instance resolved, generates the valid name
  // telemetry-platform-ingestion-prod-aws-sqs-queue." Exercised end-to-end (through
  // evaluate()) by test/runtime/integration.test.mjs; this test only
  // pins the pack's own declared fields that make that example possible.
  const pack = getConventionPack("aws-workload-default");
  assert.equal(pack.abbreviations["deployment.environment"].production, "prod");
  assert.equal(pack.character_replacements._, "-");
  assert.equal(pack.separator, "-");
  assert.equal(pack.casing, "lower");
});

// --- Fidelity: azure-workload-default matches
// specification/convention-packs/azure-workload-default.md --------------------------

test("azure-workload-default: identity_defaults.deployment.platform defaults to azure", () => {
  const pack = getConventionPack("azure-workload-default");
  assert.equal(pack.identity_defaults.deployment.platform, "azure");
});

test("azure-workload-default: required_attributes matches the artifact's Required attributes section", () => {
  const pack = getConventionPack("azure-workload-default");
  assert.deepEqual(pack.required_attributes, [
    "organizational.system",
    "deployment.environment",
    "functional.resource_type",
  ]);
});

test("azure-workload-default: naming_component_order leads with the abbreviated resource type", () => {
  const pack = getConventionPack("azure-workload-default");
  assert.deepEqual(pack.naming_component_order, [
    "functional.resource_type",
    "organizational.system",
    "functional.service",
    "deployment.environment",
    "deployment.location",
    "deployment.instance",
  ]);
});

test("azure-workload-default: separator and casing", () => {
  const pack = getConventionPack("azure-workload-default");
  assert.equal(pack.separator, "-");
  assert.equal(pack.casing, "lower");
});

test("azure-workload-default: tag_projections match the artifact's Metadata projection example, in order", () => {
  const pack = getConventionPack("azure-workload-default");
  assert.deepEqual(Object.entries(pack.tag_projections), [
    ["app", "organizational.system"],
    ["env", "deployment.environment"],
    ["region", "deployment.location"],
    ["service", "functional.service"],
    ["component", "functional.component"],
    ["businessunit", "organizational.business_unit"],
    ["owner", "governance.owner"],
    ["managedby", "governance.managed_by"],
    ["costcenter", "governance.cost_center"],
  ]);
  // CAF recommends lowercase tag names; no Name tag, since every Azure type accepts a name.
  for (const key of Object.keys(pack.tag_projections)) {
    assert.equal(key, key.toLowerCase(), key);
  }
  // The protected attributes are never projected.
  for (const source of Object.values(pack.tag_projections)) {
    assert.ok(!pack.override_policy.protected_attributes.includes(source), source);
  }
});

test("every Azure pack shares azure-workload-default's tag_projections", () => {
  const base = getConventionPack("azure-workload-default").tag_projections;
  for (const id of ["azure-workload-compact", "azure-workload-underscore"]) {
    assert.deepEqual(getConventionPack(id).tag_projections, base, id);
  }
});

// --- Fidelity: azure-workload-compact matches
// specification/convention-packs/azure-workload-compact.md --------------------------

test("azure-workload-compact: naming_component_order drops service and location", () => {
  const pack = getConventionPack("azure-workload-compact");
  assert.deepEqual(pack.naming_component_order, [
    "functional.resource_type",
    "organizational.system",
    "deployment.environment",
    "deployment.instance",
  ]);
});

test("azure-workload-compact: abbreviates azure_key_vault to kv", () => {
  const pack = getConventionPack("azure-workload-compact");
  assert.equal(pack.abbreviations["functional.resource_type"].azure_key_vault, "kv");
});

// --- Fidelity: azure-workload-underscore matches
// specification/convention-packs/azure-workload-underscore.md ------------------------

test("azure-workload-underscore: separator is an underscore", () => {
  const pack = getConventionPack("azure-workload-underscore");
  assert.equal(pack.separator, "_");
});

test("azure-workload-underscore: abbreviates azure_compute_gallery to gal", () => {
  const pack = getConventionPack("azure-workload-underscore");
  assert.equal(pack.abbreviations["functional.resource_type"].azure_compute_gallery, "gal");
});

// --- Fidelity: aws-workload-compact matches
// specification/convention-packs/aws-workload-compact.md -----------------------------

test("aws-workload-compact: abbreviations match the artifact's Naming projection example", () => {
  const { "deployment.location": locations, ...abbreviations } =
    getConventionPack("aws-workload-compact").abbreviations;
  assert.deepEqual(abbreviations, {
    "deployment.environment": { production: "prod", staging: "stg", development: "dev" },
    "functional.resource_type": {
      aws_acm_certificate: "acm",
      aws_ami: "ami",
      aws_ami_copy: "amicopy",
      aws_ami_from_instance: "amiinst",
      aws_api_gateway_api_key: "apikey",
      aws_api_gateway_authorizer: "authorizer",
      aws_api_gateway_client_certificate: "clientcert",
      aws_api_gateway_domain_name: "domainv1",
      aws_api_gateway_domain_name_access_association: "domainassoc",
      aws_api_gateway_model: "model",
      aws_api_gateway_request_validator: "validator",
      aws_api_gateway_rest_api: "api",
      aws_api_gateway_stage: "stage",
      aws_api_gateway_usage_plan: "plan",
      aws_api_gateway_vpc_link: "vpclink",
      aws_apigatewayv2_api: "apiv2",
      aws_apigatewayv2_authorizer: "authv2",
      aws_apigatewayv2_domain_name: "domainv2",
      aws_apigatewayv2_model: "modelv2",
      aws_apigatewayv2_portal: "portal",
      aws_apigatewayv2_portal_product: "product",
      aws_apigatewayv2_stage: "stagev2",
      aws_apigatewayv2_vpc_link: "linkv2",
      aws_cloudfront_anycast_ip_list: "anycast",
      aws_cloudfront_cache_policy: "cache",
      aws_cloudfront_connection_function: "connfn",
      aws_cloudfront_connection_group: "conngrp",
      aws_cloudfront_distribution: "cf",
      aws_cloudfront_distribution_tenant: "tenant",
      aws_cloudfront_field_level_encryption_profile: "fleprofile",
      aws_cloudfront_function: "cffn",
      aws_cloudfront_key_group: "keygrp",
      aws_cloudfront_key_value_store: "kvs",
      aws_cloudfront_multitenant_distribution: "mtcf",
      aws_cloudfront_origin_access_control: "oac",
      aws_cloudfront_origin_request_policy: "originreq",
      aws_cloudfront_public_key: "pubkey",
      aws_cloudfront_realtime_log_config: "rtlog",
      aws_cloudfront_response_headers_policy: "headers",
      aws_cloudfront_trust_store: "trust",
      aws_cloudfront_vpc_origin: "origin",
      aws_cloudwatch_log_group: "log",
      aws_cloudwatch_metric_alarm: "alarm",
      aws_cognito_identity_pool: "identitypool",
      aws_cognito_user_group: "group",
      aws_cognito_user_pool: "userpool",
      aws_cognito_user_pool_client: "client",
      aws_cognito_user_pool_domain: "domain",
      aws_customer_gateway: "cgw",
      aws_dax_cluster: "dax",
      aws_dax_parameter_group: "daxparam",
      aws_dax_subnet_group: "daxsubnet",
      aws_db_cluster_snapshot: "clustersnap",
      aws_db_event_subscription: "dbevent",
      aws_db_instance: "dbi",
      aws_db_instance_automated_backup: "autobackup",
      aws_db_option_group: "dboption",
      aws_db_parameter_group: "dbparam",
      aws_db_proxy: "dbproxy",
      aws_db_proxy_default_target_group: "proxytarget",
      aws_db_proxy_endpoint: "proxyep",
      aws_db_security_group: "dbsecurity",
      aws_db_snapshot: "snap",
      aws_db_snapshot_copy: "snapcopy",
      aws_db_snapshot_tenant_database: "tenantsnap",
      aws_db_subnet_group: "dbsubnet",
      aws_default_network_acl: "defaultacl",
      aws_default_route_table: "defaultrtb",
      aws_default_security_group: "defaultsg",
      aws_default_subnet: "defaultsubnet",
      aws_default_vpc: "defaultvpc",
      aws_default_vpc_dhcp_options: "defaultdhcp",
      aws_dsql_cluster: "dsql",
      aws_dsql_stream: "dsqlstream",
      aws_dynamodb_backup: "ddbbackup",
      aws_dynamodb_global_secondary_index: "gsi",
      aws_dynamodb_global_table: "globalddb",
      aws_dynamodb_local_secondary_index: "lsi",
      aws_dynamodb_table: "ddb",
      aws_dynamodb_table_replica: "replica",
      aws_ebs_snapshot: "ebssnap",
      aws_ebs_snapshot_copy: "ebssnapcopy",
      aws_ebs_snapshot_import: "ebssnapimport",
      aws_ebs_volume: "ebs",
      aws_ebs_volume_copy: "ebscopy",
      aws_ec2_application_status_check: "appcheck",
      aws_ec2_capacity_block_reservation: "capblock",
      aws_ec2_capacity_manager_data_export: "capexport",
      aws_ec2_capacity_reservation: "capres",
      aws_ec2_capacity_reservation_fleet: "capfleet",
      aws_ec2_carrier_gateway: "cagw",
      aws_ec2_client_vpn_endpoint: "cvpn",
      aws_ec2_fleet: "fleet",
      aws_ec2_fpga_image: "afi",
      aws_ec2_host: "host",
      aws_ec2_instance_connect_endpoint: "eice",
      aws_ec2_instance_event_window: "eventwindow",
      aws_ec2_local_gateway_route_table: "lgwrtb",
      aws_ec2_local_gateway_route_table_virtual_interface_group_association: "lgwvifgrpassoc",
      aws_ec2_local_gateway_route_table_vpc_association: "lgwvpcassoc",
      aws_ec2_local_gateway_virtual_interface: "lgwvif",
      aws_ec2_local_gateway_virtual_interface_group: "lgwvifgrp",
      aws_ec2_managed_prefix_list: "pl",
      aws_ec2_network_insights_access_scope: "niscope",
      aws_ec2_network_insights_access_scope_analysis: "niscopeanalysis",
      aws_ec2_network_insights_analysis: "nianalysis",
      aws_ec2_network_insights_path: "nipath",
      aws_ec2_networking_flex_cost_allocation_policy: "fcapolicy",
      aws_ec2_public_ipv4_pool: "ipv4pool",
      aws_ec2_secondary_network: "secnet",
      aws_ec2_secondary_subnet: "secsubnet",
      aws_ec2_subnet_cidr_reservation: "cidrres",
      aws_ec2_traffic_mirror_filter: "tmfilter",
      aws_ec2_traffic_mirror_filter_rule: "tmrule",
      aws_ec2_traffic_mirror_session: "tmsession",
      aws_ec2_traffic_mirror_target: "tmtarget",
      aws_ec2_transit_gateway: "tgw",
      aws_ec2_transit_gateway_attachment: "tgwattach",
      aws_ec2_transit_gateway_connect: "tgwconnect",
      aws_ec2_transit_gateway_connect_peer: "tgwpeer",
      aws_ec2_transit_gateway_metering_policy: "tgwmetering",
      aws_ec2_transit_gateway_multicast_domain: "tgwmcast",
      aws_ec2_transit_gateway_network_function_attachment: "tgwnfa",
      aws_ec2_transit_gateway_peering_attachment: "tgwpeering",
      aws_ec2_transit_gateway_peering_attachment_accepter: "tgwpeeringaccept",
      aws_ec2_transit_gateway_policy_table: "tgwpolicy",
      aws_ec2_transit_gateway_route_table: "tgwrtb",
      aws_ec2_transit_gateway_vpc_attachment: "tgwvpc",
      aws_ec2_transit_gateway_vpc_attachment_accepter: "tgwvpcaccept",
      aws_ecs_capacity_provider: "ecscp",
      aws_ecs_cluster: "ecs",
      aws_ecs_express_gateway_service: "ecsexpress",
      aws_ecs_service: "ecssvc",
      aws_ecs_task_definition: "task",
      aws_ecs_task_set: "taskset",
      aws_egress_only_internet_gateway: "eigw",
      aws_eip: "eip",
      aws_eks_access_entry: "eksaccess",
      aws_eks_addon: "addon",
      aws_eks_capability: "ekscap",
      aws_eks_cluster: "eks",
      aws_eks_fargate_profile: "fargate",
      aws_eks_identity_provider_config: "eksidp",
      aws_eks_node_group: "nodegroup",
      aws_eks_pod_identity_association: "podidentity",
      aws_flow_log: "flowlog",
      aws_iam_group: "iamgroup",
      aws_iam_group_policy: "grouppolicy",
      aws_iam_instance_profile: "profile",
      aws_iam_openid_connect_provider: "oidc",
      aws_iam_policy: "policy",
      aws_iam_role: "role",
      aws_iam_role_policy: "rolepolicy",
      aws_iam_saml_provider: "saml",
      aws_iam_server_certificate: "servercert",
      aws_iam_user: "user",
      aws_iam_user_policy: "userpolicy",
      aws_iam_virtual_mfa_device: "mfa",
      aws_identitystore_group: "idgroup",
      aws_identitystore_user: "iduser",
      aws_instance: "ec2",
      aws_internet_gateway: "igw",
      aws_key_pair: "keypair",
      aws_kinesis_firehose_delivery_stream: "firehose",
      aws_kinesis_stream: "kinesis",
      aws_kinesisanalyticsv2_application: "flink",
      aws_kms_alias: "alias",
      aws_kms_key: "kms",
      aws_lambda_alias: "alias",
      aws_lambda_capacity_provider: "capacity",
      aws_lambda_code_signing_config: "signing",
      aws_lambda_event_source_mapping: "esm",
      aws_lambda_function: "lambda",
      aws_lambda_layer: "fnlayer",
      aws_lambda_layer_version: "layer",
      aws_lambda_layer_version_permission: "layersid",
      aws_lambda_microvm_image: "vmimage",
      aws_lambda_network_connector: "netconn",
      aws_lambda_permission: "sid",
      aws_lambda_runtime: "runtime",
      aws_lambda_runtime_alias: "rtalias",
      aws_lambda_runtime_version: "rtver",
      aws_lambda_web_function: "webfn",
      aws_lambda_web_function_endpoint: "webep",
      aws_launch_template: "lt",
      aws_lb: "lb",
      aws_nat_gateway: "nat",
      aws_network_acl: "nacl",
      aws_network_interface: "eni",
      aws_placement_group: "pg",
      aws_rds_blue_green_deployment: "bluegreen",
      aws_rds_branch: "dbbranch",
      aws_rds_capacity_reservation: "dbcapacity",
      aws_rds_cluster: "aurora",
      aws_rds_cluster_automated_backup: "clusterbackup",
      aws_rds_cluster_endpoint: "clusterep",
      aws_rds_cluster_group: "dbgroup",
      aws_rds_cluster_group_automated_backup: "groupbackup",
      aws_rds_cluster_group_snapshot: "groupsnap",
      aws_rds_cluster_instance: "auroradb",
      aws_rds_cluster_parameter_group: "clusterparam",
      aws_rds_cluster_snapshot_copy: "clustersnapcopy",
      aws_rds_custom_db_engine_version: "cev",
      aws_rds_data_group: "datagroup",
      aws_rds_data_group_endpoint: "dataep",
      aws_rds_export_task: "dbexport",
      aws_rds_global_cluster: "globaldb",
      aws_rds_integration: "dbintegration",
      aws_rds_multi_az_cluster: "multiaz",
      aws_rds_reserved_instance: "reserveddb",
      aws_rds_shard_group: "shard",
      aws_rds_tenant_database: "pdb",
      aws_route_table: "rtb",
      aws_s3_bucket: "s3",
      aws_secretsmanager_secret: "secret",
      aws_security_group: "sg",
      aws_sns_platform_application: "snsapp",
      aws_sns_topic: "sns",
      aws_sns_topic_fifo: "sns",
      aws_spot_fleet_request: "spotfleet",
      aws_spot_instance_request: "spot",
      aws_sqs_queue: "sqs",
      aws_sqs_queue_fifo: "sqs",
      aws_ssm_parameter: "param",
      aws_sso_instance: "sso",
      aws_ssoadmin_application: "ssoapp",
      aws_ssoadmin_permission_set: "pset",
      aws_ssoadmin_trusted_token_issuer: "issuer",
      aws_subnet: "subnet",
      aws_verifiedaccess_endpoint: "vaendpoint",
      aws_verifiedaccess_group: "vagroup",
      aws_verifiedaccess_instance: "vainstance",
      aws_verifiedaccess_trust_provider: "vatrust",
      aws_vpc: "vpc",
      aws_vpc_block_public_access_exclusion: "vpcbpa",
      aws_vpc_dhcp_options: "dhcp",
      aws_vpc_encryption_control: "vpcenc",
      aws_vpc_endpoint: "vpce",
      aws_vpc_endpoint_service: "vpces",
      aws_vpc_ipam: "ipam",
      aws_vpc_ipam_external_resource_verification_token: "ipamtoken",
      aws_vpc_ipam_internet_registry_association: "ipamirr",
      aws_vpc_ipam_pool: "ipampool",
      aws_vpc_ipam_pool_cidr_allocation: "ipamalloc",
      aws_vpc_ipam_prefix_list_resolver: "ipamplr",
      aws_vpc_ipam_prefix_list_resolver_target: "ipamplrtarget",
      aws_vpc_ipam_resource_discovery: "ipamrd",
      aws_vpc_ipam_resource_discovery_association: "ipamrdassoc",
      aws_vpc_ipam_scope: "ipamscope",
      aws_vpc_peering_connection: "pcx",
      aws_vpc_peering_connection_accepter: "pcxaccept",
      aws_vpc_route_server: "routeserver",
      aws_vpc_route_server_endpoint: "rsendpoint",
      aws_vpc_route_server_peer: "rspeer",
      aws_vpc_security_group_egress_rule: "sgegress",
      aws_vpc_security_group_ingress_rule: "sgingress",
      aws_vpn_concentrator: "vpnconc",
      aws_vpn_connection: "vpn",
      aws_vpn_gateway: "vgw",
    },
  });
  assert.equal(Object.keys(locations).length, 38);
  assert.equal(locations["eu-west-1"], "euw1");
  assert.equal(locations["us-east-1"], "use1");
});

test("aws-workload-compact: every Region abbreviation follows the artifact's rule and is unique", () => {
  const directions = {
    central: "c",
    east: "e",
    north: "n",
    northeast: "ne",
    northwest: "nw",
    south: "s",
    southeast: "se",
    west: "w",
  };
  const locations = getConventionPack("aws-workload-compact").abbreviations["deployment.location"];

  for (const [region, abbreviation] of Object.entries(locations)) {
    const parts = region.split("-");
    const number = parts.pop();
    const direction = directions[parts.pop()];
    const area = parts.map((part, index) => (index === 0 ? part : part[0])).join("");

    assert.equal(abbreviation, `${area}${direction}${number}`, region);
  }
  assert.equal(new Set(Object.values(locations)).size, Object.keys(locations).length);
});

test("aws-workload-compact: every field except id, abbreviations, and the FIFO overrides' abbreviations is identical to aws-workload-default", () => {
  const { id, abbreviations, naming_overrides, ...pack } =
    getConventionPack("aws-workload-compact");
  const {
    id: baseId,
    abbreviations: baseAbbreviations,
    naming_overrides: baseOverrides,
    ...base
  } = getConventionPack("aws-workload-default");
  assert.deepEqual(pack, base);

  const { aws_sns_topic_fifo, aws_sqs_queue_fifo, ...overrides } = naming_overrides;
  const {
    aws_sns_topic_fifo: baseTopicFifo,
    aws_sqs_queue_fifo: baseQueueFifo,
    ...baseRest
  } = baseOverrides;
  assert.deepEqual(overrides, baseRest);
  assert.deepEqual(Object.keys(naming_overrides), Object.keys(baseOverrides));
  // The compact pack abbreviates the FIFO resource types in its own table, so its overrides keep only the suffix.
  assert.deepEqual(aws_sns_topic_fifo, { suffix: ".fifo" });
  assert.deepEqual(aws_sqs_queue_fifo, { suffix: ".fifo" });
  assert.equal(baseTopicFifo.suffix, ".fifo");
  assert.equal(baseQueueFifo.suffix, ".fifo");
});

// --- Fidelity: aws-workload-scoped matches
// specification/convention-packs/aws-workload-scoped.md ------------------------------

test("aws-workload-scoped: requires deployment_scope and names it first", () => {
  const pack = getConventionPack("aws-workload-scoped");
  const base = getConventionPack("aws-workload-compact");

  assert.deepEqual(pack.required_attributes, [
    "organizational.system",
    "deployment.environment",
    "functional.resource_type",
    "deployment.deployment_scope",
  ]);
  assert.deepEqual(pack.naming_component_order, [
    "deployment.deployment_scope",
    ...base.naming_component_order,
  ]);
});

test("aws-workload-scoped: keeps the ECR override, adds the stage and domain overrides, and every other field except id is identical to aws-workload-compact", () => {
  const { id, required_attributes, naming_component_order, naming_overrides, ...pack } =
    getConventionPack("aws-workload-scoped");
  const {
    id: baseId,
    required_attributes: baseRequired,
    naming_component_order: baseOrder,
    naming_overrides: baseOverrides,
    ...base
  } = getConventionPack("aws-workload-compact");
  assert.deepEqual(pack, base);
  assert.deepEqual(naming_overrides, {
    aws_api_gateway_model: baseOverrides.aws_api_gateway_model,
    aws_apigatewayv2_model: baseOverrides.aws_apigatewayv2_model,
    aws_apigatewayv2_stage: baseOverrides.aws_apigatewayv2_stage,
    aws_dax_cluster: baseOverrides.aws_dax_cluster,
    aws_rds_custom_db_engine_version: baseOverrides.aws_rds_custom_db_engine_version,
    aws_rds_data_group: baseOverrides.aws_rds_data_group,
    aws_rds_tenant_database: baseOverrides.aws_rds_tenant_database,
    aws_api_gateway_stage: baseOverrides.aws_api_gateway_stage,
    aws_cognito_user_pool_domain: {
      naming_component_order: [
        "deployment.deployment_scope",
        ...baseOverrides.aws_cognito_user_pool_domain.naming_component_order,
      ],
    },
    aws_ecr_repository: baseOverrides.aws_ecr_repository,
  });
});

// --- Fidelity: aws-ssm-parameter-path matches
// specification/convention-packs/aws-ssm-parameter-path.md ---------------------------

test("aws-ssm-parameter-path: naming projection matches the artifact's YAML example", () => {
  const pack = getConventionPack("aws-ssm-parameter-path");
  assert.deepEqual(pack.naming_component_order, [
    "organizational.system",
    "deployment.environment",
    "functional.service",
    "functional.component",
    "deployment.instance",
  ]);
  assert.equal(pack.separator, "/");
  assert.equal(pack.prefix, "/");
  assert.equal(pack.casing, "lower");
});

test("aws-ssm-parameter-path: every non-naming field is identical to aws-workload-default", () => {
  const pack = getConventionPack("aws-ssm-parameter-path");
  const base = getConventionPack("aws-workload-default");
  for (const field of [
    "identity_defaults",
    "required_attributes",
    "abbreviations",
    "override_policy",
    "tag_projections",
  ]) {
    assert.deepEqual(pack[field], base[field], field);
  }
});

test("aws-ssm-parameter-path: declares no character_replacements", () => {
  assert.equal(getConventionPack("aws-ssm-parameter-path").character_replacements, undefined);
});
