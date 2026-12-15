import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IAM_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * AWS IAM server certificate (an SSL/TLS certificate stored in IAM, for Regions or
 * uses that AWS Certificate Manager does not cover).
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/IAM/latest/APIReference/API_UploadServerCertificate.html}
 *   ("UploadServerCertificate").
 * - {@link https://docs.aws.amazon.com/IAM/latest/APIReference/API_GetServerCertificate.html}
 *   ("GetServerCertificate").
 *
 * Findings:
 * - **Name** — `ServerCertificateName`: "Do not include the path in this value. The
 *   name of the certificate cannot contain any spaces.", "Length Constraints: Minimum
 *   length of 1. Maximum length of 128." and "Pattern: `[\w+=,.@-]+`".
 *   Evidence: Explicit.
 * - **Uniqueness** — `GetServerCertificate` identifies a certificate by
 *   `ServerCertificateName` alone, without its path, so two certificates in an
 *   account cannot share a name. Modeled as `unique: true`,
 *   `uniqueness_scope: "account"`. Evidence: **Derived**.
 * - **Global** — IAM is global, as for `aws_iam_role`. Evidence: Explicit.
 * - **Path (gap, not modeled)** — a certificate for CloudFront "must specify a path
 *   ... The path must begin with `/cloudfront` and must include a trailing slash";
 *   `ResourceDefinition` cannot represent a path, as for `aws_iam_role`.
 * - **Tags** — "Tag server certificates"; {@link AWS_IAM_TAG_CONSTRAINTS} (see
 *   `./tag-constraints.ts`). Evidence: Explicit.
 */
export const AWS_IAM_SERVER_CERTIFICATE: ResourceDefinition = deepFreeze({
  resource_type: "aws_iam_server_certificate",
  platform: "aws",
  category: "security",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account",
    global: true,
  },
  rendering_constraints: {
    min_length: 1,
    max_length: 128,
    length_unit: "code_points",
    allowed_characters_description:
      "alphanumeric characters plus '+', '=', ',', '.', '@', '_', and '-'",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["+", "=", ",", ".", "@", "_", "-"],
    },
  },
  placement_constraints: [{ statement: "global within the deployment scope (AWS account)" }],
  tag_constraints: AWS_IAM_TAG_CONSTRAINTS,
});
