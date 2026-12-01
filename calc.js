// Pure helpers: dates, money maths, summaries. No DOM, no storage.
const p2 = (n) => String(n).padStart(2, "0");
export const iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const today = () => iso(new Date());
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const monthOf = (s) => s.slice(0, 7);
export const shiftMonth = (m, n) => { const [y, mo] = m.split("-").map(Number); const d = new Date(y, mo - 1 + n, 1); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`; };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const dim = (m) => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo, 0).getDate(); };
export function nextDate(s, repeat) {
  if (repeat === "daily") return addDays(s, 1);
  if (repeat === "weekly") return addDays(s, 7);
  if (repeat === "biweekly") return addDays(s, 14);
  if (repeat === "monthly") { const d = parse(s); const day = d.getDate(); const m = shiftMonth(monthOf(s), 1); return `${m}-${p2(Math.min(day, dim(m)))}`; }
  return null;
}
const rate = (d) => (d.rate > 0 ? d.rate : 1);
export const rows = (recs, kind) => recs.filter((r) => r.kind === kind && !r.deleted).map((r) => ({ id: r.id, ...r.data }));

export const rev = (s) => s.qty * s.unit * rate(s);
export const fee = (s) => (s.fees || 0) * rate(s);
export const buyCost = (p) => (p.qty * p.unit + (p.fees || 0)) * rate(p);
export const unitCost = (p) => (p.qty ? buyCost(p) / p.qty : 0);
export function saleCost(s, byId) { const p = s.purchaseId && byId.get(s.purchaseId); return p ? unitCost(p) * s.qty : 0; }
export function profit(s, byId) { return rev(s) - fee(s) - saleCost(s, byId); }
export const mapById = (a) => new Map(a.map((x) => [x.id, x]));

export function stock(purchases, sales) {
  const sold = new Map();
  for (const s of sales) if (s.purchaseId) sold.set(s.purchaseId, (sold.get(s.purchaseId) || 0) + s.qty);
  return purchases.map((p) => { const left = p.qty - (sold.get(p.id) || 0); return { ...p, left, tied: left * unitCost(p), age: daysBetween(p.date, today()) }; }).filter((p) => p.left > 0).sort((a, b) => b.age - a.age);
}

export function summary(recs, month) {
  const sales = rows(recs, "sale").filter((s) => monthOf(s.date) === month);
  const buys = rows(recs, "purchase").filter((p) => monthOf(p.date) === month);
  const pays = rows(recs, "paycheck").filter((p) => p.status === "received" && monthOf(p.receivedDate || p.date) === month);
  const byId = mapById(rows(recs, "purchase"));
  const paid = sales.filter((s) => s.status !== "pending");
  const salesIncome = paid.reduce((a, s) => a + rev(s) - fee(s), 0);
  const payIncome = pays.reduce((a, p) => a + (p.receivedAmount ?? p.amount) * rate(p), 0);
  return { salesIncome, payIncome, income: salesIncome + payIncome, profit: paid.reduce((a, s) => a + profit(s, byId), 0), spent: buys.reduce((a, p) => a + buyCost(p), 0), count: sales.length, buys: buys.length, sales, paid };
}

/** Income per day for the last n days (sales net of fees + received paychecks). */
export function daily(recs, n, end = today()) {
  const out = []; const idx = new Map();
  for (let i = n - 1; i >= 0; i--) { const d = addDays(end, -i); idx.set(d, out.length); out.push({ d, v: 0 }); }
  for (const s of rows(recs, "sale")) if (s.status !== "pending" && idx.has(s.date)) out[idx.get(s.date)].v += rev(s) - fee(s);
  for (const p of rows(recs, "paycheck")) { const d = p.receivedDate || p.date; if (p.status === "received" && idx.has(d)) out[idx.get(d)].v += (p.receivedAmount ?? p.amount) * rate(p); }
  return out;
}

export function forecast(recs, days, start = 0, from = today()) {
  const end = addDays(from, days); const ev = new Map();
  const add = (d, label, v) => { if (d < from) d = from; if (d > end) return; (ev.get(d) || ev.set(d, []).get(d)).push({ label, v }); };
  for (const p of rows(recs, "paycheck")) {
    if (p.status === "received") continue;
    let d = p.date; let n = 0;
    while (d && d <= end && n++ < 60) { add(d, p.name, p.amount * rate(p)); d = nextDate(d, p.repeat); }
  }
  for (const s of rows(recs, "sale")) if (s.status === "pending") add(s.date, `Pending: ${s.item}`, rev(s) - fee(s));
  for (const b of rows(recs, "bill")) {
    let m = monthOf(from);
    for (let i = 0; i < Math.ceil(days / 28) + 2; i++, m = shiftMonth(m, 1)) { const d = `${m}-${p2(Math.min(b.day, dim(m)))}`; if (d >= from && d <= end) add(d, b.name, -b.amount * rate(b)); }
  }
  let cum = start; const out = [];
  for (let i = 0; i <= days; i++) { const d = addDays(from, i); const items = ev.get(d) || []; const delta = items.reduce((a, x) => a + x.v, 0); cum += delta; out.push({ d, delta, cum, items }); }
  return out;
}

export function groupBy(list, key, val) {
  const m = new Map();
  for (const x of list) { const k = key(x); const o = m.get(k) || { k, n: 0, v: 0 }; o.n += x.qty || 1; o.v += val(x); m.set(k, o); }
  return [...m.values()].sort((a, b) => b.v - a.v);
}

export function goalProgress(g, recs, month) { const s = summary(recs, month); const v = g.metric === "profit" ? s.profit : g.metric === "sales" ? s.count : s.income; return { v, pct: g.target > 0 ? Math.min(100, Math.max(0, (v / g.target) * 100)) : 0 }; }

const csvCell = (v) => { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v; };
export function csv(recs, month) {
  const inM = (d) => !month || monthOf(d) === month; const byId = mapById(rows(recs, "purchase"));
  const out = [["type", "date", "item", "qty", "unit", "fees", "currency", "rate", "who", "platform", "profit", "status", "note"]];
  for (const p of rows(recs, "purchase")) if (inM(p.date)) out.push(["purchase", p.date, p.item, p.qty, p.unit, p.fees || 0, p.cur || "", rate(p), p.where || "", "", "", "", p.note || ""]);
  for (const s of rows(recs, "sale")) if (inM(s.date)) out.push(["sale", s.date, s.item, s.qty, s.unit, s.fees || 0, s.cur || "", rate(s), s.buyer || "", s.platform || "", profit(s, byId).toFixed(2), s.status || "paid", s.note || ""]);
  for (const p of rows(recs, "paycheck")) if (inM(p.receivedDate || p.date)) out.push(["paycheck", p.receivedDate || p.date, p.name, 1, p.receivedAmount ?? p.amount, 0, p.cur || "", rate(p), "", "", "", p.status, ""]);
  return out.map((r) => r.map(csvCell).join(",")).join("\n");
}

/** "sold 3 diamond for 12", "bought 10 sand at 2 each", "sold 2 gem for 30 total", "todo ship order tomorrow", "paycheck 400 on 2026-12-15" */
export function parseQuick(t, now = today()) {
  t = t.trim(); let m;
  if ((m = t.match(/^(sold|sell|bought|buy)\s+(\d+(?:\.\d+)?)\s*x?\s+(.+?)\s+(?:for|at|@)\s+\$?(\d+(?:\.\d+)?)\s*(each|ea|total)?$/i))) {
    const kind = /^s/i.test(m[1]) ? "sale" : "purchase"; m[3] = m[3][0].toUpperCase() + m[3].slice(1); const qty = +m[2]; let unit = +m[4]; if (/total/i.test(m[5] || "")) unit = unit / qty;
    return { kind, data: { item: m[3], qty, unit: Math.round(unit * 1e4) / 1e4, fees: 0, date: now, ...(kind === "sale" ? { status: "paid" } : {}) } };
  }
  if ((m = t.match(/^(?:paycheck|pay|salary)\s+\$?(\d+(?:\.\d+)?)(?:\s+(?:on|at)\s+(\d{4}-\d{2}-\d{2}))?$/i))) return { kind: "paycheck", data: { name: "Paycheck", amount: +m[1], date: m[2] || now, exact: !!m[2], status: "expected", repeat: "none" } };
  if ((m = t.match(/^(?:todo|to-do|task)\s+(.+?)(?:\s+(today|tomorrow|\d{4}-\d{2}-\d{2}))?$/i))) {
    const w = (m[2] || "").toLowerCase(); const due = w === "today" ? now : w === "tomorrow" ? addDays(now, 1) : w || "";
    return { kind: "todo", data: { title: m[1], due, done: false, repeat: "none" } };
  }
  return null;
}
