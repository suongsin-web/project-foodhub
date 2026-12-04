const API = "/api";
let language = "en";
let currentPage = "dashboard";
let currentUser = null;

const labels = {
  dashboard: ["Dashboard", "ផ្ទាំងគ្រប់គ្រង"],
  orders: ["Orders & Sales", "ការកុម្ម៉ង់ និងការលក់"],
  menu: ["Menu", "មុខម្ហូប"],
  purchases: ["Purchases", "ការទិញចូល"],
  inventory: ["Inventory", "ស្តុកទំនិញ"],
  suppliers: ["Suppliers", "អ្នកផ្គត់ផ្គង់"],
  partners: ["Partners", "ដៃគូសហការ"],
  events: ["Events & Catering", "កម្មវិធី និង Catering"],
  payments: ["Payments", "ការទូទាត់"],
  employees: ["Employees", "បុគ្គលិក"],
  reports: ["Reports", "របាយការណ៍"]
};

const ROLE_PAGES = {
  admin: ["dashboard", "orders", "menu", "purchases", "inventory", "suppliers", "partners", "events", "payments", "employees", "reports"],
  manager: ["dashboard", "orders", "menu", "purchases", "inventory", "suppliers", "partners", "events", "payments", "employees", "reports"],
  cashier: ["dashboard", "orders", "payments", "events"],
  waiter: ["dashboard", "orders", "menu", "events"],
  storekeeper: ["dashboard", "inventory", "purchases", "suppliers", "menu"],
  event_staff: ["dashboard", "events", "partners"]
};

const configs = {
  menu: {
    title: ["Menu Items", "មុខម្ហូប"],
    endpoint: "menu",
    fields: [
      ["name", "Item name", "ឈ្មោះមុខម្ហូប", "text", true],
      ["description", "Description", "ការពិពណ៌នា", "text"],
      ["price", "Price ($)", "តម្លៃ ($)", "number", true],
      ["category_id", "Category ID", "លេខប្រភេទ", "number"],
      ["is_available", "Available (1/0)", "មានលក់ (1/0)", "number"]
    ],
    columns: ["id", "name", "price", "is_available"]
  },
  partners: {
    title: ["Business Partners", "ដៃគូអាជីវកម្ម"],
    endpoint: "partners",
    fields: [
      ["organization_name", "Organization name", "ឈ្មោះស្ថាប័ន", "text", true],
      ["partner_type", "Partner type", "ប្រភេទដៃគូ", "select", true, ["school", "company", "bank", "organization", "other"]],
      ["contact_person", "Contact person", "អ្នកទំនាក់ទំនង", "text"],
      ["phone", "Phone", "លេខទូរស័ព្ទ", "text"],
      ["email", "Email", "អ៊ីមែល", "email"],
      ["address", "Address", "អាសយដ្ឋាន", "text"],
      ["agreed_price_note", "Agreed prices / terms", "តម្លៃ និងលក្ខខណ្ឌ", "text"]
    ],
    columns: ["id", "organization_name", "partner_type", "contact_person", "phone", "email"]
  },
  suppliers: {
    title: ["Suppliers", "អ្នកផ្គត់ផ្គង់"],
    endpoint: "suppliers",
    fields: [
      ["supplier_name", "Supplier name", "ឈ្មោះអ្នកផ្គត់ផ្គង់", "text", true],
      ["contact_person", "Contact person", "អ្នកទំនាក់ទំនង", "text"],
      ["phone", "Phone", "លេខទូរស័ព្ទ", "text"],
      ["email", "Email", "អ៊ីមែល", "email"],
      ["address", "Address", "អាសយដ្ឋាន", "text"]
    ],
    columns: ["id", "supplier_name", "contact_person", "phone", "email"]
  },
  inventory: {
    title: ["Inventory", "ស្តុកទំនិញ"],
    endpoint: "inventory",
    fields: [
      ["name", "Ingredient name", "ឈ្មោះគ្រឿងផ្សំ", "text", true],
      ["unit", "Unit (kg, pcs, L)", "ឯកតា (kg, pcs, L)", "text", true],
      ["quantity", "Quantity", "បរិមាណ", "number", true],
      ["reorder_level", "Low stock level", "កម្រិតស្តុកទាប", "number"]
    ],
    columns: ["id", "name", "unit", "quantity", "reorder_level"]
  },
  employees: {
    title: ["Employees", "បុគ្គលិក"],
    endpoint: "employees",
    fields: [
      ["full_name", "Full name", "ឈ្មោះពេញ", "text", true],
      ["phone", "Phone", "លេខទូរស័ព្ទ", "text"],
      ["job_title", "Job title", "តួនាទី", "text", true],
      ["salary", "Salary", "ប្រាក់ខែ", "number"],
      ["employment_status", "Status", "ស្ថានភាព", "select", true, ["active", "inactive"]]
    ],
    columns: ["id", "full_name", "phone", "job_title", "salary", "employment_status"]
  },
  events: {
    title: ["Events & Catering", "កម្មវិធី និង Catering"],
    endpoint: "events",
    fields: [
      ["customer_name", "Customer name", "ឈ្មោះអតិថិជន", "text", true],
      ["phone", "Phone", "លេខទូរស័ព្ទ", "text"],
      ["event_type", "Event type", "ប្រភេទកម្មវិធី", "text", true],
      ["service_type", "Service type", "ប្រភេទសេវាកម្ម", "select", true, ["food_delivery", "full_catering", "buffet", "custom"]],
      ["event_date", "Event date", "កាលបរិច្ឆេទ", "date", true],
      ["event_time", "Event time", "ម៉ោង", "time"],
      ["location", "Location", "ទីតាំង", "text", true],
      ["guest_count", "Guest count", "ចំនួនភ្ញៀវ", "number", true],
      ["package_name", "Package", "កញ្ចប់ម្ហូប", "text"],
      ["total_amount", "Total amount", "តម្លៃសរុប", "number"],
      ["deposit_amount", "Deposit", "ប្រាក់កក់", "number"],
      ["status", "Status", "ស្ថានភាព", "select", true, ["requested", "quoted", "confirmed", "preparing", "completed", "cancelled"]],
      ["notes", "Notes", "កំណត់ចំណាំ", "text"]
    ],
    columns: ["id", "customer_name", "event_type", "service_type", "event_date", "guest_count", "total_amount", "status"]
  },
  expenses: {
    title: ["Expenses", "ចំណាយ"],
    endpoint: "expenses",
    fields: [
      ["title", "Expense title", "ចំណងជើងចំណាយ", "text", true],
      ["category", "Category", "ប្រភេទ", "text"],
      ["amount", "Amount ($)", "ចំនួនទឹកប្រាក់ ($)", "number", true],
      ["expense_date", "Date", "កាលបរិច្ឆេទ", "date", true],
      ["note", "Note", "កំណត់ចំណាំ", "text"]
    ],
    columns: ["id", "title", "category", "amount", "expense_date"]
  }
};

const money = (n) => "$" + Number(n || 0).toFixed(2);
const t = (en, km) => (language === "en" ? en : km);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

function getToken() {
  return localStorage.getItem("foodhub_token");
}

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("foodhub_user") || "null");
  } catch {
    return null;
  }
}

function logout() {
  localStorage.removeItem("foodhub_token");
  localStorage.removeItem("foodhub_user");
  window.location.href = "/login";
}

function canAccessPage(page) {
  if (!currentUser) return false;
  const allowed = ROLE_PAGES[currentUser.role] || [];
  return allowed.includes(page);
}

async function api(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };
  const response = await fetch(API + path, { ...options, headers });
  if (response.status === 401) {
    logout();
    throw new Error("Session expired. Please log in again.");
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}

function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}

function applyRoleNavigation() {
  const allowed = ROLE_PAGES[currentUser.role] || ["dashboard"];
  document.querySelectorAll("#navigation button[data-page]").forEach((btn) => {
    const page = btn.dataset.page;
    btn.style.display = allowed.includes(page) ? "" : "none";
  });

  if (!allowed.includes(currentPage)) {
    currentPage = allowed[0] || "dashboard";
  }
  document.querySelectorAll(".nav-item").forEach((b) =>
    b.classList.toggle("active", b.dataset.page === currentPage)
  );
}

function renderUserProfile() {
  if (!currentUser) return;
  const initials = (currentUser.full_name || "FH")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "FH";
  const avatarEl = document.getElementById("userAvatar");
  const nameEl = document.getElementById("sidebarUserName");
  const roleEl = document.getElementById("sidebarUserRole");
  if (avatarEl) avatarEl.textContent = initials;
  if (nameEl) nameEl.textContent = currentUser.full_name || "FoodHub User";
  if (roleEl) roleEl.textContent = currentUser.role || "staff";
}

function setLanguage() {
  document.documentElement.lang = language;
  document.querySelectorAll("[data-en]").forEach((el) => {
    el.textContent = el.dataset[language];
  });
  document.getElementById("languageToggle").textContent = language === "en" ? "ខ្មែរ" : "English";
  document.getElementById("pageTitle").textContent = labels[currentPage][language === "en" ? 0 : 1];
  renderPage();
}

async function renderDashboard() {
  const data = await api("/dashboard");
  const stats = data.stats;
  document.getElementById("pageContent").innerHTML = `
    <div class="welcome-row">
      <div>
        <h2>${t(`Welcome, ${esc(currentUser.full_name)} 👋`, `សូមស្វាគមន៍ ${esc(currentUser.full_name)} 👋`)}</h2>
        <p>${t(`Role: ${esc(currentUser.role)} — Restaurant activity today.`, `តួនាទី៖ ${esc(currentUser.role)} — សកម្មភាពថ្ងៃនេះ។`)}</p>
      </div>
      <button class="primary-btn" onclick="openOrderModal()">＋ ${t("New order", "ការកុម្ម៉ង់ថ្មី")}</button>
    </div>
    <div class="stats-grid">
      ${statCard("Today's sales", money(stats.sales), "↗", "Revenue today")}
      ${statCard("Today's orders", stats.orders, "▤", "Orders received today")}
      ${statCard("Menu items", stats.menu, "☷", "Available menu records")}
      ${statCard("Active events", stats.events, "▦", "Upcoming event bookings")}
    </div>
    <div class="dashboard-grid">
      <div class="panel">
        <div class="panel-head"><h3>${t("Recent orders", "ការកុម្ម៉ង់ថ្មីៗ")}</h3><small>${t("Latest activity", "សកម្មភាពចុងក្រោយ")}</small></div>
        ${
          data.recent.length
            ? table(
                ["Order ID", "Customer", "Type", "Total", "Status"],
                data.recent.map((o) => [
                  esc(o.order_code),
                  esc(o.customer_name || "Walk-in"),
                  esc(o.order_type),
                  money(o.total_amount),
                  status(o.order_status)
                ])
              )
            : `<div class="empty">${t("No orders yet. Create your first order.", "មិនទាន់មានការកុម្ម៉ង់ទេ។")}</div>`
        }
      </div>
      <div class="panel">
        <div class="panel-head"><h3>${t("Quick actions", "សកម្មភាពរហ័ស")}</h3></div>
        <div class="quick-list">
          ${quick("＋", "Create an order", "បង្កើតការកុម្ម៉ង់", "openOrderModal()")}
          ${canAccessPage("partners") ? quick("♧", "Add a business partner", "បន្ថែមដៃគូអាជីវកម្ម", "navigate('partners')") : ""}
          ${canAccessPage("events") ? quick("▦", "Book an event", "កក់កម្មវិធី", "navigate('events')") : ""}
          ${canAccessPage("inventory") ? quick("▣", "Check inventory", "ពិនិត្យស្តុក", "navigate('inventory')") : ""}
        </div>
      </div>
    </div>`;
}

function statCard(title, value, icon, note) {
  return `<div class="stat-card"><div class="stat-top"><span>${esc(title)}</span><span class="stat-icon">${esc(icon)}</span></div><div class="stat-value">${esc(value)}</div><div class="stat-note">${esc(note)}</div></div>`;
}

function quick(icon, en, km, action) {
  return `<button class="quick-link" onclick="${action}"><span>${esc(icon)}</span><span><strong>${esc(t(en, km))}</strong><small>${esc(t("Open module", "បើកមុខងារ"))}</small></span><span class="arrow">→</span></button>`;
}

function status(s) {
  const cls = ["pending", "requested", "quoted"].includes(s) ? "pending" : s === "cancelled" ? "cancelled" : "";
  return `<span class="status ${cls}">${esc(s || "—")}</span>`;
}

function table(headers, rows) {
  return `<div class="table-wrap"><table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((c) => `<td>${c ?? "—"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

async function renderResource(key) {
  const cfg = configs[key];
  const rows = await api("/" + cfg.endpoint);
  document.getElementById("pageContent").innerHTML = `
    <div class="page-heading">
      <div><h2>${esc(cfg.title[language === "en" ? 0 : 1])}</h2><p>${t("Manage your restaurant records in one place.", "គ្រប់គ្រងព័ត៌មានអាជីវកម្មនៅកន្លែងតែមួយ។")}</p></div>
      <button class="primary-btn" onclick="openForm('${key}')">＋ ${t("Add new", "បន្ថែមថ្មី")}</button>
    </div>
    <div class="toolbar"><input class="search" id="searchInput" placeholder="${t("Search records...", "ស្វែងរក...")}" oninput="filterTable()"></div>
    <div class="data-panel" id="resourceTable">${
      rows.length
        ? table(
            cfg.columns.map((c) => c.replaceAll("_", " ").toUpperCase()),
            rows.map((row) =>
              cfg.columns.map((c) =>
                c === "is_available"
                  ? row[c]
                    ? "Available"
                    : "Unavailable"
                  : c === "price" || c === "salary" || c === "total_amount" || c === "amount"
                  ? money(row[c])
                  : esc(row[c])
              )
            )
          )
        : `<div class="empty">${t("No records yet. Select Add New to create your first record.", "មិនទាន់មានទិន្នន័យទេ។ ចុចបន្ថែមថ្មី។")}</div>`
    }</div>
    ${
      key === "inventory"
        ? `<div class="panel" style="margin-top:16px"><div class="panel-head"><h3>${t("Recipe / ingredient usage", "រូបមន្ត និងការប្រើគ្រឿងផ្សំ")}</h3><button class="primary-btn" onclick="openRecipeForm()">＋ ${t("Add recipe", "បន្ថែមរូបមន្ត")}</button></div><p class="small-note">${t("Set how much of each ingredient is used for one menu item. Customer orders will deduct these quantities automatically.", "កំណត់បរិមាណគ្រឿងផ្សំសម្រាប់មុខម្ហូបមួយ។ ប្រព័ន្ធនឹងកាត់ស្តុកដោយស្វ័យប្រវត្តិពេលមានការកុម្ម៉ង់។")}</p><div id="recipeTable"></div><h3 style="margin-top:22px">${t("Recent stock movements", "ប្រវត្តិចលនាស្តុក")}</h3><div id="movementTable"></div></div>`
        : ""
    }`;
  if (key === "inventory") loadInventoryDetails();
}

async function loadInventoryDetails() {
  try {
    const [recipes, moves] = await Promise.all([api("/recipes"), api("/inventory/movements")]);
    document.getElementById("recipeTable").innerHTML = recipes.length
      ? table(
          ["MENU ITEM", "INGREDIENT", "QTY PER ITEM"],
          recipes.map((r) => [esc(r.menu_name), esc(r.ingredient_name), `${esc(r.quantity_required)} ${esc(r.unit)}`])
        )
      : `<div class="empty">No recipes configured yet.</div>`;
    document.getElementById("movementTable").innerHTML = moves.length
      ? table(
          ["DATE", "INGREDIENT", "TYPE", "QUANTITY", "REFERENCE"],
          moves.slice(0, 15).map((m) => [
            esc(new Date(m.created_at).toLocaleString()),
            esc(m.ingredient_name),
            esc(m.movement_type),
            `${esc(m.quantity)} ${esc(m.unit)}`,
            `${esc(m.reference_type)} #${esc(m.reference_id || "—")}`
          ])
        )
      : `<div class="empty">No stock movements recorded yet.</div>`;
  } catch (e) {
    document.getElementById("recipeTable").textContent = e.message;
  }
}

async function openRecipeForm() {
  try {
    const [menu, ingredients] = await Promise.all([api("/menu"), api("/inventory")]);
    showModal(
      t("Add recipe ingredient", "បន្ថែមគ្រឿងផ្សំក្នុងរូបមន្ត"),
      `<form id="recipeForm"><div class="form-grid"><div class="field"><label>Menu item</label><select name="menu_item_id">${menu.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join("")}</select></div><div class="field"><label>Ingredient</label><select name="ingredient_id">${ingredients.map((i) => `<option value="${i.id}">${esc(i.name)} (${esc(i.unit)})</option>`).join("")}</select></div><div class="field"><label>Quantity used for ONE menu item</label><input name="quantity_required" type="number" step="0.001" min="0.001" required></div></div><div class="modal-actions"><button type="button" class="secondary-btn" onclick="closeModal()">Cancel</button><button class="primary-btn">Save recipe</button></div></form>`,
      async () => {
        const d = Object.fromEntries(new FormData(document.getElementById("recipeForm")).entries());
        d.menu_item_id = Number(d.menu_item_id);
        d.ingredient_id = Number(d.ingredient_id);
        d.quantity_required = Number(d.quantity_required);
        await api("/recipes", { method: "POST", body: JSON.stringify(d) });
        closeModal();
        toast("Recipe saved");
        loadInventoryDetails();
      }
    );
  } catch (e) {
    toast(e.message);
  }
}

async function renderPurchases() {
  const [suppliers, ingredients] = await Promise.all([api("/suppliers"), api("/inventory")]);
  document.getElementById("pageContent").innerHTML = `
    <div class="page-heading"><div><h2>${t("Purchases & Stock Receiving", "ការទិញចូល និងទទួលស្តុក")}</h2><p>${t("Record supplies when they arrive. Stock increases automatically.", "កត់ត្រាសម្ភារៈពេលទទួលបាន ហើយស្តុកនឹងកើនឡើងដោយស្វ័យប្រវត្តិ។")}</p></div></div>
    <div class="panel"><h3>${t("Receive a purchase", "កត់ត្រាការទិញចូល")}</h3>${
      !suppliers.length
        ? `<p>${t("Add a supplier before recording purchases.", "សូមបន្ថែមអ្នកផ្គត់ផ្គង់ជាមុន។")}</p>`
        : !ingredients.length
        ? `<p>Please add inventory ingredients first.</p>`
        : `<form id="purchaseReceiveForm"><div class="form-grid"><div class="field"><label>Supplier</label><select name="supplier_id" required>${suppliers.map((s) => `<option value="${s.id}">${esc(s.supplier_name)}</option>`).join("")}</select></div><div class="field"><label>Purchase date</label><input name="purchase_date" type="date" value="${new Date().toISOString().slice(0, 10)}" required></div><div class="field"><label>Ingredient</label><select name="ingredient_id">${ingredients.map((i) => `<option value="${i.id}">${esc(i.name)} (${esc(i.unit)})</option>`).join("")}</select></div><div class="field"><label>Quantity received</label><input name="quantity" type="number" step="0.001" min="0.001" required></div><div class="field"><label>Unit cost (USD)</label><input name="unit_cost" type="number" step="0.01" min="0" required></div><div class="field"><label>Notes</label><input name="notes"></div></div><div class="modal-actions"><button class="primary-btn">${t("Save purchase and increase stock", "រក្សាទុក និងបន្ថែមស្តុក")}</button></div></form>`
    }</div>
    <div class="panel" style="margin-top:16px"><h3>${t("Purchase history", "ប្រវត្តិការទិញចូល")}</h3><div id="purchaseHistory">Loading…</div></div>`;

  document.getElementById("purchaseReceiveForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target).entries());
    try {
      const r = await api("/purchases/receive", {
        method: "POST",
        body: JSON.stringify({
          supplier_id: Number(d.supplier_id),
          purchase_date: d.purchase_date,
          notes: d.notes,
          items: [{ ingredient_id: Number(d.ingredient_id), quantity: Number(d.quantity), unit_cost: Number(d.unit_cost) }]
        })
      });
      toast(`Purchase #${r.id} saved; stock updated.`);
      renderPurchases();
    } catch (err) {
      toast(err.message);
    }
  });

  try {
    const rows = await api("/purchases");
    document.getElementById("purchaseHistory").innerHTML = rows.length
      ? table(["ID", "SUPPLIER", "DATE", "TOTAL", "STATUS"], rows.map((p) => [p.id, p.supplier_id, esc(p.purchase_date), money(p.total_amount), esc(p.status)]))
      : `<div class="empty">No purchases recorded.</div>`;
  } catch (e) {
    document.getElementById("purchaseHistory").textContent = e.message;
  }
}

async function renderPayments() {
  const [orders, settings] = await Promise.all([api("/orders/unpaid"), api("/payment-settings")]);
  const rate = Number(settings.khr_per_usd || 4000);
  document.getElementById("pageContent").innerHTML = `
    <div class="page-heading"><div><h2>${t("Cashier & Payments", "អ្នកគិតលុយ និងការទូទាត់")}</h2><p>${t("Collect payment and record it against the customer order.", "ទទួលប្រាក់ និងកត់ត្រាការទូទាត់ភ្ជាប់ជាមួយការកុម្ម៉ង់។")}</p></div></div>
    <div class="panel"><h3>${t("Orders waiting for payment", "ការកុម្ម៉ង់រង់ចាំការទូទាត់")}</h3>${
      orders.length
        ? table(
            ["ORDER", "CUSTOMER", "BALANCE USD", "BALANCE KHR", "STATUS", "ACTION"],
            orders.map((o) => [
              esc(o.order_code),
              esc(o.customer_name),
              money(o.balance_usd),
              `៛${Math.round(Number(o.balance_usd) * rate).toLocaleString()}`,
              esc(o.payment_status),
              `<button class="primary-btn" onclick="openPaymentForm(${o.id},${Number(o.balance_usd)},${rate})">Record payment</button>`
            ])
          )
        : `<div class="empty">All orders are paid. No unpaid orders.</div>`
    }</div>
    <div class="panel" style="margin-top:16px"><h3>Merchant QR</h3><p class="small-note">Replace frontend/assets/foodhub-payment-qr-placeholder.svg with your official KHQR image before accepting real payments.</p><img src="${esc(settings.qr_path)}" alt="Merchant QR placeholder" style="width:180px;max-width:100%"></div>`;
}

function openPaymentForm(orderId, total, rate = 4000) {
  showModal(
    "Record customer payment",
    `<form id="paymentForm"><div class="form-grid"><div class="field"><label>Currency</label><select name="currency" id="paymentCurrency"><option value="USD">USD</option><option value="KHR">KHR</option></select></div><div class="field"><label>Amount received</label><input name="amount" type="number" min="0.01" step="0.01" value="${total.toFixed(2)}" required></div><div class="field"><label>Payment method</label><select name="payment_method"><option value="cash">Cash</option><option value="bank_transfer">KHQR / Bank transfer</option><option value="card">Card</option><option value="other">Other</option></select></div></div><p class="small-note">Order total: $${total.toFixed(2)} (≈ ៛${Math.round(total * rate).toLocaleString()}).</p><div class="modal-actions"><button type="button" class="secondary-btn" onclick="closeModal()">Cancel</button><button class="primary-btn">Save payment</button></div></form>`,
    async () => {
      const d = Object.fromEntries(new FormData(document.getElementById("paymentForm")).entries());
      await api("/payments", {
        method: "POST",
        body: JSON.stringify({
          reference_type: "order",
          reference_id: orderId,
          amount: Number(d.amount),
          currency: d.currency,
          payment_method: d.payment_method
        })
      });
      closeModal();
      toast("Payment recorded");
      renderPayments();
    }
  );
  document.getElementById("paymentCurrency").addEventListener("change", (e) => {
    document.querySelector('#paymentForm input[name="amount"]').value = (
      e.target.value === "KHR" ? Math.round(total * rate) : total
    ).toFixed(2);
  });
}

async function renderOrders() {
  const rows = await api("/orders");
  document.getElementById("pageContent").innerHTML = `
    <div class="page-heading"><div><h2>${t("Orders & Sales", "ការកុម្ម៉ង់ និងការលក់")}</h2><p>${t("Create and monitor restaurant orders.", "បង្កើត និងតាមដានការកុម្ម៉ង់។")}</p></div><button class="primary-btn" onclick="openOrderModal()">＋ ${t("New order", "ការកុម្ម៉ង់ថ្មី")}</button></div>
    <div class="data-panel">${
      rows.length
        ? table(
            ["ORDER ID", "CUSTOMER", "TYPE", "TOTAL", "STATUS", "DATE"],
            rows.map((o) => [
              esc(o.order_code),
              esc(o.customer_name),
              esc(o.order_type),
              money(o.total_amount),
              status(o.order_status),
              esc(new Date(o.created_at).toLocaleDateString())
            ])
          )
        : `<div class="empty">${t("No orders yet.", "មិនទាន់មានការកុម្ម៉ង់ទេ។")}</div>`
    }</div>`;
}

async function renderReports() {
  const r = await api("/reports/summary");
  document.getElementById("pageContent").innerHTML = `
    <div class="page-heading"><div><h2>${t("Business Reports", "របាយការណ៍អាជីវកម្ម")}</h2><p>${t("Summary based on recorded transactions.", "សង្ខេបតាមប្រតិបត្តិការដែលបានកត់ត្រា។")}</p></div></div>
    <div class="stats-grid">
      ${statCard("Recorded sales", money(r.sales), "↗", "All non-cancelled orders")}
      ${statCard("Purchases", money(r.purchases), "＋", "Purchase records")}
      ${statCard("Expenses", money(r.expenses), "−", "Recorded expenses")}
      ${statCard("Estimated balance", money(r.estimatedGross), "＝", "Sales minus purchases and expenses")}
    </div>
    <div class="panel"><p>${t("Note: This is a basic estimate, not a complete accounting profit calculation.", "ចំណាំ៖ នេះជាការប៉ាន់ស្មានមូលដ្ឋាន មិនមែនជាការគណនាចំណេញគណនេយ្យពេញលេញទេ។")}</p></div>`;
}

async function renderPage() {
  if (!canAccessPage(currentPage)) {
    currentPage = (ROLE_PAGES[currentUser.role] || ["dashboard"])[0];
  }
  applyRoleNavigation();
  document.getElementById("pageTitle").textContent = labels[currentPage][language === "en" ? 0 : 1];
  try {
    if (currentPage === "dashboard") await renderDashboard();
    else if (currentPage === "orders") await renderOrders();
    else if (currentPage === "purchases") await renderPurchases();
    else if (currentPage === "payments") await renderPayments();
    else if (currentPage === "reports") await renderReports();
    else if (configs[currentPage]) await renderResource(currentPage);
  } catch (e) {
    document.getElementById("pageContent").innerHTML = `<div class="panel"><h3>${t("Cannot load data", "មិនអាចទាញយកទិន្នន័យ")}</h3><p>${esc(e.message)}</p></div>`;
  }
}

function navigate(page) {
  if (!canAccessPage(page)) {
    toast(t("You do not have permission for this page.", "អ្នកមិនមានសិទ្ធិចូលទំព័រនេះទេ។"));
    return;
  }
  currentPage = page;
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.page === page));
  document.getElementById("sidebar").classList.remove("open");
  renderPage();
}

function filterTable() {
  const q = document.getElementById("searchInput").value.toLowerCase();
  document.querySelectorAll("#resourceTable tbody tr").forEach((tr) => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? "" : "none";
  });
}

function openForm(key) {
  const cfg = configs[key];
  const fields = cfg.fields
    .map((f) => {
      const [name, en, km, type, required, options] = f;
      const label = language === "en" ? en : km;
      const input =
        type === "select"
          ? `<select name="${name}" ${required ? "required" : ""}>${options.map((o) => `<option value="${o}">${esc(o)}</option>`).join("")}</select>`
          : `<input name="${name}" type="${type}" ${required ? "required" : ""} ${type === "number" ? 'step="0.01" min="0"' : ""}>`;
      return `<div class="field"><label>${esc(label)}</label>${input}</div>`;
    })
    .join("");

  showModal(
    cfg.title[language === "en" ? 0 : 1],
    `<form id="recordForm"><div class="form-grid">${fields}</div><div class="modal-actions"><button type="button" class="secondary-btn" onclick="closeModal()">${t("Cancel", "បោះបង់")}</button><button class="primary-btn">${t("Save record", "រក្សាទុក")}</button></div></form>`,
    async () => {
      const form = document.getElementById("recordForm");
      const body = Object.fromEntries(new FormData(form).entries());
      for (const f of cfg.fields) {
        if (f[3] === "number" && body[f[0]] !== "") body[f[0]] = Number(body[f[0]]);
      }
      await api("/" + cfg.endpoint, { method: "POST", body: JSON.stringify(body) });
      closeModal();
      toast(t("Record saved successfully.", "បានរក្សាទុកដោយជោគជ័យ។"));
      renderPage();
    }
  );
}

async function openOrderModal() {
  let menu;
  try {
    menu = await api("/menu");
  } catch (e) {
    toast(e.message);
    return;
  }
  const choices = menu.filter((m) => m.is_available);
  if (!choices.length) {
    toast(t("Add available menu items first.", "សូមបន្ថែមមុខម្ហូបជាមុន។"));
    return;
  }
  showModal(
    t("Create customer order", "បង្កើតការកុម្ម៉ង់អតិថិជន"),
    `<form id="orderForm"><div class="form-grid">
      <div class="field"><label>${t("Customer name", "ឈ្មោះអតិថិជន")}</label><input name="customer_name" placeholder="Walk-in customer"></div>
      <div class="field"><label>${t("Order type", "ប្រភេទការកុម្ម៉ង់")}</label><select name="order_type"><option value="dine_in">Dine in</option><option value="takeaway">Takeaway</option><option value="delivery">Delivery</option><option value="partner">Partner</option></select></div>
      <div class="field"><label>${t("Menu item", "មុខម្ហូប")}</label><select name="menu_item_id">${choices.map((m) => `<option value="${m.id}">${esc(m.name)} — ${money(m.price)}</option>`).join("")}</select></div>
      <div class="field"><label>${t("Quantity", "ចំនួន")}</label><input name="quantity" type="number" min="1" value="1" required></div>
    </div><div class="modal-actions"><button type="button" class="secondary-btn" onclick="closeModal()">${t("Cancel", "បោះបង់")}</button><button class="primary-btn">${t("Create order", "បង្កើតការកុម្ម៉ង់")}</button></div></form>`,
    async () => {
      const f = document.getElementById("orderForm");
      const d = Object.fromEntries(new FormData(f).entries());
      const result = await api("/orders", {
        method: "POST",
        body: JSON.stringify({
          customer_name: d.customer_name,
          order_type: d.order_type,
          items: [{ menu_item_id: Number(d.menu_item_id), quantity: Number(d.quantity) }]
        })
      });
      closeModal();
      toast(`${t("Order created", "បានបង្កើតការកុម្ម៉ង់")} ${result.order_code}`);
      renderPage();
    }
  );
}

function showModal(title, body, onSave) {
  const wrap = document.createElement("div");
  wrap.className = "modal-backdrop";
  wrap.id = "activeModal";
  wrap.innerHTML = `<div class="modal"><h3>${esc(title)}</h3>${body}</div>`;
  document.body.appendChild(wrap);
  const form = wrap.querySelector("form");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await onSave();
      } catch (err) {
        toast(err.message);
      }
    });
  }
}

function closeModal() {
  document.getElementById("activeModal")?.remove();
}

async function initApp() {
  const token = getToken();
  const cachedUser = getStoredUser();
  if (!token || !cachedUser) {
    window.location.href = "/login";
    return;
  }

  try {
    const me = await api("/auth/me");
    currentUser = me.user;
    localStorage.setItem("foodhub_user", JSON.stringify(currentUser));
  } catch {
    logout();
    return;
  }

  if (currentUser.role === "chef") {
    window.location.href = "/kitchen";
    return;
  }
  if (currentUser.role === "customer") {
    window.location.href = "/customer";
    return;
  }

  renderUserProfile();
  applyRoleNavigation();

  document.getElementById("navigation").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-page]");
    if (btn) navigate(btn.dataset.page);
  });
  document.getElementById("languageToggle").addEventListener("click", () => {
    language = language === "en" ? "km" : "en";
    setLanguage();
  });
  document.getElementById("menuToggle").addEventListener("click", () =>
    document.getElementById("sidebar").classList.toggle("open")
  );
  document.getElementById("logoutBtn")?.addEventListener("click", logout);
  document.getElementById("today").textContent = new Date().toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });

  renderPage();
}

initApp();