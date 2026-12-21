import type { ResourceTagConstraints } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";

const TAG_CHARACTERS = {
  classes: ["unicode_letters", "unicode_numbers", "unicode_separators"],
  literals: ["_", ".", ":", "/", "=", "+", "-", "@"],
} as const;

const TAG_KEY = {
  min_length: 1,
  max_length: 128,
  length_unit: "code_points",
  character_constraints: TAG_CHARACTERS,
  forbidden_prefixes: ["aws:"],
} as const;

const TAG_VALUE = {
  max_length: 256,
  length_unit: "code_points",
  character_constraints: TAG_CHARACTERS,
} as const;

/**
 * AWS tag limits shared by every AWS Resource Definition in this catalog
 * (Specification v1.5; see `specification/resource-definition.md#tag-constraints`).
 *
 * Sources (retrieved 2026-10):
 * - {@link https://docs.aws.amazon.com/tag-editor/latest/userguide/best-practices-and-strats.html#tag-conventions}
 *   ("Tag naming limits and requirements") — "Each resource can have a maximum of 50
 *   user created tags"; "System created tags that begin with `aws:` are reserved for
 *   AWS use"; "The tag key must be a minimum of 1 and a maximum of 128 Unicode
 *   characters in UTF-8"; "The tag value must be a minimum of 0 and a maximum of 256
 *   Unicode characters in UTF-8"; "Allowed characters can vary by AWS service. … In
 *   general, the allowed characters are letters, numbers, spaces representable in
 *   UTF-8, and the following characters: _ . : / = + - @".
 * - Per-service `Tag` API references, each declaring key length 1–128, value length
 *   0–256, and the pattern `[\p{L}\p{Z}\p{N}_.:/=+\-@]`:
 *   {@link https://docs.aws.amazon.com/acm/latest/APIReference/API_Tag.html} (ACM),
 *   {@link https://docs.aws.amazon.com/IAM/latest/APIReference/API_Tag.html} (IAM),
 *   {@link https://docs.aws.amazon.com/systems-manager/latest/APIReference/API_Tag.html}
 *   (Systems Manager).
 * - {@link https://docs.aws.amazon.com/AmazonS3/latest/userguide/CostAllocTagging.html}
 *   (S3) — key "1 to 128 Unicode characters", value "from 0 to 256 Unicode
 *   characters", and "A tag set can contain as many as 50 tags".
 * - {@link https://docs.aws.amazon.com/IAM/latest/UserGuide/id_tags.html} (IAM) — "You
 *   cannot create a tag key or value that begins with the text aws:".
 *
 * Findings:
 * - **Lengths and count** — Explicit for every resource type (general requirements),
 *   and additionally per service for ACM, IAM, Systems Manager, and S3. `code_points`
 *   models "Unicode characters".
 * - **Characters** — Explicit for ACM, IAM, and Systems Manager (published pattern).
 *   **Derived** for S3 and Lambda: their documentation defers to the general rule
 *   above, which "can vary by AWS service".
 * - **Reserved `aws:` prefix** — keys: Explicit (general requirements). Values: Explicit
 *   for IAM only, so only {@link AWS_IAM_TAG_CONSTRAINTS} reserves it for values.
 */
export const AWS_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: TAG_KEY,
  value: TAG_VALUE,
});

/**
 * {@link AWS_TAG_CONSTRAINTS}, plus the reserved `aws:` prefix for tag values. Used by
 * IAM, by SQS, whose queue quotas state "The tag Key or Value must not include the
 * reserved prefix aws:" (see `./sqs-queue.ts`), by Elastic Load Balancing (see
 * `./lb.ts`), and by Amazon ECS and Amazon EKS, which reserve the prefix for keys and
 * values alike (see `./ecs.ts` and `./eks.ts`).
 */
export const AWS_IAM_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: TAG_KEY,
  value: { ...TAG_VALUE, forbidden_prefixes: ["aws:"] },
});

const DYNAMODB_TAG_CHARACTERS = {
  classes: ["unicode_letters", "unicode_numbers", "unicode_separators"],
  literals: ["+", "-", "=", ".", "_", ":", "/"],
} as const;

/**
 * DynamoDB tag limits.
 *
 * Source (retrieved 2026-12):
 * {@link https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Tagging.html#TaggingRestrictions}
 * ("Tagging restrictions in DynamoDB") — "The maximum key length is 128 Unicode
 * characters", "The maximum value length is 256 Unicode characters", "The allowed
 * characters are letters, white space, and numbers, plus the following special
 * characters: `+ - = . _ : /`" (no `@`, unlike {@link AWS_TAG_CONSTRAINTS}), "The
 * maximum number of tags per resource is 50", and "AWS-assigned tag names and values
 * are automatically assigned the `aws:` prefix, which you can't assign". Evidence:
 * Explicit; the 1-character key minimum comes from the general AWS tag requirements.
 */
export const AWS_DYNAMODB_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: { ...TAG_KEY, character_constraints: DYNAMODB_TAG_CHARACTERS },
  value: {
    ...TAG_VALUE,
    character_constraints: DYNAMODB_TAG_CHARACTERS,
    forbidden_prefixes: ["aws:"],
  },
});

const ASCII_TAG_CHARACTERS = {
  classes: ["ascii_letters", "ascii_digits"],
  literals: [" ", "_", ".", ":", "/", "=", "+", "-", "@"],
} as const;

/**
 * Amazon Cognito tag limits, for user pools and identity pools (the only taggable
 * Cognito resources).
 *
 * Source (retrieved 2026-12):
 * {@link https://docs.aws.amazon.com/cognito/latest/developerguide/tagging.html#tagging-restrictions}
 * ("Tag restrictions") — "Maximum number of tags that you can assign to a resource –
 * 50", "Maximum key length – 128 Unicode characters", "Maximum value length – 256
 * Unicode characters", "Valid characters for keys and values – a-z, A-Z, 0-9, space,
 * and the following characters: _ . : / = + - @", and "Don't use `aws:` as a prefix
 * for keys". Evidence: Explicit. The documented character set is ASCII-only, so it is
 * narrower than {@link AWS_TAG_CONSTRAINTS}.
 */
export const AWS_COGNITO_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: { ...TAG_KEY, character_constraints: ASCII_TAG_CHARACTERS },
  value: { ...TAG_VALUE, character_constraints: ASCII_TAG_CHARACTERS },
});

/**
 * IAM Identity Center has the same ASCII tag restrictions as Cognito.
 * The service quota is 50 user tags per resource, even though create requests
 * accept up to 75 entries. See the Identity Center user guide:
 * {@link https://docs.aws.amazon.com/singlesignon/latest/userguide/tagging.html#tagging-restrictions}
 */
export const AWS_IDENTITY_CENTER_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: { ...TAG_KEY, character_constraints: ASCII_TAG_CHARACTERS },
  value: { ...TAG_VALUE, character_constraints: ASCII_TAG_CHARACTERS },
});

/**
 * API Gateway tag limits, for REST APIs and for HTTP and WebSocket APIs.
 *
 * Source (retrieved 2026-12):
 * {@link https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-tagging-supported-resources.html}
 * ("API Gateway resources that can be tagged") — "Each resource can have a maximum of
 * 50 tags", "The maximum tag key length is 128 Unicode characters in UTF-8", "The
 * maximum tag value length is 256 Unicode characters in UTF-8", "Allowed characters
 * for keys and values are letters, numbers, spaces representable in UTF-8, and the
 * following characters: . : + = @ _ / - (hyphen)", and "The `aws:` prefix is
 * prohibited for tags; it's reserved for AWS use. You can't edit or delete tag keys or
 * values with this prefix." Evidence: Explicit; the 1-character key minimum comes from
 * the general AWS tag requirements.
 *
 * The `CreateRestApi` reference instead gives "The valid character set is
 * [a-zA-Z+-=._:/]", which is narrower and ambiguous about digits; the developer guide's
 * explicit list is modeled.
 */
export const AWS_API_GATEWAY_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: TAG_KEY,
  value: { ...TAG_VALUE, forbidden_prefixes: ["aws:"] },
});

const KINESIS_TAG_CHARACTERS = {
  classes: ["unicode_letters", "unicode_numbers", "unicode_separators"],
  literals: ["_", ".", "/", "=", "+", "-", "@"],
} as const;

/**
 * Amazon Kinesis Data Streams tag limits.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/streams/latest/dev/tagging.html} ("Tag
 *   restrictions") — "The maximum number of tags for each resource is 50", "Tag keys
 *   must be between 1 and 128 Unicode characters in length", "Tag keys must consist of
 *   the following characters: Unicode letters, digits, white space, and the following
 *   special characters: `_ . / = + - @`" (no `:`, unlike {@link AWS_TAG_CONSTRAINTS}),
 *   the same set for values, and "You can't start a tag key with `aws:`".
 *   Evidence: Explicit.
 * - {@link https://docs.aws.amazon.com/kinesis/latest/APIReference/API_CreateStream.html}
 *   (`Tags`) — "Value Length Constraints: Minimum length of 0. Maximum length of 256."
 *   The developer guide says 255; as for `aws_lb` (see `./lb.ts`), the API's limit is
 *   modeled. Evidence: Explicit.
 */
export const AWS_KINESIS_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: { ...TAG_KEY, character_constraints: KINESIS_TAG_CHARACTERS },
  value: { ...TAG_VALUE, character_constraints: KINESIS_TAG_CHARACTERS },
});

const FIREHOSE_TAG_CHARACTERS = {
  classes: ["unicode_letters", "unicode_numbers", "unicode_separators"],
  literals: ["_", ".", ":", "/", "=", "+", "-", "@", "%"],
} as const;

/**
 * Amazon Data Firehose tag limits.
 *
 * Source (retrieved 2026-12):
 * {@link https://docs.aws.amazon.com/firehose/latest/APIReference/API_Tag.html} ("Tag")
 * — key "Minimum length of 1. Maximum length of 128", pattern
 * `^(?!aws:)[\p{L}\p{Z}\p{N}_.:\/=+\-@%]*$`; value "Minimum length of 0. Maximum length
 * of 256", pattern `^[\p{L}\p{Z}\p{N}_.:\/=+\-@%]*$`. The published patterns add `%`
 * to the shared set. `CreateDeliveryStream` states "You can specify up to 50 tags when
 * creating a Firehose stream." Evidence: Explicit. The developer guide's restrictions
 * page gives a 255-character value and omits `:` and `%`; the API is modeled, as for
 * `aws_lb` (see `./lb.ts`).
 */
export const AWS_FIREHOSE_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: { ...TAG_KEY, character_constraints: FIREHOSE_TAG_CHARACTERS },
  value: { ...TAG_VALUE, character_constraints: FIREHOSE_TAG_CHARACTERS },
});

/** {@link https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_Tag.html} */
export const AWS_RDS_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: { ...TAG_KEY, forbidden_prefixes: ["aws:", "rds:"] },
  value: { ...TAG_VALUE, min_length: 1, forbidden_prefixes: ["aws:", "rds:"] },
});

/** {@link https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_dax_Tag.html} */
export const AWS_DAX_TAG_CONSTRAINTS: ResourceTagConstraints = AWS_IAM_TAG_CONSTRAINTS;

/**
 * {@link https://docs.aws.amazon.com/aurora-dsql/latest/userguide/CHAP_tagging.html}
 * {@link https://docs.aws.amazon.com/aurora-dsql/latest/APIReference/API_TagResource.html}
 */
export const AWS_DSQL_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: { ...TAG_KEY, character_constraints: ASCII_TAG_CHARACTERS },
  value: { ...TAG_VALUE, character_constraints: ASCII_TAG_CHARACTERS },
});

/**
 * Amazon EC2 tag limits for AMIs (EC2 `image` resources).
 *
 * Source (retrieved 2026-12):
 * {@link https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/Using_Tags.html#tag-restrictions}
 * ("Tag restrictions") — "Maximum number of tags per resource – 50", "Maximum key
 * length – 128 Unicode characters in UTF-8", "Maximum value length – 256 Unicode
 * characters in UTF-8", "Although EC2 allows for any character in its tags, other AWS
 * services are more restrictive", and "The `aws:` prefix is reserved for AWS use".
 * Evidence: Explicit; no `character_constraints`, because EC2 allows any character.
 * The 1-character key minimum comes from the general AWS tag requirements.
 */
export const AWS_EC2_IMAGE_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: { min_length: 1, max_length: 128, length_unit: "code_points", forbidden_prefixes: ["aws:"] },
  value: { max_length: 256, length_unit: "code_points" },
});

/**
 * {@link AWS_EC2_IMAGE_TAG_CONSTRAINTS}, plus the `ec2:SharedTag/` key prefix that the
 * same page ("Sharing tags") reserves for images: "Amazon EC2 supports shared tags
 * only for image resources. You cannot use the `ec2:SharedTag/` prefix on other EC2
 * resource types." Used by every EC2, VPC, and EBS Resource Definition other than AMIs.
 */
export const AWS_EC2_TAG_CONSTRAINTS: ResourceTagConstraints = deepFreeze({
  max_count: 50,
  key: {
    min_length: 1,
    max_length: 128,
    length_unit: "code_points",
    forbidden_prefixes: ["aws:", "ec2:SharedTag/"],
  },
  value: { max_length: 256, length_unit: "code_points" },
});
