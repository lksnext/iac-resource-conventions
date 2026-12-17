import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * IAM Identity Center DisplayName for CreateGroup. The display name belongs to the identity
 * store. The API accepts no tags.
 * {@link https://docs.aws.amazon.com/singlesignon/latest/IdentityStoreAPIReference/API_CreateGroup.html}
 * {@link https://docs.aws.amazon.com/singlesignon/latest/userguide/troubleshooting.html}
 */
export const AWS_IDENTITYSTORE_GROUP: ResourceDefinition = deepFreeze({
  resource_type: "aws_identitystore_group",
  platform: "aws",
  category: "identity",
  identity_constraints: { unique: true, uniqueness_scope: "identity store" },
  rendering_constraints: {
    min_length: 1,
    max_length: 1024,
    length_unit: "code_points",
    // Unicode marks, punctuation and symbols exceed the executable character classes.
    allowed_characters_description:
      "Unicode letters, marks, symbols, numbers and punctuation, plus tab, LF, CR and spaces U+0020, U+00A0 and U+3000",
  },
});
