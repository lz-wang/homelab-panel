# Homelab Panel 协作约定

Go 单二进制程序内嵌由 Vite 构建的 React 与 MUI 前端。运行数据默认保存在 `data/`。

- 修改代码前阅读[开发与验证](docs/agents/development.md)（[English](docs/agents/development-en.md)）。安装与备份见[部署指南](docs/guides/deployment.md)（[English](docs/guides/deployment-en.md)）。
- 改动 MCP 时先读[领域与权限](docs/agents/development.md#mcp-领域与权限)。修改日志或审计时先读[日志约定](docs/agents/logging.md)。
- 打包或发布前阅读[版本与发布](docs/agents/development.md#版本与发布)。只用 `make dist` 打包。

<!-- CODEGRAPH_START -->
## 代码探索

- 优先用 CodeGraph 理解代码结构、定位符号和追踪调用关系。`rg` 和直接阅读源码仅用于补充或核实。
- 缺少索引时可直接建索引。索引过期或结果不完整时可强制同步。
- 若 CodeGraph 的 MCP 工具和 CLI 均不可用，先询问用户是否安装并使用，获同意后再安装。
- MCP 用 `codegraph_explore` 或 `codegraph_node`。CLI 用 `codegraph explore "<问题或符号>"` 或 `codegraph node <符号或文件>`。
<!-- CODEGRAPH_END -->

## 实现边界

- `main.go` 嵌入 `web/dist/`。保留此路径。前后端联调和构建从根目录运行 Makefile 目标。
- Web 与 MCP 通过 `internal/panel.Service` 执行业务规则。禁止 MCP DTO 直接访问数据模型。
- MCP 令牌独立于管理员 JWT。按权限选择可发现的工具，不能只在回调中拒绝写操作。
- 后端契约变更优先适配 `web/src/api/adapters.ts`。MUI Tooltip 统一用 `placement="bottom"`。
- 日志统一调用 `internal/logging`。不要记录令牌明文。默认不暂存或提交 `web/.env`。

## 验证与交付

- 改动任一端的代码后，交付前依次运行 `make fmt`、`make check`、`make test`、`git diff --check`。修复失败项后重新执行整组检查。
- 仅修改文档时运行 `git diff --check`。涉及命令、CI 或代码示例时，另核对相应步骤。
- 仅在用户要求或变更涉及渲染行为时执行完整浏览器回归。沙箱阻止本地端口绑定时，申请权限，不为此改代码。
- 仅在用户明确要求时暂存、提交、推送或创建 PR。推送发布标签会公开版本，执行前确认授权。不得移动或重建已公开的标签。

## 文档

- 同步维护 [中文 README](README.zh-CN.md)、[英文 README](README.md) 和受影响的双语指南。用户命令变更时同步核对 Makefile 帮助与本文件。
- 用户可见变化按 Keep a Changelog 格式写入 [CHANGELOG.md](CHANGELOG.md) 的 `[Unreleased]`，中文分类仅用「新增」「修复」「移除」。纯内部重构、测试、构建和文档维护不记入。
