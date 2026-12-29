-- Temporarily permit the authorised ₹1 single-course live payment test.
-- The Worker still restricts ₹1 checkout to the configured test email.
-- After the live test, add a follow-up migration to restore CHECK (amount IN (299, 499)).

PRAGMA defer_foreign_keys = ON;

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
