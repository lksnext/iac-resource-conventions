#!/usr/bin/env node
// Generates the two inputs of the provider's Go engine package, under
// internal/engine/dist/ (git-ignored, never edited by hand):
//
// - engine.js: src/engine.ts bundled with `core` and `catalog` into one script, which
//   the Go binary embeds and runs in an ECMAScript interpreter.
// - conformance.json: a corpus of requests, each with the response Node.js produces
//   for it from the unbundled packages. The Go tests replay it through the embedded
//   interpreter and require identical responses.
//
// Usage: node scripts/build-engine.mjs (after `tsc`, see package.json's `build`).

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  getConventionPack,
  getResourceDefinition,
  listConventionPackIds,
  listResourceTypes,
} from "@lksnext/iac-conventions-catalog";
import { build } from "esbuild";
import { evaluateRequest } from "../dist/engine.js";

const packageDir = fileURLToPath(new URL("..", import.meta.url));
const outputDir = path.join(packageDir, "internal", "engine", "dist");

const LOCATIONS = { aws: "eu-west-1", azure: "westeurope" };

/** Evaluation contexts and request fields chosen to reach every evaluator branch. */
function scenarios(location) {
  const context = {
    shared_organizational_context: {
      organization: "acme",
      business_unit: "platform",
      system: "telemetry-platform",
    },
    shared_deployment_context: {
      environment: "production",
      location,
      deployment_scope: "acme-data",
    },
    runtime_context: { provider_scope_id: "123456789012" },
  };

  return [
    {
      naming_request: {},
      evaluation_context: {
        shared_organizational_context: { system: "telemetry-platform" },
        shared_deployment_context: { environment: "production" },
      },
    },
    {
      naming_request: {
        functional: { service: "ingestion", component: "worker" },
        deployment: { instance: "blue_01" },
        governance: { owner: "platform-team", managed_by: "terraform", cost_center: "cc-42" },
      },
      evaluation_context: context,
    },
    {
      // Non-ASCII values: case conversion and Unicode character classes are where two
      // interpreters are most likely to differ. The component is Greek capitals ending
      // in sigma, whose lowercase form depends on its position.
      naming_request: {
        functional: { service: "Data_Ingestion", component: "\u039f\u0394\u039f\u03a3" },
        deployment: { instance: "İstanbul" },
        governance: {
          owner: "café ñu #1",
          managed_by: "aws:cloudformation",
          cost_center: "cc\u00a042",
        },
      },
      evaluation_context: {
        ...context,
        shared_organizational_context: { system: "Straße 😀" },
      },
    },
    {
      naming_request: { functional: { service: "x".repeat(600) } },
      evaluation_context: context,
    },
    {
      naming_request: {
        functional: { service: "ingestion" },
        overrides: {
          organizational: { organization: "other" },
          deployment: { location: "us-east-1", deployment_scope: "other-scope" },
          governance: { owner: "override-team" },
        },
      },
      evaluation_context: context,
    },
    { naming_request: {}, evaluation_context: {} },
  ];
}

function conformanceRequests() {
  const requests = [];
  for (const convention of listConventionPackIds()) {
    const platform = getConventionPack(convention).identity_defaults?.deployment?.platform;
    for (const resourceType of listResourceTypes()) {
      if (getResourceDefinition(resourceType).platform !== platform) {
        continue;
      }
      for (const scenario of scenarios(LOCATIONS[platform])) {
        requests.push({
          ...scenario,
          naming_request: { convention, resource_type: resourceType, ...scenario.naming_request },
        });
      }
    }
  }
  const evaluation_context = {};
  requests.push(
    {
      naming_request: { convention: "aws-workload-default", resource_type: "nope" },
      evaluation_context,
    },
    { naming_request: { convention: "nope", resource_type: "aws_iam_role" }, evaluation_context },
  );
  return requests;
}

mkdirSync(outputDir, { recursive: true });

await build({
  entryPoints: [path.join(packageDir, "src", "engine.ts")],
  outfile: path.join(outputDir, "engine.js"),
  bundle: true,
  format: "iife",
  globalName: "iacConventions",
  platform: "neutral",
  target: "es2020",
  legalComments: "none",
  logLevel: "warning",
});

const corpus = conformanceRequests().map((request) => {
  const requestJson = JSON.stringify(request);
  return { request: requestJson, response: evaluateRequest(requestJson) };
});
writeFileSync(path.join(outputDir, "conformance.json"), `${JSON.stringify(corpus)}\n`);

console.log(`Wrote engine.js and conformance.json (${corpus.length} requests) to ${outputDir}`);
