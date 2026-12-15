import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS Lambda layer.
 *
 * `aws_lambda_layer_version` (the Terraform resource type) publishes one version of a
 * layer; the generated name is the **layer name**, which every version shares. AWS
 * assigns the version number, so nothing about a version is named here.
 *
 * Sources (retrieved 2026-12, for an event-driven workload consumer):
 * - {@link https://docs.aws.amazon.com/lambda/latest/api/API_PublishLayerVersion.html}
 *   ("PublishLayerVersion").
 * - {@link https://docs.aws.amazon.com/lambda/latest/api/API_TagResource.html}
 *   ("TagResource").
 *
 * Findings:
 * - **Uniqueness** — "Each time you call `PublishLayerVersion` with the same layer
 *   name, a new version is created": a name identifies exactly one layer, so two
 *   layers cannot share it, although a repeated name is not rejected. Modeled as
 *   `unique: true`. Evidence: Explicit. `uniqueness_scope: "account, region"` is
 *   **Derived** from the `LayerArn` pattern
 *   (`arn:...:lambda:<region>:<account>:layer:<name>`), as for `aws_lambda_function`
 *   (see `./lambda-function.ts`).
 * - **Length** — "If you specify only the layer name, it is limited to 140 characters
 *   in length." The bare-name alternative of the published pattern,
 *   `[a-zA-Z0-9-_]{1,140}`, gives the 1-character minimum. Modeled as `min_length: 1`,
 *   `max_length: 140`. Evidence: Explicit. The 2048-character `LayerName` limit applies
 *   to the ARN form only.
 * - **Length unit** — every allowed character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide.
 * - **Allowed characters** — the pattern's bare-name alternative allows letters,
 *   digits, hyphens, and underscores, the same alphabet as a function name.
 *   Evidence: Explicit.
 * - **Tags** — `TagResource` "Adds tags to a function, … or layer", with the layer's
 *   unversioned ARN (`layer:([a-zA-Z0-9-_]+)`), and "Lambda does not support adding
 *   tags to versions or aliases". Tags therefore belong to the layer, not to a
 *   version, and `PublishLayerVersion` has no `Tags` parameter. Modeled with
 *   {@link AWS_TAG_CONSTRAINTS} (see `./tag-constraints.ts`): lengths and count are
 *   Explicit from the general AWS tag requirements, the character set is **Derived**.
 *   Terraform's `aws_lambda_layer_version` resource has no `tags` argument, so a
 *   Terraform caller cannot apply the projected tags through it.
 */
export const AWS_LAMBDA_LAYER_VERSION: ResourceDefinition = deepFreeze({
  resource_type: "aws_lambda_layer_version",
  platform: "aws",
  category: "compute",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region",
    global: false,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 140,
    length_unit: "code_points",
    allowed_characters_description: "letters, digits, hyphens, and underscores only",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["-", "_"],
    },
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
