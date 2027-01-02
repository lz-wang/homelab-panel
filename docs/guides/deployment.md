# 部署、密码重置与备份恢复

[中文](deployment.md) · [English](deployment-en.md) · [README](../../README.zh-CN.md)

## 部署为 systemd 服务

假设程序和数据目录放在 `/root/app/`：

```bash
mkdir -p /root/app
cp homelab-panel_0.5.0_linux_amd64.tar.gz /root/app/
tar -xzf /root/app/homelab-panel_0.5.0_linux_amd64.tar.gz -C /root/app
chmod +x /root/app/homelab-panel
```

创建 `/etc/systemd/system/homelab-panel.service`：

```ini
[Unit]
Description=Homelab Panel
After=network.target

[Service]
ExecStart=/root/app/homelab-panel serve --port 9090 --dir /root/app/data
Restart=always
RestartSec=5
WorkingDirectory=/root/app

[Install]
WantedBy=multi-user.target
```

启用并启动：

```bash
systemctl daemon-reload
systemctl enable --now homelab-panel
```

常用命令：

```bash
systemctl status homelab-panel
systemctl restart homelab-panel
journalctl -u homelab-panel -f
```

如需对公网开放，建议让程序监听 `9090`，再用 Nginx/Caddy 做 HTTPS 反向代理。

## 重置管理员密码

忘记密码时，在服务器上执行：

```bash
./homelab-panel reset-password --dir ./data
```

非交互环境可以直接传入新密码：

```bash
./homelab-panel reset-password --dir ./data --password 'new-password'
```

> [!IMPORTANT]
> `--dir` 必须指向正在使用的数据目录，否则会改到错误的数据文件。

## 备份与恢复

`homelab-panel` 的状态主要由数据目录决定。建议至少备份：

- `homelab-panel.json`
- `uploads/`

### 备份

```bash
systemctl stop homelab-panel
tar -czf homelab-panel-backup-$(date +%F).tar.gz -C /root/app data
systemctl start homelab-panel
```

### 恢复

```bash
systemctl stop homelab-panel
mkdir -p /root/app
tar -xzf homelab-panel-backup-2026-07-10.tar.gz -C /root/app
systemctl start homelab-panel
```

### 迁移到新机器

复制二进制和完整数据目录即可：

```bash
scp homelab-panel root@new-host:/root/app/
scp -r data root@new-host:/root/app/
```

然后用相同数据目录启动：

```bash
/root/app/homelab-panel serve --port 9090 --dir /root/app/data
```
