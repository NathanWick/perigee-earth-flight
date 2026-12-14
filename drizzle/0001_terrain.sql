CREATE TABLE terrain (
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 room TEXT NOT NULL,
 author TEXT NOT NULL,
 token TEXT NOT NULL,
 op TEXT NOT NULL,
 cost INTEGER NOT NULL,
 UNIQUE(room,token)
);
--> statement-breakpoint
CREATE INDEX terrain_stream ON terrain(room,seq);
