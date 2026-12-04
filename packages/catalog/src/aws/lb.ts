import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { deepFreeze } from "../internal/deep-freeze.js";
import { AWS_IAM_TAG_CONSTRAINTS } from "./tag-constraints.js";

/**
 * Elastic Load Balancing load balancer: Application, Network, or Gateway.
 *
 * One `CreateLoadBalancer` operation "Creates an Application Load Balancer, Network
 * Load Balancer, or Gateway Load Balancer" (`Type`: `application | network | gateway`),
 * and its `Name` rule does not depend on the type, so `aws_lb` covers all three.
 * Terraform's `aws_alb` is the same resource ("`aws_alb` is known as `aws_lb`. The
 * functionality is identical"). Classic Load Balancers use a different API and are out
 * of scope.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/elasticloadbalancing/latest/APIReference/API_CreateLoadBalancer.html}
 *   ("CreateLoadBalancer").
 * - {@link https://docs.aws.amazon.com/elasticloadbalancing/latest/application/create-application-load-balancer.html}
 *   ("Create an Application Load Balancer").
 * - {@link https://docs.aws.amazon.com/elasticloadbalancing/latest/APIReference/API_Tag.html}
 *   ("Tag").
 * - {@link https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-tags.html}
 *   ("Tag an Application Load Balancer").
 *
 * Findings:
 * - **Name rule** — "This name must be unique per region per account, can have a
 *   maximum of 32 characters, must contain only alphanumeric characters or hyphens,
 *   must not begin or end with a hyphen, and must not begin with "internal-"."
 *   Evidence: Explicit. Modeled as `unique: true`, `uniqueness_scope: "account,
 *   region"`, `max_length: 32`, `character_constraints`, `starts_with`/`ends_with`,
 *   and `forbidden_prefixes: ["internal-"]`. No minimum length is documented.
 * - **Length unit** — every allowed character is single-byte ASCII, so `code_points`
 *   and `utf8_bytes` coincide.
 * - **Immutable name** — "You can't change the name of your Application Load Balancer
 *   after it's created." Recorded here only.
 * - **Tags** — {@link AWS_IAM_TAG_CONSTRAINTS} (see `./tag-constraints.ts`). The `Tag`
 *   API declares key length 1–128, value length 0–256, and the pattern
 *   `^([\p{L}\p{Z}\p{N}_.:/=+\-@]*)$`; the user guide adds "Maximum number of tags per
 *   resource—50" and "Do not use the `aws:` prefix in your tag names or values".
 *   Evidence: Explicit. The user guide instead gives "Maximum key length—127 Unicode
 *   characters" and "Maximum value length—255 Unicode characters"; the API's own
 *   declared limits are modeled. "Do not use leading or trailing spaces" is not
 *   modeled, because no constraint represents it.
 */
export const AWS_LB: ResourceDefinition = deepFreeze({
  resource_type: "aws_lb",
  platform: "aws",
  category: "networking",
  identity_constraints: {
    unique: true,
    uniqueness_scope: "account, region",
    global: false,
  },
  rendering_constraints: {
    max_length: 32,
    length_unit: "code_points",
    allowed_characters_description:
      "letters, digits, and hyphens only; must not begin or end with a hyphen",
    character_constraints: {
      classes: ["ascii_letters", "ascii_digits"],
      literals: ["-"],
    },
    starts_with: { classes: ["ascii_letters", "ascii_digits"] },
    ends_with: { classes: ["ascii_letters", "ascii_digits"] },
    forbidden_prefixes: ["internal-"],
  },
  placement_constraints: [{ statement: "regional; location chosen by the deployment" }],
  tag_constraints: AWS_IAM_TAG_CONSTRAINTS,
});
