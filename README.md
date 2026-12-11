# Rilgate SDK

Client libraries for [Rilgate](https://github.com/ViGrise/rilgate), a reverse proxy gateway
that uses proof-of-work challenges.

![An application calls a protected API. @rilgate/browser shows the challenge in a frame, then the retried request shows the data.](docs/images/browser-sdk.gif)

## Packages

| Package | Language | Directory | Use |
| --- | --- | --- | --- |
| `@rilgate/browser` | TypeScript | [`packages/browser`](packages/browser) | Finds challenges on same-origin requests in a web page and its service worker. Solves each challenge once in a frame and retries the requests. |
| `rilgate-client` | Rust | [`crates/rilgate-client`](crates/rilgate-client) | Detects and solves fast and HashWX challenges with an application transport. |
| `rilgate-client-ffi` | Rust | [`crates/rilgate-client-ffi`](crates/rilgate-client-ffi) | Exposes the native client to Swift and Kotlin through UniFFI. |

Each package README gives its installation steps and API.

## Repository layout

```text
packages/<name>/
  src/          package source
  test/         tests, in the same folder structure as src/
  README.md     package documentation
crates/<name>/
  src/          Rust library and bindings source
  tests/        integration tests, where applicable
  README.md     crate documentation
```

In `packages/browser/src`, the `protocol/` and `core/` folders use no DOM API. The
`typecheck` script checks this with `tsconfig.dom-free.json`. A package for another
runtime can use these folders without a browser.

## Development

The repository has an npm workspace and a Cargo workspace. Node.js 24 or later
runs the TypeScript tests directly. The stable Rust toolchain builds the native
client and bindings.

1. Install the dependencies:

   ```sh
   npm install
   ```

2. Run the lint, type checks, tests and build of every package:

   ```sh
   npm run check
   ```

Run the Rust format check, lint, tests, and bindings generator:

```sh
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
scripts/generate-bindings.sh
```

CI also checks the Rust dependencies with [cargo-deny](https://github.com/EmbarkStudios/cargo-deny)
and the policy in `.config/deny.toml`: licenses, sources and bans. Each RustSec advisory that
affects the lockfile must have an open issue with the `dependency-advisory` label. The Advisories
workflow checks every day and opens an issue for each new advisory. Run the same checks locally:

```sh
cargo deny --locked --config .config/deny.toml check licenses sources bans
scripts/advisories.sh
```

Dependabot updates the pinned workflow actions once a week.

To add a package, create `packages/<name>` with its own `package.json` that has the
`build`, `typecheck` and `test` scripts. The root scripts run them in each package.

`docs/images/browser-sdk.gif` shows `@rilgate/browser` in an example application. The
recording script starts a Rilgate gateway that renders the real challenge page. The
browser solves no proof. The script plays the page states on a fixed timeline and
answers the retried API request. After a change to the SDK or to the challenge page,
record the GIF again:

```sh
npm run build
npx playwright install chromium
RILGATE_BINARY=<path to the rilgate binary> node scripts/record-browser-preview.mjs
```

The script needs `ffmpeg` and `ffprobe`.

## Release

The Release workflow stages `@rilgate/browser` on npm with npm trusted publishing and a
provenance statement, then creates a GitHub release with notes since the previous tag. A staged
version is not available to install until a maintainer approves it with 2FA. The workflow runs
when a tag `browser-v<version>` is pushed, and the tag must name the version in
`packages/browser/package.json`. A version with a suffix, such as `0.2.0-beta.1`, becomes a
prerelease.

1. Set the new version in `packages/browser/package.json` and merge the change to `main`.
2. Tag that commit and push the tag:

   ```sh
   git tag browser-v0.2.0
   git push origin browser-v0.2.0
   ```

3. After the workflow passes, approve the staged version. Approval publishes it:

   ```sh
   npm stage list @rilgate/browser
   npm stage approve <stage-id>
   ```

The npm package lists this repository and `release.yml` as its trusted publisher with the stage
publish permission, so the workflow needs no npm token and cannot publish without approval.

## License

Apache-2.0. See [LICENSE](LICENSE).
