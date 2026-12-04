import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Amazon Elastic Container Registry private repository.
 *
 * A repository stores container images and OCI-compatible artifacts. Its name may
 * include slash-delimited namespaces, such as `cloud/backend`.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/AmazonECR/latest/APIReference/API_CreateRepository.html}
 *   ("CreateRepository").
 * - {@link https://docs.aws.amazon.com/AmazonECR/latest/userguide/Repositories.html}
 *   ("Amazon ECR private repositories").
 * - {@link https://docs.aws.amazon.com/AmazonECR/latest/APIReference/API_Tag.html}
 *   ("Tag").
 *
 * Findings:
 * - **Name length** — "Minimum length of 2. Maximum length of 256." Evidence:
 *   Explicit. Every allowed character is single-byte ASCII, so `code_points` and
 *   `utf8_bytes` coincide.
 * - **Name characters** — the pattern
 *   `[a-z0-9]+((\.|_|__|-+)[a-z0-9]+)*(\/[a-z0-9]+((\.|_|__|-+)[a-z0-9]+)*)*`.
 *   Evidence: Explicit. Modeled as `character_constraints` and `starts_with`/
 *   `ends_with` (a lowercase letter or digit).
 * - **Leading digit (two statements differ)** — the same page says "The repository
 *   name must start with a letter", while its pattern allows a digit. The pattern is
 *   modeled.
 * - **Separator grammar (gap, not modeled)** — the pattern also forbids an empty path
 *   segment, a segment that begins or ends with a separator, and separator runs other
 *   than `__` and repeated `-`. No constraint represents a rule between adjacent
 *   characters, so `a//b` and `a..b` are not reported.
 * - **Uniqueness** — `RepositoryAlreadyExistsException`: "The specified repository
 *   already exists in the specified registry", and a registry belongs to one account
 *   and Region. Evidence: Derived.
 * - **Tags** — {@link AWS_TAG_CONSTRAINTS} (see `./tag-constraints.ts`). `Tag`: "Tag
 *   keys can have a maximum character length of 128 characters, and tag values can
 *   have a maximum length of 256 characters"; `TooManyTagsException`: "The maximum
 *   number of tags that can be applied to a repository is 50". Evidence: Explicit. ECR
 *   publishes no tag character set, so it comes from the general AWS tag requirements
 *   (**Derived**).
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
      "lowercase letters, digits, periods, underscores, hyphens, and forward slashes; must begin and end with a lowercase letter or digit",
    character_constraints: {
      classes: ["ascii_lowercase", "ascii_digits"],
      literals: [".", "_", "-", "/"],
    },
    starts_with: { classes: ["ascii_lowercase", "ascii_digits"] },
    ends_with: { classes: ["ascii_lowercase", "ascii_digits"] },
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_TAG_CONSTRAINTS,
});
