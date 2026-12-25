CREATE TABLE IF NOT EXISTS public_games (
 id TEXT PRIMARY KEY,
 stamp INTEGER NOT NULL,
 changed INTEGER NOT NULL,
 name TEXT NOT NULL,
 author TEXT NOT NULL,
 about TEXT NOT NULL,
 icon TEXT NOT NULL,
 plays INTEGER NOT NULL DEFAULT 0,
 reports INTEGER NOT NULL DEFAULT 0,
 hidden INTEGER NOT NULL DEFAULT 0,
 secret TEXT NOT NULL,
 data TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS public_games_new ON public_games(hidden,stamp);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS public_games_played ON public_games(hidden,plays);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS public_game_marks (
 id TEXT PRIMARY KEY,
 n INTEGER NOT NULL,
 stamp INTEGER NOT NULL
) WITHOUT ROWID;
