CREATE TABLE IF NOT EXISTS casts (
 id TEXT PRIMARY KEY,
 stamp INTEGER NOT NULL,
 changed INTEGER NOT NULL,
 name TEXT NOT NULL,
 author TEXT NOT NULL,
 about TEXT NOT NULL,
 things INTEGER NOT NULL,
 reports INTEGER NOT NULL DEFAULT 0,
 hidden INTEGER NOT NULL DEFAULT 0,
 built TEXT NOT NULL DEFAULT '',
 secret TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS casts_new ON casts(hidden,stamp);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cast_things (
 cast_id TEXT NOT NULL,
 id TEXT NOT NULL,
 place INTEGER NOT NULL,
 kind TEXT NOT NULL,
 name TEXT NOT NULL,
 type TEXT NOT NULL,
 is_a TEXT NOT NULL,
 part_of TEXT NOT NULL,
 eco_group TEXT NOT NULL,
 hunts TEXT NOT NULL,
 abstract INTEGER NOT NULL,
 data TEXT NOT NULL,
 PRIMARY KEY(cast_id,id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cast_things_type ON cast_things(type,cast_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cast_things_group ON cast_things(eco_group,cast_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cast_things_kind ON cast_things(kind,cast_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cast_things_parent ON cast_things(cast_id,is_a);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cast_things_whole ON cast_things(cast_id,part_of);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cast_categories (
 category TEXT NOT NULL,
 cast_id TEXT NOT NULL,
 thing TEXT NOT NULL,
 PRIMARY KEY(category,cast_id,thing)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cast_categories_cast ON cast_categories(cast_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cast_uses (
 cast_id TEXT NOT NULL,
 whole TEXT NOT NULL,
 part TEXT NOT NULL,
 PRIMARY KEY(cast_id,whole,part)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cast_uses_part ON cast_uses(cast_id,part);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cast_games (
 game TEXT PRIMARY KEY,
 cast_id TEXT NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cast_games_cast ON cast_games(cast_id);
