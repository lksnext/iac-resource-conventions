// The evaluation engine embedded in the Terraform provider binary (see ../README.md).
//
// scripts/build-engine.mjs bundles this module, with `core` and `catalog`, into one
// script that the provider runs in an embedded ECMAScript interpreter. It must
// therefore use the ECMAScript standard library only: no Node.js API.
//
// The Go side builds the request from a typed Terraform schema, so every attribute
// is already a string or an object, and an unset attribute is already omitted.

import { getConventionPack, getResourceDefinition } from "@lksnext/iac-conventions-catalog";
import {
  type ConventionResult,
  type EvaluationContext,
  evaluate,
  type NamingRequest,
} from "@lksnext/iac-conventions-core";

interface EngineRequest {
  readonly naming_request: NamingRequest;
  readonly evaluation_context: EvaluationContext;
}

type EngineResponse = { readonly result: ConventionResult } | { readonly error: string };

function respond({ naming_request, evaluation_context }: EngineRequest): EngineResponse {
  const { resource_type: resourceType, convention } = naming_request;

  const resourceDefinition =
    resourceType === undefined ? undefined : getResourceDefinition(resourceType);
  if (resourceDefinition === undefined) {
    return { error: `Unknown resource_type: "${resourceType}".` };
  }

  const conventionPack = convention === undefined ? undefined : getConventionPack(convention);
  if (conventionPack === undefined) {
    return { error: `Unknown convention: "${convention}".` };
  }

  return {
    result: evaluate({
      naming_request,
      evaluation_context,
      convention_pack: conventionPack,
      resource_definition: resourceDefinition,
    }),
  };
}

/**
 * Evaluates one `{ naming_request, evaluation_context }` request. Both arguments
 * and the return value are JSON text, the only type that crosses the Go boundary.
 * The response is `{ result }`, a Convention Result, or `{ error }` for an unknown
 * catalog key.
 */
export function evaluateRequest(requestJson: string): string {
  return JSON.stringify(respond(JSON.parse(requestJson) as EngineRequest));
}
