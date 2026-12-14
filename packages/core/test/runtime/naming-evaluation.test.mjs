// Runtime tests for Specification v1.1 naming evaluation.
//
// These tests exercise the new executable naming semantics implemented in
// Convention Evaluation: canonical Resource Identity attribute references,
// component ordering, abbreviation, casing, separator joining, optional omission,
// and required-component failure handling.

import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateConvention } from "../../dist/evaluator/convention-evaluation/index.js";

function deepFreeze(value) {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) {
      deepFreeze(value[key]);
    }
  }
  return value;
}

function baseInput(overrides = {}) {
  return deepFreeze({
    resolved_context: {
      resource_identity: {
        organizational: { system: "Telemetry-Platform" },
        deployment: {
          environment: "production",
          location: "us-east-1",
        },
        functional: {
          service: "Ingestion",
          resource_type: "aws_s3_bucket",
        },
      },
      governance_context: { owner: "platform-team" },
    },
    resource_definition: {
      resource_type: "aws_s3_bucket",
      platform: "aws",
    },
    convention_pack: {
      id: "test-pack",
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "deployment.environment",
        "functional.resource_type",
      ],
      separator: "-",
      casing: "lower",
      abbreviations: {
        "deployment.environment": {
          production: "prod",
        },
      },
    },
    ...overrides,
  });
}

test("generates a deterministic name from canonical attributes, abbreviation, casing, and separator", () => {
  const result = evaluateConvention(baseInput());

  assert.equal(result.outputs.name, "telemetry-platform-ingestion-prod-aws_s3_bucket");
  assert.equal(result.validation.valid, true);
});

test("omits an absent optional component without leaving an extra separator", () => {
  const input = baseInput({
    resolved_context: {
      resource_identity: {
        organizational: { system: "Telemetry-Platform" },
        deployment: { environment: "production" },
        functional: { service: "Ingestion", resource_type: "aws_s3_bucket" },
      },
      governance_context: { owner: "platform-team" },
    },
    convention_pack: {
      id: "test-pack",
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "deployment.location",
        "deployment.environment",
      ],
      separator: "-",
      casing: "lower",
      abbreviations: {
        "deployment.environment": { production: "prod" },
      },
    },
  });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, "telemetry-platform-ingestion-prod");
});

test("applies abbreviation before casing", () => {
  const input = baseInput({
    resolved_context: {
      resource_identity: {
        organizational: { system: "Telemetry-Platform" },
        deployment: { environment: "production" },
        functional: { service: "Ingestion", resource_type: "aws_s3_bucket" },
      },
      governance_context: { owner: "platform-team" },
    },
    convention_pack: {
      id: "test-pack",
      naming_component_order: ["deployment.environment"],
      separator: "-",
      casing: "upper",
      abbreviations: {
        "deployment.environment": { production: "prod" },
      },
    },
  });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, "PROD");
});

test("a value that names an inherited object property is not abbreviated and does not crash", () => {
  for (const environment of ["constructor", "toString", "__proto__", "hasOwnProperty"]) {
    const input = baseInput({
      resolved_context: {
        resource_identity: {
          organizational: { system: "Telemetry-Platform" },
          deployment: { environment },
          functional: { service: "Ingestion", resource_type: "aws_s3_bucket" },
        },
        governance_context: { owner: "platform-team" },
      },
      convention_pack: {
        id: "test-pack",
        naming_component_order: ["organizational.system", "deployment.environment"],
        separator: "-",
        casing: "lower",
        abbreviations: { "deployment.environment": { production: "prod" } },
      },
    });

    const result = evaluateConvention(input);

    assert.equal(
      result.outputs.name,
      `telemetry-platform-${environment.toLowerCase()}`,
      environment,
    );
  }
});

test("uses the empty-string separator by default", () => {
  const input = baseInput({
    convention_pack: {
      id: "test-pack",
      naming_component_order: ["organizational.system", "functional.service"],
      casing: "preserve",
    },
  });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, "Telemetry-PlatformIngestion");
});

test("does not generate a name when a required naming component is missing", () => {
  const input = baseInput({
    resolved_context: {
      resource_identity: {
        organizational: { system: "Telemetry-Platform" },
        functional: { resource_type: "aws_s3_bucket" },
      },
      governance_context: { owner: "platform-team" },
    },
    convention_pack: {
      id: "test-pack",
      required_attributes: ["deployment.environment"],
      naming_component_order: ["organizational.system", "deployment.environment"],
      separator: "-",
      casing: "lower",
    },
  });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, undefined);
  assert.equal(result.validation.valid, false);
});

test("does not generate a name when no naming components are declared", () => {
  const result = evaluateConvention(
    baseInput({
      convention_pack: {
        id: "test-pack",
        separator: "-",
        casing: "lower",
      },
    }),
  );

  assert.deepEqual(result.outputs, {});
  assert.equal(result.validation.valid, true);
});

test("evaluateConvention is deterministic for naming output", () => {
  const input = baseInput();
  const first = evaluateConvention(input);
  const second = evaluateConvention(input);

  assert.deepEqual(first, second);
});

// --- Duplicate naming_component_order references are invalid (Specification v1.1) ---
// See specification/convention-pack.md#naming-projections: "A reference listed more
// than once is invalid."

test("does not generate a name when naming_component_order duplicates its first component", () => {
  const input = baseInput({
    convention_pack: {
      id: "test-pack",
      naming_component_order: [
        "organizational.system",
        "organizational.system",
        "functional.service",
      ],
      separator: "-",
      casing: "lower",
    },
  });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, undefined);
  assert.equal(result.validation.valid, false);
  assert.ok(
    result.validation.failures.some((failure) => failure.message.includes("organizational.system")),
  );
});

test("does not generate a name when naming_component_order duplicates a middle component", () => {
  const input = baseInput({
    convention_pack: {
      id: "test-pack",
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "functional.service",
        "deployment.environment",
      ],
      separator: "-",
      casing: "lower",
    },
  });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, undefined);
  assert.equal(result.validation.valid, false);
});

test("does not generate a name when naming_component_order duplicates an optional component", () => {
  const input = baseInput({
    convention_pack: {
      id: "test-pack",
      naming_component_order: ["functional.service", "functional.service"],
      separator: "-",
      casing: "lower",
    },
  });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, undefined);
  assert.equal(result.validation.valid, false);
});

test("does not generate a name when naming_component_order duplicates a required component", () => {
  const input = baseInput({
    convention_pack: {
      id: "test-pack",
      required_attributes: ["organizational.system"],
      naming_component_order: ["organizational.system", "organizational.system"],
      separator: "-",
      casing: "lower",
    },
  });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, undefined);
  assert.equal(result.validation.valid, false);
});

test("reports every distinct duplicated attribute reference as its own failure", () => {
  const input = baseInput({
    convention_pack: {
      id: "test-pack",
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "organizational.system",
        "functional.service",
        "deployment.environment",
      ],
      separator: "-",
      casing: "lower",
    },
  });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, undefined);
  assert.equal(result.validation.valid, false);
  assert.equal(result.validation.failures.length, 2);
  assert.ok(
    result.validation.failures.some((failure) => failure.message.includes("organizational.system")),
  );
  assert.ok(
    result.validation.failures.some((failure) => failure.message.includes("functional.service")),
  );
});

test("reports both an unresolved required attribute and a duplicated naming reference together", () => {
  const input = baseInput({
    resolved_context: {
      resource_identity: {
        organizational: { system: "Telemetry-Platform" },
        functional: { resource_type: "aws_s3_bucket" },
      },
      governance_context: { owner: "platform-team" },
    },
    convention_pack: {
      id: "test-pack",
      required_attributes: ["deployment.environment"],
      naming_component_order: ["organizational.system", "organizational.system"],
      separator: "-",
      casing: "lower",
    },
  });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, undefined);
  assert.equal(result.validation.valid, false);
  assert.equal(result.validation.failures.length, 2);
});

test("a non-duplicated naming_component_order still generates a name normally", () => {
  const input = baseInput();

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, "telemetry-platform-ingestion-prod-aws_s3_bucket");
  assert.equal(result.validation.valid, true);
});

test("duplicate-reference validation is deterministic across repeated calls", () => {
  const input = baseInput({
    convention_pack: {
      id: "test-pack",
      naming_component_order: ["functional.service", "functional.service"],
      separator: "-",
      casing: "lower",
    },
  });

  const first = evaluateConvention(input);
  const second = evaluateConvention(input);

  assert.deepEqual(first, second);
});

test("evaluateConvention does not mutate its input when naming_component_order has duplicates", () => {
  const input = baseInput({
    convention_pack: {
      id: "test-pack",
      naming_component_order: ["functional.service", "functional.service"],
      separator: "-",
      casing: "lower",
    },
  });

  assert.doesNotThrow(() => evaluateConvention(input));
});

// --- Casing conformance: Unicode Default Case Conversion, not Unicode simple case ---
// mapping (specification/convention-pack.md#casing). ECMAScript's
// String.prototype.toLowerCase/toUpperCase implement the Unicode Default Case
// Conversion algorithm, which is locale-insensitive but, unlike the strictly
// one-to-one "Unicode simple case mapping", may map a single input code point to
// more than one output code point (see ECMA-262 22.1.3.28/22.1.3.30 and the Unicode
// Character Properties, Case Mappings & Names FAQ).

test("casing handles an ordinary non-ASCII one-to-one mapping (upper)", () => {
  const input = baseInput({
    resolved_context: {
      resource_identity: {
        functional: { service: "café" },
      },
      governance_context: {},
    },
    convention_pack: {
      id: "test-pack",
      naming_component_order: ["functional.service"],
      casing: "upper",
    },
  });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, "CAFÉ");
});

test("casing follows Unicode Default Case Conversion, mapping one code point to several (upper)", () => {
  const input = baseInput({
    resolved_context: {
      resource_identity: {
        functional: { service: "straße" },
      },
      governance_context: {},
    },
    convention_pack: {
      id: "test-pack",
      naming_component_order: ["functional.service"],
      casing: "upper",
    },
  });

  const result = evaluateConvention(input);

  // U+00DF (LATIN SMALL LETTER SHARP S) has no Unicode simple uppercase mapping (it
  // would be left unchanged under simple case mapping); Default Case Conversion
  // (SpecialCasing.txt, locale-insensitive) maps it to the two-character sequence "SS".
  assert.equal(result.outputs.name, "STRASSE");
});

test("casing follows Unicode Default Case Conversion, mapping one code point to several (lower)", () => {
  const input = baseInput({
    resolved_context: {
      resource_identity: {
        functional: { service: "İstanbul" },
      },
      governance_context: {},
    },
    convention_pack: {
      id: "test-pack",
      naming_component_order: ["functional.service"],
      casing: "lower",
    },
  });

  const result = evaluateConvention(input);

  // U+0130 (LATIN CAPITAL LETTER I WITH DOT ABOVE) has no Unicode simple lowercase
  // mapping to a single code point; Default Case Conversion (SpecialCasing.txt,
  // locale-insensitive) maps it to "i" followed by U+0307 COMBINING DOT ABOVE.
  assert.equal(result.outputs.name, "i\u0307stanbul");
});

// --- prefix (specification/convention-pack.md#prefix-specification-v14) -----------------

test("prefix: the normative example prepends the prefix verbatim and omits an absent component", () => {
  const input = baseInput({
    resolved_context: {
      resource_identity: {
        organizational: { system: "Lamassu" },
        deployment: { environment: "development", instance: "example-com" },
        functional: { component: "dns-validation", resource_type: "aws_ssm_parameter" },
      },
      governance_context: {},
    },
    convention_pack: {
      id: "test-pack",
      naming_component_order: [
        "organizational.system",
        "deployment.environment",
        "functional.service",
        "functional.component",
        "deployment.instance",
      ],
      separator: "/",
      casing: "lower",
      prefix: "/",
      abbreviations: { "deployment.environment": { development: "dev" } },
    },
  });

  assert.equal(evaluateConvention(input).outputs.name, "/lamassu/dev/dns-validation/example-com");
});

test("prefix: casing never applies to the prefix", () => {
  const input = baseInput({
    convention_pack: {
      id: "test-pack",
      naming_component_order: ["organizational.system"],
      casing: "lower",
      prefix: "ABC-",
    },
  });

  assert.equal(evaluateConvention(input).outputs.name, "ABC-telemetry-platform");
});

test("prefix: no name is generated when a required naming component is absent", () => {
  const input = baseInput({
    convention_pack: {
      id: "test-pack",
      naming_component_order: ["organizational.system", "functional.component"],
      required_attributes: ["functional.component"],
      prefix: "/",
    },
  });

  assert.equal(evaluateConvention(input).outputs.name, undefined);
});

// --- character_replacements (specification/convention-pack.md#character-replacements-specification-v16)

function replacementInput(packOverrides, identity) {
  return baseInput({
    resolved_context: {
      resource_identity: identity ?? {
        organizational: { system: "telemetry-platform" },
        deployment: { environment: "production" },
        functional: { service: "Data_Ingestion", resource_type: "aws_iam_role" },
      },
      governance_context: {},
    },
    convention_pack: {
      id: "test-pack",
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "deployment.environment",
        "functional.resource_type",
      ],
      separator: "-",
      casing: "lower",
      ...packOverrides,
    },
  });
}

test("character_replacements: the normative example replaces caller values and abbreviation output", () => {
  const input = replacementInput({
    abbreviations: { "deployment.environment": { production: "PRD_EU" } },
    character_replacements: { _: "-" },
  });

  assert.equal(
    evaluateConvention(input).outputs.name,
    "telemetry-platform-data-ingestion-prd-eu-aws-iam-role",
  );
});

test("character_replacements: an absent or empty mapping keeps the v1.5 name", () => {
  const expected = "telemetry-platform-data_ingestion-production-aws_iam_role";

  assert.equal(evaluateConvention(replacementInput({})).outputs.name, expected);
  assert.equal(
    evaluateConvention(replacementInput({ character_replacements: {} })).outputs.name,
    expected,
  );
});

test("character_replacements: abbreviation keys match the original value, before replacement", () => {
  const input = replacementInput({
    abbreviations: { "functional.resource_type": { aws_iam_role: "role" } },
    character_replacements: { _: "-" },
  });

  assert.equal(
    evaluateConvention(input).outputs.name,
    "telemetry-platform-data-ingestion-production-role",
  );
});

test("character_replacements: casing applies to replacement output", () => {
  const input = replacementInput({
    naming_component_order: ["functional.service"],
    character_replacements: { _: "-X-" },
  });

  assert.equal(evaluateConvention(input).outputs.name, "data-x-ingestion");
});

test("character_replacements: matching is exact and case-sensitive, before casing", () => {
  const input = replacementInput({
    naming_component_order: ["functional.service"],
    character_replacements: { d: "_" },
  });

  assert.equal(evaluateConvention(input).outputs.name, "data_ingestion");
});

test("character_replacements: a single pass never cascades and declaration order is irrelevant", () => {
  const identity = {
    functional: { service: "a_b-c" },
  };
  const swap = (character_replacements) =>
    evaluateConvention(
      replacementInput(
        { naming_component_order: ["functional.service"], character_replacements },
        identity,
      ),
    ).outputs.name;

  assert.equal(swap({ _: "-", "-": "_" }), "a-b_c");
  assert.equal(swap({ "-": "_", _: "-" }), "a-b_c");
  assert.equal(swap({ _: "__" }), "a__b-c");
});

test("character_replacements: a key is one code point, including astral code points", () => {
  const input = replacementInput(
    {
      naming_component_order: ["functional.service"],
      character_replacements: { "\u{1F600}": "x" },
    },
    { functional: { service: "a\u{1F600}b" } },
  );

  assert.equal(evaluateConvention(input).outputs.name, "axb");
});

test("character_replacements: separator and prefix are never replaced", () => {
  const input = replacementInput({
    naming_component_order: ["organizational.system", "functional.service"],
    separator: "_",
    prefix: "_",
    character_replacements: { _: "-" },
  });

  assert.equal(evaluateConvention(input).outputs.name, "_telemetry-platform_data-ingestion");
});

test("character_replacements: an emptied component stays present, with no separator collapsing", () => {
  const input = replacementInput(
    {
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "deployment.environment",
      ],
      character_replacements: { _: "" },
    },
    {
      organizational: { system: "a" },
      deployment: { environment: "b" },
      functional: { service: "__" },
    },
  );

  assert.equal(evaluateConvention(input).outputs.name, "a--b");
});

test("character_replacements: Resource Identity, tags, and the input are not changed", () => {
  const input = replacementInput({
    character_replacements: { _: "-" },
    tag_projections: { Name: "outputs.name", Service: "functional.service" },
  });

  const result = evaluateConvention(input);

  assert.equal(result.resource_identity.functional.service, "Data_Ingestion");
  assert.equal(result.resource_identity.functional.resource_type, "aws_iam_role");
  assert.deepEqual(result.outputs.metadata.tags, {
    Name: "telemetry-platform-data-ingestion-production-aws-iam-role",
    Service: "Data_Ingestion",
  });
  assert.equal(input.resolved_context.resource_identity.functional.service, "Data_Ingestion");
});

test("character_replacements: the name is still validated against Resource Definition constraints", () => {
  const input = replacementInput({
    naming_component_order: ["functional.service"],
    character_replacements: { _: "." },
  });
  const definition = {
    resource_type: "aws_iam_role",
    platform: "aws",
    rendering_constraints: {
      character_constraints: { classes: ["ascii_lowercase"], literals: ["_"] },
    },
  };

  const result = evaluateConvention({ ...input, resource_definition: definition });

  assert.equal(result.outputs.name, "data.ingestion");
  assert.ok(result.validation.failures.some((failure) => failure.code === "character-constraint"));
});

test("character_replacements: a key that is not exactly one code point blocks the name and is reported", () => {
  const input = replacementInput({ character_replacements: { "": "-", ab: "-", _: "-" } });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, undefined);
  assert.equal(result.validation.valid, false);
  assert.deepEqual(
    result.validation.failures.map((failure) => failure.message),
    [
      'character_replacements declared by convention pack "test-pack" has key "", which is not exactly one Unicode code point.',
      'character_replacements declared by convention pack "test-pack" has key "ab", which is not exactly one Unicode code point.',
    ],
  );
  assert.match(
    result.explanation,
    /not exactly one Unicode code point, so no name was generated: "", "ab"\./,
  );
});

test("character_replacements: evaluation is deterministic", () => {
  const input = replacementInput({ character_replacements: { _: "-" } });

  assert.deepEqual(evaluateConvention(input), evaluateConvention(input));
});

// --- naming_overrides (specification/convention-pack.md#resource-type-naming-overrides-specification-v17)

const NORMATIVE_NAMING_OVERRIDES = {
  aws_s3_bucket: {
    naming_component_order: [
      "deployment.deployment_scope",
      "organizational.system",
      "functional.service",
      "deployment.environment",
      "functional.resource_type",
    ],
    additional_required_attributes: ["deployment.deployment_scope"],
  },
  aws_ssm_parameter: {
    naming_component_order: [
      "organizational.system",
      "deployment.environment",
      "functional.service",
    ],
    separator: "/",
    prefix: "/",
    character_replacements: {},
  },
};

const SCOPED_DEPLOYMENT = { deployment_scope: "acme-data", environment: "production" };

function overrideInput(resourceType, packOverrides = {}, deployment = SCOPED_DEPLOYMENT) {
  return baseInput({
    resolved_context: {
      resource_identity: {
        organizational: { system: "telemetry-platform" },
        deployment,
        functional: {
          service: "data_ingestion",
          ...(resourceType === undefined ? {} : { resource_type: resourceType }),
        },
      },
      governance_context: {},
    },
    resource_definition: { resource_type: resourceType ?? "aws_iam_role", platform: "aws" },
    convention_pack: {
      id: "test-pack",
      required_attributes: ["organizational.system"],
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "deployment.environment",
        "functional.resource_type",
      ],
      separator: "-",
      casing: "lower",
      abbreviations: {
        "deployment.environment": { production: "prod" },
        "functional.resource_type": { aws_iam_role: "role", aws_s3_bucket: "s3" },
      },
      character_replacements: { _: "-" },
      naming_overrides: NORMATIVE_NAMING_OVERRIDES,
      ...packOverrides,
    },
  });
}

const overriddenName = (resourceType, packOverrides, deployment) =>
  evaluateConvention(overrideInput(resourceType, packOverrides, deployment)).outputs.name;

test("naming_overrides: the normative example names three resource types from one pack", () => {
  assert.equal(overriddenName("aws_iam_role"), "telemetry-platform-data-ingestion-prod-role");
  assert.equal(
    overriddenName("aws_s3_bucket"),
    "acme-data-telemetry-platform-data-ingestion-prod-s3",
  );
  assert.equal(overriddenName("aws_ssm_parameter"), "/telemetry-platform/prod/data_ingestion");
});

test("naming_overrides: a resource type without an override gets the same result as a pack without overrides", () => {
  assert.deepEqual(
    evaluateConvention(overrideInput("aws_iam_role")),
    evaluateConvention(overrideInput("aws_iam_role", { naming_overrides: undefined })),
  );
});

test("naming_overrides: the key matches the exact resolved resource type only", () => {
  assert.equal(overriddenName(undefined), "telemetry-platform-data-ingestion-prod");
  assert.equal(
    overriddenName("AWS_S3_BUCKET"),
    "telemetry-platform-data-ingestion-prod-aws-s3-bucket",
  );
});

test("naming_overrides: a declared field replaces the pack-level field as a whole, and an undeclared one is kept", () => {
  const withOverride = (override) =>
    overriddenName("aws_iam_role", { naming_overrides: { aws_iam_role: override } });

  assert.equal(withOverride({ separator: "." }), "telemetry-platform.data-ingestion.prod.role");
  assert.equal(
    withOverride({ separator: "", prefix: "x-" }),
    `x-${["telemetry-platform", "data-ingestion", "prod", "role"].join("")}`,
  );
  assert.equal(
    withOverride({ character_replacements: {} }),
    "telemetry-platform-data_ingestion-prod-role",
  );
  assert.equal(withOverride({ naming_component_order: ["functional.service"] }), "data-ingestion");
});

test("naming_overrides: an empty naming_component_order generates no name for that resource type", () => {
  const result = evaluateConvention(
    overrideInput("aws_iam_role", {
      naming_overrides: { aws_iam_role: { naming_component_order: [] } },
    }),
  );

  assert.equal(result.outputs.name, undefined);
  assert.equal(result.validation.valid, true);
});

test("naming_overrides: additional_required_attributes are required for that resource type only", () => {
  const withoutScope = { environment: "production" };
  const bucket = evaluateConvention(overrideInput("aws_s3_bucket", {}, withoutScope));
  const role = evaluateConvention(overrideInput("aws_iam_role", {}, withoutScope));

  assert.equal(bucket.outputs.name, undefined);
  assert.deepEqual(
    bucket.validation.failures.map((failure) => failure.message),
    [
      'Required attribute "deployment.deployment_scope" declared by convention pack "test-pack" has no resolved value.',
    ],
  );
  assert.equal(role.outputs.name, "telemetry-platform-data-ingestion-prod-role");
  assert.equal(role.validation.valid, true);
});

test("naming_overrides: an additional required attribute is counted once", () => {
  const result = evaluateConvention(
    overrideInput("aws_iam_role", {
      naming_overrides: {
        aws_iam_role: {
          additional_required_attributes: [
            "organizational.system",
            "deployment.deployment_scope",
            "deployment.deployment_scope",
          ],
        },
      },
    }),
  );

  assert.equal(result.validation.valid, true);
  assert.match(result.explanation, /^All 2 required attribute\(s\) /);
});

test("naming_overrides: a field an override cannot declare blocks the name, only for the selected override", () => {
  const packOverrides = {
    naming_overrides: {
      aws_s3_bucket: { separator: "/", casing: "upper", tag_projections: {} },
    },
  };
  const bucket = evaluateConvention(overrideInput("aws_s3_bucket", packOverrides));
  const role = evaluateConvention(overrideInput("aws_iam_role", packOverrides));

  assert.equal(bucket.outputs.name, undefined);
  assert.deepEqual(
    bucket.validation.failures.map((failure) => failure.message),
    [
      'naming_overrides declared by convention pack "test-pack" has field "casing" in its override for resource type "aws_s3_bucket", which an override cannot declare.',
      'naming_overrides declared by convention pack "test-pack" has field "tag_projections" in its override for resource type "aws_s3_bucket", which an override cannot declare.',
    ],
  );
  assert.match(bucket.explanation, /which an override cannot declare\. No name was generated\./);
  assert.equal(role.outputs.name, "telemetry-platform-data-ingestion-prod-role");
  assert.equal(role.validation.valid, true);
});

test("naming_overrides: an overriding field is validated by its pack-level rule", () => {
  const failureMessages = (override) =>
    evaluateConvention(
      overrideInput("aws_iam_role", { naming_overrides: { aws_iam_role: override } }),
    ).validation.failures.map((failure) => failure.message);

  assert.deepEqual(
    failureMessages({
      naming_component_order: ["organizational.system", "organizational.system"],
    }),
    [
      'naming_component_order declared by convention pack "test-pack" lists canonical attribute reference "organizational.system" more than once.',
    ],
  );
  assert.deepEqual(failureMessages({ character_replacements: { ab: "-" } }), [
    'character_replacements declared by convention pack "test-pack" has key "ab", which is not exactly one Unicode code point.',
  ]);
});

test("naming_overrides: only the name and a tag projected from it change", () => {
  const input = overrideInput("aws_s3_bucket", {
    tag_projections: { Name: "outputs.name", Service: "functional.service" },
  });

  const result = evaluateConvention(input);

  assert.deepEqual(result.resource_identity, input.resolved_context.resource_identity);
  assert.deepEqual(result.outputs.metadata.tags, {
    Name: "acme-data-telemetry-platform-data-ingestion-prod-s3",
    Service: "data_ingestion",
  });
});

test("naming_overrides: the name is still validated against Resource Definition constraints", () => {
  const input = overrideInput("aws_ssm_parameter");
  const definition = {
    resource_type: "aws_ssm_parameter",
    platform: "aws",
    rendering_constraints: {
      character_constraints: { classes: ["ascii_lowercase"], literals: ["-", "_"] },
    },
  };

  const result = evaluateConvention({ ...input, resource_definition: definition });

  assert.equal(result.outputs.name, "/telemetry-platform/prod/data_ingestion");
  assert.deepEqual(
    result.validation.failures.map((failure) => failure.code),
    ["character-constraint"],
  );
});

test("naming_overrides: evaluation is deterministic", () => {
  const input = overrideInput("aws_s3_bucket");

  assert.deepEqual(evaluateConvention(input), evaluateConvention(input));
});

// --- Specification v1.8 (specification/convention-pack.md#suffix-specification-v18 and
// #provider-scope-id-naming-component-specification-v18)

const ACCOUNT_REGIONAL_OVERRIDE = {
  naming_component_order: [
    "organizational.system",
    "functional.service",
    "deployment.environment",
    "runtime.provider_scope_id",
    "deployment.location",
  ],
  suffix: "-an",
  abbreviations: { "deployment.environment": { production: "prod" } },
  additional_required_attributes: ["runtime.provider_scope_id", "deployment.location"],
};

function suffixInput(resourceType, { providerScopeId = "123456789012", pack = {} } = {}) {
  return baseInput({
    resolved_context: {
      resource_identity: {
        organizational: { system: "telemetry-platform" },
        deployment: { environment: "production", location: "eu-west-1" },
        functional: { service: "data_ingestion", resource_type: resourceType },
      },
      governance_context: {},
      ...(providerScopeId === null ? {} : { provider_scope_id: providerScopeId }),
    },
    resource_definition: { resource_type: resourceType, platform: "aws" },
    convention_pack: {
      id: "test-pack",
      naming_component_order: [
        "organizational.system",
        "functional.service",
        "deployment.environment",
        "deployment.location",
        "functional.resource_type",
      ],
      separator: "-",
      casing: "lower",
      abbreviations: {
        "deployment.environment": { production: "prod" },
        "deployment.location": { "eu-west-1": "euw1" },
        "functional.resource_type": { aws_iam_role: "role" },
      },
      character_replacements: { _: "-" },
      naming_overrides: { aws_s3_bucket: ACCOUNT_REGIONAL_OVERRIDE },
      ...pack,
    },
  });
}

test("v1.8: the normative example ends a name with the Provider Scope ID, the full location, and the suffix", () => {
  assert.equal(
    evaluateConvention(suffixInput("aws_iam_role")).outputs.name,
    "telemetry-platform-data-ingestion-prod-euw1-role",
  );

  const bucket = evaluateConvention(suffixInput("aws_s3_bucket"));

  assert.equal(
    bucket.outputs.name,
    "telemetry-platform-data-ingestion-prod-123456789012-eu-west-1-an",
  );
  assert.equal(bucket.validation.valid, true);
});

test("v1.8: an absent required Provider Scope ID blocks the name for that resource type only", () => {
  const bucket = evaluateConvention(suffixInput("aws_s3_bucket", { providerScopeId: null }));
  const role = evaluateConvention(suffixInput("aws_iam_role", { providerScopeId: null }));

  assert.equal(bucket.outputs.name, undefined);
  assert.deepEqual(
    bucket.validation.failures.map((failure) => failure.message),
    [
      'Required attribute "runtime.provider_scope_id" declared by convention pack "test-pack" has no resolved value.',
    ],
  );
  assert.equal(role.outputs.name, "telemetry-platform-data-ingestion-prod-euw1-role");
  assert.equal(role.validation.valid, true);
});

test("v1.8: an absent optional Provider Scope ID is omitted with its separator", () => {
  const input = suffixInput("aws_iam_role", {
    providerScopeId: null,
    pack: {
      naming_component_order: ["organizational.system", "runtime.provider_scope_id"],
      suffix: "-an",
    },
  });

  assert.equal(evaluateConvention(input).outputs.name, "telemetry-platform-an");
});

test("v1.8: casing and character replacement apply to the Provider Scope ID, and no abbreviation does", () => {
  const input = suffixInput("aws_iam_role", {
    providerScopeId: "Sub_A",
    pack: {
      naming_component_order: ["runtime.provider_scope_id"],
      abbreviations: { "runtime.provider_scope_id": { Sub_A: "x" } },
    },
  });

  assert.equal(evaluateConvention(input).outputs.name, "sub-a");
});

test("v1.8: the Provider Scope ID is not a metadata source and does not change Resource Identity", () => {
  const input = suffixInput("aws_s3_bucket", {
    pack: { tag_projections: { Name: "outputs.name", Account: "runtime.provider_scope_id" } },
  });

  const result = evaluateConvention(input);

  assert.deepEqual(result.resource_identity, input.resolved_context.resource_identity);
  assert.deepEqual(result.outputs.metadata.tags, {
    Name: "telemetry-platform-data-ingestion-prod-123456789012-eu-west-1-an",
  });
  assert.deepEqual(
    result.validation.failures.map((failure) => failure.message),
    [
      'tag_projections declared by convention pack "test-pack" maps tag key "Account" to unknown metadata source reference "runtime.provider_scope_id".',
    ],
  );
});

test("v1.8: a Provider Scope ID reference listed more than once is invalid", () => {
  const input = suffixInput("aws_iam_role", {
    pack: {
      naming_component_order: ["runtime.provider_scope_id", "runtime.provider_scope_id"],
    },
  });

  const result = evaluateConvention(input);

  assert.equal(result.outputs.name, undefined);
  assert.deepEqual(
    result.validation.failures.map((failure) => failure.message),
    [
      'naming_component_order declared by convention pack "test-pack" lists canonical attribute reference "runtime.provider_scope_id" more than once.',
    ],
  );
});

test("v1.8: suffix is appended verbatim, without a separator, casing, or character replacement", () => {
  const input = suffixInput("aws_iam_role", {
    pack: { naming_component_order: ["organizational.system"], prefix: "P_", suffix: "_AN" },
  });

  assert.equal(evaluateConvention(input).outputs.name, "P_telemetry-platform_AN");
});

test("v1.8: suffix is not appended when no name is generated", () => {
  const withPack = (pack) =>
    evaluateConvention(suffixInput("aws_iam_role", { pack: { suffix: "-an", ...pack } })).outputs
      .name;

  assert.equal(withPack({ naming_component_order: [] }), undefined);
  assert.equal(
    withPack({
      naming_component_order: ["organizational.system", "functional.component"],
      required_attributes: ["functional.component"],
    }),
    undefined,
  );
});

test("v1.8: an override's suffix and abbreviations replace the pack-level fields as a whole", () => {
  const withOverride = (override) =>
    evaluateConvention(
      suffixInput("aws_iam_role", {
        pack: { suffix: "-x", naming_overrides: { aws_iam_role: override } },
      }),
    ).outputs.name;

  assert.equal(withOverride({}), "telemetry-platform-data-ingestion-prod-euw1-role-x");
  assert.equal(withOverride({ suffix: "" }), "telemetry-platform-data-ingestion-prod-euw1-role");
  assert.equal(
    withOverride({ abbreviations: {} }),
    "telemetry-platform-data-ingestion-production-eu-west-1-aws-iam-role-x",
  );
  assert.equal(
    withOverride({ abbreviations: { "deployment.location": { "eu-west-1": "ew1" } } }),
    "telemetry-platform-data-ingestion-production-ew1-aws-iam-role-x",
  );
});

test("v1.8: evaluation is deterministic", () => {
  const input = suffixInput("aws_s3_bucket");

  assert.deepEqual(evaluateConvention(input), evaluateConvention(input));
});
