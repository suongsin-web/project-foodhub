const API = "/api";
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

function getUser() {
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

async function api(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };
  const r = await fetch(API + path, { ...options, headers });
  if (r.status === 401) {
    logout();
    throw new Error("Please log in first.");
  }
  const d = await r.json();
  if (!r.ok) throw new Error(d.message || "Request failed");
  return d;
}

function toast(s) {
  const e = document.getElementById("toast");
  e.textContent = s;
  e.classList.add("show");
  setTimeout(() => e.classList.remove("show"), 2300);
}

function render(orders) {
  const board = document.getElementById("kitchenBoard");
  if (!orders.length) {
    board.innerHTML = '<div class="order-card"><h3>No active orders</h3><p class="muted">New customer orders will appear here automatically.</p></div>';
    return;
  }
  board.innerHTML = orders
    .map(
      (o) => `<article class="order-card">
        <div class="order-head">
          <div><h2>${esc(o.order_code)}</h2><p>${esc(o.customer_name || "Customer")} · ${esc(o.order_type)}</p></div>
          <span class="tag">${esc(o.order_status)}</span>
        </div>
        ${o.items
          .map(
            (i) => `<div class="kitchen-item">
              <div><strong>${esc(i.menu_name)} × ${i.quantity}</strong><small>${esc(i.kitchen_status)}</small></div>
              <div class="item-actions">
                <button class="action-btn" ${i.kitchen_status === "preparing" || i.kitchen_status === "ready" ? "disabled" : ""} onclick="setItem(${i.id},'preparing')">Preparing</button>
                <button class="action-btn ready" ${i.kitchen_status === "ready" ? "disabled" : ""} onclick="setItem(${i.id},'ready')">Ready</button>
              </div>
            </div>`
          )
          .join("")}
        <p class="small-note">${esc(new Date(o.created_at).toLocaleTimeString())}</p>
        ${o.items.every((i) => i.kitchen_status === "ready") ? `<button class="primary-btn" onclick="completeOrder(${o.id})">Complete order</button>` : ""}
      </article>`
    )
    .join("");
}

async function load() {
  try {
    const orders = await api("/kitchen/orders");
    render(orders);
    document.getElementById("lastUpdated").textContent = "Updated " + new Date().toLocaleTimeString();
  } catch (e) {
    document.getElementById("kitchenBoard").textContent = "Cannot load kitchen orders: " + e.message;
  }
}

async function setItem(id, status) {
  try {
    await api(`/kitchen/items/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    await load();
  } catch (e) {
    toast(e.message);
  }
}

async function completeOrder(id) {
  try {
    await api(`/orders/${id}/complete`, { method: "POST" });
    toast("Order completed");
    await load();
  } catch (e) {
    toast(e.message);
  }
}

const user = getUser();
if (!getToken() || !user) {
  window.location.href = "/login";
} else if (!["chef", "manager", "admin"].includes(user.role)) {
  window.location.href = "/";
} else {
  load();
  setInterval(load, 5000);
}