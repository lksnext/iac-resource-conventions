# Contributing to IaC Resource Conventions

Thank you for your interest in contributing! **IaC Resource Conventions** provides a unified
specification and set of SDKs for naming, tagging, labeling, annotating, and validating
Infrastructure as Code resources across AWS, Azure, Kubernetes, and GitOps platforms. Our
mission is to make organizational conventions consistent, portable, and enforceable across every
adapter — Terraform, AWS CDK, Ansible, and the CLI — so teams never have to reinvent the same
rules for every platform they use. Contributions of all kinds — specification changes, adapter
improvements, documentation, tests, and bug reports — are welcome and appreciated.

## Code of Conduct

This project and everyone participating in it is governed by our [Code of Conduct](CODE_OF_CONDUCT.md).
By participating, you are expected to uphold it. Please read it before contributing.

## Before You Start

We follow a standard fork-and-branch workflow:

- Fork the repository to your own account.
- Create a feature branch off the latest `main` for your change.
- Keep changes focused — one logical change per branch and pull request.
- Synchronize your branch regularly with `main` to avoid large, hard-to-review merge conflicts.

## Development Environment

Contributors are welcome to work on **Linux**, **macOS**, or **Windows**. The project is
designed to provide a consistent developer experience across all supported operating systems,
so no platform is treated as a second-class citizen.

The **recommended** development environment is **Visual Studio Code** with the
**Development Container** described below. Native development environments — without Docker or
a Dev Container — are also fully supported.

## Development Container

**Benefits:**

- Consistent environment for every contributor, regardless of host OS.
- Reproducible builds using pinned tool versions.
- Cross-platform support out of the box.
- Ready-to-use toolchain — no manual installation steps.
- Compatible with [GitHub Codespaces](https://github.com/features/codespaces).

**How to use it:**

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or an equivalent
   Docker engine).
2. Install [Visual Studio Code](https://code.visualstudio.com/).
3. Install the [Dev Containers](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers)
   extension.
4. Open the repository in VS Code.
5. Select **Reopen in Container** when prompted (or run it from the Command Palette).

Native development is equally supported for contributors who prefer not to use containers.

## Prerequisites

If you use the Development Container, all required tools are already installed and configured
for you.

If you use a native environment, you are responsible for installing the required development
tools for the parts of the project you intend to work on (for example Terraform, Node.js, or
Python). Node.js **22 LTS or later** is required — see `engines` in
[`package.json`](package.json); several devDependencies (Commitlint, cspell, lint-staged) do not
run on older Node versions. Refer to the
[Development Container](#development-container) definition as the source of truth for required
tool versions.

The experimental Terraform provider under
[`packages/adapters/terraform/`](packages/adapters/terraform/README.md#develop) also needs Go and
Terraform, which the Development Container provides. `npm run validate` needs neither.

## Building and Testing

All development workflows — regardless of environment — use the npm scripts defined in the root
[`package.json`](package.json). This keeps behavior identical across native development,
the Dev Container, GitHub Codespaces, and CI/CD pipelines, with no duplicated task definitions.
The repository is an npm workspace monorepo (see [`IMPLEMENTATION.md`](IMPLEMENTATION.md)); root
scripts delegate to the relevant package(s) under [`packages/`](packages/) instead of duplicating
their implementation.

```bash
npm install
npm run validate
npm run build
npm run clean
npm run typecheck
npm run generate
npm test
npm run lint
npm run lint:fix
npm run format
npm run format:check
npm run check
npm run check:fix
npm run fmt
npm run docs:lint
npm run docs:lint:fix
npm run docs:spell
npm run docs:links
npm run audit
npm run audit:production
npm run licenses:check
npm run licenses:production
npm run licenses:report
npm run provider:test
npm run provider:vulncheck
npm run provider:licenses
npm run provider:build
npm run provider:package
npm run provider:smoke-test
```

Run the script relevant to the change you are making. See `package.json` for the full, current
list of available scripts. `lint`, `format`, and `check` run [Biome](https://biomejs.dev/) — the
canonical formatter and linter for TypeScript, JavaScript, JSON, and JSONC in this repository
(see [`IMPLEMENTATION.md`](IMPLEMENTATION.md#formatting-and-linting)). `fmt` remains
Terraform-specific (`terraform fmt`); it does not overlap with Biome's scope. `docs:lint`,
`docs:spell`, and `docs:links` check documentation quality (see [Documentation
Quality](#documentation-quality) below). `audit` and `audit:production` check for dependency
vulnerabilities (see [Architecture and Dependency
Security](#architecture-and-dependency-security) below); automated package dependency direction
validation is intentionally deferred (see the same section). `licenses:check`,
`licenses:production`, and `licenses:report` check dependency license compliance (see [Dependency
License Compliance](#dependency-license-compliance) below). `validate` is the same aggregate
command run in CI (see [Continuous Integration](#continuous-integration) below): it chains
`typecheck`, `check`, `docs:lint`, `docs:spell`, `test`, `build`, and Specification JSON
validation. `provider:test`, `provider:build`, `provider:package`, and `provider:smoke-test`
test, build, and package the
experimental Terraform provider; they need Go and Terraform and are not part of `validate`.
`provider:vulncheck` checks the provider's Go code for known reachable vulnerabilities; it
needs Go. `provider:licenses` checks the licenses of the Go modules linked into the provider
and that its `THIRD_PARTY_NOTICES` is current (see
[`packages/adapters/terraform/README.md#third-party-licenses`](packages/adapters/terraform/README.md#third-party-licenses));
it needs Go.

## Project Architecture

At a high level:

- **The Specification is the single source of truth** for every convention the project defines.
- **Convention Packs** define organization- or platform-specific conventions built on top of the
  Specification.
- **Adapters** (Terraform, AWS CDK, Ansible, CLI) consume the Specification — they do not define
  their own independent rules.
- **Rules must never be duplicated** across adapters; duplication leads to drift and
  inconsistent behavior.
- **Generated artifacts should not be edited manually.** If a generated file needs to change,
  change its source and regenerate it.
- **Contract Tests** guarantee that all adapters produce identical behavior for the same
  Specification input.

## Specification First

This project follows a **Specification First** architecture. Any change affecting:

- Resource naming
- Tags
- Labels
- Metadata
- Validation rules
- Abbreviations
- Resource definitions

must begin with an update to the Specification. Platform adapters should derive their behavior
from the Specification whenever possible, rather than encoding equivalent logic independently.

## Coding Guidelines

- Prefer readability over cleverness.
- Keep functions small and focused on a single responsibility.
- Keep changes focused — avoid mixing unrelated concerns in one pull request.
- Avoid unnecessary abstractions; only generalize when there is a real, current need.
- Follow existing conventions used elsewhere in the codebase.
- Document non-obvious design decisions where appropriate, in code comments or the pull request
  description.

## Cross-platform Requirements

Every contribution should work correctly on Linux, macOS, and Windows. Avoid platform-specific
shell commands whenever possible, and prefer portable implementations (for example, using
Node.js or Python scripts instead of OS-specific shell syntax) so that all contributors and CI
environments behave consistently.

## Testing Requirements

Every functional change should include or update tests. Depending on the nature of the change,
this may include:

- **Unit Tests** for isolated logic.
- **Contract Tests** that verify adapters behave consistently with the Specification.
- **Integration Tests** when appropriate, for end-to-end behavior.

Changes to the Specification should verify that all adapters continue producing identical
behavior after the change.

## Documentation

New functionality should include documentation updates when appropriate. Keeping documentation
close to the code it describes helps it stay accurate as the project evolves. README examples
are encouraged wherever they help clarify usage.

## Commit Messages

This repository requires [Conventional Commits](https://www.conventionalcommits.org/) for commit
messages, enforced by [Commitlint](https://commitlint.js.org/) (`@commitlint/config-conventional`).
Scopes are free-form — use whichever package or area the change touches (`core`, `catalog`,
`cli`, `specification`, `monorepo`, `devcontainer`, `github`, …); no fixed scope list is
enforced. Examples:

```text
feat(spec): add support for custom abbreviation overrides
fix(terraform): correct tag merge order in resource-conventions module
docs(readme): clarify dev container setup steps
test(contract): add cross-adapter naming parity tests
```

## Documentation Quality

Markdown documentation is checked by three tools, each with a distinct responsibility:

- [markdownlint-cli2](https://github.com/DavidAnson/markdownlint-cli2) (`npm run docs:lint`,
  `npm run docs:lint:fix`) checks Markdown style and structure. Configuration lives in
  [`.markdownlint-cli2.jsonc`](.markdownlint-cli2.jsonc), with a nested
  [`specification/.markdownlint-cli2.jsonc`](specification/.markdownlint-cli2.jsonc) override for
  the two rules that frozen Specification content cannot satisfy (see the comments in that file).
- [cspell](https://cspell.org/) (`npm run docs:spell`) checks spelling across documentation and
  source code. Configuration lives in [`cspell.config.jsonc`](cspell.config.jsonc); legitimate
  project-specific words (organization names, tool names, compound technical terms) are added to
  [`.cspell/project-words.txt`](.cspell/project-words.txt) with a short justification comment —
  prefer enabling an existing bundled dictionary or locale over growing this list. Do not add a
  word unless cspell actually flags it as unknown.
- [lychee](https://lychee.cli.rs/) (`npm run docs:links`) checks that links in Markdown files
  resolve. Configuration, including every intentionally remapped or excluded link pattern (with
  its justification), lives in [`lychee.toml`](lychee.toml). lychee has no npm package. The Dev
  Container installs a pinned release binary (see [`.devcontainer/Dockerfile`](.devcontainer/Dockerfile));
  outside the Dev Container, install it locally via `cargo install lychee`, Homebrew
  (`brew install lychee`), or a [release binary](https://github.com/lycheeverse/lychee/releases) to
  run `docs:links` locally — CI installs it automatically via the official
  `lycheeverse/lychee-action`.

`docs:lint` and `docs:spell` run as part of `npm run validate` (and therefore in CI). `docs:links`
is intentionally excluded from `validate` because it makes real network requests, which would
make local `validate` runs unreliable on flaky or offline connections; it runs in its own CI job
instead (see [Continuous Integration](#continuous-integration) below).

## Architecture and Dependency Security

- **Architectural dependency validation is intentionally deferred.** The package
  dependency direction documented in
  [`IMPLEMENTATION.md#dependency-direction`](IMPLEMENTATION.md#dependency-direction)
  (`core` has no internal dependencies; `catalog` may depend on `core`; `cli` may
  depend on `core` and `catalog`; adapters may depend on `core` and, optionally,
  `catalog`, but never on each other or on `cli`) remains the architectural contract
  for the implementation monorepo. Automated enforcement (a dependency graph tool,
  circular-dependency detection, deep-import checks) will be introduced once the
  implementation contains multiple packages with meaningful dependency relationships —
  today only `packages/core/` exists, so there is nothing yet for such a tool to
  validate.
- [npm audit](https://docs.npmjs.com/cli/v10/commands/npm-audit) (`npm run audit`,
  `npm run audit:production`) validates dependency security — it checks installed dependencies
  against the npm advisory database. `audit` checks every dependency (including devDependencies);
  `audit:production` checks only production (`--omit=dev`) dependencies, which matters most for
  anything eventually published. Both scripts use `--audit-level=high`: low and moderate
  advisories are common in transitive devDependencies and are rarely actionable on their own, so
  they do not fail the build; high and critical advisories do.

`audit`/`audit:production` are intentionally **not** part of `validate`, because `npm audit`
depends on the live npm advisory database: its result can change over time with no code change in
this repository, which would make local `validate` runs non-deterministic and network-dependent.
Both run in their own CI job instead (see [Continuous Integration](#continuous-integration)
below); run them locally with `npm run audit` / `npm run audit:production` before a release.

Neither architectural dependency validation nor `npm audit` run from `pre-commit`/lint-staged —
both operate on the whole dependency graph or dependency tree, not on individual staged files, so
per-commit execution would not add meaningful signal for the extra cost.

## Dependency Updates

[Dependabot](https://docs.github.com/en/code-security/dependabot) opens pull requests for
new dependency versions, configured in [`.github/dependabot.yml`](.github/dependabot.yml):

- **npm** (the root lockfile, which covers every workspace), **Go modules** (the Terraform
  provider in `packages/adapters/terraform`), and **GitHub Actions** are checked weekly,
  on Mondays.
- Minor and patch updates are grouped per ecosystem (npm development and production
  dependencies separately), so a week produces a few pull requests, not one per package.
  A major update is a pull request of its own.
- The `@lksnext/*` workspace packages are ignored: they are pinned to the synchronized
  release version and change only when a release is prepared.
- **`cspell` is held below 10.4.0** (temporary). From 10.4.0, its bundled dictionaries require
  `@cspell/dict-django` 4.1.7, whose `package.json` declares `WTFPL`, which is not on the
  [license allowlist](#dependency-license-compliance), so `licenses:check` fails. Version
  4.1.6, which the lockfile pins, is labeled `MIT` in its metadata but ships the same
  WTFPL license text, so the hold postpones the question rather than answering it. It is a
  development-only dependency that no published package contains. Whether to allow WTFPL for
  development dependencies is a separate licensing decision for the maintainers; remove the
  ignore rule in `.github/dependabot.yml` once that is settled or `cspell` drops the
  dictionary.
- Security updates for a vulnerable dependency are opened as soon as an advisory is
  published, outside the weekly schedule, with the same commit-message format.

A Dependabot pull request goes through the same CI and review as any other: it needs a
passing `validate`, `terraform-provider`, and audit jobs and an approving review. Its commits
use `chore(deps)` (`ci(deps)` for GitHub Actions) and are exempt from the commit body length
rules in [`commitlint.config.js`](commitlint.config.js), since their bodies are generated.

Two things Dependabot does not do:

- **The `go` directive in `go.mod`** selects the Go toolchain CI builds with, and must follow
  Go's patch releases by hand, or `provider:vulncheck` fails on standard-library
  vulnerabilities.
- **Tools pinned inside a script**, such as govulncheck in the provider's `package.json` and
  go-licenses in `scripts/check-go-licenses.mjs`, are not dependencies Dependabot can see.
  Update them by hand when a new version is released.

When a Go module update changes a license text, `npm run provider:licenses` fails on the
pull request because `THIRD_PARTY_NOTICES` is stale. Run
`npm run provider:licenses -- --write` on the branch and commit the result.

## Dependency License Compliance

Dependency license checking, `npm audit`, the [`NOTICE`](NOTICE) file, and this project's own
[`LICENSE`](LICENSE) are four separate, non-overlapping concerns:

- **`LICENSE`** (Apache-2.0) is the license *this project* is distributed under.
- **`NOTICE`** attributes copyright for this project itself (per Apache License 2.0 section 4(d));
  it is not a dependency inventory, and is not modified when a dependency changes.
- **`npm audit`** (see [Architecture and Dependency Security](#architecture-and-dependency-security)
  above) checks dependencies for known *security vulnerabilities* — it says nothing about
  licensing.
- **Dependency license checking** (this section) verifies that every dependency's *own* license
  is compatible with distributing this Apache-2.0 project — it says nothing about security.

[license-checker-rseidelsohn](https://github.com/RSeidelsohn/license-checker-rseidelsohn), wrapped
by [`scripts/check-licenses.mjs`](scripts/check-licenses.mjs), inventories every installed
dependency's SPDX license expression against this repository's explicit allowlist:

- `npm run licenses:check` — checks every dependency (production and development); fails with a
  non-zero exit code and a list of violations if any license is missing, unrecognized, or not on
  the allowlist.
- `npm run licenses:production` — the same check, scoped to production dependencies only.
- `npm run licenses:report` — prints the full license inventory for manual review; never fails,
  never writes a generated file.

See
[`IMPLEMENTATION.md#dependency-license-validation`](IMPLEMENTATION.md#dependency-license-validation)
for the full, current allowlist and the step-by-step process for proposing an exception. In
short: **a passing automated check is not legal advice.** Contributors must still verify that a
new dependency's use and distribution model are compatible with this project, and allowlist
exceptions must never be added silently — they require the review process documented in
`IMPLEMENTATION.md` and explicit maintainer approval.

`licenses:check` is fully offline and deterministic, but it is intentionally **not** part of
`npm run validate` or `pre-commit`/lint-staged: some dependencies install different optional,
platform-specific packages depending on the operating system (for example Biome's per-OS
`@biomejs/cli-*` binaries), so the exact set of licensed packages is not always identical across
every environment `validate` runs in. It instead runs once, on Linux only, in its own CI job —
see [Continuous Integration](#continuous-integration) below — and can be run locally at any time
with `npm run licenses:check` / `npm run licenses:production`.

The Go modules linked into the experimental Terraform provider are outside npm's view.
`npm run provider:licenses` checks them against their own allowlist and keeps the notices the
release zips ship; see
[`packages/adapters/terraform/README.md#third-party-licenses`](packages/adapters/terraform/README.md#third-party-licenses).

## Git Hooks

Running `npm install` (or `npm ci`) automatically installs [Husky](https://typicode.github.io/husky/)
git hooks via the standard npm `prepare` lifecycle script — no manual setup step is required, in
the Dev Container or natively:

- **`pre-commit`** runs [lint-staged](https://github.com/lint-staged/lint-staged), which applies
  Biome's safe formatting and lint fixes, markdownlint-cli2, and cspell only to the files you
  staged. This keeps the hook fast regardless of repository size — it does not run the build,
  typecheck, full test suite, link checking, or Specification validation.
- **`commit-msg`** runs Commitlint against your commit message (see [Commit
  Messages](#commit-messages) above) and rejects commits that do not follow Conventional Commits.

Pre-commit hooks are a fast, local convenience layer, not the authoritative gate — they can be
skipped (`git commit --no-verify`) or may not run in every environment. **CI is the authoritative
validation** (see [Continuous Integration](#continuous-integration) below) and re-checks
everything regardless of what ran locally. See
[`IMPLEMENTATION.md#git-hooks-and-commit-linting`](IMPLEMENTATION.md#git-hooks-and-commit-linting)
for the full hook configuration.

## Continuous Integration

Every push to `main` and every pull request runs the [`CI` GitHub Actions
workflow](.github/workflows/ci.yml):

- A `validate` job runs `npm ci` followed by `npm run validate` on Linux, macOS, and Windows —
  the same aggregate command described above (including markdownlint-cli2 and cspell), so CI
  never diverges from what you run locally.
- A `commitlint` job (pull requests only) validates every commit message in the pull request.
- A `docs-links` job runs lychee once (not across the OS matrix, since it makes network requests)
  to check that documentation links resolve.
- A `dependency-audit` job runs `npm audit`/`npm audit:production` once (not across the OS matrix,
  for the same network-dependent reason as `docs-links`) — see [Architecture and Dependency
  Security](#architecture-and-dependency-security) above for the severity threshold rationale.
  Each audit step retries a few times with a short backoff before failing, since the npm
  registry's advisory endpoint occasionally returns a transient error unrelated to any actual
  dependency change.
- A `dependency-licenses` job runs `npm run licenses:check`/`npm run licenses:production` once, on
  Linux only — see [Dependency License Compliance](#dependency-license-compliance) above for why
  it is not part of the `validate` OS matrix.
- A `package-smoke-test` job installs the packed `core`, `catalog`, and `cli` tarballs into a
  disposable project and runs the installed CLI.
- A `terraform-provider` job runs `npm run provider:test`, `provider:vulncheck`,
  `provider:licenses`, `provider:build`, the release packaging for every platform, and
  `provider:smoke-test` on Linux, macOS, and Windows with the current Terraform release, and
  on Linux with Terraform 1.5.7, with Go and Terraform installed.

A pull request is expected to pass CI before it can be merged; see [Repository
Governance](#repository-governance) below.

## Pull Requests

When opening a pull request:

- Keep it small and focused on a single change.
- Provide a clear description of what changed and why.
- Explain the motivation behind the change.
- Link related issues, if any.
- Include screenshots only when they add value (for example, for tooling or CLI output changes).

## Repository Governance

This repository is protected using GitHub Rulesets to ensure code quality, security, and consistency.

Contributors should:

- Always submit changes through Pull Requests — direct commits to protected branches are not
  allowed.
- Ensure pull requests satisfy the repository protection rules configured on GitHub before they
  can be merged.
- Be aware that repository governance rules may evolve as the project and maintainer team grow.

Repository protection rules may include:

- Required reviews from code owners (enforced via [CODEOWNERS](CODEOWNERS))
- Required status checks and CI validation (see [Continuous
  Integration](#continuous-integration) above)
- Commit signing requirements
- Conventional Commits, verified by Commitlint (see [Commit Messages](#commit-messages) above)
- Other automated checks and validations

At minimum, contributors should expect:

- `main` is always kept stable and is protected — it only changes through merged pull requests,
  never direct pushes.
- Pull requests require the CI workflow's required status checks to pass before merging.
- Commits are expected to be signed.

Instead of relying on assumptions documented in CONTRIBUTING.md, contributors should verify the
current GitHub rules configured for the repository. As the maintainer team grows, repository
governance is expected to become stricter while maintaining a transparent and supportive
contribution experience.

## Reviews

Reviews focus on:

- Correctness
- Maintainability
- Readability
- Cross-platform compatibility
- Backward compatibility
- Architectural consistency (in particular, adherence to the Specification First approach)

## Backward Compatibility

Backward compatibility matters to everyone relying on this project's conventions in production.
Breaking changes should be discussed with maintainers before implementation, so that impact and
migration paths can be considered up front.

## Security

Please review [`SECURITY.md`](SECURITY.md) for details on supported versions and how to report
vulnerabilities. **Security vulnerabilities should never be reported through public GitHub
Issues.**

## Questions

If you have a question, please use:

- [GitHub Discussions](../../discussions) for general questions, ideas, and open-ended
  conversations.
- [GitHub Issues](../../issues) for concrete bugs or well-defined feature requests.

## Thank You

Thank you for taking the time to contribute. This project exists because of contributors like
you, and we look forward to collaborating with you.
