import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon Elastic Container Registry private repository.
 *
 * A repository stores container images and OCI-compatible artifacts. Its name may
 * include slash-delimited namespaces, such as `cloud/backend`; it is unique within
 * an account and Region.
 *
 * Source (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/AmazonECR/latest/APIReference/API_CreateRepository.html}
 *   ("CreateRepository").
 * - {@link https://docs.aws.amazon.com/AmazonECR/latest/userguide/Repositories.html}
 *   ("Amazon ECR private repositories").
 * - {@link https://docs.aws.amazon.com/AmazonECR/latest/userguide/ecr-using-tags.html}
 *   ("Tagging an Amazon ECR repository").
 *
 * Findings:
 * - **Name length** — 2–256 characters. Explicit. `code_points` is equivalent to
 *   UTF-8 bytes because ECR accepts only ASCII characters.
 * - **Name characters** — lowercase letters, digits, `.`, `_`, `-`, and `/`.
 *   Explicit. The name must begin with a lowercase letter or digit. The published
 *   grammar also restricts separators within path segments; the executable character
 *   model cannot express those cross-character rules, so it is not represented here.
 * - **Uniqueness** — unique in an account and Region. Explicit.
 * - **Tags** — {@link AWS_TAG_CONSTRAINTS} (see `./tag-constraints.ts`); ECR supports up
 *   to 50 tags.
 */
export const AWS_ECR_REPOSITORY: ResourceDefinition = deepFreeze({
  resource_type: "aws_ecr_repository",
  platform: "aws",
  category: "storage",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region",
    global: false,
  },
  rendering_constraints: {
    min_length: 2,
    max_length: 256,
    length_unit: "code_points",
    allowed_characters_description:
      "lowercase letters, digits, periods, underscores, hyphens, and forward slashes; must begin with a lowercase letter or digit",
    character_constraints: {
      classes: ["ascii_lowercase", "ascii_digits"],
      literals: [".", "_", "-", "/"],
    },
    starts_with: { classes: ["ascii_lowercase", "ascii_digits"] },
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
