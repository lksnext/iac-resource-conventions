#!/usr/bin/env node
// Builds the static site of a Terraform provider network mirror
// (https://developer.hashicorp.com/terraform/internals/provider-network-mirror-protocol)
// for the conventions provider from the per-version fragments that
// packages/adapters/terraform/cmd/package-provider writes
// (`terraform-provider-conventions_<version>_mirror.json`) and the release workflow
// attaches to each GitHub Release.
//
// The site holds JSON only: each fragment links to the zips on the GitHub Release.
//
// Usage: node scripts/build-provider-mirror.mjs <fragments dir> <site dir>

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const PROVIDER_PATH = join("registry.terraform.io", "lksnext", "conventions");
const FRAGMENT_PATTERN = /^terraform-provider-conventions_(.+)_mirror\.json$/;

const [fragmentsDir, siteDir] = process.argv.slice(2);
if (!fragmentsDir || !siteDir) {
  console.error("Usage: node scripts/build-provider-mirror.mjs <fragments dir> <site dir>");
  process.exit(1);
}

const providerDir = join(siteDir, PROVIDER_PATH);
mkdirSync(providerDir, { recursive: true });

const versions = {};
for (const name of readdirSync(fragmentsDir).sort()) {
  const match = FRAGMENT_PATTERN.exec(name);
  if (match === null) {
    continue;
  }
  const version = match[1];
  const fragment = JSON.parse(readFileSync(join(fragmentsDir, name), "utf8"));
  const platforms = Object.keys(fragment.archives ?? {});
  if (platforms.length === 0) {
    throw new Error(`${name} lists no archives`);
  }
  for (const [platform, archive] of Object.entries(fragment.archives)) {
    if (
      !/^https:\/\//.test(archive.url) ||
      !archive.hashes?.some((hash) => hash.startsWith("h1:"))
    ) {
      throw new Error(`${name}: ${platform} needs an https URL and an h1 hash`);
    }
  }
  writeFileSync(join(providerDir, `${version}.json`), `${JSON.stringify(fragment, null, 2)}\n`);
  versions[version] = {};
  console.log(`${version}: ${platforms.join(", ")}`);
}

if (Object.keys(versions).length === 0) {
  throw new Error(`no *_mirror.json fragment found in ${fragmentsDir}`);
}
writeFileSync(join(providerDir, "index.json"), `${JSON.stringify({ versions }, null, 2)}\n`);
console.log(`Wrote ${Object.keys(versions).length} version(s) to ${providerDir}`);
