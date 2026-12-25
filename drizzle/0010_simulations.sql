CREATE TABLE IF NOT EXISTS simulations (
 id TEXT PRIMARY KEY,
 changed INTEGER NOT NULL,
 name TEXT NOT NULL,
 event TEXT NOT NULL,
 date TEXT NOT NULL,
 year INTEGER NOT NULL,
 place TEXT NOT NULL,
 lat REAL NOT NULL,
 lon REAL NOT NULL,
 built TEXT NOT NULL,
 data TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS simulations_year ON simulations(year,id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS simulation_parts (
 simulation_id TEXT NOT NULL,
 kind TEXT NOT NULL,
 id TEXT NOT NULL,
 place INTEGER NOT NULL,
 name TEXT NOT NULL,
 data TEXT NOT NULL,
 PRIMARY KEY(simulation_id,kind,id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS simulation_parts_kind ON simulation_parts(kind,name);
