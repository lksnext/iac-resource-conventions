// Regression tests for the dependency license policy in scripts/license-policy.mjs: WTFPL is
// accepted for development dependencies only (IMPLEMENTATION.md#recorded-exceptions).
//
// The end-to-end tests run license-checker-rseidelsohn, the tool behind `npm run licenses:check`
// and `npm run licenses:production`, over small installed-dependency fixtures in a temporary
// directory, so they test the real inventory, not a hand-written one.

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  ALLOWED_LICENSES,
  DEV_ONLY_ALLOWED_LICENSES,
  findViolations,
  isExpressionAllowed,
  runLicenseChecker,
} from "./license-policy.mjs";

const fixtureRoots = [];

after(() => {
  for (const root of fixtureRoots) {
    rmSync(root, { recursive: true, force: true });
  }
});

function writeJson(path, value) {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

/**
 * Installs a private project into a temporary directory: `dependencies` and `devDependencies`
 * map a package name to its license, and `requires` maps a package name to the names it depends on.
 */
function installProject({ dependencies = {}, devDependencies = {}, requires = {} }) {
  const root = mkdtempSync(join(tmpdir(), "license-policy-"));
  fixtureRoots.push(root);

  const names = (licenses) => Object.fromEntries(Object.keys(licenses).map((n) => [n, "1.0.0"]));
  writeJson(join(root, "package.json"), {
    name: "fixture",
    version: "1.0.0",
    private: true,
    dependencies: names(dependencies),
    devDependencies: names(devDependencies),
  });
  for (const [name, license] of Object.entries({ ...dependencies, ...devDependencies })) {
    writeJson(join(root, "node_modules", name, "package.json"), {
      name,
      version: "1.0.0",
      license,
      dependencies: names(Object.fromEntries((requires[name] ?? []).map((n) => [n, ""]))),
    });
  }
  return root;
}

async function violationsFor(project, productionOnly) {
  const packages = await runLicenseChecker({ start: installProject(project), productionOnly });
  return findViolations(packages, { productionOnly }).map(({ packageId }) => packageId);
}

// --- The allowlists ---------------------------------------------------------------------------

test("WTFPL is allowed for development dependencies and not for production ones", () => {
  assert.ok(DEV_ONLY_ALLOWED_LICENSES.has("WTFPL"));
  assert.ok(!ALLOWED_LICENSES.has("WTFPL"));
});

test("no license is on both allowlists, so the dev-only list never widens the production one", () => {
  for (const license of DEV_ONLY_ALLOWED_LICENSES) {
    assert.ok(!ALLOWED_LICENSES.has(license), license);
  }
});

test("a WTFPL expression follows the production allowlist unless the scope is development", () => {
  const production = ALLOWED_LICENSES;
  const everything = new Set([...ALLOWED_LICENSES, ...DEV_ONLY_ALLOWED_LICENSES]);

  assert.equal(isExpressionAllowed("WTFPL", everything), true);
  assert.equal(isExpressionAllowed("WTFPL", production), false);
  assert.equal(isExpressionAllowed("(MIT AND WTFPL)", everything), true);
  assert.equal(isExpressionAllowed("(MIT AND WTFPL)", production), false);
  assert.equal(isExpressionAllowed("(WTFPL OR MIT)", production), true);
});

test("the exception is narrow: other licenses stay rejected in both scopes", () => {
  const everything = new Set([...ALLOWED_LICENSES, ...DEV_ONLY_ALLOWED_LICENSES]);

  for (const license of ["GPL-3.0-only", "AGPL-3.0-only", "UNLICENSED", "SEE LICENSE IN LICENSE"]) {
    assert.equal(isExpressionAllowed(license, everything), false, license);
  }
});

// --- The real inventory -----------------------------------------------------------------------

test("licenses:check accepts a WTFPL devDependency", async () => {
  const project = {
    dependencies: { "prod-mit": "MIT" },
    devDependencies: { "dev-wtfpl": "WTFPL" },
  };

  assert.deepEqual(await violationsFor(project, false), []);
});

test("licenses:production does not see a devDependency, so WTFPL there passes", async () => {
  const project = {
    dependencies: { "prod-mit": "MIT" },
    devDependencies: { "dev-wtfpl": "WTFPL" },
  };

  assert.deepEqual(await violationsFor(project, true), []);
});

// `licenses:check` applies one allowlist to every package, so it cannot tell a production
// dependency from a development one; `licenses:production`, which CI runs as well, is the gate
// that rejects a dev-only license in the production dependency tree.

test("licenses:production rejects a WTFPL production dependency", async () => {
  const project = { dependencies: { "prod-wtfpl": "WTFPL" }, devDependencies: {} };

  assert.deepEqual(await violationsFor(project, true), ["prod-wtfpl@1.0.0"]);
});

test("licenses:production rejects a WTFPL package that a production dependency requires", async () => {
  const project = {
    dependencies: { "prod-mit": "MIT", "transitive-wtfpl": "WTFPL" },
    requires: { "prod-mit": ["transitive-wtfpl"] },
  };

  assert.deepEqual(await violationsFor(project, true), ["transitive-wtfpl@1.0.0"]);
});

test("a package that is both a devDependency and required by a production dependency is rejected", async () => {
  const project = {
    dependencies: { "prod-mit": "MIT" },
    devDependencies: { "shared-wtfpl": "WTFPL" },
    requires: { "prod-mit": ["shared-wtfpl"] },
  };

  assert.deepEqual(await violationsFor(project, true), ["shared-wtfpl@1.0.0"]);
});

// --- This repository --------------------------------------------------------------------------

test("@cspell/dict-django is a development dependency in the lockfile", () => {
  const lock = JSON.parse(
    readFileSync(fileURLToPath(new URL("../package-lock.json", import.meta.url)), "utf8"),
  );
  const entry = lock.packages["node_modules/@cspell/dict-django"];

  assert.ok(entry, "expected @cspell/dict-django in the lockfile");
  assert.equal(entry.dev, true);
});
