
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS quotes (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  company TEXT,
  website TEXT,
  selected_plan TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new'
);

-- helpful index
CREATE INDEX IF NOT EXISTS quotes_created_idx ON quotes (datetime(created_at));
