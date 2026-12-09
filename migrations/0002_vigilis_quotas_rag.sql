-- Vigilis Action Affinity Rollups, Free-Tier Quota Circuit Breakers & Policy Docs

CREATE TABLE IF NOT EXISTS action_performance (
  segment TEXT NOT NULL CHECK (segment IN ('salaried', 'student', 'sme', 'hni')),
  action TEXT NOT NULL,
  sent_count INTEGER NOT NULL DEFAULT 0,
  opened_count INTEGER NOT NULL DEFAULT 0,
  clicked_count INTEGER NOT NULL DEFAULT 0,
  dismissed_count INTEGER NOT NULL DEFAULT 0,
  lift_multiplier REAL NOT NULL DEFAULT 1.0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (segment, action)
);

CREATE TABLE IF NOT EXISTS quota_usage (
  date_utc TEXT NOT NULL,
  resource TEXT NOT NULL CHECK (resource IN ('gemini_requests', 'workers_ai_neurons', 'queue_ops')),
  used_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (date_utc, resource)
);

CREATE TABLE IF NOT EXISTS policy_docs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  product_code TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi', 'ta')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  max_cap_text TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_policy_action_lang
  ON policy_docs(action, language);
