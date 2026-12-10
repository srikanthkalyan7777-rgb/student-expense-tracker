const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./db");
const path = require("path");
const app = express();
const SECRET = process.env.JWT_SECRET || "change-me-in-production";
const CATS = ["Food","Transportation","Education","Shopping","Entertainment","Hostel","Bills","Healthcare","Other"];
const SRC = ["Pocket money","Scholarship","Part-time work","Freelancing","Other income"];
const PAY = ["Cash","UPI","Card","Bank transfer"];
app.use(cors());
app.use(express.json({ limit: "100kb" }));const path = require("path");
// Serve the frontend (index.html, style.css, script.js) from ../frontend
app.use(express.static(path.join(__dirname, "..", "frontend")));// Serve the frontend (index.html, style.css, script.js) from ../frontend
// ---------- auth middleware ----------
function auth(req, res, next) {
  const h = req.headers.authorization || "";
  try {
    req.uid = jwt.verify(h.replace("Bearer ", ""), SECRET).uid;
    next();
  } catch { res.status(401).json({ error: "Login required" }); }
}
const token = uid => jwt.sign({ uid }, SECRET, { expiresIn: "7d" });

app.post("/api/auth/register", (req, res) => {
  const { email, password } = req.body || {};
  if (!/^\S+@\S+\.\S+$/.test(email || "") || (password || "").length < 8)
    return res.status(400).json({ error: "Valid email and 8+ char password required" });
  try {
    const r = db.prepare("INSERT INTO users(email,password_hash) VALUES(?,?)")
      .run(email.toLowerCase(), bcrypt.hashSync(password, 10));
    db.prepare("INSERT INTO settings(user_id) VALUES(?)").run(r.lastInsertRowid);
    res.status(201).json({ token: token(r.lastInsertRowid) });
  } catch { res.status(409).json({ error: "Email already registered" }); }
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  const u = db.prepare("SELECT * FROM users WHERE email=?").get((email || "").toLowerCase());
  if (!u || !bcrypt.compareSync(password || "", u.password_hash))
    return res.status(401).json({ error: "Wrong email or password" });
  res.json({ token: token(u.id) });
});

// ---------- validation ----------
function check(b) {
  const amount = Number(b.amount), date = String(b.date || "");
  if (!["income","expense"].includes(b.type)) return "type must be income or expense";
  if (!(amount > 0)) return "amount must be greater than 0";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > new Date().toISOString().slice(0,10))
    return "date must be YYYY-MM-DD and not in the future";
  if (!(b.type === "income" ? SRC : CATS).includes(b.category)) return "invalid category";
  if (b.type === "expense" && b.payment && !PAY.includes(b.payment)) return "invalid payment method";
  return null;
}
const row = (uid, b) => [uid, b.type, Number(b.amount), b.category, b.date,
  b.type === "expense" ? (b.payment || "") : "", String(b.description || "").slice(0, 80)];

// ---------- transactions ----------
app.get("/api/transactions", auth, (req, res) => {
  const { type, category, month, q } = req.query;
  let sql = "SELECT * FROM transactions WHERE user_id=?"; const p = [req.uid];
  if (type) { sql += " AND type=?"; p.push(type); }
  if (category) { sql += " AND category=?"; p.push(category); }
  if (month) { sql += " AND date LIKE ?"; p.push(month + "%"); }
  if (q) { sql += " AND (description LIKE ? OR category LIKE ?)"; p.push(`%${q}%`, `%${q}%`); }
  res.json(db.prepare(sql + " ORDER BY date DESC, id DESC").all(...p));
});

app.post("/api/transactions", auth, (req, res) => {
  const err = check(req.body); if (err) return res.status(400).json({ error: err });
  const r = db.prepare(`INSERT INTO transactions(user_id,type,amount,category,date,payment,description)
    VALUES(?,?,?,?,?,?,?)`).run(...row(req.uid, req.body));
  res.status(201).json({ id: r.lastInsertRowid });
});

app.put("/api/transactions/:id", auth, (req, res) => {
  const err = check(req.body); if (err) return res.status(400).json({ error: err });
  const [, ...f] = row(req.uid, req.body);
  const r = db.prepare(`UPDATE transactions SET type=?,amount=?,category=?,date=?,payment=?,description=?
    WHERE id=? AND user_id=?`).run(...f, req.params.id, req.uid);
  r.changes ? res.json({ ok: true }) : res.status(404).json({ error: "Not found" });
});

app.delete("/api/transactions/:id", auth, (req, res) => {
  const r = db.prepare("DELETE FROM transactions WHERE id=? AND user_id=?").run(req.params.id, req.uid);
  r.changes ? res.json({ ok: true }) : res.status(404).json({ error: "Not found" });
});

// ---------- monthly summary (dashboard / reports) ----------
app.get("/api/summary", auth, (req, res) => {
  const m = /^\d{4}-\d{2}$/.test(req.query.month || "") ? req.query.month : new Date().toISOString().slice(0,7);
  const t = db.prepare(`SELECT type, SUM(amount) s FROM transactions
    WHERE user_id=? AND date LIKE ? GROUP BY type`).all(req.uid, m + "%");
  const income = (t.find(x => x.type === "income") || {}).s || 0;
  const expense = (t.find(x => x.type === "expense") || {}).s || 0;
  const byCategory = db.prepare(`SELECT category, SUM(amount) total FROM transactions
    WHERE user_id=? AND type='expense' AND date LIKE ? GROUP BY category ORDER BY total DESC`).all(req.uid, m + "%");
  res.json({ month: m, income, expense, savings: income - expense, byCategory });
});

// ---------- budget settings ----------
app.get("/api/settings", auth, (req, res) => {
  const s = db.prepare("SELECT budget, limits FROM settings WHERE user_id=?").get(req.uid);
  res.json({ budget: s.budget, limits: JSON.parse(s.limits) });
});

app.put("/api/settings", auth, (req, res) => {
  const budget = Math.max(0, Number(req.body.budget) || 0), limits = {};
  for (const [k, v] of Object.entries(req.body.limits || {}))
    if (CATS.includes(k) && Number(v) > 0) limits[k] = Number(v);
  db.prepare("UPDATE settings SET budget=?, limits=? WHERE user_id=?").run(budget, JSON.stringify(limits), req.uid);
  res.json({ ok: true });
});

app.use((e, _req, res, _next) => res.status(500).json({ error: "Server error"}));
// Unknown API routes return JSON instead of an HTML 404 page
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

// Any other path returns the app's home page
app.get("*", (_req, res) =>
  res.sendFile(path.join(__dirname, "..", "frontend", "index.html")));

app.use((e, _req, res, _next) => res.status(500).json({ error: "Server error" }));
app.listen(process.env.PORT || 3000, () => console.log("App running at http://localhost:" + (process.env.PORT || 3000)));
