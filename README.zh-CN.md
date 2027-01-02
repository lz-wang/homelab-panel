<p align="center"><a href="README.md">English</a> · 简体中文</p>

<p align="center">
  <img src="web/public/favicon.svg" width="88" height="88" alt="homelab-panel">
</p>

<h1 align="center">homelab-panel</h1>

<p align="center">把家里的服务、书签和共享文件集中到一个导航面板。</p>

<p align="center">
  <a href="https://github.com/lz-wang/homelab-panel/releases"><img src="https://img.shields.io/github/v/release/lz-wang/homelab-panel" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MITNC--1.0-blue" alt="License: MITNC-1.0"></a>
  <a href="https://codecov.io/gh/lz-wang/homelab-panel"><img src="https://codecov.io/gh/lz-wang/homelab-panel/graph/badge.svg?token=2jDdgRukgN" alt="Codecov"></a>
</p>

## 主要特性

- **部署简单**：下载对应平台的二进制，指定端口和数据目录即可启动。
- **本地优先**：配置、分组、应用、文件元数据都保存在数据目录下的 `homelab-panel.json`。
- **面板可定制**：支持分组、应用卡片、搜索、时钟、背景、遮罩、圆角、标题和 favicon。
- 在浏览模式下，轻点应用卡片打开主链接。长按约半秒后松手，或用鼠标右键单击卡片，可打开备用链接。
- **文件可上传**：上传内容保存在 `uploads/`，可作为图标、背景或普通静态文件访问。
- **单管理员模式**：首次启动自动生成管理员密码；忘记密码时可用 CLI 重置。
- **Agent 可管理**：内置 MCP HTTP 端点，Codex、Claude Code 等 LLM Agent 可用 token 管理面板。
- **服务化友好**：适合通过 systemd 常驻运行，日志写入数据目录，也可配合 `journalctl` 查看。

## 安装

### Homebrew (macOS / Linux)

```bash
brew install lz-wang/tap/homelab-panel
```

升级已有安装时运行 `brew upgrade homelab-panel`。

### 发行包

从 [Releases](https://github.com/lz-wang/homelab-panel/releases) 下载与你的系统匹配的发行档（以 0.5.0 为例）：

| 系统 | 架构 | 示例文件 |
| --- | --- | --- |
| Linux | amd64 / arm64 | `homelab-panel_0.5.0_linux_amd64.tar.gz` |
| macOS | amd64 / arm64 | `homelab-panel_0.5.0_darwin_arm64.tar.gz` |
| Windows | amd64 / arm64 | `homelab-panel_0.5.0_windows_amd64.zip` |

解压后得到单一可执行文件 `homelab-panel`（Windows 为 `homelab-panel.exe`）。可同时下载对应 `.sha256` 文件或整份 `checksums.txt` 校验完整性。

## 快速开始

通过 Homebrew 安装后，运行以下命令。

```sh
homelab-panel serve --port 9090 --dir ./data
```

如果使用发行包，请先解压并进入解压目录。macOS 和 Linux 用户运行 `./homelab-panel serve`，Windows 用户在 PowerShell 中运行 `.\homelab-panel.exe serve`。

首次启动时，如果数据目录中没有 `homelab-panel.json`，程序会初始化数据并在 stdout 打印一次管理员密码。请立即保存该密码，然后访问：

```text
http://127.0.0.1:9090
```

登录后可以在设置页调整面板、修改密码、管理文件和 MCP token。

在服务器本机打开以上地址。在可信网络中使用其他设备访问时，请换成服务器地址。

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

## Agent 集成

管理员启用 MCP 后，创建只读令牌。可信客户端通过 Streamable HTTP 连接 `http://127.0.0.1:9090/api/v1/mcp`。仅在需要修改面板时授予写权限。

- [通过 MCP 管理面板](docs/guides/mcp.md)

文件管理和 MCP 设置中的复制按钮支持 HTTP 和 HTTPS。如果浏览器阻止复制，请在只读框中选择完整文本并手动复制。文件 URL 复制失败时，文件卡片会显示完整地址的只读框。

## 安全提示

> [!WARNING]
> 不要把数据目录作为静态目录暴露给外部访问。

- 备份文件包含管理员密码哈希、MCP token hash、面板配置和上传文件，请妥善保存。
- MCP token 明文只展示一次；泄露后请删除对应前缀并重新生成。
- 对公网开放时建议使用 HTTPS 反向代理，并限制管理入口访问来源。

## 文档

- [部署、密码重置与备份恢复](docs/guides/deployment.md)

用 `make ci` 安装依赖、检查源码、测试前后端并构建本机程序。本地构建、测试、交叉编译和开发命令见 [开发指南](docs/agents/development.md)。

## 致谢

本项目基于 [hslr-s/sun-panel](https://github.com/hslr-s/sun-panel) 项目重写而来，感谢原作者。

## 许可证

[MITNC-1.0](LICENSE)（MIT + NO CLAUDE License）。
