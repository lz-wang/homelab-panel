# 开发指南

[中文](development.md) | [English](development-en.md)

本文面向需要从源码构建、测试或参与开发的人。普通部署请优先阅读 [README](../../README.zh-CN.md)。

## 环境要求

- Go 1.27
- Node.js 26 / pnpm (按 `web/package.json` 锁定的版本)
- 前端依赖以 `web/pnpm-lock.yaml` 为准

## 从源码构建

```bash
make setup
make build
```

构建产物：

```text
./homelab-panel
```

启动本地服务：

```bash
./homelab-panel serve --port 9090 --dir ./data
```

## Makefile 目标

| 命令 | 用途 |
| --- | --- |
| `make help` | 查看可用目标 |
| `make setup` / `make ci-install` | 下载 Go 模块，按锁文件安装前端依赖 |
| `make ci` | 依次安装、检查、测试和构建，前端只构建一次 |
| `make coverage` | 运行双端测试并生成覆盖率，与 `make test` 相同 |
| `make go-coverage` / `make web-coverage` | 仅运行一端的覆盖率测试 |
| `make web-ci-install` | 安装锁定的前端依赖 |
| `make web-check` | 执行前端静态检查，含类型感知规则 |
| `make web-test` | 运行前端单元测试 |
| `make web-build` | 构建前端 |
| `make web` | 构建 React 前端 |
| `make go-check` | 构建前端，再运行 go mod verify 和 go vet |
| `make go-test` | 构建前端，再运行不带覆盖率的 Go 测试 |
| `make go-build` | 构建前端并嵌入 Go 二进制，默认禁用 CGO |
| `make test-backend` / `make test-frontend` | 分别执行后端或前端覆盖率测试 |
| `make build` | 等同于 `make go-build` |
| `make all` | 完整构建 |
| `make version` | 打印解析后的版本号 |
| `make dist` | 六平台交叉编译并打包发布档 |
| `make fmt` | 格式化前后端代码 |
| `make check` | 构建前端，执行 `web-check` 和 `go-check` |
| `make test` | 运行前后端测试并生成覆盖率 |
| `make clean` | 清理构建、运行和测试产物 |
| `make serve` | 本地构建并启动服务 |

## 构建和报告

[构建工作流](../../.github/workflows/build.yml)在一个任务中检查和测试前后端。六个平台复用同一次运行生成的 `web/dist`，分别调用 `make dist`。手动构建的版本以英文字母或数字开头，其余字符可用英文字母、数字和 `. + _ -`。

- 后端报告为 `coverage/backend.out`。前端 HTML 保留在 `coverage/frontend/`，上传文件为 `web/coverage/lcov.info`。
- PR 运行测试和打包，不使用外部服务凭据。主分支推送及手动构建向 Codecov 分别上传 frontend 和 backend。任一报告缺失或上传失败都会阻断构建。
- 主分支推送和手动构建把快照写入 `/Shares/github/<owner>/<repo>/snapshots/<version>/`。上传失败会阻断构建。PR 不上传快照。
- 本地运行 `python3 -B -m unittest discover -s .github/scripts` 检查工作流脚本。测试不访问外部服务。
- [通知工作流](../../.github/workflows/notify.yml)汇总本轮阶段结果、北京时间起止、耗时、任务累计和最慢任务。两份报告上传成功后才附覆盖率链接。

## 前端开发

TypeScript 和 TSX 用 4 个空格缩进。Oxfmt 和 Oxlint 分别读取 `web/.oxfmtrc.json`、`web/.oxlintrc.json`。用 `pnpm check` 覆盖类型感知检查。排查单项问题时，在 `web/` 运行 `pnpm lint` 或 `pnpm format:check`。

```bash
cd web
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm check
pnpm test
```

格式化和 lint 分别由 Oxfmt 和 Oxlint 处理：

```bash
pnpm lint:fix
pnpm format
```

## 后端开发

从仓库根目录执行。先运行 `make web` 生成 `web/dist/`，再按需运行以下单项检查。

```bash
gofmt -w main.go internal
go mod verify
go vet ./...
go test ./...
CGO_ENABLED=0 go build -o /tmp/homelab-panel-test -ldflags "-s -w" .
```

## 图标渲染约定

应用图标仅支持 Iconify，数据模型为：

```json
{
    "text": "mdi:server-network",
    "color": "#FFFFFF",
    "background_color": "#2196F3"
}
```

| 字段 | 含义 |
| --- | --- |
| `text` | Iconify 图标名（如 `mdi:server-network`），必填 |
| `color` | 图标前景色（白/黑） |
| `background_color` | 卡片/图标背景色，取 21 个预设色之一 |

`icon` 为 `null` 表示无图标；一旦存在 `icon`，`text` 必须是有效的
Iconify 图标名。历史 Iconify 图标数据无需专门迁移：旧数据中的
`item_type` 和 `src` 字段会被忽略，并在下一次保存时自然消失，
`text`、`color` 和 `background_color` 会继续保留。

旧版纯文本图标或图片图标不再受支持，应在升级前改为 Iconify 图标。

Iconify 图标只在面板数据中保存名称标识，由前端经 `@iconify/react`
直接向 Iconify API 按需加载渲染。后端只负责存储与返回该标识，
不代理、不缓存、不预取，也不提供任何 Iconify SVG 端点。

因此后端可用性与 Iconify 可用性相互独立：浏览器无法访问公网时，
未缓存的 Iconify 图标可能缺失，但面板本身不受影响。

早期版本的服务端图标缓存目录 `<data-dir>/iconify/` 已废弃；
如旧部署中仍存在，可手工删除，程序会直接忽略它。

## 手动构建流程

前端：

```bash
cd web
pnpm install --frozen-lockfile
pnpm build
```

后端：

```bash
cd ..
CGO_ENABLED=0 go build -o homelab-panel -ldflags "-s -w" .
```

## 交叉编译

Linux amd64 示例：

```bash
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 \
  go build -o homelab-panel-linux-amd64 -ldflags "-s -w" .
```

Windows amd64 示例：

```bash
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 \
  go build -o homelab-panel-windows-amd64.exe -ldflags "-s -w" .
```

发布打包统一走 `make dist`，不要手工拼接发布档。

## 版本与发布

版本号唯一来源是 Git：

- HEAD 正好位于 `vX.Y.Z` tag 时，`make version` 输出 `X.Y.Z`（不带 `v`）。
- 普通开发 commit 输出 `dev-<commit日期YYYYMMDD>-<commit7>`。
- `make dist VERSION=x.y.z` 可显式指定版本（发布 CI 传入 tag 对应值）。

`make dist` 先构建前端，然后交叉编译六个平台，在 `dist/` 生成
`homelab-panel_<版本>_<os>_<arch>.tar.gz`（Linux/macOS）或 `.zip`（Windows）、
逐文件 `.sha256` 与汇总的 `checksums.txt`。本地校验：

```bash
make dist VERSION=0.0.0-dev
cd dist && shasum -a 256 -c *.sha256
tar -tzf homelab-panel_0.0.0-dev_darwin_arm64.tar.gz   # 检查顶层的 homelab-panel 和 LICENSE
```

构建通过 `-X main.version=` 注入版本。历史两段式标签不作为正式版本。禁止移动或重建公开标签。修复已发布版本时递增补丁版本号。

### 发布步骤

1. 依次运行 `make fmt`、`make check`、`make test`、`git diff --check`。
2. 把 `CHANGELOG.md` 的 `[Unreleased]` 定稿为 `[x.y.z] - yyyy-mm-dd`，
   用 `bash scripts/release-notes.sh x.y.z` 本地预检发布说明。
3. 以 `chore(release): release vX.Y.Z` 提交 CHANGELOG 定稿。
4. 确认授权后创建附注标签并推送。`git tag -a vX.Y.Z` → `git push origin main vX.Y.Z`。
5. 验收：Actions 全绿、GitHub Release 13 个资产且说明与 CHANGELOG 一致、
   WebDAV 镜像目录、`lz-wang/homebrew-tap` 出现对应 Formula 提交。

推送发布标签会立即公开版本，执行前确认授权。

### 发布核查

- [发布工作流](../../.github/workflows/release.yml)由标签推送触发。手动运行时，`version` 必须填已推送的 `vX.Y.Z` 标签。禁止填分支名或本地标签。
- `prepare` 校验标签、`make version`、非空发布说明和 `HOMEBREW_TAP_TOKEN`。令牌须有 `lz-wang/homebrew-tap` 的读取和推送权限。不要把令牌值写入文件、日志或文档。
- 手动发布从 `main` 运行工作流。发布工具来自工作流提交，源码和 CHANGELOG 来自目标标签。旧版 npm 标签仍按原锁文件安装。
- `verify` 核对提交并执行检查和测试。然后用同一份前端资源运行 `make dist`。它核对六个归档、六份独立摘要和 `checksums.txt`，检查包内程序的平台和架构，在 Linux amd64 实包上运行 `version` 和 `serve --help`。
- `publish` 复查标签指向和制品摘要，再发布已验证的文件。重跑时先下载已有附件，摘要一致才补传缺失文件。发现冲突立即停止。所有附件回读一致后才同步标题和说明。
- 上传中断时优先在原运行中重试失败任务，以复用同一批制品。重新打包的时间戳可能改变摘要。不要覆盖已有附件或单独发布裸二进制。
- 以 GitHub Release 为准。WebDAV 镜像失败不阻断发布。另查 `/Shares/github/<owner>/<repo>/<x.y.z>/` 下相同的 13 个文件。
- `homebrew` 在 Ubuntu 下载 macOS 和 Linux 的 amd64、arm64 归档，用已验证的清单核对实际内容。它在生成和推送 `Formula/homelab-panel.rb` 前检查最新正式版，跳过旧版和会导致配方降级的更新。仅当配方有变化时，任务才提交并推送。发布任务不运行 `brew`。请单独核实 tap 提交。
- 配置凭据后，`notify` 通过 Pushover 发送结果。旧版跳过 Homebrew 时显示 `SKIPPED`。GitHub Release 成功后，如果 WebDAV 或 Homebrew 失败，通知显示部分失败并保留 Release 链接。只修复失败的渠道。

## 提交前检查

任一端改动代码后执行[完整验证](../../AGENTS.md#验证与交付)。用单项命令定位失败原因。修复后重新执行完整流程。`make fmt` 会运行 gofmt、Oxlint 自动修复和 Oxfmt。

## MCP 领域与权限

`/api/v1/mcp` 使用 Streamable HTTP。请求体上限为 1 MiB。仅接受空或同源的 Origin，跨源请求返回 403。

在 `internal/mcpserver` 下，服务装配见 `server.go`，认证与权限见 `auth.go`、`context.go`、`token.go`，DTO 与转换见 `types.go`、`convert.go`。[客户端指南](../guides/mcp.md)中的工具名省略了 `homelab_panel_` 前缀。实际注册见 `tools_read.go` 与 `tools_write.go`。

通过 `POST /api/v1/mcp/token` 可签发多个独立的 Bearer 令牌。界面默认 `read`，API 省略 scope 时兼容为 `write`。明文只返回一次。仅保存 SHA-256 摘要和展示前缀。用 `DELETE /api/v1/mcp/token/:prefix` 撤销单个令牌。缺失或未知令牌返回 401。禁用 MCP 或权限值无效时返回 403。

MCP 与 Web 的业务规则统一由 `internal/panel.Service` 实现。MCP DTO 不直接读写 `data.Store`。`get_panel` 已返回带类型的配置，不新增 `get_settings`。

认证中间件把权限写入请求上下文。解析器为 `read` 令牌只提供 6 个读取工具，为 `write` 令牌提供全部 15 个工具。旧令牌的空权限按 `write` 处理。禁止将未知权限提升为 `write`。

`delete_group` 禁止级联删除。`reorder_groups` 与 `reorder_apps` 要求当前目标集合的每个 ID 恰好出现一次。`patch_settings` 只暴露带类型的字段。配置 JSON 的解码、校验和编码统一经 `internal/panel/settings.go`。
