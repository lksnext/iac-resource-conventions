// Commitlint configuration — enforces Conventional Commits (see CONTRIBUTING.md#commit-messages).
// Scopes are free-form (package/area names such as core, catalog, cli, specification,
// monorepo, devcontainer, github); no fixed scope list is enforced.
module.exports = {
  extends: ["@commitlint/config-conventional"],
  // Dependabot writes the subject and a changelog body itself; a subject naming a long Go
  // module path can exceed the header limit. Its commits are recognized by their sign-off.
  ignores: [(message) => /^Signed-off-by: dependabot\[bot\]/m.test(message)],
};
