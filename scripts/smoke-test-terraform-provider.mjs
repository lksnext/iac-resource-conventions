#!/usr/bin/env node
// End-to-end smoke test of the built Terraform provider binary: applies
// examples/terraform/provider/main.tf with a real Terraform CLI, using a development
// override that points at packages/adapters/terraform/dist, and checks the outputs.
// Then installs the packaged zip from packages/adapters/terraform/dist/release through a
// filesystem mirror and checks that Terraform computes the h1 hash the package tool
// recorded, which is what the provider network mirror serves.
//
// Requires `npm run provider:build` and `npm run provider:package` first, and `terraform`
// on PATH.
//
// Usage: node scripts/smoke-test-terraform-provider.mjs

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const providerDir = join(repoRoot, "packages", "adapters", "terraform", "dist");
const releaseDir = join(providerDir, "release");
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
const fragmentName = existsSync(releaseDir)
  ? readdirSync(releaseDir).find((name) => name.endsWith("_mirror.json"))
  : undefined;
if (fragmentName === undefined) {
  console.error(`no *_mirror.json in ${releaseDir}; run "npm run provider:package" first.`);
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

  // The packaged zip must install through a mirror with the recorded h1 hash. A packed
  // filesystem mirror has the layout HOSTNAME/NAMESPACE/TYPE/<zip>; the network mirror
  // on GitHub Pages serves the same zip and hash.
  const version = fragmentName.slice(
    "terraform-provider-conventions_".length,
    -"_mirror.json".length,
  );
  const fragment = JSON.parse(readFileSync(join(releaseDir, fragmentName), "utf8"));
  const platform = `${{ linux: "linux", darwin: "darwin", win32: "windows" }[process.platform]}_${{ x64: "amd64", arm64: "arm64" }[process.arch]}`;
  const archive = fragment.archives[platform];
  assert.ok(archive, `mirror fragment has no archive for ${platform}`);
  const zipName = archive.url.split("/").pop();

  const mirrorDir = join(workDir, "mirror", "registry.terraform.io", "lksnext", "conventions");
  mkdirSync(mirrorDir, { recursive: true });
  copyFileSync(join(releaseDir, zipName), join(mirrorDir, zipName));
  const mirrorWorkDir = join(workDir, "from-mirror");
  mkdirSync(mirrorWorkDir);
  writeFileSync(
    join(mirrorWorkDir, "main.tf"),
    readFileSync(join(workDir, "main.tf"), "utf8").replace(
      'source = "lksnext/conventions"',
      `source  = "lksnext/conventions"\n      version = "${version}"`,
    ),
  );
  const mirrorConfig = join(workDir, "mirror.tfrc");
  writeFileSync(
    mirrorConfig,
    `provider_installation {
  filesystem_mirror {
    path    = "${join(workDir, "mirror").replaceAll("\\", "/")}"
    include = ["registry.terraform.io/lksnext/conventions"]
  }
  direct {
    exclude = ["registry.terraform.io/lksnext/conventions"]
  }
}
`,
  );
  console.log("+ terraform init (filesystem mirror)");
  execFileSync("terraform", ["init", "-input=false", "-no-color"], {
    cwd: mirrorWorkDir,
    env: { ...process.env, TF_CLI_CONFIG_FILE: mirrorConfig },
    encoding: "utf8",
  });
  const lock = readFileSync(join(mirrorWorkDir, ".terraform.lock.hcl"), "utf8");
  assert.match(lock, new RegExp(`version\\s+= "${version.replaceAll(".", "\\.")}"`));
  assert.ok(lock.includes(`"${archive.hashes[0]}"`), `lock file lacks ${archive.hashes[0]}`);

  console.log("\nTerraform provider smoke test passed.");
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
