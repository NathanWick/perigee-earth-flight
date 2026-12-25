CREATE TABLE IF NOT EXISTS builds (
 id TEXT PRIMARY KEY,
 owner TEXT NOT NULL,
 player TEXT NOT NULL DEFAULT '',
 mark TEXT NOT NULL,
 stamp INTEGER NOT NULL,
 listed INTEGER NOT NULL DEFAULT 1,
 name TEXT NOT NULL,
 pieces INTEGER NOT NULL,
 size TEXT NOT NULL,
 reports TEXT NOT NULL DEFAULT '[]',
 data TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS recent_builds ON builds(listed,stamp);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS builds_by_owner ON builds(owner,stamp);
