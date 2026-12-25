# API

Base: `/api/v1`. The full description, made from the same definitions that check the requests, is at `/api/docs` (turn it off with `API_DOCS=false`).

- **Signing in** gives an access token for 15 minutes (`Authorization: Bearer ...`) and a refresh token in an `HttpOnly` cookie for 60 days. A refresh token works once; one that is used again ends all sessions of its chain.
- Requests that change something need the header `X-Life-Journey: 1`. Other sites cannot send it, so they cannot act in a player's name.
- **Errors** are `{"error": "key", "params"?: {}}` with a fitting status; the key is a translation key.
- **Limits** per address: `RATE_LIMIT` a minute, fewer for signing in (`AUTH_RATE_LIMIT`). Bodies up to 64 kB.

| | | |
|---|---|---|
| POST | `/auth/register` `/auth/guest` `/auth/login` `/auth/refresh` `/auth/logout` | registering as a guest keeps the record |
| GET | `/players`, `/players/{id}` | ranks, public profile |
| GET, PATCH | `/players/me` | own account |
| GET | `/worlds`, `/worlds/{id}`, `/worlds/{id}/locations` | |
| GET, POST | `/games` | open rooms, new room |
| GET | `/games/{id}` | the game as I may see it |
| POST | `/games/{id}/join` `/ready` `/start` `/leave` | |
| POST | `/games/{id}/actions` | `{id, action}`; `id` is a UUID made by the caller, and sending it twice acts once |
| POST, GET | `/games/{id}/save`, `/games/{id}/saves`, `/games/{id}/load` | the last five snapshots |
| GET | `/careers`, `/careers/me`; POST `/careers/apply` | |
| GET | `/economy/wallet`, `/economy/transactions`; POST `/economy/transactions` | |
| GET | `/quests`, `/quests/me`; POST `/quests/{id}/claim` | |
| GET | `/inventory`; POST `/inventory/purchase`, `/inventory/use` | |
| GET | `/health` | 200 when database and Redis answer, else 503 |

`/metrics` (without the base) is for Prometheus. Nginx does not pass it on.

```bash
curl -s -X POST localhost:8080/api/v1/auth/guest -H 'content-type: application/json' -H 'x-life-journey: 1' -d '{"name":"Mali","lang":"th"}'
```

The live side is described in [MULTIPLAYER](MULTIPLAYER.md).
