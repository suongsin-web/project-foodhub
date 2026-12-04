const express = require("express");
const router = express.Router();
const db = require("../config/database");
const { requireAuth, requireRole } = require("../middleware/auth");

const ALL_STAFF = ["admin", "manager", "cashier", "waiter", "chef", "storekeeper", "event_staff"];
const ADMIN_MANAGER = ["admin", "manager"];
const STOCK_ROLES = ["admin", "manager", "storekeeper"];
const CASHIER_ROLES = ["admin", "manager", "cashier"];
const KITCHEN_ROLES = ["admin", "manager", "chef"];
const EVENT_ROLES = ["admin", "manager", "event_staff", "cashier", "waiter"];
const ORDER_CREATOR_ROLES = ["admin", "manager", "cashier", "waiter", "customer"];

const resources = {
  menu: {
    table: "menu_items",
    columns: ["name", "description", "price", "category_id", "is_available"],
    order: "id DESC",
    writeRoles: [...ADMIN_MANAGER, "storekeeper"]
  },
  partners: {
    table: "partners",
    columns: ["organization_name", "partner_type", "contact_person", "phone", "email", "address", "agreed_price_note"],
    order: "id DESC",
    writeRoles: [...ADMIN_MANAGER, "event_staff"]
  },
  suppliers: {
    table: "suppliers",
    columns: ["supplier_name", "contact_person", "phone", "email", "address"],
    order: "id DESC",
    writeRoles: STOCK_ROLES
  },
  purchases: {
    table: "purchases",
    columns: ["supplier_id", "purchase_date", "total_amount", "paid_amount", "status", "notes"],
    order: "id DESC",
    readRoles: STOCK_ROLES,
    writeRoles: STOCK_ROLES
  },
  inventory: {
    table: "ingredients",
    columns: ["name", "unit", "quantity", "reorder_level"],
    order: "name ASC",
    readRoles: STOCK_ROLES,
    writeRoles: STOCK_ROLES
  },
  employees: {
    table: "employees",
    columns: ["full_name", "phone", "job_title", "salary", "employment_status"],
    order: "id DESC",
    readRoles: ADMIN_MANAGER,
    writeRoles: ["admin"]
  },
  events: {
    table: "events",
    columns: ["customer_name", "phone", "event_type", "service_type", "event_date", "event_time", "location", "guest_count", "package_name", "total_amount", "deposit_amount", "status", "notes"],
    order: "event_date ASC",
    readRoles: EVENT_ROLES,
    writeRoles: EVENT_ROLES
  },
  expenses: {
    table: "expenses",
    columns: ["title", "category", "amount", "expense_date", "note"],
    order: "expense_date DESC",
    readRoles: [...ADMIN_MANAGER, "cashier"],
    writeRoles: [...ADMIN_MANAGER, "cashier"]
  }
};

router.get("/dashboard", requireAuth, requireRole(...ALL_STAFF), async (req, res, next) => {
  try {
    const [[menu]] = await db.query("SELECT COUNT(*) AS total FROM menu_items");
    const [[partners]] = await db.query("SELECT COUNT(*) AS total FROM partners");
    const [[orders]] = await db.query("SELECT COUNT(*) AS total FROM orders WHERE DATE(created_at)=CURDATE()");
    const [[sales]] = await db.query("SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE DATE(created_at)=CURDATE() AND order_status <> 'cancelled'");
    const [[events]] = await db.query("SELECT COUNT(*) AS total FROM events WHERE status IN ('requested','quoted','confirmed','preparing')");
    const [recent] = await db.query("SELECT id, order_code, customer_name, order_type, total_amount, order_status, created_at FROM orders ORDER BY id DESC LIMIT 6");
    res.json({
      stats: {
        menu: menu.total,
        partners: partners.total,
        orders: orders.total,
        sales: sales.total,
        events: events.total
      },
      recent
    });
  } catch (err) {
    next(err);
  }
});

router.get("/reports/summary", requireAuth, requireRole(...ADMIN_MANAGER), async (req, res, next) => {
  try {
    const [[sales]] = await db.query("SELECT COALESCE(SUM(total_amount),0) total FROM orders WHERE order_status <> 'cancelled'");
    const [[purchases]] = await db.query("SELECT COALESCE(SUM(total_amount),0) total FROM purchases WHERE status <> 'cancelled'");
    const [[expenses]] = await db.query("SELECT COALESCE(SUM(amount),0) total FROM expenses");
    res.json({
      sales: sales.total,
      purchases: purchases.total,
      expenses: expenses.total,
      estimatedGross: Number(sales.total) - Number(purchases.total) - Number(expenses.total)
    });
  } catch (err) {
    next(err);
  }
});

router.get("/menu", async (req, res, next) => {
  try {
    const [rows] = await db.query("SELECT * FROM menu_items ORDER BY id DESC");
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

for (const [key, cfg] of Object.entries(resources)) {
  const readAllowed = cfg.readRoles || ALL_STAFF;
  const writeAllowed = cfg.writeRoles || ADMIN_MANAGER;

  if (key !== "menu") {
    router.get(`/${key}`, requireAuth, requireRole(...readAllowed), async (req, res, next) => {
      try {
        const [rows] = await db.query(`SELECT * FROM ${cfg.table} ORDER BY ${cfg.order}`);
        res.json(rows);
      } catch (err) {
        next(err);
      }
    });
  } else {
    router.get("/menu/manage", requireAuth, requireRole(...ALL_STAFF), async (req, res, next) => {
      try {
        const [rows] = await db.query(`SELECT * FROM ${cfg.table} ORDER BY ${cfg.order}`);
        res.json(rows);
      } catch (err) {
        next(err);
      }
    });
  }

  if (key !== "inventory" && key !== "purchases") {
    router.post(`/${key}`, requireAuth, requireRole(...writeAllowed), async (req, res, next) => {
      try {
        const fields = cfg.columns.filter((c) => req.body[c] !== undefined);
        if (!fields.length) return res.status(400).json({ message: "No valid fields supplied." });
        const values = fields.map((c) => req.body[c]);
        const placeholders = fields.map(() => "?").join(",");
        const [result] = await db.query(
          `INSERT INTO ${cfg.table} (${fields.join(",")}) VALUES (${placeholders})`,
          values
        );
        const [rows] = await db.query(`SELECT * FROM ${cfg.table} WHERE id=?`, [result.insertId]);
        res.status(201).json(rows[0]);
      } catch (err) {
        next(err);
      }
    });
  }

  router.put(`/${key}/:id`, requireAuth, requireRole(...writeAllowed), async (req, res, next) => {
    try {
      const fields = cfg.columns.filter((c) => req.body[c] !== undefined);
      if (!fields.length) return res.status(400).json({ message: "No valid fields supplied." });
      const values = fields.map((c) => req.body[c]);
      const [result] = await db.query(
        `UPDATE ${cfg.table} SET ${fields.map((c) => `${c}=?`).join(",")} WHERE id=?`,
        [...values, req.params.id]
      );
      if (!result.affectedRows) return res.status(404).json({ message: "Record not found." });
      const [rows] = await db.query(`SELECT * FROM ${cfg.table} WHERE id=?`, [req.params.id]);
      res.json(rows[0]);
    } catch (err) {
      next(err);
    }
  });

  router.delete(`/${key}/:id`, requireAuth, requireRole(...writeAllowed), async (req, res, next) => {
    try {
      const [result] = await db.query(`DELETE FROM ${cfg.table} WHERE id=?`, [req.params.id]);
      if (!result.affectedRows) return res.status(404).json({ message: "Record not found." });
      res.json({ message: "Record deleted." });
    } catch (err) {
      next(err);
    }
  });
}

router.post("/inventory", requireAuth, requireRole(...STOCK_ROLES), async (req, res, next) => {
  const { name, unit = "unit", quantity = 0, reorder_level = 0 } = req.body;
  if (!name || Number(quantity) < 0 || Number(reorder_level) < 0) {
    return res.status(400).json({ message: "Ingredient name and valid non-negative quantities are required." });
  }
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      "INSERT INTO ingredients (name,unit,quantity,reorder_level) VALUES (?,?,?,?)",
      [name, unit, quantity, reorder_level]
    );
    if (Number(quantity) > 0) {
      await conn.query(
        "INSERT INTO inventory_movements (ingredient_id,movement_type,quantity,reference_type,reference_id,note) VALUES (?,'adjustment_in',?,'opening_stock',?,?)",
        [result.insertId, quantity, result.insertId, "Opening stock recorded when ingredient was created"]
      );
    }
    const [[row]] = await conn.query("SELECT * FROM ingredients WHERE id=?", [result.insertId]);
    await conn.commit();
    res.status(201).json(row);
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

router.get("/orders", requireAuth, requireRole("admin", "manager", "cashier", "waiter", "chef"), async (req, res, next) => {
  try {
    const [rows] = await db.query("SELECT * FROM orders ORDER BY id DESC LIMIT 200");
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

async function createOrder(req, res, next) {
  const { customer_name, order_type = "dine_in", partner_id = null, table_number = null, items = [], notes = "" } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "Add at least one menu item." });
  }
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    let total = 0;
    const orderCode = `FH-${Date.now()}`;
    const userId = req.user ? req.user.id : null;
    const resolvedCustomerName =
      customer_name || (req.user && req.user.role === "customer" ? req.user.full_name : "Walk-in customer");

    const [order] = await conn.query(
      "INSERT INTO orders (order_code,customer_name,order_type,partner_id,user_id,table_number,notes,order_status) VALUES (?,?,?,?,?,?,?,'confirmed')",
      [orderCode, resolvedCustomerName, order_type, partner_id, userId, table_number, notes]
    );

    for (const item of items) {
      const [menuRows] = await conn.query("SELECT id,price FROM menu_items WHERE id=? AND is_available=1", [item.menu_item_id]);
      if (!menuRows.length) throw new Error(`Menu item ${item.menu_item_id} is unavailable.`);
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
      const price = Number(menuRows[0].price);
      const line = price * qty;
      total += line;
      await conn.query(
        "INSERT INTO order_items (order_id,menu_item_id,quantity,unit_price,line_total) VALUES (?,?,?,?,?)",
        [order.insertId, item.menu_item_id, qty, price, line]
      );

      const [recipe] = await conn.query(
        "SELECT mr.ingredient_id,mr.quantity_required,i.name,i.unit,i.quantity AS stock FROM menu_recipes mr JOIN ingredients i ON i.id=mr.ingredient_id WHERE mr.menu_item_id=? FOR UPDATE",
        [item.menu_item_id]
      );
      for (const part of recipe) {
        const used = Number(part.quantity_required) * qty;
        if (Number(part.stock) < used) {
          throw new Error(`Not enough ${part.name}. Available: ${part.stock} ${part.unit}; required: ${used} ${part.unit}.`);
        }
        await conn.query("UPDATE ingredients SET quantity=quantity-? WHERE id=?", [used, part.ingredient_id]);
        await conn.query(
          "INSERT INTO inventory_movements (ingredient_id,movement_type,quantity,reference_type,reference_id,note) VALUES (?,'sale_out',?,'order',?,?)",
          [part.ingredient_id, used, order.insertId, `Used for ${orderCode}`]
        );
      }
    }

    await conn.query("UPDATE orders SET total_amount=? WHERE id=?", [total, order.insertId]);
    await conn.commit();
    res.status(201).json({
      id: order.insertId,
      order_code: orderCode,
      total_amount: total,
      message: "Order sent to kitchen."
    });
  } catch (err) {
    await conn.rollback();
    if (err.code === "ER_NO_SUCH_TABLE" || err.code === "ER_BAD_FIELD_ERROR") {
      return res.status(500).json({ message: "Please run database/foodhub_upgrade.sql and foodhub_auth.sql first, then restart FoodHub." });
    }
    next(err);
  } finally {
    conn.release();
  }
}

router.post("/orders", requireAuth, requireRole(...ORDER_CREATOR_ROLES), createOrder);
router.post("/customer/orders", requireAuth, requireRole(...ORDER_CREATOR_ROLES), createOrder);

router.get("/kitchen/orders", requireAuth, requireRole(...KITCHEN_ROLES), async (req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT o.id AS order_id,o.order_code,o.customer_name,o.order_type,o.order_status,o.created_at,
             oi.id AS order_item_id,oi.quantity,oi.kitchen_status,oi.menu_item_id,mi.name AS menu_name,oi.unit_price,oi.line_total
      FROM orders o JOIN order_items oi ON oi.order_id=o.id
      JOIN menu_items mi ON mi.id=oi.menu_item_id
      WHERE o.order_status NOT IN ('completed','cancelled')
      ORDER BY o.created_at ASC,oi.id ASC`);
    const grouped = new Map();
    for (const row of rows) {
      if (!grouped.has(row.order_id)) {
        grouped.set(row.order_id, {
          id: row.order_id,
          order_code: row.order_code,
          customer_name: row.customer_name,
          order_type: row.order_type,
          order_status: row.order_status,
          created_at: row.created_at,
          items: []
        });
      }
      grouped.get(row.order_id).items.push({
        id: row.order_item_id,
        menu_name: row.menu_name,
        quantity: row.quantity,
        kitchen_status: row.kitchen_status
      });
    }
    res.json([...grouped.values()]);
  } catch (err) {
    next(err);
  }
});

router.patch("/kitchen/items/:id", requireAuth, requireRole(...KITCHEN_ROLES), async (req, res, next) => {
  const { status } = req.body;
  if (!["preparing", "ready"].includes(status)) {
    return res.status(400).json({ message: "Status must be preparing or ready." });
  }
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [items] = await conn.query("SELECT order_id FROM order_items WHERE id=? FOR UPDATE", [req.params.id]);
    if (!items.length) {
      await conn.rollback();
      return res.status(404).json({ message: "Order item not found." });
    }
    if (status === "preparing") {
      await conn.query(
        "UPDATE order_items SET kitchen_status='preparing',kitchen_started_at=COALESCE(kitchen_started_at,NOW()) WHERE id=?",
        [req.params.id]
      );
    } else {
      await conn.query("UPDATE order_items SET kitchen_status='ready',kitchen_ready_at=NOW() WHERE id=?", [req.params.id]);
    }
    const orderId = items[0].order_id;
    const [[counts]] = await conn.query(
      "SELECT COUNT(*) total,SUM(kitchen_status='ready') ready,SUM(kitchen_status='preparing') preparing FROM order_items WHERE order_id=?",
      [orderId]
    );
    const nextOrderStatus =
      Number(counts.ready) === Number(counts.total)
        ? "ready"
        : Number(counts.preparing) > 0
        ? "preparing"
        : "confirmed";
    await conn.query("UPDATE orders SET order_status=? WHERE id=?", [nextOrderStatus, orderId]);
    await conn.commit();
    res.json({ message: "Kitchen status updated.", order_status: nextOrderStatus });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

router.get("/orders/:id/tracking", requireAuth, async (req, res, next) => {
  try {
    const [[order]] = await db.query(
      "SELECT id,order_code,user_id,order_status,payment_status,total_amount FROM orders WHERE id=?",
      [req.params.id]
    );
    if (!order) return res.status(404).json({ message: "Order not found." });

    const isStaff = ALL_STAFF.includes(req.user.role);
    if (!isStaff && order.user_id !== req.user.id) {
      return res.status(403).json({ message: "Access denied to this order." });
    }

    const [items] = await db.query(
      "SELECT oi.id,oi.quantity,oi.kitchen_status,mi.name FROM order_items oi JOIN menu_items mi ON mi.id=oi.menu_item_id WHERE oi.order_id=?",
      [req.params.id]
    );
    const { user_id, ...safeOrder } = order;
    res.json({ ...safeOrder, items });
  } catch (err) {
    next(err);
  }
});

router.post("/orders/:id/cancel", requireAuth, requireRole(...ADMIN_MANAGER, "cashier"), async (req, res, next) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[order]] = await conn.query("SELECT id,order_status FROM orders WHERE id=? FOR UPDATE", [req.params.id]);
    if (!order) {
      await conn.rollback();
      return res.status(404).json({ message: "Order not found." });
    }
    if (order.order_status === "cancelled") {
      await conn.rollback();
      return res.json({ message: "Order is already cancelled." });
    }
    const [moves] = await conn.query(
      "SELECT ingredient_id,SUM(quantity) AS quantity FROM inventory_movements WHERE reference_type='order' AND reference_id=? AND movement_type='sale_out' GROUP BY ingredient_id",
      [req.params.id]
    );
    for (const move of moves) {
      await conn.query("UPDATE ingredients SET quantity=quantity+? WHERE id=?", [move.quantity, move.ingredient_id]);
      await conn.query(
        "INSERT INTO inventory_movements (ingredient_id,movement_type,quantity,reference_type,reference_id,note) VALUES (?,'sale_reversal',?,'order',?,?)",
        [move.ingredient_id, move.quantity, req.params.id, "Stock returned after order cancellation"]
      );
    }
    await conn.query("UPDATE orders SET order_status='cancelled' WHERE id=?", [req.params.id]);
    await conn.commit();
    res.json({ message: "Order cancelled and recorded stock usage reversed." });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

router.get("/orders/unpaid", requireAuth, requireRole(...CASHIER_ROLES), async (req, res, next) => {
  try {
    const [rows] = await db.query(`SELECT o.id,o.order_code,o.customer_name,o.total_amount,o.payment_status,o.created_at,
      COALESCE(p.paid_usd,0) AS paid_usd,GREATEST(o.total_amount-COALESCE(p.paid_usd,0),0) AS balance_usd
      FROM orders o LEFT JOIN (SELECT reference_id,SUM(amount_usd) paid_usd FROM payments WHERE reference_type='order' GROUP BY reference_id) p ON p.reference_id=o.id
      WHERE o.payment_status <> 'paid' AND o.order_status <> 'cancelled' ORDER BY o.id DESC LIMIT 100`);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.get("/payments", requireAuth, requireRole(...CASHIER_ROLES), async (req, res, next) => {
  try {
    const [rows] = await db.query("SELECT * FROM payments ORDER BY id DESC LIMIT 200");
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post("/orders/:id/complete", requireAuth, requireRole(...KITCHEN_ROLES, "cashier"), async (req, res, next) => {
  try {
    const [[order]] = await db.query("SELECT id,payment_status FROM orders WHERE id=?", [req.params.id]);
    if (!order) return res.status(404).json({ message: "Order not found." });
    const [[items]] = await db.query(
      "SELECT COUNT(*) total,SUM(kitchen_status='ready') ready FROM order_items WHERE order_id=?",
      [req.params.id]
    );
    if (Number(items.total) !== Number(items.ready)) {
      return res.status(400).json({ message: "All food items must be marked Ready first." });
    }
    await db.query("UPDATE orders SET order_status='completed' WHERE id=?", [req.params.id]);
    res.json({ message: "Order completed." });
  } catch (err) {
    next(err);
  }
});

router.get("/payment-settings", requireAuth, async (req, res, next) => {
  try {
    const [[rate]] = await db.query("SELECT setting_value FROM system_settings WHERE setting_key='khr_per_usd'");
    const [[qr]] = await db.query("SELECT setting_value FROM system_settings WHERE setting_key='payment_qr_path'");
    res.json({
      khr_per_usd: Number(process.env.KHR_PER_USD || rate?.setting_value || 4000),
      qr_path: process.env.PAYMENT_QR_PATH || qr?.setting_value || "/assets/foodhub-payment-qr-placeholder.svg"
    });
  } catch (err) {
    next(err);
  }
});

router.post("/purchases/receive", requireAuth, requireRole(...STOCK_ROLES), async (req, res, next) => {
  const { supplier_id, purchase_date, notes = "", items = [] } = req.body;
  if (!supplier_id || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ message: "Supplier and at least one ingredient are required." });
  }
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    let total = 0;
    for (const item of items) {
      const quantity = Number(item.quantity);
      const unitCost = Number(item.unit_cost);
      if (!item.ingredient_id || !(quantity > 0) || unitCost < 0) {
        throw new Error("Each purchase item needs an ingredient, positive quantity and valid cost.");
      }
      total += quantity * unitCost;
    }
    const [purchase] = await conn.query(
      "INSERT INTO purchases (supplier_id,purchase_date,total_amount,status,notes) VALUES (?,?,?,'received',?)",
      [supplier_id, purchase_date || new Date().toISOString().slice(0, 10), total, notes]
    );
    for (const item of items) {
      const quantity = Number(item.quantity);
      const unitCost = Number(item.unit_cost);
      await conn.query(
        "INSERT INTO purchase_items (purchase_id,ingredient_id,quantity,unit_cost) VALUES (?,?,?,?)",
        [purchase.insertId, item.ingredient_id, quantity, unitCost]
      );
      await conn.query("UPDATE ingredients SET quantity=quantity+? WHERE id=?", [quantity, item.ingredient_id]);
      await conn.query(
        "INSERT INTO inventory_movements (ingredient_id,movement_type,quantity,reference_type,reference_id,note) VALUES (?,'purchase_in',?,'purchase',?,?)",
        [item.ingredient_id, quantity, purchase.insertId, `Received purchase #${purchase.insertId}`]
      );
    }
    await conn.commit();
    res.status(201).json({ id: purchase.insertId, total_amount: total, message: "Purchase received and stock updated." });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

router.get("/inventory/movements", requireAuth, requireRole(...STOCK_ROLES), async (req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT im.*,i.name AS ingredient_name,i.unit FROM inventory_movements im JOIN ingredients i ON i.id=im.ingredient_id ORDER BY im.id DESC LIMIT 200"
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.get("/recipes", requireAuth, requireRole(...STOCK_ROLES), async (req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT mr.*,mi.name AS menu_name,i.name AS ingredient_name,i.unit FROM menu_recipes mr JOIN menu_items mi ON mi.id=mr.menu_item_id JOIN ingredients i ON i.id=mr.ingredient_id ORDER BY mi.name,i.name"
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post("/recipes", requireAuth, requireRole(...STOCK_ROLES), async (req, res, next) => {
  try {
    const { menu_item_id, ingredient_id, quantity_required } = req.body;
    if (!menu_item_id || !ingredient_id || !(Number(quantity_required) > 0)) {
      return res.status(400).json({ message: "Menu item, ingredient and positive quantity are required." });
    }
    await db.query(
      "INSERT INTO menu_recipes (menu_item_id,ingredient_id,quantity_required) VALUES (?,?,?) ON DUPLICATE KEY UPDATE quantity_required=VALUES(quantity_required)",
      [menu_item_id, ingredient_id, quantity_required]
    );
    res.status(201).json({ message: "Recipe ingredient saved." });
  } catch (err) {
    next(err);
  }
});

router.post("/payments", requireAuth, requireRole(...CASHIER_ROLES), async (req, res, next) => {
  try {
    const { reference_type, reference_id, amount, currency = "USD", payment_method = "cash", note = "" } = req.body;
    if (!reference_type || !reference_id || !(Number(amount) > 0) || !["USD", "KHR"].includes(currency)) {
      return res.status(400).json({ message: "Reference and a positive amount are required." });
    }
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const amountUsd = currency === "KHR" ? Number(amount) / Number(process.env.KHR_PER_USD || 4000) : Number(amount);
      const [result] = await conn.query(
        "INSERT INTO payments (reference_type,reference_id,amount,currency,amount_usd,payment_method,note) VALUES (?,?,?,?,?,?,?)",
        [reference_type, reference_id, amount, currency, amountUsd, payment_method, note]
      );
      if (reference_type === "order") {
        const [[order]] = await conn.query("SELECT total_amount FROM orders WHERE id=? FOR UPDATE", [reference_id]);
        if (!order) throw new Error("Order not found.");
        const [[paid]] = await conn.query(
          "SELECT COALESCE(SUM(amount_usd),0) AS total FROM payments WHERE reference_type='order' AND reference_id=?",
          [reference_id]
        );
        const paymentStatus = Number(paid.total) >= Number(order.total_amount) ? "paid" : "partial";
        await conn.query("UPDATE orders SET payment_status=? WHERE id=?", [paymentStatus, reference_id]);
      }
      await conn.commit();
      res.status(201).json({ id: result.insertId, message: "Payment recorded." });
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  } catch (err) {
    next(err);
  }
});

module.exports = router;