# Terraform provider (`conventions`)

A native Terraform provider for `iac-resource-conventions`. The provider block is the
[Evaluation Context](../../../specification/context-resolution.md#evaluation-context),
set once; each `conventions_name` data source is one
[Naming Request](../../../specification/naming-request.md).

> **Status: experimental.** The provider builds and is tested here, and its packages are
> attached to this repository's GitHub Releases from `v0.1.0-alpha.4` on, installable
> through a network mirror on GitHub Pages (see
> [Installing the provider](../../../docs/integrations/terraform.md#installing-the-provider)).
> It is not published to the Terraform Registry. The
> [`terraform-external` bridge](../../../docs/integrations/terraform.md) remains the
> supported integration.

See [`docs/integrations/terraform.md#native-provider`](../../../docs/integrations/terraform.md#native-provider)
for usage and the attribute reference.

## How it works

```text
Terraform
    -> terraform-provider-conventions (Go, terraform-plugin-framework)
        -> embedded ECMAScript interpreter (goja)
            -> engine.js: src/engine.ts bundled with core and catalog
```

The provider implements no convention rule. `scripts/build-engine.mjs` bundles
[`src/engine.ts`](src/engine.ts), `@lksnext/iac-conventions-core`, and
`@lksnext/iac-conventions-catalog` into one script, which the Go binary embeds and runs
in [goja](https://github.com/dop251/goja), an ECMAScript interpreter written in Go. A
machine that runs the provider needs neither Node.js nor the `iac-conventions` CLI.

The Go code only translates: the Terraform schema to a
`{ naming_request, evaluation_context }` request, and the Convention Result to typed
attributes and diagnostics.

### Equivalence with the TypeScript packages

goja is a different interpreter from Node.js, so equivalence is tested, not assumed:

- `npm run build` writes `internal/engine/dist/conformance.json`: several hundred
  requests, covering every Convention Pack and resource type in the catalog, each with
  the response Node.js produces from the unbundled packages.
- `go test ./internal/engine` replays every request through the embedded interpreter
  and requires a byte-identical response.
- `npm test` checks that the bundle runs with the ECMAScript standard library only (no
  Node.js API) and returns the same responses.
- `npm run parity:check`, from the repository root, replays the corpus through the CLI's
  `evaluate` code and requires the same result or error, so the CLI and the provider
  support the same Convention Packs and resource types. `npm run validate` runs it.

The corpus includes non-ASCII values, because case conversion and Unicode character
classes are where two interpreters are most likely to differ. A request outside the
corpus is not proven equivalent.

## Layout

| Path | Contents |
| --- | --- |
| `src/engine.ts` | The entry point of the embedded engine. |
| `scripts/build-engine.mjs` | Bundles the engine and generates the conformance corpus. |
| `internal/engine/` | Go: loads and runs the bundle. `dist/` is generated and git-ignored. |
| `internal/provider/` | Go: the provider and the `conventions_name` data source. |
| `cmd/terraform-provider-conventions/` | Go: the provider binary. |
| `cmd/package-provider/` | Go: packages the provider for a release (zips, `SHA256SUMS`, mirror fragment). |
| `test/runtime/` | Node.js tests of the bundle. |

## Develop

Requires Node.js `>=22`, Go (the version in [`go.mod`](go.mod)), and Terraform on
`PATH`. Run from the repository root:

```shell
npm run provider:test        # go vet and go test, after building the bundle
npm run provider:vulncheck   # govulncheck: fails on a reachable known vulnerability
npm run provider:build       # builds dist/terraform-provider-conventions
npm run provider:package     # packages the host platform into dist/release/
npm run provider:smoke-test  # applies examples/terraform/provider with the built binary and installs the package
```

The Go package embeds a generated file, so `go build`, `go vet`, and `go test` fail
until `npm run build -w @lksnext/iac-conventions-terraform` has run. The scripts above
run it first. `npm run validate` builds and tests the bundle but needs no Go toolchain;
the Go checks run in the `terraform-provider` CI job.

The provider tests start a real Terraform CLI against the provider.

## Use the built provider

To use a released version, install it from the network mirror (see
[Installing the provider](../../../docs/integrations/terraform.md#installing-the-provider)).
While developing, point Terraform at the built binary with a development override in a
CLI configuration file:

```hcl
provider_installation {
  dev_overrides {
    "lksnext/conventions" = "/absolute/path/to/packages/adapters/terraform/dist"
  }
  direct {}
}
```

Set `TF_CLI_CONFIG_FILE` to that file. Terraform then uses the binary without
`terraform init` for this provider. [`examples/terraform/provider/`](../../../examples/terraform/provider/)
is a runnable configuration.

## Releases

Pushing a `v*` tag that has a GitHub Release runs
[`release-provider.yml`](../../../.github/workflows/release-provider.yml) (it can also be
dispatched for an existing tag). The workflow builds the engine bundle from the tag, runs
`cmd/package-provider` for `linux_amd64`, `linux_arm64`, `darwin_amd64`, `darwin_arm64`,
and `windows_amd64`, and attaches to the release one zip per platform, a `SHA256SUMS`
file, and `terraform-provider-conventions_<version>_mirror.json`: the
[provider network mirror](https://developer.hashicorp.com/terraform/internals/provider-network-mirror-protocol)
document for that version, with the `h1:` hash of each zip computed by the same library
Terraform uses. It then rebuilds the mirror site from the fragments of every release
([`scripts/build-provider-mirror.mjs`](../../../scripts/build-provider-mirror.mjs)) and
deploys it to GitHub Pages at `https://lksnext.github.io/iac-resource-conventions/`.

The binaries are built with `CGO_ENABLED=0`, so they depend on no C library, and with
build paths trimmed, so identical sources give identical binaries. They are not GPG-signed.

The workflow fails if the GitHub Release does not exist when it starts, and a tag only
deploys to GitHub Pages when the `github-pages` environment allows `v*` tags (a repository
setting; by default only `main` is allowed). A tag that predates `cmd/package-provider`,
such as `v0.1.0-alpha.3`, cannot be packaged.

## Limitations

- Not in the Terraform Registry: installation needs the network mirror or a filesystem
  mirror, and an exact version constraint. Packages are not GPG-signed.
- The provider configuration must be known while planning. A value that is only known
  after apply, such as an attribute of a resource created in the same run, is reported
  as an error.
- A Naming Request's `custom_metadata` is not exposed; the evaluator does not use it.
- The catalog is fixed when the binary is built. A new Convention Pack or resource
  type needs a new build.

## Third-party licenses

This package is Apache-2.0, like the rest of the repository. The binary links
third-party Go modules under the MIT, BSD, and Apache-2.0 licenses, and HashiCorp's
plugin libraries under the Mozilla Public License 2.0. The repository's license check
(`npm run licenses:check`) covers npm dependencies only, not Go modules. Review the
notices these licenses require before distributing a binary.
