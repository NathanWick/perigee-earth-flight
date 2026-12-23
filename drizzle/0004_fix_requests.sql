CREATE TABLE IF NOT EXISTS fix_devices (
 token TEXT PRIMARY KEY,
 seen INTEGER NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS fix_gate (
 id INTEGER PRIMARY KEY,
 fails INTEGER NOT NULL DEFAULT 0,
 until INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS fix_asks (
 id TEXT PRIMARY KEY,
 stamp INTEGER NOT NULL,
 state TEXT NOT NULL,
 detail TEXT NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS recent_fix_asks ON fix_asks(stamp);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS fix_pictures (
 ask TEXT PRIMARY KEY,
 stamp INTEGER NOT NULL,
 data TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS fix_notes (
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 token TEXT NOT NULL UNIQUE,
 ask TEXT NOT NULL,
 author INTEGER NOT NULL,
 text TEXT NOT NULL,
 stamp INTEGER NOT NULL,
 sent INTEGER NOT NULL DEFAULT 0,
 tried INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS fix_notes_by_ask ON fix_notes(ask,seq);
