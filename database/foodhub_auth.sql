USE foodhub;

ALTER TABLE users
  MODIFY COLUMN role ENUM(
    'admin',
    'manager',
    'accountant',
    'cashier',
    'waiter',
    'chef',
    'storekeeper',
    'event_staff',
    'partner',
    'customer'
  ) NOT NULL DEFAULT 'customer';

ALTER TABLE orders
  ADD COLUMN user_id INT NULL AFTER partner_id,
  ADD CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

SET @demo_hash = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

INSERT IGNORE INTO users (id, full_name, email, password_hash, role, is_active) VALUES
(1, 'System Admin', 'admin@foodhub.local', @demo_hash, 'admin', TRUE),
(2, 'Store Manager', 'manager@foodhub.local', @demo_hash, 'manager', TRUE),
(3, 'Front Cashier', 'cashier@foodhub.local', @demo_hash, 'cashier', TRUE),
(4, 'Floor Waiter', 'waiter@foodhub.local', @demo_hash, 'waiter', TRUE),
(5, 'Head Chef', 'chef@foodhub.local', @demo_hash, 'chef', TRUE),
(6, 'Stock Storekeeper', 'storekeeper@foodhub.local', @demo_hash, 'storekeeper', TRUE),
(7, 'Event Coordinator', 'event@foodhub.local', @demo_hash, 'event_staff', TRUE),
(8, 'Sample Customer', 'customer@foodhub.local', @demo_hash, 'customer', TRUE);