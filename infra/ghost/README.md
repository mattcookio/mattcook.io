# Ghost for Matt Cook

Ghost runs on `mattcook-ghost.exe.xyz`, separately from the public GitHub Pages homepage. The VM's HTTPS proxy is private: sign into exe.dev before opening [Ghost Admin](https://mattcook-ghost.exe.xyz/ghost/).

## Current state

- Ghost 6 and MySQL 8.0 run in Docker Compose with restart policies and persistent named volumes.
- Owner: `matt@studiosapiens.io`. Generated password: `/Users/mattcook/.config/mattcook-ghost/owner.json` on the development Mac. Change it in Ghost after the first login.
- Resend SMTP uses port 465 with TLS and sender `Matt Cook <matt@studiosapiens.io>`. SMTP authentication was verified. Device verification is enabled. No bulk newsletters are configured.
- The two labeled sample posts were imported into this private Ghost instance; its default welcome post is a draft.
- `feat/notes` reads Ghost at build time. Nothing from this branch has been deployed to the public site.
- Automatic Ghost-to-GitHub rebuild webhooks are intentionally not enabled yet. Launch still requires deciding how GitHub Actions will access the private API and configuring an authenticated rebuild trigger.

## Local development

Open a tunnel (keep it running):

```sh
ssh -N -L 8236:127.0.0.1:8000 mattcook-ghost.exe.xyz
```

Create a gitignored `.env` based on `.env.example`. Use `GHOST_URL=http://127.0.0.1:8236` and the Content API key from the protected local file `/Users/mattcook/.config/mattcook-ghost/content-api.env`. Then run `npm run dev`. Published posts are visible at `/notes/`; Ghost drafts are excluded by its Content API. Builds prerender the published posts.

Unset both Ghost values to preview the Markdown sample files instead. Secrets stay server-side and are not included in client bundles.

## Credentials

Never put real keys in this directory or Git.

On the VM, `/opt/mattcook-ghost/` contains these permission-restricted files:

- `.env`: database passwords.
- `resend.env`: Resend sending key and verified sender.
- `owner.json`: initial owner credentials.
- `content-api.env`: read-only Content API credentials.
- `admin-api.key`: the integration's privileged Admin API key.

The local Mac has protected copies of the owner credentials, Content API credentials, and Resend settings under `/Users/mattcook/.config/mattcook-ghost/`.

## Operations

Connect with `ssh mattcook-ghost.exe.xyz`. Use this wrapper so Resend settings remain applied:

```sh
sudo /opt/mattcook-ghost/ghost-compose ps
sudo /opt/mattcook-ghost/ghost-compose logs --tail=100 ghost
sudo /opt/mattcook-ghost/ghost-compose pull
sudo /opt/mattcook-ghost/ghost-compose up -d
```

Do not run `down -v`: that deletes the database and uploaded content. Back up before upgrades.

## Backups

`mattcook-ghost-backup.timer` runs daily around 03:10 UTC (up to 10 minutes randomized delay). `backup.sh` saves a consistent MySQL dump, a tar archive of Ghost's content directory, and the database credentials to `/opt/mattcook-ghost/backups/<UTC timestamp>/`. Directories older than 14 days are removed. Files are private to root.

These backups are **on the same VM**, not an independent offsite backup. They do not include Resend or owner credential files. Add independent storage before relying on this for important writing.

```sh
sudo systemctl start mattcook-ghost-backup.service
sudo systemctl status mattcook-ghost-backup.timer
```

To restore into a clean stack, retain the original database passwords, start MySQL, import `database.sql.gz`, extract `content.tar.gz` into the Ghost content volume, then start Ghost. Perform restores while Ghost is stopped and verify the result before replacing a working installation.
