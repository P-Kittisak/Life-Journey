# Plan and progress

Design: `GAME_DESIGN.md`. The user approved doing every step without stopping. Tick a step only after its check has passed.
Do not commit, push or publish without being asked. Use Node 24: `export PATH="$(cygpath -u "$LOCALAPPDATA")/nvm/v24.2.0:$PATH"`.

## Decisions

- Monorepo, npm workspaces: `packages/engine` (all rules, pure, no clock, seeded dice), `packages/content` (worlds, jobs, events... as data, Thai and English side by side), `apps/web`, `apps/server`.
- One engine for everything. Offline play runs it in the browser, online play runs it on the server; both produce `{state, log}` and the board animates from the log.
- Text is written as pairs in the data, then compiled to translation keys, so nothing can miss a language.
- Web: React, Vite, Zustand, i18next, React Three Fiber (the only renderer), Tailwind. Models and music made in code.
- Server: NestJS 11, Prisma 6, PostgreSQL, Socket.IO, Redis (in-memory stand-in when `REDIS_URL` is empty). TypeScript 5.9.
- The hidden dice seed and other players' cards never leave the server.

## Steps

- [x] 1. Workspace, engine core: state, seeded random, turn order, movement, money ledger
- [x] 2. Content: 5 worlds with maps, jobs, courses, homes, businesses, assets, items, relics, pets, people, events, quests, cards, achievements
- [x] 3. Engine systems: life stats, career, study, property, business, market, social, pets, travel, space resources, quests, cards, PvP, co-op, simultaneous mode, score
- [x] 4. AI: 6 personalities, 3 levels; balance report from many games
- [x] 5. Engine tests green
- [x] 6. Web shell: design system, languages, menu, character creator, world choice, setup, settings, saves
- [x] 7. 3D board: 5 worlds, landmarks, characters, dice, movement, camera, quality levels
- [x] 8. Game screen: desktop and phone layouts, all sheets, events, results
- [x] 9. Music and sound
- [x] 10. Server: accounts, database, REST, Swagger, rooms, matchmaking, reconnection
- [x] 11. Online screens in the web app
- [x] 12. PWA, performance, accessibility, gamepad
- [x] 13. Browser tests: full match, desktop, tablet, phone upright and sideways, two players online
- [x] 14. Docker, CI, monitoring, backups, docs, screenshots, `start.cmd`
- [x] 15. Final full check from a clean build

## Notes for whoever continues

- 2026-12-25 00:15: web foundation written (config, css, i18n, settings, saves, game store, local session). Next: UI strings in packages/localization, then ui kit, board, panels, screens.
- 2026-12-25: all steps done. Last full run on this PC: typecheck, 96 unit and server tests (server tests also against real Redis and PostgreSQL 17), 35 browser tests in one run, Docker with two servers (a game survives losing one), HTTPS by Caddy with a local certificate, backup and restore, Prometheus and Grafana.
- Not checked: a real phone or tablet, Safari and Firefox, a real game controller, a public server with a real domain, GitHub Actions (nothing has been pushed). No load test.
- Balance at 20 rounds, 96 games of six computers: wins 10 to 28 % per personality (even would be 17 %), builder and balanced ahead. At 10 rounds explorer and balanced lead with about 30 %.
- `npm audit` reports problems only in development tools.
- 2026-12-26: graphics level Ultra and detailed models for high and ultra. Building a board takes about 0.2 to 0.8 s at detail 2 on this PC (0.02 to 0.3 s before). Not checked: high and ultra on a real phone or an integrated graphics chip.
