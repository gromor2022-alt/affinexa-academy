-- Retire the temporary ₹1 live-test amount without altering historical orders.
-- Existing ₹1 test orders remain valid; future inserts/updates cannot use ₹1.
CREATE TRIGGER prevent_one_rupee_checkout_order_insert
BEFORE INSERT ON checkout_orders
WHEN NEW.amount = 1
BEGIN
  SELECT RAISE(ABORT, '₹1 checkout orders are no longer permitted');
END;

CREATE TRIGGER prevent_one_rupee_checkout_order_update
BEFORE UPDATE OF amount ON checkout_orders
WHEN NEW.amount = 1
BEGIN
  SELECT RAISE(ABORT, '₹1 checkout orders are no longer permitted');
END;
