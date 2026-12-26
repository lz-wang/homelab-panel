# Deployment, password reset and backups

[中文](deployment.md) · [English](deployment-en.md) · [README](../../README.en.md)

## Deploy With systemd

Assume the binary and data directory live under `/root/app/`:

```bash
mkdir -p /root/app
cp homelab-panel_0.5.0_linux_amd64.tar.gz /root/app/
tar -xzf /root/app/homelab-panel_0.5.0_linux_amd64.tar.gz -C /root/app
chmod +x /root/app/homelab-panel
```

Create `/etc/systemd/system/homelab-panel.service`:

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

Enable and start it:

```bash
systemctl daemon-reload
systemctl enable --now homelab-panel
```

Common commands:

```bash
systemctl status homelab-panel
systemctl restart homelab-panel
journalctl -u homelab-panel -f
```

For public access, let the app listen on `9090` and put it behind an HTTPS reverse proxy such as Nginx or Caddy.

## Reset the Admin Password

If you forget the password, run this on the server:

```bash
./homelab-panel reset-password --dir ./data
```

For non-interactive environments, pass the new password directly:

```bash
./homelab-panel reset-password --dir ./data --password 'new-password'
```

> [!IMPORTANT]
> `--dir` must point to the active data directory, otherwise you will update the wrong data file.

## Backup and Restore

`homelab-panel` state is mainly defined by the data directory. Back up at least:

- `homelab-panel.json`
- `uploads/`

### Backup

```bash
systemctl stop homelab-panel
tar -czf homelab-panel-backup-$(date +%F).tar.gz -C /root/app data
systemctl start homelab-panel
```

### Restore

```bash
systemctl stop homelab-panel
mkdir -p /root/app
tar -xzf homelab-panel-backup-2026-07-10.tar.gz -C /root/app
systemctl start homelab-panel
```

### Move to Another Machine

Copy the binary and the full data directory:

```bash
scp homelab-panel root@new-host:/root/app/
scp -r data root@new-host:/root/app/
```

Start it with the same data directory:

```bash
/root/app/homelab-panel serve --port 9090 --dir /root/app/data
```
