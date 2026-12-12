CREATE TABLE pilots (
 room TEXT NOT NULL,
 pilot TEXT NOT NULL,
 stamp INTEGER NOT NULL,
 state TEXT NOT NULL,
 PRIMARY KEY (room,pilot)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX inactive_pilots ON pilots(stamp);
--> statement-breakpoint
CREATE TABLE surveys (
 room TEXT PRIMARY KEY,
 sightings INTEGER NOT NULL DEFAULT 0,
 stamp INTEGER NOT NULL
) WITHOUT ROWID;
