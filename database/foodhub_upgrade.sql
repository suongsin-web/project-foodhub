-- Run this ONCE after importing foodhub.sql into an existing FoodHub database.
USE foodhub;

ALTER TABLE order_items
  ADD COLUMN kitchen_status ENUM('new','preparing','ready') NOT NULL DEFAULT 'new',
  ADD COLUMN kitchen_started_at DATETIME NULL,
  ADD COLUMN kitchen_ready_at DATETIME NULL;

ALTER TABLE payments
  ADD COLUMN currency ENUM('USD','KHR') NOT NULL DEFAULT 'USD',
  ADD COLUMN amount_usd DECIMAL(12,2) NOT NULL DEFAULT 0;
UPDATE payments SET amount_usd=amount WHERE amount_usd=0 AND currency='USD';

ALTER TABLE orders
  ADD COLUMN payment_status ENUM('unpaid','partial','paid') NOT NULL DEFAULT 'unpaid',
  ADD COLUMN payment_currency ENUM('USD','KHR') NOT NULL DEFAULT 'USD';

CREATE TABLE IF NOT EXISTS menu_recipes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  menu_item_id INT NOT NULL,
  ingredient_id INT NOT NULL,
  quantity_required DECIMAL(12,3) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_recipe_item_ingredient (menu_item_id, ingredient_id),
  CONSTRAINT fk_recipe_menu FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE,
  CONSTRAINT fk_recipe_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ingredient_id INT NOT NULL,
  movement_type ENUM('purchase_in','sale_out','adjustment_in','adjustment_out','sale_reversal') NOT NULL,
  quantity DECIMAL(12,3) NOT NULL,
  reference_type VARCHAR(30) NOT NULL,
  reference_id BIGINT NULL,
  note VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_inventory_movement_ref (reference_type, reference_id),
  CONSTRAINT fk_movement_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

CREATE TABLE IF NOT EXISTS system_settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT IGNORE INTO system_settings (setting_key, setting_value) VALUES
('khr_per_usd','4000'),
('payment_qr_path','/assets/foodhub-payment-qr-placeholder.svg');

-- Example recipes for the sample menu. Quantities use the ingredient's unit.
INSERT IGNORE INTO menu_recipes (menu_item_id, ingredient_id, quantity_required) VALUES
(1,1,0.20),(1,2,0.15),
(2,3,0.18),(2,1,0.20),
(3,4,0.25);
