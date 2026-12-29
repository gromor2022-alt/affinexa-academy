CREATE TABLE IF NOT EXISTS course_delivery_emails (
  order_id TEXT PRIMARY KEY REFERENCES checkout_orders(order_id),
  status TEXT NOT NULL CHECK (status IN ('WAITING_FOR_LINKS', 'PENDING', 'SENDING', 'SENT', 'FAILED')),
  resend_email_id TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  sent_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_course_delivery_emails_status ON course_delivery_emails(status);
