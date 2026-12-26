# Development Guide

[中文](development.md) | [English](development-en.md)

This document is for building from source, testing, and contributing. For normal deployment, start with the [README](../../README.en.md).

## Requirements

- Go 1.27
- Node.js 26 / pnpm 12.31.0
- Frontend dependencies are locked by `web/pnpm-lock.yaml`

## Build From Source

```bash
make web-ci-install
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
| `make web-ci-install` | Install locked frontend dependencies |
| `make web-check` | Run frontend checks |
| `make web-test` | Run frontend unit tests |
| `make web-build` | Build the frontend |
| `make web` | Build the React frontend |
| `make build` | Build the frontend and Go binary |
| `make all` | Full build |
| `make version` | Print the resolved version |
| `make dist` | Cross-build six platforms and package release archives |
| `make fmt` | Format frontend and backend code |
| `make check` | Run static checks |
| `make test` | Run frontend and backend tests with coverage |
| `make clean` | Remove build, runtime, and test outputs |
| `make serve` | Build and start the local service |

## Frontend Development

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

```bash
gofmt -w main.go internal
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
tar -tzf homelab-panel_0.0.0-dev_darwin_arm64.tar.gz   # top level: homelab-panel only
```

The official release flow:

1. Run the full gate: `make fmt`, `make check`, `make test`, `git diff --check`.
2. Finalize the `CHANGELOG.md` `[Unreleased]` section as `[x.y.z] - yyyy-mm-dd`,
   and preview the notes with `bash scripts/release-notes.sh x.y.z`.
3. Commit the finalized CHANGELOG as `chore(release): release vX.Y.Z`.
4. Create an annotated tag and push: `git tag -a vX.Y.Z` → `git push origin main vX.Y.Z`.
5. Verify: green Actions run, 13 GitHub Release assets whose notes match the
   CHANGELOG, the WebDAV mirror directory, and the Formula commit in
   `lz-wang/homebrew-tap`.

Pushing the tag triggers a real release and publishes it immediately; confirm
with the user before pushing.

## Pre-Commit Checks

Before committing code changes, run:

```bash
make fmt
make check
make test
git diff --check
```

## MCP Domain and Permissions

MCP and the Web UI are transport adapters only: all panel rules belong in `internal/panel.Service`. MCP DTOs must never access `data.Store` directly. MCP has six read tools and nine write tools; `get_panel` already contains typed settings, so do not add a duplicate `get_settings`.

The only token scopes are `read` and `write`. Authentication places the scope in request context and the Streamable HTTP resolver chooses a read-only or full tool surface; do not merely return forbidden inside write callbacks. Legacy tokens without a scope must continue to mean `write`.

`delete_group` must not cascade. `reorder_groups` and `reorder_apps` must require every current target ID exactly once. `patch_settings` exposes typed fields only, with JSON decoding, validation, and encoding centralized in `internal/panel/settings.go`.
