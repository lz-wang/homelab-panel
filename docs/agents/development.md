# 开发指南

[中文](development.md) | [English](development-en.md)

本文面向需要从源码构建、测试或参与开发的人。普通部署请优先阅读 [README](../../README.md)。

## 环境要求

- Go 1.27
- Node.js 26 / pnpm 12.31.0
- 前端依赖以 `web/pnpm-lock.yaml` 为准

## 从源码构建

```bash
make web-ci-install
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
| `make web-ci-install` | 安装锁定的前端依赖 |
| `make web-check` | 执行前端静态检查 |
| `make web-test` | 运行前端单元测试 |
| `make web-build` | 构建前端 |
| `make web` | 构建 React 前端 |
| `make build` | 构建前端并生成 Go 二进制 |
| `make all` | 完整构建 |
| `make version` | 打印解析后的版本号 |
| `make dist` | 六平台交叉编译并打包发布档 |
| `make fmt` | 格式化前后端代码 |
| `make check` | 静态检查 |
| `make test` | 运行前后端测试并生成覆盖率 |
| `make clean` | 清理构建、运行和测试产物 |
| `make serve` | 本地构建并启动服务 |

## 前端开发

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

```bash
gofmt -w main.go internal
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
tar -tzf homelab-panel_0.0.0-dev_darwin_arm64.tar.gz   # 顶层只有 homelab-panel
```

正式发布流程：

1. 跑完整门禁：`make fmt`、`make check`、`make test`、`git diff --check`。
2. 把 `CHANGELOG.md` 的 `[Unreleased]` 定稿为 `[x.y.z] - yyyy-mm-dd`，
   用 `bash scripts/release-notes.sh x.y.z` 本地预检发布说明。
3. 以 `chore(release): release vX.Y.Z` 提交 CHANGELOG 定稿。
4. 创建 annotated tag 并推送：`git tag -a vX.Y.Z` → `git push origin main vX.Y.Z`。
5. 验收：Actions 全绿、GitHub Release 13 个资产且说明与 CHANGELOG 一致、
   WebDAV 镜像目录、`lz-wang/homebrew-tap` 出现对应 Formula 提交。

推送 tag 会触发真实发布且 Release 直接公开，执行前应向使用者确认。

## 提交前检查

代码变更提交前建议执行：

```bash
make fmt
make check
make test
git diff --check
```

## MCP 领域与权限

MCP 和 Web 都只是 transport adapter：所有面板业务规则位于 `internal/panel.Service`。MCP DTO 不得直接操作 `data.Store`。MCP 有 6 个读取工具和 9 个写入工具；`get_panel` 已包含 typed settings，不要增加重复的 `get_settings`。

Token scope 只有 `read` 和 `write`。认证中间件把 scope 写入请求 context，Streamable HTTP server 据此选择只读或完整 tool surface；不要只在 tool callback 内返回 forbidden。没有 scope 的历史 token 必须继续按 `write` 处理。

`delete_group` 禁止隐式 cascade；`reorder_groups` 与 `reorder_apps` 必须要求当前目标集合的所有 ID 恰好一次。`patch_settings` 仅暴露 typed 字段，配置 JSON 的解码、校验和编码统一经 `internal/panel/settings.go`。
