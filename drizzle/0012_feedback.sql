CREATE TABLE IF NOT EXISTS feedback (
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 note TEXT NOT NULL UNIQUE,
 stamp INTEGER NOT NULL,
 mark TEXT NOT NULL,
 player TEXT NOT NULL,
 guest TEXT NOT NULL,
 text TEXT NOT NULL,
 detail TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS recent_feedback ON feedback(stamp);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS feedback_pictures (
 note TEXT PRIMARY KEY,
 stamp INTEGER NOT NULL,
 data TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS recent_feedback_pictures ON feedback_pictures(stamp);
