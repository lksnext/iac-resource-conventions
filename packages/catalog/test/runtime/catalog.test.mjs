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
    "aws_api_gateway_authorizer",
    "aws_api_gateway_rest_api",
    "aws_api_gateway_stage",
    "aws_apigatewayv2_api",
    "aws_cloudfront_distribution",
    "aws_cloudfront_origin_access_control",
    "aws_cloudwatch_log_group",
    "aws_cloudwatch_metric_alarm",
    "aws_cognito_identity_pool",
    "aws_cognito_user_group",
    "aws_cognito_user_pool",
    "aws_cognito_user_pool_client",
    "aws_cognito_user_pool_domain",
    "aws_dynamodb_table",
    "aws_ecr_repository",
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
    "aws_kinesis_firehose_delivery_stream",
    "aws_kinesis_stream",
    "aws_kinesisanalyticsv2_application",
    "aws_kms_alias",
    "aws_kms_key",
    "aws_lambda_function",
    "aws_lambda_layer_version",
    "aws_lb",
    "aws_s3_bucket",
    "aws_secretsmanager_secret",
    "aws_sns_topic",
    "aws_sqs_queue",
    "aws_ssm_parameter",
    "aws_sso_instance",
    "aws_ssoadmin_application",
    "aws_ssoadmin_permission_set",
    "aws_ssoadmin_trusted_token_issuer",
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
