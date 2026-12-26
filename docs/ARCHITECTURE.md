# Architecture

```
 browser ── apps/web ─────────────┐ playing alone or on one screen: the engine runs here
   │  React, R3F, Zustand         │
   │  REST + Socket.IO            ▼
   ▼                        packages/engine ◄── packages/content (data)
 Nginx                      pure rules          packages/localization (texts)
   ▼                              ▲
 apps/server (1..n) ──────────────┘ playing online: the engine runs here
   ├─ PostgreSQL  the truth: accounts, rooms, games, history
   └─ Redis       quick-match queue, messages between servers (optional with one server)
```

## The engine

`packages/engine` is plain TypeScript without clock, network or randomness from outside. `apply(state, who, action)` returns a new state and a **log** of what happened. The board, the sounds and the news are played from that log, so a game looks the same whether the browser or the server worked out the rules. The dice come from a seed inside the state.

A refused action throws a reason (`why.*`), which is a translation key. The buttons ask the same rules beforehand, so a button is off exactly when the server would refuse.

## Content and texts

Content is data with a Thai and an English text next to each other. Loading it turns the texts into translation keys (`worlds.thailand.name`), so state, log and database hold only keys and every player reads them in their own language. A test fails when a key has no text in one language.

## Web app

- `game/store.ts` holds the current state and plays the log step by step. `game/` drives local games, `net/` online ones; screens do not know the difference.
- `board/` is the only 3D part. Trees, houses and tiles are instanced or merged. Quality follows the measured frame rate unless it is fixed in the settings.
  - Levels (`quality.ts`): low and medium draw the plain models. High (detail 2) has leaves, window frames, street furniture (`details.ts`) and surfaces with patterns and relief (`surface.ts`). Ultra adds 1.5x supersampling, shaded corners and glow (`finish.ts`). Automatic starts at high on computers and at medium on touch devices, and never picks ultra.
  - `Kit` tags every part with a surface number (`SURF`); `KNOWN` in `surface.ts` turns the colours used by `landmarks.ts` into surfaces, so a new landmark gets its material from its colour.
- `screens/Play.tsx` has separate layouts for wide screens, phones upright and phones sideways, not one layout that is squeezed.
- The service worker keeps the app for offline use. It never answers for `/api` or `/socket.io`.

## Server

One rule matters most: **one change at a time per game**. A step locks the row of the game, runs the engine, writes state, history and the readable tables in one transaction, and only then tells the players. See [MULTIPLAYER](MULTIPLAYER.md).

## Decisions

| Choice | Instead of | Why |
|---|---|---|
| One engine for both sides | rules written twice | no two versions of a rule |
| State as JSON plus tables beside it | tables only | a step reads and writes one row to play; tables serve questions and constraints |
| Row lock in PostgreSQL | lock in Redis | the lock and the data cannot disagree |
| Everything made in code | downloaded models and music | small, nothing to license, one style |
| Hash addresses (`/#/play`) | real paths | runs from any folder and any static host |
