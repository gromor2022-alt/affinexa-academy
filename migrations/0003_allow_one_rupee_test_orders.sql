-- Temporarily permit the authorised ₹1 single-course live payment test.
-- The Worker still restricts ₹1 checkout to the configured test email.
-- Rebuild the parent table only after preserving and dropping its FK child tables.
-- Existing order, enrolment, and delivery-email data is restored below.

PRAGMA defer_foreign_keys = ON;

CREATE TABLE course_enrollments_backup AS
SELECT id, order_id, course_key, course_name, created_at
FROM course_enrollments;

CREATE TABLE course_delivery_emails_backup AS
SELECT order_id, status, resend_email_id, attempts, last_error, created_at, updated_at, sent_at
FROM course_delivery_emails;

DROP TABLE course_enrollments;
DROP TABLE course_delivery_emails;

CREATE TABLE checkout_orders_new (
  order_id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount IN (1, 299, 499)),
  currency TEXT NOT NULL DEFAULT 'INR',
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('CREATING', 'PENDING', 'PAID', 'CREATE_FAILED')),
  payment_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  paid_at TEXT
);

INSERT INTO checkout_orders_new (
  order_id, product_id, product_name, amount, currency,
  customer_name, customer_email, customer_phone, status,
  payment_id, created_at, updated_at, paid_at
)
SELECT
  order_id, product_id, product_name, amount, currency,
  customer_name, customer_email, customer_phone, status,
  payment_id, created_at, updated_at, paid_at
FROM checkout_orders;

DROP TABLE checkout_orders;
ALTER TABLE checkout_orders_new RENAME TO checkout_orders;

CREATE INDEX idx_checkout_orders_email ON checkout_orders(customer_email);
CREATE INDEX idx_checkout_orders_status ON checkout_orders(status);

CREATE TABLE course_enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES checkout_orders(order_id),
  course_key TEXT NOT NULL,
  course_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(order_id, course_key)
);

INSERT INTO course_enrollments (id, order_id, course_key, course_name, created_at)
SELECT id, order_id, course_key, course_name, created_at
FROM course_enrollments_backup;

CREATE INDEX idx_course_enrollments_order ON course_enrollments(order_id);

CREATE TABLE course_delivery_emails (
  order_id TEXT PRIMARY KEY REFERENCES checkout_orders(order_id),
  status TEXT NOT NULL CHECK (status IN ('WAITING_FOR_LINKS', 'PENDING', 'SENDING', 'SENT', 'FAILED')),
  resend_email_id TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  sent_at TEXT
);

INSERT INTO course_delivery_emails (
  order_id, status, resend_email_id, attempts, last_error, created_at, updated_at, sent_at
)
SELECT
  order_id, status, resend_email_id, attempts, last_error, created_at, updated_at, sent_at
FROM course_delivery_emails_backup;

CREATE INDEX idx_course_delivery_emails_status ON course_delivery_emails(status);

DROP TABLE course_enrollments_backup;
DROP TABLE course_delivery_emails_backup;
