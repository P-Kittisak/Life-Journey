-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "game_status" AS ENUM ('lobby', 'playing', 'over', 'left');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(254),
    "password_hash" TEXT,
    "guest" BOOLEAN NOT NULL DEFAULT false,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" VARCHAR(24) NOT NULL,
    "games" INTEGER NOT NULL DEFAULT 0,
    "wins" INTEGER NOT NULL DEFAULT 0,
    "best" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_settings" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "lang" VARCHAR(2) NOT NULL DEFAULT 'th',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "user_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "family" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "used_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "games" (
    "id" UUID NOT NULL,
    "status" "game_status" NOT NULL DEFAULT 'lobby',
    "config" JSONB NOT NULL,
    "content_version" TEXT NOT NULL,
    "state" JSONB,
    "version" INTEGER NOT NULL DEFAULT 0,
    "round" INTEGER NOT NULL DEFAULT 0,
    "deadline" TIMESTAMPTZ(3),
    "started_at" TIMESTAMPTZ(3),
    "finished_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_rooms" (
    "id" UUID NOT NULL,
    "game_id" UUID NOT NULL,
    "host_id" UUID NOT NULL,
    "code" CHAR(6) NOT NULL,
    "open" BOOLEAN NOT NULL DEFAULT false,
    "matched" BOOLEAN NOT NULL DEFAULT false,
    "max" INTEGER NOT NULL DEFAULT 4,
    "bots" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "game_rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_players" (
    "id" UUID NOT NULL,
    "game_id" UUID NOT NULL,
    "user_id" UUID,
    "pid" TEXT NOT NULL,
    "seat" INTEGER NOT NULL,
    "name" VARCHAR(24) NOT NULL,
    "ready" BOOLEAN NOT NULL DEFAULT false,
    "away" BOOLEAN NOT NULL DEFAULT false,
    "left_at" TIMESTAMPTZ(3),
    "score" INTEGER,
    "rank" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "game_players_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_turns" (
    "id" UUID NOT NULL,
    "game_id" UUID NOT NULL,
    "player_id" UUID,
    "round" INTEGER NOT NULL,
    "version" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "game_turns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_actions" (
    "id" UUID NOT NULL,
    "game_id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "type" VARCHAR(24) NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "game_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_events" (
    "id" UUID NOT NULL,
    "game_id" UUID NOT NULL,
    "player_id" UUID,
    "round" INTEGER NOT NULL,
    "kind" VARCHAR(16) NOT NULL,
    "key" TEXT NOT NULL,
    "data" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "game_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_saves" (
    "id" UUID NOT NULL,
    "game_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "round" INTEGER NOT NULL,
    "state" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "game_saves_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "characters" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "background" VARCHAR(32) NOT NULL,
    "look" JSONB NOT NULL,
    "world_id" UUID,
    "node" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "characters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "character_roles" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "name_key" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "character_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "character_stats" (
    "id" UUID NOT NULL,
    "character_id" UUID NOT NULL,
    "health" DOUBLE PRECISION NOT NULL,
    "happiness" DOUBLE PRECISION NOT NULL,
    "energy" DOUBLE PRECISION NOT NULL,
    "stress" DOUBLE PRECISION NOT NULL,
    "hygiene" DOUBLE PRECISION NOT NULL,
    "intelligence" DOUBLE PRECISION NOT NULL,
    "social" DOUBLE PRECISION NOT NULL,
    "xp" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "character_stats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "character_skills" (
    "id" UUID NOT NULL,
    "character_id" UUID NOT NULL,
    "skill" VARCHAR(16) NOT NULL,
    "level" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "character_skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "character_inventory" (
    "id" UUID NOT NULL,
    "character_id" UUID NOT NULL,
    "kind" VARCHAR(8) NOT NULL,
    "item" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "character_inventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "worlds" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "name_key" TEXT NOT NULL,
    "desc_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "worlds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "world_locations" (
    "id" UUID NOT NULL,
    "world_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "name_key" TEXT NOT NULL,
    "desc_key" TEXT NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "z" DOUBLE PRECISION NOT NULL,
    "facilities" TEXT[],
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "world_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "world_economies" (
    "id" UUID NOT NULL,
    "world_id" UUID NOT NULL,
    "currency_id" UUID NOT NULL,
    "cost" DOUBLE PRECISION NOT NULL,
    "wage" DOUBLE PRECISION NOT NULL,
    "tax" DOUBLE PRECISION NOT NULL,
    "volatility" DOUBLE PRECISION NOT NULL,
    "ticket" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "world_economies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "world_unlocks" (
    "id" UUID NOT NULL,
    "world_id" UUID NOT NULL,
    "rule" JSONB NOT NULL,
    "text_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "world_unlocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "world_events" (
    "id" UUID NOT NULL,
    "world_id" UUID,
    "key" TEXT NOT NULL,
    "title_key" TEXT NOT NULL,
    "rounds" INTEGER NOT NULL,
    "good" BOOLEAN NOT NULL,
    "data" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "world_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "currencies" (
    "id" UUID NOT NULL,
    "code" VARCHAR(8) NOT NULL,
    "symbol" TEXT NOT NULL,
    "rate" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "currencies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_wallets" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "currency_id" UUID NOT NULL,
    "balance" BIGINT NOT NULL,
    "savings" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "player_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" UUID NOT NULL,
    "game_id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "currency_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "type" VARCHAR(24) NOT NULL,
    "amount" BIGINT NOT NULL,
    "local" DOUBLE PRECISION NOT NULL,
    "balance" BIGINT NOT NULL,
    "text_key" TEXT NOT NULL,
    "round" INTEGER NOT NULL,
    "event" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loans" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "balance" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "loans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "investment_assets" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "name_key" TEXT NOT NULL,
    "kind" VARCHAR(12) NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "drift" DOUBLE PRECISION NOT NULL,
    "volatility" DOUBLE PRECISION NOT NULL,
    "dividend" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "investment_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "investment_transactions" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "round" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "investment_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jobs" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "location_id" UUID NOT NULL,
    "ladder" VARCHAR(24) NOT NULL,
    "employer_key" TEXT NOT NULL,
    "pay" DOUBLE PRECISION NOT NULL,
    "part_time" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "career_levels" (
    "id" UUID NOT NULL,
    "ladder" VARCHAR(24) NOT NULL,
    "category" VARCHAR(16) NOT NULL,
    "level" INTEGER NOT NULL,
    "title_key" TEXT NOT NULL,
    "pay" DOUBLE PRECISION NOT NULL,
    "education" INTEGER NOT NULL,
    "skill" DOUBLE PRECISION NOT NULL,
    "stress" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "career_levels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_careers" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "job_id" UUID NOT NULL,
    "level" INTEGER NOT NULL,
    "performance" DOUBLE PRECISION NOT NULL,
    "start_round" INTEGER NOT NULL,
    "current" BOOLEAN NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "player_careers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "education_programs" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "name_key" TEXT NOT NULL,
    "kind" VARCHAR(12) NOT NULL,
    "cost" INTEGER NOT NULL,
    "sessions" INTEGER NOT NULL,
    "grants" INTEGER,
    "needs" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "education_programs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_education" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "program_id" UUID NOT NULL,
    "left" INTEGER NOT NULL,
    "done" BOOLEAN NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "player_education_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "properties" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "location_id" UUID NOT NULL,
    "name_key" TEXT NOT NULL,
    "kind" VARCHAR(12) NOT NULL,
    "price" INTEGER NOT NULL,
    "rent" INTEGER NOT NULL,
    "quality" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_properties" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "uid" TEXT NOT NULL,
    "mode" VARCHAR(8) NOT NULL,
    "quality" INTEGER NOT NULL,
    "paid" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "player_properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "furniture" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "name_key" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "furniture_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_furniture" (
    "id" UUID NOT NULL,
    "home_id" UUID NOT NULL,
    "furniture_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "player_furniture_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "businesses" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "uid" TEXT NOT NULL,
    "kind" VARCHAR(24) NOT NULL,
    "location" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "reputation" DOUBLE PRECISION NOT NULL,
    "satisfaction" DOUBLE PRECISION NOT NULL,
    "total_profit" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "businesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_employees" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "post" INTEGER NOT NULL,
    "wage" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "business_employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_transactions" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "round" INTEGER NOT NULL,
    "profit" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "business_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "friendships" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "friend_id" UUID NOT NULL,
    "times" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "friendships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "relationships" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "npc" TEXT NOT NULL,
    "affection" DOUBLE PRECISION NOT NULL,
    "stage" VARCHAR(8) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "relationships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pets" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "kind" VARCHAR(24) NOT NULL,
    "bond" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quests" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "title_key" TEXT NOT NULL,
    "kind" VARCHAR(12) NOT NULL,
    "world" TEXT,
    "goal" JSONB NOT NULL,
    "reward" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "quests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_quests" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "quest_id" UUID NOT NULL,
    "status" VARCHAR(8) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "player_quests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "achievements" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "name_key" TEXT NOT NULL,
    "secret" BOOLEAN NOT NULL DEFAULT false,
    "goal" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_achievements" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "achievement_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "player_achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "translations" (
    "id" UUID NOT NULL,
    "lang" VARCHAR(2) NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "localized_content" (
    "id" UUID NOT NULL,
    "kind" VARCHAR(24) NOT NULL,
    "item" TEXT NOT NULL,
    "field" VARCHAR(16) NOT NULL,
    "key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "localized_content_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_versions" (
    "id" UUID NOT NULL,
    "version" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "content_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_user_id_key" ON "user_profiles"("user_id");

-- CreateIndex
CREATE INDEX "user_profiles_best_idx" ON "user_profiles"("best" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "user_settings_user_id_key" ON "user_settings"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");

-- CreateIndex
CREATE INDEX "refresh_tokens_family_idx" ON "refresh_tokens"("family");

-- CreateIndex
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens"("expires_at");

-- CreateIndex
CREATE INDEX "games_status_deadline_idx" ON "games"("status", "deadline");

-- CreateIndex
CREATE UNIQUE INDEX "game_rooms_game_id_key" ON "game_rooms"("game_id");

-- CreateIndex
CREATE UNIQUE INDEX "game_rooms_code_key" ON "game_rooms"("code");

-- CreateIndex
CREATE INDEX "game_rooms_host_id_idx" ON "game_rooms"("host_id");

-- CreateIndex
CREATE INDEX "game_rooms_open_idx" ON "game_rooms"("open");

-- CreateIndex
CREATE INDEX "game_players_user_id_idx" ON "game_players"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "game_players_game_id_pid_key" ON "game_players"("game_id", "pid");

-- CreateIndex
CREATE UNIQUE INDEX "game_players_game_id_user_id_key" ON "game_players"("game_id", "user_id");

-- CreateIndex
CREATE INDEX "game_turns_game_id_round_idx" ON "game_turns"("game_id", "round");

-- CreateIndex
CREATE INDEX "game_turns_player_id_idx" ON "game_turns"("player_id");

-- CreateIndex
CREATE INDEX "game_actions_game_id_version_idx" ON "game_actions"("game_id", "version");

-- CreateIndex
CREATE INDEX "game_actions_player_id_idx" ON "game_actions"("player_id");

-- CreateIndex
CREATE UNIQUE INDEX "game_actions_game_id_client_id_key" ON "game_actions"("game_id", "client_id");

-- CreateIndex
CREATE INDEX "game_events_game_id_round_idx" ON "game_events"("game_id", "round");

-- CreateIndex
CREATE INDEX "game_events_player_id_idx" ON "game_events"("player_id");

-- CreateIndex
CREATE INDEX "game_saves_game_id_idx" ON "game_saves"("game_id");

-- CreateIndex
CREATE INDEX "game_saves_user_id_idx" ON "game_saves"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "characters_player_id_key" ON "characters"("player_id");

-- CreateIndex
CREATE INDEX "characters_role_id_idx" ON "characters"("role_id");

-- CreateIndex
CREATE INDEX "characters_world_id_idx" ON "characters"("world_id");

-- CreateIndex
CREATE UNIQUE INDEX "character_roles_key_key" ON "character_roles"("key");

-- CreateIndex
CREATE UNIQUE INDEX "character_stats_character_id_key" ON "character_stats"("character_id");

-- CreateIndex
CREATE UNIQUE INDEX "character_skills_character_id_skill_key" ON "character_skills"("character_id", "skill");

-- CreateIndex
CREATE UNIQUE INDEX "character_inventory_character_id_kind_item_key" ON "character_inventory"("character_id", "kind", "item");

-- CreateIndex
CREATE UNIQUE INDEX "worlds_key_key" ON "worlds"("key");

-- CreateIndex
CREATE UNIQUE INDEX "world_locations_key_key" ON "world_locations"("key");

-- CreateIndex
CREATE INDEX "world_locations_world_id_idx" ON "world_locations"("world_id");

-- CreateIndex
CREATE UNIQUE INDEX "world_economies_world_id_key" ON "world_economies"("world_id");

-- CreateIndex
CREATE INDEX "world_economies_currency_id_idx" ON "world_economies"("currency_id");

-- CreateIndex
CREATE UNIQUE INDEX "world_unlocks_world_id_key" ON "world_unlocks"("world_id");

-- CreateIndex
CREATE UNIQUE INDEX "world_events_key_key" ON "world_events"("key");

-- CreateIndex
CREATE INDEX "world_events_world_id_idx" ON "world_events"("world_id");

-- CreateIndex
CREATE UNIQUE INDEX "currencies_code_key" ON "currencies"("code");

-- CreateIndex
CREATE UNIQUE INDEX "player_wallets_player_id_key" ON "player_wallets"("player_id");

-- CreateIndex
CREATE INDEX "player_wallets_currency_id_idx" ON "player_wallets"("currency_id");

-- CreateIndex
CREATE INDEX "transactions_player_id_created_at_idx" ON "transactions"("player_id", "created_at");

-- CreateIndex
CREATE INDEX "transactions_currency_id_idx" ON "transactions"("currency_id");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_game_id_key_key" ON "transactions"("game_id", "key");

-- CreateIndex
CREATE UNIQUE INDEX "loans_player_id_key" ON "loans"("player_id");

-- CreateIndex
CREATE UNIQUE INDEX "investment_assets_key_key" ON "investment_assets"("key");

-- CreateIndex
CREATE INDEX "investment_transactions_player_id_idx" ON "investment_transactions"("player_id");

-- CreateIndex
CREATE INDEX "investment_transactions_asset_id_idx" ON "investment_transactions"("asset_id");

-- CreateIndex
CREATE UNIQUE INDEX "jobs_key_key" ON "jobs"("key");

-- CreateIndex
CREATE INDEX "jobs_location_id_idx" ON "jobs"("location_id");

-- CreateIndex
CREATE INDEX "jobs_ladder_idx" ON "jobs"("ladder");

-- CreateIndex
CREATE UNIQUE INDEX "career_levels_ladder_level_key" ON "career_levels"("ladder", "level");

-- CreateIndex
CREATE INDEX "player_careers_player_id_idx" ON "player_careers"("player_id");

-- CreateIndex
CREATE INDEX "player_careers_job_id_idx" ON "player_careers"("job_id");

-- CreateIndex
CREATE UNIQUE INDEX "education_programs_key_key" ON "education_programs"("key");

-- CreateIndex
CREATE INDEX "player_education_program_id_idx" ON "player_education"("program_id");

-- CreateIndex
CREATE UNIQUE INDEX "player_education_player_id_program_id_key" ON "player_education"("player_id", "program_id");

-- CreateIndex
CREATE UNIQUE INDEX "properties_key_key" ON "properties"("key");

-- CreateIndex
CREATE INDEX "properties_location_id_idx" ON "properties"("location_id");

-- CreateIndex
CREATE INDEX "player_properties_property_id_idx" ON "player_properties"("property_id");

-- CreateIndex
CREATE UNIQUE INDEX "player_properties_player_id_uid_key" ON "player_properties"("player_id", "uid");

-- CreateIndex
CREATE UNIQUE INDEX "furniture_key_key" ON "furniture"("key");

-- CreateIndex
CREATE INDEX "player_furniture_home_id_idx" ON "player_furniture"("home_id");

-- CreateIndex
CREATE INDEX "player_furniture_furniture_id_idx" ON "player_furniture"("furniture_id");

-- CreateIndex
CREATE UNIQUE INDEX "businesses_player_id_uid_key" ON "businesses"("player_id", "uid");

-- CreateIndex
CREATE UNIQUE INDEX "business_employees_business_id_post_key" ON "business_employees"("business_id", "post");

-- CreateIndex
CREATE UNIQUE INDEX "business_transactions_business_id_round_key" ON "business_transactions"("business_id", "round");

-- CreateIndex
CREATE INDEX "friendships_friend_id_idx" ON "friendships"("friend_id");

-- CreateIndex
CREATE UNIQUE INDEX "friendships_player_id_friend_id_key" ON "friendships"("player_id", "friend_id");

-- CreateIndex
CREATE UNIQUE INDEX "relationships_player_id_npc_key" ON "relationships"("player_id", "npc");

-- CreateIndex
CREATE UNIQUE INDEX "pets_player_id_position_key" ON "pets"("player_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "quests_key_key" ON "quests"("key");

-- CreateIndex
CREATE INDEX "player_quests_quest_id_idx" ON "player_quests"("quest_id");

-- CreateIndex
CREATE UNIQUE INDEX "player_quests_player_id_quest_id_key" ON "player_quests"("player_id", "quest_id");

-- CreateIndex
CREATE UNIQUE INDEX "achievements_key_key" ON "achievements"("key");

-- CreateIndex
CREATE INDEX "player_achievements_achievement_id_idx" ON "player_achievements"("achievement_id");

-- CreateIndex
CREATE UNIQUE INDEX "player_achievements_player_id_achievement_id_key" ON "player_achievements"("player_id", "achievement_id");

-- CreateIndex
CREATE UNIQUE INDEX "translations_lang_key_key" ON "translations"("lang", "key");

-- CreateIndex
CREATE INDEX "localized_content_key_idx" ON "localized_content"("key");

-- CreateIndex
CREATE UNIQUE INDEX "localized_content_kind_item_field_key" ON "localized_content"("kind", "item", "field");

-- CreateIndex
CREATE UNIQUE INDEX "content_versions_version_key" ON "content_versions"("version");

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_rooms" ADD CONSTRAINT "game_rooms_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_rooms" ADD CONSTRAINT "game_rooms_host_id_fkey" FOREIGN KEY ("host_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_players" ADD CONSTRAINT "game_players_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_players" ADD CONSTRAINT "game_players_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_turns" ADD CONSTRAINT "game_turns_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_turns" ADD CONSTRAINT "game_turns_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_actions" ADD CONSTRAINT "game_actions_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_actions" ADD CONSTRAINT "game_actions_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_saves" ADD CONSTRAINT "game_saves_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_saves" ADD CONSTRAINT "game_saves_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "characters" ADD CONSTRAINT "characters_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "characters" ADD CONSTRAINT "characters_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "character_roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "characters" ADD CONSTRAINT "characters_world_id_fkey" FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "character_stats" ADD CONSTRAINT "character_stats_character_id_fkey" FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "character_skills" ADD CONSTRAINT "character_skills_character_id_fkey" FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "character_inventory" ADD CONSTRAINT "character_inventory_character_id_fkey" FOREIGN KEY ("character_id") REFERENCES "characters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "world_locations" ADD CONSTRAINT "world_locations_world_id_fkey" FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "world_economies" ADD CONSTRAINT "world_economies_world_id_fkey" FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "world_economies" ADD CONSTRAINT "world_economies_currency_id_fkey" FOREIGN KEY ("currency_id") REFERENCES "currencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "world_unlocks" ADD CONSTRAINT "world_unlocks_world_id_fkey" FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "world_events" ADD CONSTRAINT "world_events_world_id_fkey" FOREIGN KEY ("world_id") REFERENCES "worlds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_wallets" ADD CONSTRAINT "player_wallets_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_wallets" ADD CONSTRAINT "player_wallets_currency_id_fkey" FOREIGN KEY ("currency_id") REFERENCES "currencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_currency_id_fkey" FOREIGN KEY ("currency_id") REFERENCES "currencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loans" ADD CONSTRAINT "loans_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "investment_transactions" ADD CONSTRAINT "investment_transactions_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "investment_transactions" ADD CONSTRAINT "investment_transactions_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "investment_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "world_locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_careers" ADD CONSTRAINT "player_careers_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_careers" ADD CONSTRAINT "player_careers_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_education" ADD CONSTRAINT "player_education_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_education" ADD CONSTRAINT "player_education_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "education_programs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "world_locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_properties" ADD CONSTRAINT "player_properties_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_properties" ADD CONSTRAINT "player_properties_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_furniture" ADD CONSTRAINT "player_furniture_home_id_fkey" FOREIGN KEY ("home_id") REFERENCES "player_properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_furniture" ADD CONSTRAINT "player_furniture_furniture_id_fkey" FOREIGN KEY ("furniture_id") REFERENCES "furniture"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_employees" ADD CONSTRAINT "business_employees_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_transactions" ADD CONSTRAINT "business_transactions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_friend_id_fkey" FOREIGN KEY ("friend_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationships" ADD CONSTRAINT "relationships_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pets" ADD CONSTRAINT "pets_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_quests" ADD CONSTRAINT "player_quests_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_quests" ADD CONSTRAINT "player_quests_quest_id_fkey" FOREIGN KEY ("quest_id") REFERENCES "quests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_achievements" ADD CONSTRAINT "player_achievements_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_achievements" ADD CONSTRAINT "player_achievements_achievement_id_fkey" FOREIGN KEY ("achievement_id") REFERENCES "achievements"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Rules that the database itself keeps, whatever the program does.
ALTER TABLE "users" ADD CONSTRAINT "users_guest_or_email" CHECK ("guest" OR ("email" IS NOT NULL AND "password_hash" IS NOT NULL));
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_counts" CHECK ("games" >= 0 AND "wins" BETWEEN 0 AND "games" AND "best" >= 0);
ALTER TABLE "game_rooms" ADD CONSTRAINT "game_rooms_size" CHECK ("max" BETWEEN 2 AND 6 AND "bots" BETWEEN 0 AND 5);
ALTER TABLE "games" ADD CONSTRAINT "games_state_when_playing" CHECK ("status" IN ('lobby', 'left') OR "state" IS NOT NULL);
ALTER TABLE "character_stats" ADD CONSTRAINT "character_stats_range" CHECK ("health" BETWEEN 0 AND 100 AND "happiness" BETWEEN 0 AND 100 AND "energy" BETWEEN 0 AND 100 AND "stress" BETWEEN 0 AND 100 AND "hygiene" BETWEEN 0 AND 100);
ALTER TABLE "character_inventory" ADD CONSTRAINT "character_inventory_quantity" CHECK ("quantity" > 0);
ALTER TABLE "player_wallets" ADD CONSTRAINT "player_wallets_savings" CHECK ("savings" >= 0);
ALTER TABLE "loans" ADD CONSTRAINT "loans_balance" CHECK ("balance" > 0);
ALTER TABLE "investment_transactions" ADD CONSTRAINT "investment_transactions_quantity" CHECK ("quantity" <> 0);
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_two_people" CHECK ("player_id" <> "friend_id");
ALTER TABLE "currencies" ADD CONSTRAINT "currencies_rate" CHECK ("rate" > 0);
