#!/usr/bin/env node

// Enforces the repository's dependency license allowlist policy.
//
// Uses license-checker-rseidelsohn (a local devDependency, not installed globally)
// to inventory every SPDX license expression present in the installed dependency
// tree, then checks each one against the allowlists in scripts/license-policy.mjs.
// Node.js built-ins only besides that one dependency; no shell-specific tooling, so
// this runs the same way on Linux, macOS, Windows, the Dev Container, and CI.
//
// Usage:
//   node scripts/check-licenses.mjs               Check every dependency (dev + production).
//   node scripts/check-licenses.mjs --production   Check only production dependencies.
//   node scripts/check-licenses.mjs --report       Print the full inventory; never fails.
//
// See CONTRIBUTING.md#dependency-license-compliance for the policy this enforces,
// including how to review and extend the allowlists.

import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { effectiveLicense, findViolations, runLicenseChecker } from "./license-policy.mjs";

const scriptDir = fileURLToPath(new URL(".", import.meta.url));
const repoRoot = join(scriptDir, "..");

const args = process.argv.slice(2);
const productionOnly = args.includes("--production");
const reportOnly = args.includes("--report");

function main() {
  runLicenseChecker({ start: repoRoot, productionOnly })
    .then((packages) => {
      const entries = Object.entries(packages).sort(([a], [b]) => a.localeCompare(b));

      if (reportOnly) {
        for (const [packageId, info] of entries) {
          console.log(`${packageId}\t${effectiveLicense(packageId, info) ?? "UNKNOWN"}`);
        }
        return;
      }

      const violations = findViolations(packages, { productionOnly });
      const scopeLabel = productionOnly ? "production" : "all (production + development)";
      console.log(`Checked ${entries.length} ${scopeLabel} dependencies for license compliance.`);

      if (violations.length > 0) {
        console.error(
          `\n${violations.length} package(s) have a disallowed or unrecognized license:\n`,
        );
        for (const { packageId, license } of violations) {
          console.error(`  - ${packageId}: ${license}`);
        }
        console.error(
          "\nIf this license is actually acceptable, add it to the allowlist in " +
            "scripts/license-policy.mjs after manual review (see " +
            "CONTRIBUTING.md#dependency-license-compliance). Do not add a package solely " +
            "because this check would otherwise pass — verify its use and distribution " +
            "model are compatible with this project.",
        );
        process.exitCode = 1;
        return;
      }

      console.log("All dependency licenses are allowed.");
    })
    .catch((error) => {
      console.error("Failed to run license-checker-rseidelsohn:", error.message);
      process.exitCode = 1;
    });
}

main();
