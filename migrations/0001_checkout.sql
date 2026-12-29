CREATE TABLE IF NOT EXISTS checkout_orders (
  order_id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount IN (299, 499)),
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
CREATE INDEX IF NOT EXISTS idx_checkout_orders_email ON checkout_orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_checkout_orders_status ON checkout_orders(status);
CREATE TABLE IF NOT EXISTS course_enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES checkout_orders(order_id),
  course_key TEXT NOT NULL,
  course_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(order_id, course_key)
);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_order ON course_enrollments(order_id);
