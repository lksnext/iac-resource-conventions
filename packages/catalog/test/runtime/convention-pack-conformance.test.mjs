// Runtime tests for the internal Convention Pack conformance validator (Milestone 4.2).
// See docs/architecture/convention-pack-catalog.md#conformance and
// packages/catalog/src/internal/validate-convention-pack.ts.
//
// `validateConventionPack`/`validateCatalogConventionPackEntries` are internal-only
// (never exported from the package root — see packages/catalog/src/index.ts), so this
// file imports them directly from the built `dist/internal/` output, the same way
// `test/runtime/conformance.test.mjs` does for the Resource Definition validator.

import assert from "node:assert/strict";
import { test } from "node:test";
import { getConventionPack, listConventionPackIds } from "../../dist/index.js";
import {
  validateCatalogConventionPackEntries,
  validateConventionPack,
} from "../../dist/internal/validate-convention-pack.js";

// --- The current catalog is conformant -----------------------------------------------

test("every current ConventionPack passes conformance validation with zero issues", () => {
  for (const conventionPackId of listConventionPackIds()) {
    const pack = getConventionPack(conventionPackId);
    assert.deepEqual(
      validateConventionPack(pack),
      [],
      `${conventionPackId}: expected zero conformance issues`,
    );
  }
});

test("the current catalog registration passes validateCatalogConventionPackEntries with zero issues", () => {
  const entries = listConventionPackIds().map((key) => ({ key, pack: getConventionPack(key) }));
  assert.deepEqual(validateCatalogConventionPackEntries(entries), []);
});

// --- Negative fixtures ------------------------------------------------------------------

function fixture(overrides) {
  return { id: "test-pack", ...overrides };
}

test("a tag_projections source outside the metadata source reference vocabulary is reported", () => {
  const issues = validateConventionPack(
    fixture({ tag_projections: { Project: "organizational.system", Cost: "governance.budget" } }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "tag_projections.Cost",
      message: '"governance.budget" is not a metadata source reference',
    },
  ]);
});

test("tag_projections object entries with an invalid source or non-boolean condition are reported", () => {
  const issues = validateConventionPack(
    fixture({
      tag_projections: {
        Name: { source: "outputs.id" },
        Owner: { source: "governance.owner", only_when_resource_accepts_no_name: "yes" },
        Ok: { source: "outputs.name", only_when_resource_accepts_no_name: true },
      },
    }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "tag_projections.Name.source",
      message: '"outputs.id" is not a metadata source reference',
    },
    {
      convention_pack_id: "test-pack",
      path: "tag_projections.Owner.only_when_resource_accepts_no_name",
      message: "must be a boolean when declared",
    },
  ]);
});

test("an empty tag_projections key is reported", () => {
  const issues = validateConventionPack(
    fixture({ tag_projections: { "": "organizational.system" } }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "tag_projections.",
      message: "tag key must not be empty",
    },
  ]);
});

test("tag_projections using Resource Identity and Governance Context references pass", () => {
  assert.deepEqual(
    validateConventionPack(
      fixture({
        tag_projections: {
          Project: "organizational.system",
          Owner: "governance.owner",
          ManagedBy: "governance.managed_by",
          CostCenter: "governance.cost_center",
          Profile: "governance.profile",
          Name: "outputs.name",
        },
      }),
    ),
    [],
  );
});

test("a naming_component_order reference outside the canonical vocabulary is reported", () => {
  const issues = validateConventionPack(
    fixture({ naming_component_order: ["organizational.system", "functional.not_a_real_field"] }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "naming_component_order[1]",
      message:
        '"functional.not_a_real_field" is not a canonical Resource Identity attribute reference',
    },
  ]);
});

test("a naming_component_order duplicate reference is reported", () => {
  const issues = validateConventionPack(
    fixture({
      naming_component_order: ["organizational.system", "organizational.system"],
    }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "naming_component_order[1]",
      message: '"organizational.system" is referenced more than once',
    },
  ]);
});

test("naming_component_order with every reference present and unique passes", () => {
  assert.deepEqual(
    validateConventionPack(
      fixture({
        naming_component_order: ["organizational.system", "functional.service"],
      }),
    ),
    [],
  );
});

test("naming_overrides report unknown and duplicate naming component references", () => {
  const issues = validateConventionPack(
    fixture({
      naming_overrides: {
        aws_ecr_repository: {
          naming_component_order: [
            "organizational.system",
            "functional.not_a_real_field",
            "organizational.system",
          ],
        },
      },
    }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.naming_component_order[1]",
      message:
        '"functional.not_a_real_field" is not a canonical Resource Identity attribute reference',
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.naming_component_order[2]",
      message: '"organizational.system" is referenced more than once',
    },
  ]);
});

test("naming_overrides validate additional required Resource Identity and Governance Context references", () => {
  const issues = validateConventionPack(
    fixture({
      naming_overrides: {
        aws_ecr_repository: {
          additional_required_attributes: [
            "functional.not_a_real_field",
            "outputs.name",
            "",
            "governance.owner",
          ],
        },
      },
    }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.additional_required_attributes[0]",
      message:
        '"functional.not_a_real_field" is not a resolvable Resource Identity or Governance Context attribute reference',
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.additional_required_attributes[1]",
      message:
        '"outputs.name" is not a resolvable Resource Identity or Governance Context attribute reference',
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.additional_required_attributes[2]",
      message: "must not be empty",
    },
  ]);
});

test("naming_overrides report malformed fields and unsupported keys", () => {
  const issues = validateConventionPack(
    fixture({
      naming_overrides: {
        aws_ecr_repository: {
          naming_component_order: "organizational.system",
          separator: 1,
          prefix: null,
          character_replacements: ["-"],
          additional_required_attributes: "functional.service",
          casing: "lower",
        },
      },
    }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.naming_component_order",
      message: "must be an array",
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.separator",
      message: "must be a string",
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.prefix",
      message: "must be a string",
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.character_replacements",
      message: "must be an object",
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.additional_required_attributes",
      message: "must be an array",
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.casing",
      message: '"casing" is not a supported naming override field',
    },
  ]);
});

test("naming_overrides validate character replacement entries", () => {
  const issues = validateConventionPack(
    fixture({
      naming_overrides: {
        aws_ecr_repository: {
          character_replacements: { ab: "-", _: 1 },
        },
      },
    }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.character_replacements.ab",
      message: "key must be exactly one Unicode code point",
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_ecr_repository.character_replacements._",
      message: "must be a string",
    },
  ]);
});

test("naming_overrides report malformed mappings, empty resource types, and non-object entries", () => {
  assert.deepEqual(validateConventionPack(fixture({ naming_overrides: [] })), [
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides",
      message: "must be an object keyed by resource type",
    },
  ]);
  assert.deepEqual(validateConventionPack(fixture({ naming_overrides: { "": null } })), [
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.",
      message: "resource type key must not be empty",
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.",
      message: "must be an object",
    },
  ]);
});

test("a valid naming override can explicitly clear replacements and require a governance attribute", () => {
  assert.deepEqual(
    validateConventionPack(
      fixture({
        naming_overrides: {
          aws_ecr_repository: {
            naming_component_order: [],
            separator: "",
            prefix: "",
            character_replacements: {},
            additional_required_attributes: ["governance.owner"],
          },
        },
      }),
    ),
    [],
  );
});

test("runtime.provider_scope_id is a valid naming component and required attribute, and suffix and abbreviations are valid override fields", () => {
  assert.deepEqual(
    validateConventionPack(
      fixture({
        naming_component_order: ["organizational.system", "runtime.provider_scope_id"],
        required_attributes: ["runtime.provider_scope_id"],
        suffix: "-an",
        naming_overrides: {
          aws_s3_bucket: {
            naming_component_order: ["runtime.provider_scope_id", "deployment.location"],
            suffix: "-an",
            abbreviations: { "deployment.environment": { production: "prod" } },
            additional_required_attributes: ["runtime.provider_scope_id"],
          },
        },
      }),
    ),
    [],
  );
});

test("naming_overrides validate suffix and abbreviations, and runtime.provider_scope_id is neither an abbreviations key nor a tag source", () => {
  const issues = validateConventionPack(
    fixture({
      tag_projections: { Account: "runtime.provider_scope_id" },
      naming_overrides: {
        aws_s3_bucket: {
          suffix: 1,
          abbreviations: {
            "runtime.provider_scope_id": { 123456789012: "acct" },
            "deployment.location": { "eu-west-1": "" },
          },
        },
        aws_iam_role: { abbreviations: [] },
      },
    }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_s3_bucket.suffix",
      message: "must be a string",
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_s3_bucket.abbreviations.runtime.provider_scope_id",
      message:
        '"runtime.provider_scope_id" is not a canonical Resource Identity attribute reference',
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_s3_bucket.abbreviations.deployment.location.eu-west-1",
      message: "must be a non-empty string",
    },
    {
      convention_pack_id: "test-pack",
      path: "naming_overrides.aws_iam_role.abbreviations",
      message: "must be an object",
    },
    {
      convention_pack_id: "test-pack",
      path: "tag_projections.Account",
      message: '"runtime.provider_scope_id" is not a metadata source reference',
    },
  ]);
});

test("an unsupported casing value is reported", () => {
  const issues = validateConventionPack(fixture({ casing: "camelCase" }));
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "casing",
      message: '"camelCase" is not "preserve", "lower", or "upper"',
    },
  ]);
});

for (const casing of ["preserve", "lower", "upper"]) {
  test(`casing: ${casing} is valid`, () => {
    assert.deepEqual(validateConventionPack(fixture({ casing })), []);
  });
}

test("an abbreviations outer key outside the canonical vocabulary is reported", () => {
  const issues = validateConventionPack(
    fixture({ abbreviations: { "functional.not_a_real_field": { x: "y" } } }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "abbreviations.functional.not_a_real_field",
      message:
        '"functional.not_a_real_field" is not a canonical Resource Identity attribute reference',
    },
  ]);
});

test("an abbreviations mapped value that is empty is reported", () => {
  const issues = validateConventionPack(
    fixture({ abbreviations: { "deployment.environment": { production: "" } } }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "abbreviations.deployment.environment.production",
      message: "must be a non-empty string",
    },
  ]);
});

test("character_replacements keys that are not exactly one code point, and non-string values, are reported", () => {
  const issues = validateConventionPack(
    fixture({ character_replacements: { "": "-", ab: "-", _: 1 } }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "character_replacements.",
      message: "key must be exactly one Unicode code point",
    },
    {
      convention_pack_id: "test-pack",
      path: "character_replacements.ab",
      message: "key must be exactly one Unicode code point",
    },
    {
      convention_pack_id: "test-pack",
      path: "character_replacements._",
      message: "must be a string",
    },
  ]);
});

test("character_replacements with single code point keys, including astral and empty values, pass", () => {
  assert.deepEqual(
    validateConventionPack(
      fixture({ character_replacements: { _: "-", "\u{1F600}": "", ".": "--" } }),
    ),
    [],
  );
});

test("an unrecognized context_authority_rules source is reported", () => {
  const issues = validateConventionPack(
    fixture({ context_authority_rules: { "organizational.system": "not-a-real-source" } }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "context_authority_rules.organizational.system",
      message: '"not-a-real-source" is not a recognized Evaluation Context source',
    },
  ]);
});

for (const source of [
  "shared-organizational-context",
  "shared-deployment-context",
  "runtime-context",
  "provisioning-context",
]) {
  test(`context_authority_rules source: ${source} is valid`, () => {
    assert.deepEqual(
      validateConventionPack(
        fixture({ context_authority_rules: { "organizational.system": source } }),
      ),
      [],
    );
  });
}

test("an empty required_attributes entry is reported", () => {
  const issues = validateConventionPack(fixture({ required_attributes: [""] }));
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "required_attributes[0]",
      message: "must not be empty",
    },
  ]);
});

test("an attribute listed as both overridable and protected is reported", () => {
  const issues = validateConventionPack(
    fixture({
      override_policy: {
        overridable_attributes: ["deployment.location"],
        protected_attributes: ["deployment.location"],
      },
    }),
  );
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "override_policy",
      message: '"deployment.location" cannot be both overridable and protected',
    },
  ]);
});

// --- Registration invariants -------------------------------------------------------------

test("a mismatched catalog key is reported", () => {
  const issues = validateCatalogConventionPackEntries([
    { key: "wrong-key", pack: fixture({ id: "test-pack" }) },
  ]);
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "id",
      message: 'catalog key "wrong-key" must equal pack.id',
    },
  ]);
});

test("a duplicate id across two entries is reported", () => {
  const issues = validateCatalogConventionPackEntries([
    { key: "test-pack", pack: fixture({ id: "test-pack" }) },
    { key: "test-pack", pack: fixture({ id: "test-pack" }) },
  ]);
  assert.deepEqual(issues, [
    {
      convention_pack_id: "test-pack",
      path: "id",
      message: 'duplicate id "test-pack" registered more than once',
    },
  ]);
});
