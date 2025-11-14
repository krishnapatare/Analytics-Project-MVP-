CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  site_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  path TEXT,
  user_id TEXT,
  occurred_at TIMESTAMP WITH TIME ZONE NOT NULL,
  received_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_site_date ON events(site_id, (occurred_at::date));
CREATE INDEX IF NOT EXISTS idx_site_path ON events(site_id, path);
