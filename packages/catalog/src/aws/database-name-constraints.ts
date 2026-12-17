/** Identifier rules shared by RDS resources and DAX clusters. */
export const DATABASE_IDENTIFIER = {
  min_length: 1,
  length_unit: "code_points",
  character_constraints: { classes: ["ascii_letters", "ascii_digits"], literals: ["-"] },
  starts_with: { classes: ["ascii_letters"] },
  ends_with: { classes: ["ascii_letters", "ascii_digits"] },
} as const;

/** DynamoDB tables, indexes and on-demand backups share the same name rules. */
export const DYNAMODB_NAME = {
  min_length: 3,
  max_length: 255,
  length_unit: "code_points",
  allowed_characters_description: "letters, digits, underscores, hyphens, and periods only",
  character_constraints: {
    classes: ["ascii_letters", "ascii_digits"],
    literals: ["_", "-", "."],
  },
} as const;
