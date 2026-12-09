#!/usr/bin/env node
// Checks that the CLI and the Terraform provider support the same resources: every
// request in the provider's conformance corpus (every Convention Pack, with every
// resource type of its platform) must produce the same Convention Result, or the same
// error, through the CLI's own `evaluate` code as through the provider's embedded
// engine. The adapters must not depend on each other (IMPLEMENTATION.md#dependency-direction),
// so this check lives here, outside both packages.
//
// Requires `npm run build` first (the CLI's dist and the provider's conformance corpus).
//
// Usage: node scripts/check-cli-provider-parity.mjs

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { listConventionPackIds, listResourceTypes } from "@lksnext/iac-conventions-catalog";

const repoRoot = new URL("../", import.meta.url);
const cliInternal = new URL("packages/cli/dist/internal/", repoRoot);
const corpusPath = new URL(
  "packages/adapters/terraform/internal/engine/dist/conformance.json",
  repoRoot,
);

let parseEvaluateRequest;
let executeEvaluationRequest;
let corpus;
try {
  ({ parseEvaluateRequest } = await import(new URL("parse-evaluate-request.js", cliInternal)));
  ({ executeEvaluationRequest } = await import(
    new URL("execute-evaluation-request.js", cliInternal)
  ));
  corpus = JSON.parse(readFileSync(corpusPath, "utf8"));
} catch (error) {
  console.error(`${error.message}\nRun "npm run build" first.`);
  process.exit(1);
}

const evaluated = { resourceTypes: new Set(), conventions: new Set() };

for (const { request, response } of corpus) {
  const expected = JSON.parse(response);
  const { naming_request } = JSON.parse(request);

  let actual;
  try {
    actual = {
      result: JSON.parse(JSON.stringify(executeEvaluationRequest(parseEvaluateRequest(request)))),
    };
  } catch (error) {
    actual = { error: error.message };
  }

  assert.deepEqual(actual, expected, `CLI and provider differ for ${request}`);
  if (expected.result !== undefined) {
    evaluated.resourceTypes.add(naming_request.resource_type);
    evaluated.conventions.add(naming_request.convention);
  }
}

assert.deepEqual(
  [...evaluated.resourceTypes].sort(),
  [...listResourceTypes()].sort(),
  "the corpus must evaluate every catalog resource type",
);
assert.deepEqual(
  [...evaluated.conventions].sort(),
  [...listConventionPackIds()].sort(),
  "the corpus must evaluate every catalog Convention Pack",
);

console.log(
  `CLI and provider agree on ${corpus.length} requests: ${evaluated.resourceTypes.size} resource types, ${evaluated.conventions.size} Convention Packs.`,
);
