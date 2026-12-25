# Deployment

## With Docker

```bash
node tools/env.mjs             # .env with fresh secrets; read through it
docker compose up -d --build   # http://localhost:8080
```

This starts PostgreSQL, Redis, the migrations, the server, Nginx with the web app, and daily backups. Database and Redis are in a network without a way out and have no open ports.

## On the internet, with HTTPS

Point the domain at the machine, open ports 80 and 443, and set in `.env`:

```
DOMAIN=play.example.com
WEB_ORIGINS=https://play.example.com
TRUST_PROXY=2
HTTP_PORT=127.0.0.1:8080
API_DOCS=false
```

`docker compose --profile https up -d --build`. Caddy gets the certificate and renews it. `TRUST_PROXY` is the number of proxies in front of the server; when it is wrong, the limits per address count the wrong address.

Over plain HTTP on a home network browsers refuse the sign-in cookie: use `COOKIE_SECURE=false` there, and only there.

## Settings

All of them, with explanations, are in [`.env.example`](../.env.example). The server refuses to start and says why when one is missing or wrong.

## Updating

```bash
docker compose exec backup sh /backup.sh once
docker compose up -d --build
```

Running games are kept. Browsers show "new version" and reload when the player agrees.

## Backups

One copy a day in `./backups`, kept for 14 days (`BACKUP_KEEP_DAYS`), each checked for being readable. **Copy that folder to another machine**: on the same disk it does not help when the disk breaks.

```bash
sh infra/restore.sh journey-20261225-030000.dump
```

It first copies the present state, then puts the old one back in one transaction and starts the server again.

## Monitoring

`docker compose --profile monitoring up -d`: Grafana at http://localhost:3000 (user `admin`, password in `.env`), Prometheus at http://localhost:9090, both only reachable from the machine itself. The dashboard shows people connected, actions, time per step, errors, memory. Alerts (`infra/alerts.yml`) appear in Prometheus; to get them by mail or chat, add an Alertmanager. Logs are JSON lines: `docker compose logs -f server`.

## More servers

`docker compose up -d --scale server=2`. To see that a game survives losing one:

```bash
cd apps/web && E2E_URL=http://localhost:8080/ E2E_STOP=life-journey-server-1 npx playwright test --project desktop -g "one of two"
```

## Web app without a server

`npm run build` gives static files in `apps/web/dist` that run from any static host. Playing alone and on one screen works; online says that it cannot reach the server. With the server on another address: build with `VITE_API_URL=https://api.example.com`, and set `WEB_ORIGINS` to the web app's address and `COOKIE_SAMESITE=none`.

This is how https://p-kittisak.github.io/Life-Journey/ works: `.github/workflows/pages.yml` tests, builds and publishes it at every push to `main`.

## CI

`.github/workflows/ci.yml` checks types, runs all tests with real PostgreSQL and Redis, runs the browser tests, and starts the Docker setup.
