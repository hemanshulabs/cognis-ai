-- Cognis AI Core Relational Schema (Integer Minor Currency Units, Zero Real PII)

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  persona_label TEXT NOT NULL,
  segment TEXT NOT NULL CHECK (segment IN ('salaried', 'student', 'sme', 'hni')),
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi', 'ta')),
  channel TEXT NOT NULL DEFAULT 'in_app',
  consent_servicing INTEGER NOT NULL DEFAULT 1,
  consent_marketing INTEGER NOT NULL DEFAULT 1,
  daily_cap INTEGER NOT NULL DEFAULT 3,
  weekly_cap INTEGER NOT NULL DEFAULT 10,
  quiet_hours_start INTEGER NOT NULL DEFAULT 22,
  quiet_hours_end INTEGER NOT NULL DEFAULT 8,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  current_balance_minor INTEGER NOT NULL,
  upcoming_bill_minor INTEGER NOT NULL DEFAULT 0,
  upcoming_bill_due_date TEXT,
  avg_monthly_spend_minor INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  amount_minor INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  category TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('debit', 'credit')),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tx_customer_time
  ON transactions(customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  type TEXT NOT NULL,
  payload TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processed', 'vetoed', 'dead_letter')),
  created_at TEXT NOT NULL,
  processed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_events_customer_time
  ON events(customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS decisions (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL UNIQUE REFERENCES events(id),
  customer_id TEXT NOT NULL REFERENCES customers(id),
  action TEXT NOT NULL,
  score REAL NOT NULL,
  auguris_scores TEXT NOT NULL,
  lexis_result TEXT NOT NULL CHECK (lexis_result IN ('APPROVED', 'VETOED')),
  reason TEXT NOT NULL,
  trace_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_decisions_customer_time
  ON decisions(customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  decision_id TEXT NOT NULL UNIQUE REFERENCES decisions(id),
  customer_id TEXT NOT NULL REFERENCES customers(id),
  action TEXT NOT NULL,
  title TEXT NOT NULL,
  text TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('gemini', 'workers_ai', 'ollama', 'template')),
  latency_ms INTEGER NOT NULL,
  validation_passed INTEGER NOT NULL CHECK (validation_passed IN (0, 1)),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notif_customer_time
  ON notifications(customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS outcomes (
  id TEXT PRIMARY KEY,
  notification_id TEXT NOT NULL UNIQUE REFERENCES notifications(id),
  opened INTEGER NOT NULL DEFAULT 0,
  clicked INTEGER NOT NULL DEFAULT 0,
  dismissed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
