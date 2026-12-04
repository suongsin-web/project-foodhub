# FoodHub Restaurant Management System

A bilingual (English/Khmer) restaurant system using HTML, CSS, JavaScript, Node.js, Express.js and MySQL.

## Included features

- Modern light admin dashboard with English/Khmer toggle
- Menu, suppliers, partners, employees, events and expenses
- Separate customer self-ordering screen: `http://localhost:3000/customer`
- Separate kitchen display: `http://localhost:3000/kitchen` (refreshes automatically every 5 seconds)
- Kitchen status per food item: New → Preparing → Ready; order can be completed when every item is ready
- Cashier payment screen with USD and KHR display and payment records
- Inventory ingredients, recipe/BOM setup, automatic stock deduction for configured recipes
- Purchase receiving increases ingredient stock and records stock movement
- Stock movement history and cancellation stock reversal
- MySQL transactions for order, purchase, inventory and payment operations

## Requirements

- Node.js 18+
- MySQL 8+ (XAMPP MySQL is suitable)
- npm

## First-time installation

1. Import `database/foodhub.sql` into MySQL.
2. Copy `.env.example` to `.env` and set your MySQL credentials.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open `http://localhost:3000`.

## Upgrade an existing FoodHub database (IMPORTANT)

If you already imported `database/foodhub.sql` and have existing records, **do not import the original SQL again and do not delete the database**.

1. Open phpMyAdmin and select the existing `foodhub` database.
2. Open the **SQL** tab.
3. Open `database/foodhub_upgrade.sql` in a text editor, copy all its contents, paste into phpMyAdmin's SQL box, and click **Go**.
4. Run this upgrade script only once. It adds kitchen status, payment currency, recipes, inventory movement records and system settings.
5. Restart the FoodHub server (`Ctrl+C`, then `npm run dev`).

If phpMyAdmin reports that a column already exists, stop and share the exact error before trying to run the script again. Do not drop tables.

## Set up the new screens

- Admin dashboard: `http://localhost:3000`
- Customer ordering screen: `http://localhost:3000/customer`
- Kitchen screen: `http://localhost:3000/kitchen`

Add menu items and make sure `is_available` is enabled. Add suppliers and ingredients before recording purchases.

### Configure recipes for automatic stock deduction

For each menu item, open **Inventory → Add recipe**. Add every ingredient and the quantity used for one serving. Example: one chicken rice may use 0.15 kg chicken and 0.20 kg rice. When an order is submitted, FoodHub deducts the configured recipe quantities in a database transaction and records each stock movement. If no recipe is configured for a menu item, no ingredients are deducted for that item.

Orders deduct recipe stock when the customer submits the order to the kitchen. If an order is cancelled through the cancellation API, recorded recipe stock is returned and a reversal movement is logged.

### USD / KHR rate

Set `KHR_PER_USD` in `.env`, for example:

```env
KHR_PER_USD=4000
```

This is an example rate only. Set the rate used by your restaurant and update it when needed.

### Merchant KHQR image

The included QR graphic is only a **placeholder**, not a valid payment QR. Replace `frontend/assets/foodhub-payment-qr-placeholder.svg` with an official merchant QR image from your bank/payment provider, then set `PAYMENT_QR_PATH` in `.env` to its public path. A static image does not verify payment automatically. For automatic payment confirmation, FoodHub needs an approved merchant payment API/webhook integration. Until then, the cashier must verify the incoming payment and record it in the system.

## Important API routes

- `GET /api/health`
- `GET /api/menu`
- `POST /api/customer/orders` — create customer order and send to kitchen
- `GET /api/kitchen/orders` — active kitchen queue
- `PATCH /api/kitchen/items/:id` — set `preparing` or `ready`
- `POST /api/orders/:id/complete` — complete when all items are ready
- `POST /api/orders/:id/cancel` — cancel and reverse recipe stock usage
- `GET /api/orders/:id/tracking`
- `POST /api/purchases/receive` — record purchase and increase stock
- `GET /api/inventory/movements`
- `GET /api/recipes`, `POST /api/recipes`
- `GET /api/payment-settings`
- `GET /api/orders/unpaid`
- `POST /api/payments` — record USD or KHR payment

## Development and security notes

This is a local development starter, not production-ready software. Before using it for a real restaurant, add staff authentication and role permissions, secure customer/staff network access, input validation and rate limiting, audit logs, backups, HTTPS, robust refunds/reconciliation, and an approved payment provider integration. Do not expose the admin or kitchen screens publicly without access controls. Never commit real passwords or secrets.
