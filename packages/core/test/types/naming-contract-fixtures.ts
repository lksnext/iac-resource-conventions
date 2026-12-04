// Compile-time only contract fixtures for Specification v1.1 naming types.
//
// This file is never executed and is not part of the published package: it is
// type-checked with `noEmit` via ../../tsconfig.test.json, and
// packages/core/package.json#files restricts the published tarball to `dist/` only.
// It exists to prove, at compile time, that the closed canonical naming vocabulary
// and the closed casing vocabulary are enforced by the public contracts.

import type {
  CanonicalResourceIdentityAttribute,
  ConventionPack,
  NamingCasing,
  NamingComponentReference,
} from "../../src/model/index.js";

export const canonicalAttribute: CanonicalResourceIdentityAttribute = "organizational.system";
export const providerScopeIdReference: NamingComponentReference = "runtime.provider_scope_id";
export const namingCasing: NamingCasing = "lower";

export const conventionPackWithNaming: ConventionPack = {
  id: "test-pack",
  naming_component_order: ["organizational.system", "functional.service"],
  separator: "-",
  casing: "preserve",
  prefix: "/",
  suffix: "-an",
  abbreviations: {
    "deployment.environment": {
      production: "prod",
    },
  },
  character_replacements: { _: "-" },
  naming_overrides: {
    aws_ssm_parameter: {
      naming_component_order: ["organizational.system", "functional.service"],
      separator: "/",
      prefix: "/",
      character_replacements: {},
      additional_required_attributes: ["functional.service"],
    },
    aws_s3_bucket: {
      naming_component_order: ["organizational.system", "runtime.provider_scope_id"],
      suffix: "-an",
      abbreviations: { "deployment.environment": { production: "prod" } },
      additional_required_attributes: ["runtime.provider_scope_id"],
    },
  },
};

export const invalidNamingOverrideField: ConventionPack = {
  id: "test-pack",
  naming_overrides: {
    // @ts-expect-error -- casing stays pack-wide; an override cannot declare it.
    aws_s3_bucket: { casing: "upper" },
  },
};

// @ts-expect-error -- governance attributes are not valid naming references.
export const invalidNamingReference: CanonicalResourceIdentityAttribute = "governance.owner";

export const invalidProviderScopeIdAbbreviation: ConventionPack = {
  id: "test-pack",
  abbreviations: {
    // @ts-expect-error -- abbreviations are keyed by canonical attribute references only.
    "runtime.provider_scope_id": { "123456789012": "acct" },
  },
};

// @ts-expect-error -- the casing vocabulary is closed to preserve/lower/upper.
export const invalidNamingCasing: NamingCasing = "camel";

export const invalidAbbreviationShape: ConventionPack = {
  id: "test-pack",
  abbreviations: {
    // @ts-expect-error -- the old bare-string abbreviation shape is no longer valid.
    environment: "env",
  },
};
