const API = "/api";

function redirectByRole(role) {
  if (role === "chef") {
    window.location.href = "/kitchen";
  } else if (role === "customer") {
    window.location.href = "/customer";
  } else {
    window.location.href = "/";
  }
}

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errBox = document.getElementById("errBox");
  const btn = document.getElementById("loginBtn");
  errBox.textContent = "";
  btn.disabled = true;

  try {
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    const res = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Login failed");

    localStorage.setItem("foodhub_token", data.token);
    localStorage.setItem("foodhub_user", JSON.stringify(data.user));
    redirectByRole(data.user.role);
  } catch (err) {
    errBox.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
});