import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

/**
 * IAM Identity Center UserName for CreateUser. The login name is unique within the identity
 * store. Personal names are caller input.
 * {@link https://docs.aws.amazon.com/singlesignon/latest/IdentityStoreAPIReference/API_CreateUser.html}
 */
export const AWS_IDENTITYSTORE_USER: ResourceDefinition = deepFreeze({
  resource_type: "aws_identitystore_user",
  platform: "aws",
  category: "identity",
  identity_constraints: { unique: true, uniqueness_scope: "identity store" },
  rendering_constraints: {
    min_length: 1,
    max_length: 128,
    length_unit: "code_points",
    // Unicode marks, punctuation and symbols exceed the executable character classes.
    allowed_characters_description: "Unicode letters, marks, symbols, numbers and punctuation",
  },
});
