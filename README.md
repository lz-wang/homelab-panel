<p align="center">English · <a href="README.zh-CN.md">简体中文</a></p>

<p align="center">
  <img src="web/public/favicon.svg" width="88" height="88" alt="homelab-panel">
</p>

<h1 align="center">homelab-panel</h1>

<p align="center">Give your household one dashboard for home services, bookmarks, and shared files.</p>

<p align="center">
  <a href="https://github.com/lz-wang/homelab-panel/releases"><img src="https://img.shields.io/github/v/release/lz-wang/homelab-panel" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MITNC--1.0-blue" alt="License: MITNC-1.0"></a>
  <a href="https://codecov.io/gh/lz-wang/homelab-panel"><img src="https://codecov.io/gh/lz-wang/homelab-panel/graph/badge.svg?token=2jDdgRukgN" alt="Codecov"></a>
</p>

## Features

- **Simple deployment**: download the binary for your platform, then choose a port and data directory.
- **Local-first storage**: panel settings, groups, apps, and file metadata live in `homelab-panel.json`.
- **Customizable dashboard**: groups, app cards, search, clock, background, overlay, radius, title, and favicon.
- In browse mode, tap a card to open the main link. To open the backup link, press for half a second and release, or right-click the card.
- **File uploads**: uploaded files are stored under `uploads/` and can be used as icons, backgrounds, or static files.
- **Single-admin mode**: the first run generates an admin password; forgotten passwords can be reset from the CLI.
- **Agent management**: the built-in MCP HTTP endpoint lets Codex, Claude Code, and other LLM agents manage the panel with a token.
- **Service friendly**: designed to run under systemd, with logs written under the data directory and available through `journalctl`.

## Installation

### Homebrew (macOS / Linux)

```bash
brew install lz-wang/tap/homelab-panel
```

To update an existing installation, run `brew upgrade homelab-panel`.

### Release archives

Download the matching release archive from [Releases](https://github.com/lz-wang/homelab-panel/releases) (0.5.0 shown as an example):

| OS | Arch | Example file |
| --- | --- | --- |
| Linux | amd64 / arm64 | `homelab-panel_0.5.0_linux_amd64.tar.gz` |
| macOS | amd64 / arm64 | `homelab-panel_0.5.0_darwin_arm64.tar.gz` |
| Windows | amd64 / arm64 | `homelab-panel_0.5.0_windows_amd64.zip` |

Extracting yields a single executable, `homelab-panel` (`homelab-panel.exe` on Windows). You can also download the matching `.sha256` file or the combined `checksums.txt` to verify integrity.

## Quick start

After a Homebrew installation, start the server from a writable directory.

```sh
homelab-panel serve --port 9090 --dir ./data
```

For a release archive, extract it first. From the extracted folder, run `./homelab-panel serve` on macOS or Linux. In Windows PowerShell, run `.\homelab-panel.exe serve`.

On first run, if `homelab-panel.json` does not exist in the data directory, the app initializes the data file and prints the admin password once to stdout. Save it immediately, then open:

```text
http://127.0.0.1:9090
```

After logging in, you can customize the panel, change the password, manage files, and manage MCP tokens.

Open this address on the server. From another device, use the server address on a trusted network.

### Startup Options

| Option | Default | Description |
| --- | --- | --- |
| `--port`, `-p` | `9090` | HTTP listen port. |
| `--dir`, `-d` | `./data` | Data directory for the main data file, uploads, and logs. |

Example data directory:

```text
data/
  homelab-panel.json
  uploads/
  logs/
```

## Agent integration

Enable MCP as an administrator. Create a read-only token and connect a trusted client to `http://127.0.0.1:9090/api/v1/mcp` over Streamable HTTP. Grant write access only for panel changes.

- [Manage the panel with an LLM agent](docs/guides/mcp-en.md)

The copy buttons on the Files and MCP tabs support HTTP and HTTPS. If the browser blocks copying, select the full text in the read-only field and copy it manually. For a file URL, the card shows this field after the copy attempt fails.

## Security Notes

> [!WARNING]
> Do not expose the data directory as a static directory.

- Backups contain the admin password hash, MCP token hashes, panel settings, and uploaded files. Store them carefully.
- MCP plaintext tokens are shown only once. If a token leaks, delete its prefix and generate a new one.
- When exposing the service publicly, use an HTTPS reverse proxy and restrict access to admin routes where possible.

## Documentation

- [Deployment, password reset and backups](docs/guides/deployment-en.md)

Run `make ci` to install dependencies, check the source, test both components and build the local binary. For local build, test, cross-compilation, and development commands, see the [Development Guide](docs/agents/development-en.md).

## Acknowledgements

This project is a rewrite based on [hslr-s/sun-panel](https://github.com/hslr-s/sun-panel). Thanks to the original author.

## License

[MITNC-1.0](LICENSE) (MIT + NO CLAUDE License).
