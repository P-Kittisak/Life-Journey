# LIFE JOURNEY: Beyond the World

**Your Life, Your Choices, Your Universe.** เกมกระดาน 3 มิติจำลองทั้งชีวิต เล่นในเบราว์เซอร์ ทั้งคอมและมือถือ ภาษาไทยและอังกฤษ

A 3D board game about one whole life, from the first job to sixty, across five worlds. Alone against computers, together on one screen, or online with up to six people.

**▶ เล่นได้เลย / Play now: https://p-kittisak.github.io/Life-Journey/** (คนเดียวหรือหลายคนบนจอเดียว, solo or on one shared screen)

![Thailand](docs/screenshots/board-thailand.png)

| | | |
|---|---|---|
| ![Japan](docs/screenshots/board-japan.png) | ![Global Cities](docs/screenshots/board-global.png) | ![Mystery Lands](docs/screenshots/board-mystery.png) |
| ![Outer Space](docs/screenshots/board-space.png) | ![An event](docs/screenshots/event.png) | ![The results](docs/screenshots/results.png) |

<p><img src="docs/screenshots/phone-menu.png" width="200" alt="Phone: menu"> <img src="docs/screenshots/phone-board.png" width="200" alt="Phone: board"> <img src="docs/screenshots/phone-event.png" width="200" alt="Phone: event"> <img src="docs/screenshots/phone-people.png" width="200" alt="Phone: people"></p>

## เริ่มเล่น (Windows)

ดับเบิลคลิก **`start.cmd`** เกมจะเปิดในเบราว์เซอร์เอง ต้องมี Node.js 22.18 ขึ้นไป (ถ้าติดตั้งไว้หลายรุ่นด้วย nvm เกมจะเลือกรุ่นที่ใช้ได้ให้เอง) ไม่ต้องใช้ Docker
ถ้าอยากให้มือถือใน Wi-Fi เดียวกันเข้ามาเล่นด้วย เปิด Command Prompt ในโฟลเดอร์นี้แล้วพิมพ์ `.\start.cmd lan`

## Start playing

`start.cmd` on Windows, or `node tools/start.mjs` anywhere: installs, builds, starts the web app, the game server and a database of its own, and opens the browser. `lan` lets phones on the same Wi-Fi join. Needs Node.js 22.18 or newer.

With Docker: `node tools/env.mjs`, then `docker compose up -d --build`, then http://localhost:8080. See [DEPLOYMENT](docs/DEPLOYMENT.md).

## What is in it

- A one-minute trailer on the first visit, and from the menu whenever you like
- 5 worlds: Thailand, Japan, Global Cities, Mystery Lands, Outer Space, each with its own prices, jobs, people, events and dangers
- Careers, study, homes, businesses, investments, friends and love, pets, travel, quests, fate cards, achievements, and a score with 11 parts so that no single path always wins
- Turns one by one or everybody at once, versus or co-op, 10 to 50 rounds, computers at three levels
- Online: private rooms with a code, quick match, reconnecting, and a computer that takes over while somebody is away
- Mouse, keyboard, touch and game controller; installable and playable offline; all models, music and sounds are made in code

## Working on it

```
npm ci
npm run dev:server     game server and database at :3400
npm run dev            web app at :5411
npm run typecheck
npm test               rules, texts, server (starts a real PostgreSQL by itself)
npm run build && npm run e2e     browser tests; E2E_CHANNEL=msedge uses the real graphics card
npm run balance        plays many games with computers and shows who wins, and why
```

| Folder | |
|---|---|
| `packages/engine` | every rule of the game, used by the browser and the server alike |
| `packages/content` | worlds, jobs, events, people... as data |
| `packages/localization` | all texts, Thai and English side by side |
| `apps/web` | the game: React, React Three Fiber, Tailwind |
| `apps/server` | NestJS, Prisma, PostgreSQL, Socket.IO, Redis |
| `infra` | Nginx, HTTPS, monitoring, backups |

Docs: [game design](docs/GAME_DESIGN.md) · [architecture](docs/ARCHITECTURE.md) · [database](docs/DATABASE.md) · [API](docs/API.md) · [multiplayer](docs/MULTIPLAYER.md) · [deployment](docs/DEPLOYMENT.md) · [progress](docs/PLAN.md)
