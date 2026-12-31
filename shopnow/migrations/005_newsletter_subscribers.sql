-- Standalone tables for footer newsletter subscriptions (email, SMS, WhatsApp)
-- and Brevo transactional email delivery logging & retry tracking
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'sms', 'whatsapp')),
  contact_value TEXT NOT NULL,
  normalized_value TEXT NOT NULL,
  country_code TEXT,
  language TEXT,
  source TEXT NOT NULL DEFAULT 'footer',
  status TEXT NOT NULL DEFAULT 'active',
  unsubscribe_token TEXT NOT NULL UNIQUE,
  support_notified_at TEXT,
  confirmation_sent_at TEXT,
  confirmation_status TEXT DEFAULT 'pending',
  confirmation_attempts INTEGER NOT NULL DEFAULT 0,
  confirmation_last_error TEXT,
  confirmation_message_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(channel, normalized_value)
);

CREATE INDEX IF NOT EXISTS idx_newsletter_channel_norm
ON newsletter_subscribers (channel, normalized_value);

CREATE TABLE IF NOT EXISTS newsletter_email_logs (
  id TEXT PRIMARY KEY,
  subscriber_id TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  email_type TEXT NOT NULL CHECK (email_type IN ('confirmation', 'support_notification')),
  provider TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
  provider_message_id TEXT,
  http_status INTEGER,
  error_message TEXT,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_newsletter_logs_subscriber
ON newsletter_email_logs (subscriber_id, created_at DESC);
