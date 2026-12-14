// The repository's dependency license policy: the allowlists, and the functions that apply them
// to an inventory produced by license-checker-rseidelsohn. scripts/check-licenses.mjs is the
// command-line wrapper; scripts/license-policy.test.mjs tests the policy.
//
// See CONTRIBUTING.md#dependency-license-compliance and
// IMPLEMENTATION.md#dependency-license-validation for the policy this enforces, including how to
// review and extend the allowlists below.

import { init } from "license-checker-rseidelsohn";

// SPDX license identifiers allowed for any dependency, production or development.
// This list was verified against the repository's actual dependency tree (not
// assumed) — see CONTRIBUTING.md#dependency-license-compliance for the review
// process. Extend it only after manually confirming a new license's terms are
// compatible with this Apache-2.0 project.
export const ALLOWED_LICENSES = new Set([
  "MIT",
  "ISC",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "0BSD",
  "CC0-1.0",
  "BlueOak-1.0.0",
  // Python Software Foundation's permissive license, used by `argparse` (a
  // faithful port of Python's own argparse module) — OSI-approved, permissive.
  "Python-2.0",
  // Creative Commons Attribution-only license, used by `spdx-exceptions` for a
  // bundled JSON data file (not code) of SPDX license-exception text.
  "CC-BY-3.0",
]);

// SPDX identifiers allowed only for devDependencies — never acceptable for a
// production dependency, because these are share-alike/content/public-domain-style
// licenses used here only for local developer tooling (for example spell-check
// dictionaries), not for any code shipped to consumers. `WTFPL` is a maintainer-approved
// exception for `@cspell/dict-django`; see IMPLEMENTATION.md#recorded-exceptions.
export const DEV_ONLY_ALLOWED_LICENSES = new Set(["CC-BY-SA-4.0", "WTFPL"]);

// Manual overrides for packages whose license metadata license-checker cannot
// resolve to a clean SPDX identifier on its own. Each entry was verified
// directly against that package's own `package.json`/LICENSE file. Keyed by
// `name@version` so a version bump requires re-verifying the override instead
// of silently carrying it forward.
export const LICENSE_OVERRIDES = {
  "@cspell/dict-en-common-misspellings@2.1.13": "CC-BY-SA-4.0",
};

// This repository's own workspace packages report `UNLICENSED` because they
// are `"private": true` placeholders with no `license` field yet — they are
// not third-party dependencies, so `excludePrivatePackages` removes them from
// the report entirely rather than allowlisting `UNLICENSED` itself, which
// must otherwise remain treated as unacceptable.

/**
 * Splits a (non-nested) SPDX license expression into its parts and combinator.
 * The dependency tree here only contains simple `A`, `A OR B`, and `(A AND B)`
 * forms — no nested expressions — so a full SPDX expression parser is not
 * needed.
 */
export function parseSpdxExpression(expression) {
  const cleaned = expression.replace(/[()]/g, "").trim();
  if (cleaned.includes(" AND ")) {
    return { operator: "AND", identifiers: cleaned.split(" AND ").map((part) => part.trim()) };
  }
  if (cleaned.includes(" OR ")) {
    return { operator: "OR", identifiers: cleaned.split(" OR ").map((part) => part.trim()) };
  }
  return { operator: "SINGLE", identifiers: [cleaned] };
}

export function isExpressionAllowed(expression, allowedLicenses) {
  const { operator, identifiers } = parseSpdxExpression(expression);
  if (operator === "AND") {
    return identifiers.every((identifier) => allowedLicenses.has(identifier));
  }
  return identifiers.some((identifier) => allowedLicenses.has(identifier));
}

/** The licenses acceptable for a scope: production dependencies only, or every dependency. */
export function allowedLicensesForScope(productionOnly) {
  return productionOnly
    ? ALLOWED_LICENSES
    : new Set([...ALLOWED_LICENSES, ...DEV_ONLY_ALLOWED_LICENSES]);
}

/** The license the policy applies to a package: a manual override, or the reported one. */
export function effectiveLicense(packageId, info) {
  return LICENSE_OVERRIDES[packageId] ?? info.licenses;
}

/** The packages in an inventory whose license is missing or not allowed for the scope. */
export function findViolations(packages, { productionOnly }) {
  const allowedForScope = allowedLicensesForScope(productionOnly);
  const violations = [];

  for (const [packageId, info] of Object.entries(packages)) {
    const license = effectiveLicense(packageId, info);

    if (!license || !isExpressionAllowed(license, allowedForScope)) {
      violations.push({ packageId, license: license ?? "UNKNOWN" });
    }
  }
  return violations.sort((a, b) => a.packageId.localeCompare(b.packageId));
}

/** Inventories the dependencies installed under `start`; `productionOnly` leaves out devDependencies. */
export function runLicenseChecker({ start, productionOnly }) {
  return new Promise((resolve, reject) => {
    init({ start, production: productionOnly, excludePrivatePackages: true }, (error, packages) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(packages);
    });
  });
}
