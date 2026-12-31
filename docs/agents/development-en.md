# Development Guide

[中文](development.md) | [English](development-en.md)

This document is for building from source, testing, and contributing. For normal deployment, start with the [README](../../README.en.md).

## Requirements

- Go 1.27
- Node.js 26 / pnpm (use the version in `web/package.json`)
- Frontend dependencies are locked by `web/pnpm-lock.yaml`

## Build From Source

```bash
make setup
make build
```

Build output:

```text
./homelab-panel
```

Start a local service:

```bash
./homelab-panel serve --port 9090 --dir ./data
```

## Makefile Targets

| Command | Purpose |
| --- | --- |
| `make help` | Show available targets |
| `make setup` / `make ci-install` | Download Go modules and install locked frontend dependencies |
| `make ci` | Install dependencies, check, test and build. Compile the frontend once |
| `make coverage` | Test both components with coverage, as in `make test` |
| `make go-coverage` / `make web-coverage` | Run coverage tests for one component |
| `make web-ci-install` | Install locked frontend dependencies |
| `make web-check` | Run frontend checks |
| `make web-test` | Run frontend unit tests |
| `make web-build` | Build the frontend |
| `make web` | Build the React frontend |
| `make go-check` | Build the frontend, verify Go modules and run go vet |
| `make go-test` | Build the frontend and run Go tests without coverage |
| `make go-build` | Build the frontend and embed it in the Go binary with CGO disabled by default |
| `make test-backend` / `make test-frontend` | Run coverage tests for one side |
| `make build` | Alias for `make go-build` |
| `make all` | Full build |
| `make version` | Print the resolved version |
| `make dist` | Cross-build six platforms and package release archives |
| `make fmt` | Format frontend and backend code |
| `make check` | Build the frontend, run `web-check` and `go-check` |
| `make test` | Run frontend and backend tests with coverage |
| `make clean` | Remove build, runtime, and test outputs |
| `make serve` | Build and start the local service |

## Build and reports

The [build workflow](../../.github/workflows/build.yml) checks and tests both components in one job. The six platforms reuse the same `web/dist` and call `make dist` separately. Start a manual build version with an ASCII letter or digit. Additional characters can include ASCII letters, digits, periods, plus signs, underscores and hyphens.

- Go writes `coverage/backend.out`. Vitest keeps HTML in `coverage/frontend/`. The frontend upload uses `web/coverage/lcov.info`.
- Pull requests run tests and package binaries without external credentials. Main pushes and manual builds upload the frontend and backend reports separately to Codecov. Missing reports or failed uploads block these builds.
- Main pushes and manual builds upload snapshots to `/Shares/github/<owner>/<repo>/snapshots/<version>/`. Upload failures block the build. Pull requests skip this upload.
- Run `python3 -B -m unittest discover -s .github/scripts` to test the workflow scripts offline.
- The [notification workflow](../../.github/workflows/notify.yml) reports stage results, start and end times in UTC+8, elapsed time, cumulative job duration and the slowest job. It links to coverage only after both uploads succeed.

## Frontend Development

Use four spaces for TypeScript and TSX. Oxfmt and Oxlint use `web/.oxfmtrc.json` and `web/.oxlintrc.json`. Use `pnpm check` for type-aware linting. To isolate failures, run `pnpm lint` or `pnpm format:check` in `web/`.

```bash
cd web
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm check
pnpm test
```

Formatting and linting are handled by Oxfmt and Oxlint:

```bash
pnpm lint:fix
pnpm format
```

## Backend Development

Run the following commands from the repository root. Run `make web` first to populate `web/dist/`.

```bash
gofmt -w main.go internal
go mod verify
go vet ./...
go test ./...
CGO_ENABLED=0 go build -o /tmp/homelab-panel-test -ldflags "-s -w" .
```

## Icon Rendering Conventions

App icons use Iconify exclusively. The data model is:

```json
{
    "text": "mdi:server-network",
    "color": "#FFFFFF",
    "background_color": "#2196F3"
}
```

| Field | Meaning |
| --- | --- |
| `text` | Iconify name (e.g. `mdi:server-network`), required |
| `color` | icon foreground color (white/black) |
| `background_color` | card/icon background color, one of the 21 presets |

A `null` icon means no icon; once an `icon` object exists, its `text`
must be a valid Iconify name. Legacy Iconify icon data requires no
explicit migration. The obsolete `item_type` and `src` fields are
ignored when loading and disappear on the next save, while `text`,
`color`, and `background_color` are preserved.

Legacy plain-text and image icons are no longer supported and should be
converted to Iconify icons before upgrading.

Iconify icons are stored in panel data as identifiers only, and the web
frontend loads and renders them on demand from the Iconify API via
`@iconify/react`. The backend only stores and returns the
identifier — it does not proxy, cache, prefetch, or serve Iconify SVGs.

Backend availability is therefore independent of Iconify availability:
when the browser has no internet access, not-yet-cached Iconify icons
may be missing, while the panel itself keeps working.

The legacy server-side icon cache directory `<data-dir>/iconify/` is
obsolete; if an upgraded deployment still has it, delete it manually —
the application simply ignores it.

## Manual Build Flow

Frontend:

```bash
cd web
pnpm install --frozen-lockfile
pnpm build
```

Backend:

```bash
cd ..
CGO_ENABLED=0 go build -o homelab-panel -ldflags "-s -w" .
```

## Cross-Compilation

Linux amd64:

```bash
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 \
  go build -o homelab-panel-linux-amd64 -ldflags "-s -w" .
```

Windows amd64:

```bash
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 \
  go build -o homelab-panel-windows-amd64.exe -ldflags "-s -w" .
```

Release packaging always goes through `make dist`; do not assemble release archives by hand.

## Versioning and Release

The version string comes from Git only:

- When HEAD sits exactly on a `vX.Y.Z` tag, `make version` prints `X.Y.Z` (without the `v`).
- On a normal development commit it prints `dev-<commitdate YYYYMMDD>-<sha7>`.
- `make dist VERSION=x.y.z` overrides the version explicitly (the release CI passes the tag value).

`make dist` builds the frontend first, then cross-compiles six platforms and
produces `homelab-panel_<version>_<os>_<arch>.tar.gz` (Linux/macOS) or `.zip`
(Windows), per-file `.sha256` files and a combined `checksums.txt` under `dist/`.
Local verification:

```bash
make dist VERSION=0.0.0-dev
cd dist && shasum -a 256 -c *.sha256
tar -tzf homelab-panel_0.0.0-dev_darwin_arm64.tar.gz   # check for homelab-panel and LICENSE
```

The build injects the version with `-X main.version=`. Legacy two-part tags do not select a release version. Do not move or recreate a public tag. Use a new patch version for corrections.

### Release procedure

1. Run the full gate: `make fmt`, `make check`, `make test`, `git diff --check`.
2. Finalize the `CHANGELOG.md` `[Unreleased]` section as `[x.y.z] - yyyy-mm-dd`,
   and preview the notes with `bash scripts/release-notes.sh x.y.z`.
3. Commit the finalized CHANGELOG as `chore(release): release vX.Y.Z`.
4. Confirm authorization before you create and push the annotated tag. `git tag -a vX.Y.Z` → `git push origin main vX.Y.Z`.
5. Verify: green Actions run, 13 GitHub Release assets whose notes match the
   CHANGELOG, the WebDAV mirror directory, and the Formula commit in
   `lz-wang/homebrew-tap`.

Confirm authorization before pushing. A tag push immediately publishes a public release.

### Release checks

- [Release automation](../../.github/workflows/release.yml) runs on a tag push. Manual runs require a published `vX.Y.Z` tag in `version`. Branches and local tags are invalid.
- `prepare` checks the tag, `make version`, nonempty release notes and `HOMEBREW_TAP_TOKEN`. Keep the token out of source files, logs and documentation. It needs read and push access to `lz-wang/homebrew-tap`.
- Start manual releases from `main`. The workflow commit supplies the release tools. The target tag supplies the source and CHANGELOG. Historical npm tags use their original lockfiles.
- `verify` checks the commit and runs checks and tests. It reuses the tested frontend for `make dist`. It checks six archives, six individual checksums and `checksums.txt`. It checks each binary's platform and architecture. The Linux amd64 package runs `version` and `serve --help`.
- `publish` checks the tag and digests again before publication. On retry, it downloads existing assets and uploads missing files only if all digests match. A conflict stops publication. Only after all downloads match does it synchronize the title and notes.
- After an interrupted upload, retry failed jobs in the original run to reuse the same files. New archive timestamps can change the digests. Do not replace existing assets or publish raw binaries.
- GitHub Release is authoritative. A failed WebDAV mirror does not fail the release. Check the same 13 files at `/Shares/github/<owner>/<repo>/<x.y.z>/`.
- On Ubuntu, `homebrew` downloads the macOS and Linux archives for amd64 and arm64. It checks the files against the verified manifest. It checks the latest release before it generates and pushes `Formula/homelab-panel.rb`. It skips older releases and downgrades. It pushes only changed formulas and does not run `brew`. Check the tap commit separately.
- `notify` sends results through Pushover when credentials are present. It shows `SKIPPED` for stale Homebrew releases. If WebDAV or Homebrew fails after GitHub publication, the message reports partial failure and retains the Release link. Repair only the failed channel.

## Pre-Commit Checks

For every code change, follow the [validation requirements](../../AGENTS.md#验证与交付). Run individual commands to diagnose failures. Then repeat the full sequence. The `make fmt` target runs gofmt, Oxlint fixes and Oxfmt.

## MCP Domain and Permissions

The Streamable HTTP endpoint is `/api/v1/mcp`. Limit request bodies to 1 MiB. Allow an empty or same-origin Origin header. Return 403 for a different origin.

In `internal/mcpserver`, see `server.go` for assembly, `auth.go`, `context.go` and `token.go` for authentication, and `types.go` and `convert.go` for DTOs. The tool names in [the client guide](../guides/mcp-en.md) omit the `homelab_panel_` prefix. Check registrations in `tools_read.go` and `tools_write.go`.

Use `POST /api/v1/mcp/token` to issue independent bearer tokens. The UI defaults to `read`. The API defaults to `write` if scope is absent. Return plaintext once. Store only a SHA-256 digest and display prefix. Revoke one token with `DELETE /api/v1/mcp/token/:prefix`. Missing or unrecognized tokens return 401. Disabled MCP and invalid scopes return 403.

MCP and the Web UI are transport adapters only: all panel rules belong in `internal/panel.Service`. MCP DTOs must never access `data.Store` directly. MCP has six read tools and nine write tools; `get_panel` already contains typed settings, so do not add a duplicate `get_settings`.

The only token scopes are `read` and `write`. Authentication places the scope in request context and the Streamable HTTP resolver chooses a read-only or full tool surface; do not merely return forbidden inside write callbacks. Legacy tokens without a scope must continue to mean `write`.

`delete_group` must not cascade. `reorder_groups` and `reorder_apps` must require every current target ID exactly once. `patch_settings` exposes typed fields only, with JSON decoding, validation, and encoding centralized in `internal/panel/settings.go`.
