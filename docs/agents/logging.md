# 日志与 MCP 审计

## 输出与生命周期

- 服务启动时在任何协程写日志前调用一次 `logging.Init(dataDir)`。退出前调用 `logging.Sync()`。测试未初始化时默认输出到 stderr。
- 直接调用 `internal/logging` 的包级函数。禁止在各包另建 zap 实例、在结构体持有 logger，或把 logger 作为函数参数传递。
- 应用日志用单行英文纯文本。写入 stderr，配置数据目录且日志目录可用时同步写入轮转文件。首次密码提示和命令行重置通知只写 stdout。
- 按 `2006-01-02 15:04:05` 输出本地时间。级别大写，左对齐并补齐至 6 字符。关闭调用位置和堆栈输出。
- 优先使用 `Debugf`、`Infof`、`Warnf`、`Errorf`，将上下文写进消息。简单消息可用 `Debug`、`Info`、`Warn`、`Error`。不传结构化字段，不用 `Infow` 或 `With`。

```go
logging.Infof("starting server on %s", addr)
logging.Warnf("admin login failed from %s", ip)
logging.Errorf("save panel failed: %v", err)
```

## 访问、操作与审计

| 场景 | 记录要求 |
|---|---|
| API 访问 | 仅在 `/api/v1` 路由组使用 `internal/app/middleware.go` 的 `requestLogger()`。按 `<IP> <METHOD> <PATH> <STATUS> <LATENCY>` 记录。状态码小于 400 用 INFO，4xx 用 WARN，5xx 用 ERROR。处理函数不重复记录。 |
| 状态变更 | 登录、退出、密码变更或重置、首次生成密码、面板更新、上传和删除文件等操作各记一条 INFO。请求相关操作应包含 `c.ClientIP()`。 |
| 操作失败 | 密码错误和未授权访问记 WARN。服务端 500 记 ERROR，将脱敏后的错误信息写入消息。 |
| MCP 写工具 | 每次成功写入记一条以 `mcp tool call:` 开头的 INFO。访问日志仍由请求中间件记录。不要另写 JSONL。 |
