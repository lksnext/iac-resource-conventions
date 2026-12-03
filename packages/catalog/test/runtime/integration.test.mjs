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

function evaluateDefault(resourceType, service = "ingestion") {
  return evaluate({
    naming_request: {
      convention: "aws-workload-default",
      resource_type: resourceType,
      functional: { service },
    },
    convention_pack: getConventionPack("aws-workload-default"),
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
      shared_deployment_context: { environment: "production" },
    },
    resource_definition: getResourceDefinition(resourceType),
  });
}

function evaluateCompact(resourceType, service = "ingestion") {
  return evaluate({
    naming_request: {
      convention: "aws-workload-compact",
      resource_type: resourceType,
      functional: { service },
    },
    convention_pack: getConventionPack("aws-workload-compact"),
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
      shared_deployment_context: { environment: "production" },
    },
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
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
      shared_deployment_context: { environment: "production" },
    },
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
    aws_iam_role: "telemetry-platform-ingestion-prod-aws-iam-role",
    aws_lambda_function: "telemetry-platform-ingestion-prod-aws-lambda-function",
    aws_s3_bucket: "telemetry-platform-ingestion-prod-aws-s3-bucket",
    aws_ssm_parameter: "telemetry-platform-ingestion-prod-aws-ssm-parameter",
  };
  const awsTypes = listResourceTypes().filter((type) => type.startsWith("aws_"));
  assert.deepEqual(awsTypes, Object.keys(expected), "update this table for new AWS types");

  for (const [resourceType, name] of Object.entries(expected)) {
    const result = evaluateDefault(resourceType);

    assert.equal(result.outputs.name, name, resourceType);
    assert.equal(result.validation.valid, true, resourceType);
  }
});

test("integration: aws-workload-compact abbreviates every AWS resource type in the catalog", () => {
  const expected = {
    aws_acm_certificate: "telemetry-platform-ingestion-prod-acm",
    aws_iam_role: "telemetry-platform-ingestion-prod-role",
    aws_lambda_function: "telemetry-platform-ingestion-prod-lambda",
    aws_s3_bucket: "telemetry-platform-ingestion-prod-s3",
    aws_ssm_parameter: "telemetry-platform-ingestion-prod-param",
  };

  for (const [resourceType, name] of Object.entries(expected)) {
    const result = evaluateCompact(resourceType);
    assert.equal(result.outputs.name, name, resourceType);
    assert.equal(result.validation.valid, true, resourceType);
  }
  assert.equal(
    evaluateCompact("aws_acm_certificate").outputs.metadata.tags.Name,
    "telemetry-platform-ingestion-prod-acm",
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

  for (const resourceType of ["aws_iam_role", "aws_lambda_function", "aws_ssm_parameter"]) {
    assert.ok(literals(resourceType).includes("_"), resourceType);
  }
  assert.ok(!literals("aws_s3_bucket").includes("_"));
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
      tags: { Name: "lamassu-cloud-prod-us-east-1-edge-acm", Component: "edge" },
    },
    {
      functional: { service: "control-panel", component: "api" },
      location: "eu-west-1",
      tags: {
        Name: "lamassu-cloud-control-panel-prod-eu-west-1-api-acm",
        Service: "control-panel",
        Component: "api",
      },
    },
    {
      functional: { service: "pki", component: "api" },
      location: "eu-west-1",
      tags: { Name: "lamassu-cloud-pki-prod-eu-west-1-api-acm", Service: "pki", Component: "api" },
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

// --- aws_iam_role ------------------------------------------------------------------------

test("integration: aws_iam_role enforces its 64-character maximum", () => {
  assertEnforcesMaxLength("aws_iam_role", 64);
});

test("integration: aws_iam_role accepts a period in its name", () => {
  assert.equal(evaluateDefault("aws_iam_role", "a.b").validation.valid, true);
});

test("integration: only IAM reserves the aws: prefix for tag values", () => {
  const governance = { managed_by: "aws:cloudformation" };

  assert.deepEqual(
    evaluateTagged("aws_iam_role", governance).validation.failures.map((failure) => failure.code),
    ["tag-value-forbidden-prefix"],
  );
  assert.equal(evaluateTagged("aws_s3_bucket", governance).validation.valid, true);
});

// --- aws_lambda_function -----------------------------------------------------------------

test("integration: aws_lambda_function enforces its 64-character maximum", () => {
  assertEnforcesMaxLength("aws_lambda_function", 64);
});

test("integration: aws_lambda_function rejects a period in its name", () => {
  const result = evaluateDefault("aws_lambda_function", "a.b");

  assert.ok(result.validation.failures.some((failure) => failure.code === "character-constraint"));
});

// --- aws_s3_bucket -----------------------------------------------------------------------

test("integration: aws-workload-default reproduces the artifact's worked tag example", () => {
  const result = evaluate({
    naming_request: {
      convention: "aws-workload-default",
      resource_type: "aws_s3_bucket",
      functional: { service: "ingestion" },
      governance: { owner: "platform-team" },
    },
    convention_pack: getConventionPack("aws-workload-default"),
    evaluation_context: {
      shared_organizational_context: { system: "telemetry-platform" },
      shared_deployment_context: { environment: "production" },
    },
    resource_definition: getResourceDefinition("aws_s3_bucket"),
  });

  assert.deepEqual(result.outputs.metadata, {
    tags: {
      Project: "telemetry-platform",
      Environment: "production",
      Service: "ingestion",
      Owner: "platform-team",
    },
  });
});

test("integration: aws-workload-compact shortens an aws_s3_bucket name", () => {
  const compact = evaluateCompact("aws_s3_bucket");
  const defaultResult = evaluateDefault("aws_s3_bucket");

  assert.equal(compact.outputs.name, "telemetry-platform-ingestion-prod-s3");
  assert.equal(compact.validation.valid, true);
  assert.equal(defaultResult.outputs.name, "telemetry-platform-ingestion-prod-aws-s3-bucket");
  assert.equal(defaultResult.validation.valid, true);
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

function evaluateSsmParameterPath(system, instance) {
  return evaluate({
    naming_request: {
      convention: "aws-ssm-parameter-path",
      resource_type: "aws_ssm_parameter",
      functional: { component: "dns-validation" },
      deployment: { instance },
    },
    convention_pack: getConventionPack("aws-ssm-parameter-path"),
    evaluation_context: {
      shared_organizational_context: { system },
      shared_deployment_context: { environment: "development" },
    },
    resource_definition: getResourceDefinition("aws_ssm_parameter"),
  });
}

test("integration: aws-workload-default renders a valid flat aws_ssm_parameter name", () => {
  const result = evaluateSsmParameter("lamassu", "dns-validation");

  assert.equal(result.outputs.name, "lamassu-dev-dns-validation-aws-ssm-parameter");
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

test("integration: aws-ssm-parameter-path reproduces the consumer's hierarchical parameter name", () => {
  const result = evaluateSsmParameterPath("lamassu", "example-com");

  assert.equal(result.outputs.name, "/lamassu/dev/dns-validation/example-com");
  assert.equal(result.validation.valid, true);
  assert.deepEqual(result.outputs.metadata.tags, {
    Project: "lamassu",
    Environment: "development",
    Component: "dns-validation",
  });
});

test("integration: aws-ssm-parameter-path reports a reserved /aws path prefix", () => {
  const result = evaluateSsmParameterPath("aws-tools", "example-com");

  assert.equal(result.outputs.name, "/aws-tools/dev/dns-validation/example-com");
  assert.ok(result.validation.failures.some((failure) => failure.code === "forbidden-prefix"));
});

test("integration: aws-ssm-parameter-path keeps _ in caller-supplied values", () => {
  const result = evaluateSsmParameterPath("lamassu", "example_com");

  assert.equal(result.outputs.name, "/lamassu/dev/dns-validation/example_com");
  assert.equal(result.validation.valid, true);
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
