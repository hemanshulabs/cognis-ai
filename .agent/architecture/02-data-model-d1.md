# Architecture 02: Cloudflare D1 Data Model & Query Rules

## Monetary & Timestamp Conventions
- **Currency Amounts:** Always store as **integer minor units** (`amount_minor`, e.g., paise/cents where `₹1,250.50 = 125050`). Never store floats for financial figures so `Nuntis` factual checks remain exact.
- **Timestamps:** ISO-8601 UTC strings (`YYYY-MM-DDTHH:mm:ss.sssZ`). Quiet-hours evaluation converts UTC to `customers.timezone` using `Intl.DateTimeFormat` at runtime.
- **No Real PII Columns:** `customers.persona_label` is a synthetic UI display string (e.g., `"Salaried Persona A"`) and is never included in outbound LLM prompts.

---

## Migration Files

### `migrations/0001_init.sql` (Core 6 Tables)
1. **`customers`**
   - `id TEXT PRIMARY KEY`
   - `persona_label TEXT NOT NULL`
   - `segment TEXT NOT NULL` (`'salaried' | 'student' | 'sme' | 'hni'`)
   - `language TEXT NOT NULL DEFAULT 'en'` (`'en' | 'hi' | 'ta'`)
   - `channel TEXT NOT NULL DEFAULT 'in_app'`
   - `consent_servicing INTEGER NOT NULL DEFAULT 1`
   - `consent_marketing INTEGER NOT NULL DEFAULT 1`
   - `daily_cap INTEGER NOT NULL DEFAULT 3`
   - `weekly_cap INTEGER NOT NULL DEFAULT 10`
   - `quiet_hours_start INTEGER NOT NULL DEFAULT 22`
   - `quiet_hours_end INTEGER NOT NULL DEFAULT 8`
   - `timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata'`
   - `current_balance_minor INTEGER NOT NULL`
   - `upcoming_bill_minor INTEGER NOT NULL DEFAULT 0`
   - `upcoming_bill_due_date TEXT`
   - `avg_monthly_spend_minor INTEGER NOT NULL DEFAULT 0`
2. **`transactions`**
   - `id TEXT PRIMARY KEY`, `customer_id TEXT NOT NULL`, `amount_minor INTEGER NOT NULL`, `currency TEXT NOT NULL DEFAULT 'INR'`, `category TEXT NOT NULL`, `direction TEXT NOT NULL CHECK (direction IN ('debit','credit'))`, `created_at TEXT NOT NULL`
   - Index: `idx_tx_customer_time ON transactions(customer_id, created_at DESC)`
3. **`events`**
   - `id TEXT PRIMARY KEY`, `idempotency_key TEXT NOT NULL UNIQUE`, `customer_id TEXT NOT NULL`, `type TEXT NOT NULL`, `payload TEXT NOT NULL`, `status TEXT NOT NULL DEFAULT 'queued'`, `created_at TEXT NOT NULL`, `processed_at TEXT`
   - Index: `idx_events_customer_time ON events(customer_id, created_at DESC)`
4. **`decisions`**
   - `id TEXT PRIMARY KEY`, `event_id TEXT NOT NULL UNIQUE`, `customer_id TEXT NOT NULL`, `action TEXT NOT NULL`, `score REAL NOT NULL`, `auguris_scores TEXT NOT NULL`, `lexis_result TEXT NOT NULL`, `reason TEXT NOT NULL`, `trace_json TEXT NOT NULL`, `created_at TEXT NOT NULL`
5. **`notifications`**
   - `id TEXT PRIMARY KEY`, `decision_id TEXT NOT NULL UNIQUE`, `customer_id TEXT NOT NULL`, `action TEXT NOT NULL`, `title TEXT NOT NULL`, `text TEXT NOT NULL`, `source TEXT NOT NULL`, `latency_ms INTEGER NOT NULL`, `validation_passed INTEGER NOT NULL`, `created_at TEXT NOT NULL`
   - Index: `idx_notif_customer_time ON notifications(customer_id, created_at DESC)`
6. **`outcomes`**
   - `id TEXT PRIMARY KEY`, `notification_id TEXT NOT NULL UNIQUE`, `opened INTEGER NOT NULL DEFAULT 0`, `clicked INTEGER NOT NULL DEFAULT 0`, `dismissed INTEGER NOT NULL DEFAULT 0`, `updated_at TEXT NOT NULL`

### `migrations/0002_vigilis_quotas_rag.sql` (Closed-Loop Feedback, Quotas & Policy Docs)
7. **`action_performance`**
   - `segment TEXT NOT NULL`, `action TEXT NOT NULL`, `sent_count INTEGER NOT NULL DEFAULT 0`, `opened_count INTEGER NOT NULL DEFAULT 0`, `clicked_count INTEGER NOT NULL DEFAULT 0`, `dismissed_count INTEGER NOT NULL DEFAULT 0`, `lift_multiplier REAL NOT NULL DEFAULT 1.0`, `updated_at TEXT NOT NULL`, `PRIMARY KEY (segment, action)`
8. **`quota_usage`**
   - `date_utc TEXT NOT NULL`, `resource TEXT NOT NULL`, `used_count INTEGER NOT NULL DEFAULT 0`, `PRIMARY KEY (date_utc, resource)`
9. **`policy_docs`**
   - `id TEXT PRIMARY KEY`, `action TEXT NOT NULL`, `product_code TEXT NOT NULL`, `language TEXT NOT NULL`, `title TEXT NOT NULL`, `content TEXT NOT NULL`, `max_cap_text TEXT`

---

## D1 Free-Tier Query Discipline
- D1 Free allows **50 queries per Worker invocation**, **5M rows read/day**, **100k rows written/day**, **500 MB per DB**.
- **Memoris** executes **4 bounded queries inside 1 `env.DB.batch([...])` call**:
  1. `SELECT * FROM customers WHERE id = ?`
  2. `SELECT amount_minor, currency, category, direction, created_at FROM transactions WHERE customer_id = ? ORDER BY created_at DESC LIMIT 15`
  3. `SELECT action, created_at FROM notifications WHERE customer_id = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 20`
  4. `SELECT action, lift_multiplier FROM action_performance WHERE segment = ?`
- **Sensis** performs atomic dedup in 1 query: `INSERT INTO events (...) VALUES (...) ON CONFLICT(idempotency_key) DO NOTHING RETURNING id`.
