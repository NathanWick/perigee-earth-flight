CREATE TABLE IF NOT EXISTS players (
 id TEXT PRIMARY KEY,
 label TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 salt TEXT NOT NULL,
 secret TEXT NOT NULL DEFAULT '',
 fails INTEGER NOT NULL DEFAULT 0,
 until INTEGER NOT NULL DEFAULT 0,
 seen INTEGER NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS recent_players ON players(seen);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS player_sessions (
 token TEXT PRIMARY KEY,
 player TEXT NOT NULL,
 pilot TEXT UNIQUE,
 seen INTEGER NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS sessions_by_player ON player_sessions(player);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS player_saves (
 player TEXT NOT NULL,
 slot TEXT NOT NULL,
 revision INTEGER NOT NULL,
 stamp INTEGER NOT NULL,
 data TEXT NOT NULL,
 PRIMARY KEY (player,slot)
);
