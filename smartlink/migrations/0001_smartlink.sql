CREATE TABLE IF NOT EXISTS smartlinks (
 slug TEXT PRIMARY KEY, name TEXT NOT NULL, target TEXT NOT NULL,
 mode TEXT NOT NULL CHECK(mode IN ('fixed','latest')), expires_at INTEGER,
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 track INTEGER NOT NULL DEFAULT 0 CHECK(track IN (0,1)),
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS smartlink_hits (
 slug TEXT NOT NULL REFERENCES smartlinks(slug),
 day TEXT NOT NULL, device TEXT NOT NULL, hits INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(slug,day,device)
);