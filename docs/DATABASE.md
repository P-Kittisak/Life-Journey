# Database

PostgreSQL 17, 49 tables, described in [`schema.prisma`](../apps/server/prisma/schema.prisma). Migrations are in `apps/server/prisma/migrations` and run with `npm run migrate -w @lj/server` (Docker does it by itself before the server starts).

| Group | Tables | |
|---|---|---|
| People | `users`, `user_profiles`, `user_settings`, `refresh_tokens` | guests are users without e-mail |
| Games | `games`, `game_rooms`, `game_players`, `game_turns`, `game_actions`, `game_events`, `game_saves` | `games.state` is what the game continues from |
| Characters | `characters`, `character_roles`, `character_stats`, `character_skills`, `character_inventory` | |
| Worlds | `worlds`, `world_locations`, `world_economies`, `world_unlocks`, `world_events` | filled from `packages/content` |
| Money | `currencies`, `player_wallets`, `transactions`, `loans`, `investment_assets`, `investment_transactions` | |
| Work and study | `jobs`, `career_levels`, `player_careers`, `education_programs`, `player_education` | |
| Homes and businesses | `properties`, `player_properties`, `furniture`, `player_furniture`, `businesses`, `business_employees`, `business_transactions` | |
| People in a life | `friendships`, `relationships`, `pets` | |
| Goals | `quests`, `player_quests`, `achievements`, `player_achievements` | |
| Texts | `translations`, `localized_content`, `content_versions` | |

(Names as in the schema's `@@map`.)

## How it is used

- **Truth and copies.** `games.state` (JSON) is the truth of a running game. The tables about wallets, careers, homes and so on are written from it in the same transaction, so they can be read and checked but never drift apart.
- **Money.** Every change of money is a row in `transactions` with the balance after it; rows are only added.
- **Content** is written at server start when its version changed. Ids are derived from the names, so they are the same in every database.
- **Rules the database itself enforces:** foreign keys, one seat per person and game, one row per action id, and checks: stats from 0 to 100, no negative savings, 2 to 6 seats, a running game has a state, an account that is not a guest has e-mail and password.
- **Secrets:** passwords are stored as scrypt hashes, refresh tokens as SHA-256.

## Changing it

Edit `schema.prisma`, then with a database in `DATABASE_URL`: `npx prisma migrate dev --name what-changed` in `apps/server`. Checks are not known to Prisma: add them to the SQL by hand. Migrations run while the old server may still be up, so add first and remove in a later release.
