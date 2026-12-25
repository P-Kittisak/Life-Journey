# Multiplayer

Socket.IO at `/socket.io`, signed in with the access token in `auth.token`. Every message is checked like a request and answered with `{ok: true, data}` or `{ok: false, error}`.

| Browser → server | |
|---|---|
| `session:hello` | after every connection: the room or game I am in |
| `room:create` `room:join` `room:leave` | join needs the six-character code |
| `room:ready` `room:character` `room:settings` `room:kick` `room:start` | the last three only by the host; new rules reset everybody's ready |
| `match:find` `match:cancel` | quick match |
| `game:action_submitted` | `{id, gameId, action}` |
| `game:resync` | send me the present state |

| Server → browser | |
|---|---|
| `room:updated`, `match:waiting` | |
| `game:started` `game:state_updated` `game:resynced` | my view of the state, its number, and the log to play |
| `game:turn_started` `game:event_triggered` `game:finished` | |
| `game:player_disconnected` `game:player_reconnected` | |

## One step

1. The browser sends an action with an id it made up.
2. The server locks the game's row, looks whether that id was done already, and runs the engine.
3. State, action, turn, events and the readable tables are written in the same transaction.
4. After the commit each player gets **their own view**: other players' cards and plans and the seed of the dice are taken out.

So two servers cannot change one game at the same time, an action sent twice counts once, and nobody hears of a step that was not stored. The browser compares step numbers and asks for a resync when one is missing.

## Time and absence

- A turn has a time limit; the clock is stored, not held in memory, so any server can end the turn. When time is up, the computer finishes it.
- Somebody whose line is gone for `AWAY_AFTER_MS` (10 s) is played by a computer until they return. A quick reload is not mentioned at all.
- When nobody is left the game stands still and goes on when somebody returns, also after a restart of the server.
- Leaving for good hands the life to a computer; the host's role moves on.

## Quick match

The queue lives in Redis. Four people start at once; after `MATCH_WAIT_MS` (20 s) whoever is waiting starts, and computers fill the seats.

## Several servers

`docker compose up -d --scale server=2`. Redis carries the messages between them, Nginx sends one player always to the same server while it lives. When a server stops, it closes its connections at once, the browsers go to another one and the game goes on. **Without `REDIS_URL` run only one server per database.**

## What cheating meets

The browser only sends wishes; dice, prices and results are the server's. Each action is checked for shape, for known names, for whose turn it is and for the rules. Sockets accept 40 messages at once and then 10 a second.
