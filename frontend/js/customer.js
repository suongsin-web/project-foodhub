const API = "/api";
let menuItems = [];
let cart = {};
let lang = "en";
let lastOrderId = null;

const tr = (en, km) => (lang === "en" ? en : km);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
const money = (n) => "$" + Number(n || 0).toFixed(2);
const getToken = () => localStorage.getItem("foodhub_token");

async function api(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };
  const r = await fetch(API + path, { ...options, headers });
  const d = await r.json();
  if (!r.ok) throw new Error(d.message || "Request failed");
  return d;
}

function renderText() {
  document.getElementById("heading").textContent = tr("Order your favorites", "ជ្រើសរើសម្ហូបដែលអ្នកចូលចិត្ត");
  document.getElementById("subheading").textContent = tr(
    "Choose your food, add it to your cart, and send your order to our kitchen.",
    "ជ្រើសរើសមុខម្ហូប បន្ថែមទៅកន្ត្រក ហើយផ្ញើការកុម្ម៉ង់ទៅផ្ទះបាយ។"
  );
  document.getElementById("cartTitle").textContent = tr("Your order", "ការកុម្ម៉ង់របស់អ្នក");
  document.getElementById("submitOrder").textContent = tr("Send order to kitchen", "ផ្ញើការកុម្ម៉ង់ទៅផ្ទះបាយ");
}

function renderMenu() {
  const available = menuItems.filter((x) => x.is_available);
  document.getElementById("menuGrid").innerHTML = available.length
    ? available
        .map(
          (m) => `<article class="menu-card">
            <h3>${esc(m.name)}</h3>
            <p>${esc(m.description || "")}</p>
            <div class="menu-card-bottom">
              <span class="price">${money(m.price)}</span>
              <button class="primary-btn" onclick="addToCart(${m.id})">${tr("Add", "បន្ថែម")} +</button>
            </div>
          </article>`
        )
        .join("")
    : `<p class="muted">${tr("No menu items are available yet.", "មិនទាន់មានមុខម្ហូបសម្រាប់លក់ទេ។")}</p>`;
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  renderCart();
}

function changeQty(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  renderCart();
}

function renderCart() {
  const rows = Object.entries(cart);
  let total = 0;
  document.getElementById("cartItems").innerHTML = rows.length
    ? rows
        .map(([id, qty]) => {
          const m = menuItems.find((x) => x.id === Number(id));
          if (!m) return "";
          const line = Number(m.price) * qty;
          total += line;
          return `<div class="cart-row"><div><strong>${esc(m.name)}</strong><br><span class="muted">${money(m.price)} × ${qty}</span></div><div><strong>${money(line)}</strong><br><button onclick="changeQty(${id},-1)">−</button> <button onclick="changeQty(${id},1)">+</button></div></div>`;
        })
        .join("")
    : `<p class="muted">${tr("Your cart is empty.", "កន្ត្រករបស់អ្នកទទេ។")}</p>`;
  document.getElementById("cartTotal").textContent = money(total);
  document.getElementById("submitOrder").disabled = !rows.length;
}

async function submitOrder() {
  if (!getToken()) {
    window.location.href = "/login";
    return;
  }
  const items = Object.entries(cart).map(([id, quantity]) => ({ menu_item_id: Number(id), quantity }));
  if (!items.length) return;
  const btn = document.getElementById("submitOrder");
  btn.disabled = true;
  try {
    const order = await api("/customer/orders", {
      method: "POST",
      body: JSON.stringify({
        customer_name: document.getElementById("customerName").value.trim() || "Customer",
        order_type: "dine_in",
        items
      })
    });
    lastOrderId = order.id;
    cart = {};
    renderCart();
    const settings = await api("/payment-settings");
    const khr = Math.round(Number(order.total_amount) * Number(settings.khr_per_usd));
    const receipt = document.getElementById("receipt");
    receipt.classList.remove("hidden");
    receipt.innerHTML = `<h3>${tr("Order sent!", "បានផ្ញើការកុម្ម៉ង់!")}</h3><p>${tr("Order number", "លេខការកុម្ម៉ង់")}: <strong>${esc(order.order_code)}</strong></p><p class="amount">${money(order.total_amount)} / ៛${khr.toLocaleString("en-US")}</p><p class="small-note">${tr("Payment QR placeholder. The restaurant must replace this image with its official merchant KHQR before accepting real payments.", "នេះជារូប QR គំរូប៉ុណ្ណោះ។ ភោជនីយដ្ឋានត្រូវប្តូរជា KHQR ផ្លូវការរបស់ខ្លួន មុនទទួលការទូទាត់ពិត។")}</p><img src="${esc(settings.qr_path)}" alt="Merchant QR placeholder"><p class="small-note">${tr("Please show your order number to the cashier.", "សូមបង្ហាញលេខការកុម្ម៉ង់ដល់អ្នកគិតលុយ។")}</p><div id="tracking">${tr("Kitchen status", "ស្ថានភាពផ្ទះបាយ")}: ${tr("Confirmed", "បានទទួល")}</div>`;
    receipt.scrollIntoView({ behavior: "smooth" });
    pollTracking();
  } catch (e) {
    alert(e.message);
  } finally {
    btn.disabled = Object.keys(cart).length === 0;
  }
}

async function pollTracking() {
  if (!lastOrderId || !getToken()) return;
  try {
    const d = await api(`/orders/${lastOrderId}/tracking`);
    const el = document.getElementById("tracking");
    if (el) {
      el.textContent =
        tr("Kitchen status", "ស្ថានភាពផ្ទះបាយ") +
        ": " +
        d.items.map((i) => `${i.name}: ${i.kitchen_status}`).join(" • ");
    }
    if (d.order_status === "completed") return;
  } catch (e) {}
  setTimeout(pollTracking, 5000);
}

document.getElementById("submitOrder").addEventListener("click", submitOrder);
document.getElementById("langBtn").addEventListener("click", () => {
  lang = lang === "en" ? "km" : "en";
  document.getElementById("langBtn").textContent = lang === "en" ? "ខ្មែរ" : "English";
  renderText();
  renderMenu();
  renderCart();
});

(async () => {
  try {
    menuItems = await api("/menu");
    renderText();
    renderMenu();
    renderCart();
  } catch (e) {
    document.getElementById("menuGrid").textContent = "Cannot load menu: " + e.message;
  }
})();