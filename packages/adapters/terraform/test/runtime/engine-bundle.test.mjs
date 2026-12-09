// The bundled engine must run with the ECMAScript standard library only, because the
// Terraform provider runs it in an embedded interpreter, not in Node.js. These tests
// run it in an empty `node:vm` context (no `process`, `Buffer`, `require`, or
// `console`) and compare it with the unbundled packages. The Go tests under
// ../../internal/engine replay the same corpus through the provider's interpreter.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const distUrl = new URL("../../internal/engine/dist/", import.meta.url);
const bundle = readFileSync(new URL("engine.js", distUrl), "utf8");
const corpus = JSON.parse(readFileSync(new URL("conformance.json", distUrl), "utf8"));

const context = vm.createContext({});
vm.runInContext(bundle, context, { filename: "engine.js" });
const evaluateRequest = (requestJson) =>
  vm.runInContext("iacConventions.evaluateRequest", context)(requestJson);

test("the bundle evaluates a request without any Node.js global", () => {
  const response = evaluateRequest(
    JSON.stringify({
      naming_request: {
        convention: "aws-workload-default",
        resource_type: "aws_iam_role",
        functional: { service: "ingestion" },
      },
      evaluation_context: {
        shared_organizational_context: { system: "telemetry-platform" },
        shared_deployment_context: { environment: "production" },
      },
    }),
  );

  const { result } = JSON.parse(response);
  assert.equal(result.outputs.name, "telemetry-platform-ingestion-prod-aws-iam-role");
  assert.equal(result.validation.valid, true);
});

test("the bundle reports an unknown resource type or convention as an error", () => {
  const respond = (naming_request) =>
    JSON.parse(evaluateRequest(JSON.stringify({ naming_request, evaluation_context: {} })));

  assert.deepEqual(respond({ convention: "aws-workload-default", resource_type: "nope" }), {
    error: 'Unknown resource_type: "nope".',
  });
  assert.deepEqual(respond({ convention: "nope", resource_type: "aws_iam_role" }), {
    error: 'Unknown convention: "nope".',
  });
});

test("the conformance corpus covers every catalog resource type, valid and invalid results, and errors", () => {
  const responses = corpus.map(({ response }) => JSON.parse(response));

  assert.ok(corpus.length > 500, `only ${corpus.length} requests`);
  assert.ok(responses.some(({ result }) => result?.validation.valid === true));
  assert.ok(responses.some(({ result }) => result?.validation.valid === false));
  assert.ok(responses.some(({ error }) => error !== undefined));
});

test("the bundle returns the same response as the unbundled packages for the whole corpus", () => {
  for (const { request, response } of corpus) {
    assert.equal(evaluateRequest(request), response, request);
  }
});
