# homelab-panel

[中文](README.md) | [English](README.en.md)

[![codecov](https://codecov.io/gh/lz-wang/homelab-panel/graph/badge.svg?token=2jDdgRukgN)](https://codecov.io/gh/lz-wang/homelab-panel)

`homelab-panel` 是一个给个人 Homelab 使用的轻量导航面板。它把前端嵌进 Go 二进制里，一个文件、一个进程就能运行。

## 项目特点

- **部署简单**：下载对应平台的二进制，指定端口和数据目录即可启动。
- **本地优先**：配置、分组、应用、文件元数据都保存在数据目录下的 `homelab-panel.json`。
- **面板可定制**：支持分组、应用卡片、搜索、时钟、背景、遮罩、圆角、标题和 favicon。
- 在浏览模式下，轻点应用卡片打开主链接。长按约半秒后松手，或用鼠标右键单击卡片，可打开备用链接。
- **文件可上传**：上传内容保存在 `uploads/`，可作为图标、背景或普通静态文件访问。
- **单管理员模式**：首次启动自动生成管理员密码；忘记密码时可用 CLI 重置。
- **Agent 可管理**：内置 MCP HTTP 端点，Codex、Claude Code 等 LLM Agent 可用 token 管理面板。
- **服务化友好**：适合通过 systemd 常驻运行，日志写入数据目录，也可配合 `journalctl` 查看。

## 下载

从 [Releases](https://github.com/lz-wang/homelab-panel/releases) 下载与你的系统匹配的发行档（以 0.5.0 为例）：

| 系统 | 架构 | 示例文件 |
| --- | --- | --- |
| Linux | amd64 / arm64 | `homelab-panel_0.5.0_linux_amd64.tar.gz` |
| macOS | amd64 / arm64 | `homelab-panel_0.5.0_darwin_arm64.tar.gz` |
| Windows | amd64 / arm64 | `homelab-panel_0.5.0_windows_amd64.zip` |

解压后得到单一可执行文件 `homelab-panel`（Windows 为 `homelab-panel.exe`）。可同时下载对应 `.sha256` 文件或整份 `checksums.txt` 校验完整性。

macOS 或 Linux 也可以使用 Homebrew 安装和升级：

```bash
brew install lz-wang/tap/homelab-panel
brew upgrade homelab-panel
```

## 快速启动

Linux/macOS：

```bash
tar -xzf homelab-panel_0.5.0_linux_amd64.tar.gz
./homelab-panel serve --port 9090 --dir ./data
```

Windows PowerShell：

```powershell
Expand-Archive homelab-panel_0.5.0_windows_amd64.zip
.\homelab-panel.exe serve --port 9090 --dir .\data
```

首次启动时，如果数据目录中没有 `homelab-panel.json`，程序会初始化数据并在 stdout 打印一次管理员密码。请立即保存该密码，然后访问：

```text
http://<服务器 IP>:9090
```

登录后可以在设置页调整面板、修改密码、管理文件和 MCP token。

文件管理和 MCP 设置中的复制按钮支持 HTTP 和 HTTPS。如果浏览器阻止复制，请在只读框中选择完整文本并手动复制。文件 URL 复制失败时，文件卡片会显示完整地址的只读框。

### 启动参数

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `--port`, `-p` | `9090` | HTTP 监听端口。 |
| `--dir`, `-d` | `./data` | 数据目录，保存主数据文件、上传文件和日志。 |

数据目录示例：

```text
data/
  homelab-panel.json
  uploads/
  logs/
```

## 使用指南

- [部署、密码重置与备份恢复](docs/guides/deployment.md)
- [通过 MCP 管理面板](docs/guides/mcp.md)

## 安全提示

> [!WARNING]
> 不要把数据目录作为静态目录暴露给外部访问。

- 备份文件包含管理员密码哈希、MCP token hash、面板配置和上传文件，请妥善保存。
- MCP token 明文只展示一次；泄露后请删除对应前缀并重新生成。
- 对公网开放时建议使用 HTTPS 反向代理，并限制管理入口访问来源。

## 开发

用 `make ci` 安装依赖、检查源码、测试前后端并构建本机程序。本地构建、测试、交叉编译和开发命令见 [开发指南](docs/agents/development.md)。

## 致谢

本项目基于 [hslr-s/sun-panel](https://github.com/hslr-s/sun-panel) 项目重写而来，感谢原作者。

## 许可证

[MITNC-1.0](LICENSE)（MIT + NO CLAUDE License）。
