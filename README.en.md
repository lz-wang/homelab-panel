# homelab-panel

[中文](README.md) | [English](README.en.md)

[![codecov](https://codecov.io/gh/lz-wang/homelab-panel/graph/badge.svg?token=2jDdgRukgN)](https://codecov.io/gh/lz-wang/homelab-panel)

`homelab-panel` is a lightweight dashboard for personal Homelab navigation. It embeds the frontend into a Go binary, so one file and one process are enough to run the full app.

## Project Highlights

- **Simple deployment**: download the binary for your platform, then choose a port and data directory.
- **Local-first storage**: panel settings, groups, apps, and file metadata live in `homelab-panel.json`.
- **Customizable dashboard**: groups, app cards, search, clock, background, overlay, radius, title, and favicon.
- In browse mode, tap a card to open the main link. To open the backup link, press for half a second and release, or right-click the card.
- **File uploads**: uploaded files are stored under `uploads/` and can be used as icons, backgrounds, or static files.
- **Single-admin mode**: the first run generates an admin password; forgotten passwords can be reset from the CLI.
- **Agent management**: the built-in MCP HTTP endpoint lets Codex, Claude Code, and other LLM agents manage the panel with a token.
- **Service friendly**: designed to run under systemd, with logs written under the data directory and available through `journalctl`.

## Download

Download the matching release archive from [Releases](https://github.com/lz-wang/homelab-panel/releases) (0.5.0 shown as an example):

| OS | Arch | Example file |
| --- | --- | --- |
| Linux | amd64 / arm64 | `homelab-panel_0.5.0_linux_amd64.tar.gz` |
| macOS | amd64 / arm64 | `homelab-panel_0.5.0_darwin_arm64.tar.gz` |
| Windows | amd64 / arm64 | `homelab-panel_0.5.0_windows_amd64.zip` |

Extracting yields a single executable, `homelab-panel` (`homelab-panel.exe` on Windows). You can also download the matching `.sha256` file or the combined `checksums.txt` to verify integrity.

On macOS or Linux, install and upgrade with Homebrew:

```bash
brew install lz-wang/tap/homelab-panel
brew upgrade homelab-panel
```

## Quick Start

Linux/macOS:

```bash
tar -xzf homelab-panel_0.5.0_linux_amd64.tar.gz
./homelab-panel serve --port 9090 --dir ./data
```

Windows PowerShell:

```powershell
Expand-Archive homelab-panel_0.5.0_windows_amd64.zip
.\homelab-panel.exe serve --port 9090 --dir .\data
```

On first run, if `homelab-panel.json` does not exist in the data directory, the app initializes the data file and prints the admin password once to stdout. Save it immediately, then open:

```text
http://<server IP>:9090
```

After logging in, you can customize the panel, change the password, manage files, and manage MCP tokens.

The copy buttons on the Files and MCP tabs support HTTP and HTTPS. If the browser blocks copying, select the full text in the read-only field and copy it manually. For a file URL, the card shows this field after the copy attempt fails.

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

## Guides

- [Deployment, password reset and backups](docs/guides/deployment-en.md)
- [Manage the panel with an LLM agent](docs/guides/mcp-en.md)

## Security Notes

> [!WARNING]
> Do not expose the data directory as a static directory.

- Backups contain the admin password hash, MCP token hashes, panel settings, and uploaded files. Store them carefully.
- MCP plaintext tokens are shown only once. If a token leaks, delete its prefix and generate a new one.
- When exposing the service publicly, use an HTTPS reverse proxy and restrict access to admin routes where possible.

## Development

Run `make ci` to install dependencies, check the source, test both components and build the local binary. For local build, test, cross-compilation, and development commands, see the [Development Guide](docs/agents/development-en.md).

## Acknowledgements

This project is a rewrite based on [hslr-s/sun-panel](https://github.com/hslr-s/sun-panel). Thanks to the original author.

## License

[MITNC-1.0](LICENSE) (MIT + NO CLAUDE License).
