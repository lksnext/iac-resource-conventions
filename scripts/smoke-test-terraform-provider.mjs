#!/usr/bin/env node
// End-to-end smoke test of the built Terraform provider binary: applies
// examples/terraform/provider/main.tf with a real Terraform CLI, using a development
// override that points at packages/adapters/terraform/dist, and checks the outputs.
//
// Requires `npm run provider:build` first, and `terraform` on PATH.
//
// Usage: node scripts/smoke-test-terraform-provider.mjs

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const providerDir = join(repoRoot, "packages", "adapters", "terraform", "dist");
const binaryName = `terraform-provider-conventions${process.platform === "win32" ? ".exe" : ""}`;

const EXPECTED_OUTPUTS = {
  names: {
    role: "lamassu-cloud-control-plane-prod-euw1-role",
    bucket: "lamassu-cloud-control-plane-prod-123456789012-eu-west-1-an",
    certificate: "lamassu-cloud-prod-use1-edge-acm",
  },
  valid: true,
  role_tags: {
    Project: "lamassu-cloud",
    Environment: "production",
    Service: "control-plane",
    Owner: "platform-team",
    ManagedBy: "terraform",
  },
};

const ALIAS_CONFIGURATION = `
terraform {
  required_providers {
    conventions = {
      source = "lksnext/conventions"
    }
  }
}

provider "conventions" {
  convention = "aws-workload-compact"

  shared_organizational_context = { system = "lamassu-cloud" }
  shared_deployment_context     = { environment = "production", location = "eu-west-1" }
}

provider "conventions" {
  alias      = "virginia"
  convention = "aws-workload-default"

  shared_organizational_context = { system = "lamassu-cloud" }
  shared_deployment_context     = { environment = "production", location = "us-east-1" }
}

data "conventions_name" "ireland" {
  resource_type = "aws_iam_role"
}

data "conventions_name" "virginia" {
  provider      = conventions.virginia
  resource_type = "aws_iam_role"
}

output "names" {
  value = [data.conventions_name.ireland.name, data.conventions_name.virginia.name]
}
`;

if (!existsSync(join(providerDir, binaryName))) {
  console.error(`${binaryName} not found in ${providerDir}; run "npm run provider:build" first.`);
  process.exit(1);
}

const workDir = mkdtempSync(join(tmpdir(), "iac-conventions-provider-smoke-"));
try {
  copyFileSync(
    join(repoRoot, "examples", "terraform", "provider", "main.tf"),
    join(workDir, "main.tf"),
  );

  // Forward slashes keep the path valid inside an HCL string on Windows too.
  const cliConfig = join(workDir, "dev.tfrc");
  writeFileSync(
    cliConfig,
    `provider_installation {
  dev_overrides {
    "lksnext/conventions" = "${providerDir.replaceAll("\\", "/")}"
  }
  direct {}
}
`,
  );

  const terraform = (cwd, ...args) => {
    console.log(`+ terraform ${args.join(" ")}`);
    return execFileSync("terraform", args, {
      cwd,
      env: { ...process.env, TF_CLI_CONFIG_FILE: cliConfig },
      encoding: "utf8",
    });
  };
  // A development override replaces `terraform init` for the overridden provider.
  const applyAndReadOutputs = (cwd) => {
    terraform(cwd, "apply", "-auto-approve", "-input=false", "-no-color");
    return JSON.parse(terraform(cwd, "output", "-json"));
  };

  const outputs = applyAndReadOutputs(workDir);
  for (const [name, expected] of Object.entries(EXPECTED_OUTPUTS)) {
    assert.deepEqual(outputs[name]?.value, expected, `output "${name}"`);
  }

  // Two provider configurations must keep separate Evaluation Contexts. Terraform
  // runs one provider process per configuration, which the Go test harness does not.
  const aliasDir = join(workDir, "alias");
  mkdirSync(aliasDir);
  writeFileSync(join(aliasDir, "main.tf"), ALIAS_CONFIGURATION);
  assert.deepEqual(applyAndReadOutputs(aliasDir).names.value, [
    "lamassu-cloud-prod-euw1-role",
    "lamassu-cloud-prod-us-east-1-aws-iam-role",
  ]);

  console.log("\nTerraform provider smoke test passed.");
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
