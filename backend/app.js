const express = require("express");
const cors = require("cors");
const path = require("path");
const authRoutes = require("./routes/auth");
const api = require("./routes/api");

const app = express();

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim())
  : null;

app.use(
  cors(
    allowedOrigins
      ? { origin: allowedOrigins, credentials: true }
      : undefined
  )
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api", api);

app.use(express.static(path.join(__dirname, "../frontend")));

app.get("/customer", (req, res) =>
  res.sendFile(path.join(__dirname, "../frontend/customer.html"))
);
app.get("/kitchen", (req, res) =>
  res.sendFile(path.join(__dirname, "../frontend/kitchen.html"))
);
app.get("/login", (req, res) =>
  res.sendFile(path.join(__dirname, "../frontend/login.html"))
);

app.get("/api/health", (req, res) => res.json({ status: "ok", app: "FoodHub" }));

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  const isProd = process.env.NODE_ENV === "production";
  res.status(status).json({
    message: isProd && status === 500 ? "Internal server error." : err.message || "Internal server error."
  });
});

module.exports = app;