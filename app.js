import * as C from "./calc.js";
import * as S from "./db.js";

const root = document.getElementById("root");
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const IC = {
  home: "M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z", trade: "M7 7h13m0 0-3-3m3 3-3 3M17 17H4m0 0 3-3m-3 3 3 3", todo: "m5 12 4.5 4.5L19 7", money: "M3 7h18v11H3zM3 11h18M16 14.5h2",
  more: "M5 12h.01M12 12h.01M19 12h.01", plus: "M12 5v14M5 12h14", chart: "M4 20V10m6 10V4m6 16v-7m4 7H2", target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L5.5 8.5 3.5 8l-1 3 2 1v1l-2 1 1 3 2-.5 1.5 1.5-.5 2 3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3-2-1z", close: "M6 6l12 12M18 6 6 18", chevL: "m15 5-7 7 7 7", chevR: "m9 5 7 7-7 7", pen: "M4 20h4L19 9l-4-4L4 16z",
};
const ic = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const LOGO = `<svg viewBox="0 0 512 512" aria-hidden="true"><path d="M148 140v232h140" fill="none" stroke="currentColor" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/><path d="M208 300l60-70 44 40 56-80" fill="none" stroke="var(--c1)" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

let cfg = S.settings();
const money = (n, cur = cfg.base) => { n = n || 0; try { return new Intl.NumberFormat(undefined, { style: "currency", currency: cur, maximumFractionDigits: Math.abs(n) >= 1000 ? 0 : 2 }).format(n); } catch { return `${cur} ${n.toFixed(2)}`; } };
const sign = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + money(Math.abs(n));
const cls = (n) => (n > 0 ? "ok" : n < 0 ? "bad" : "mute");
const mname = (m) => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo - 1, 1).toLocaleString(undefined, { month: "long", year: "numeric" }); };
const dlabel = (d) => { if (!d) return "No date"; const t = C.today(); if (d === t) return "Today"; if (d === C.addDays(t, 1)) return "Tomorrow"; if (d === C.addDays(t, -1)) return "Yesterday"; return C.parse(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: C.parse(d).getFullYear() === new Date().getFullYear() ? undefined : "numeric" }); };
const CURS = ["USD", "EUR", "GBP", "CAD", "AUD", "SEK", "NOK", "DKK", "CHF", "PLN", "JPY"];

// ---------- routing ----------
const NAV = [["home", "Overview", "home"], ["trade", "Sales & stock", "trade"], ["todo", "To-do", "todo"], ["money", "Paychecks", "money"], ["reports", "Reports", "chart"], ["goals", "Goals", "target"], ["settings", "Settings", "gear"]];
const BAR = [["home", "Home", "home"], ["trade", "Trade", "trade"], ["todo", "To-do", "todo"], ["money", "Money", "money"], ["more", "More", "more"]];
const route = () => { const p = (location.hash.replace(/^#\/?/, "") || "home").split("/"); return { page: p[0], tab: p[1] }; };
const go = (h) => { location.hash = "#/" + h; };
let reportMonth = C.shiftMonth(C.monthOf(C.today()), -1);
let installEvt = null;

// ---------- render ----------
function render() {
  cfg = S.settings(); document.documentElement.dataset.theme = cfg.theme; document.querySelector('meta[name="theme-color"]').content = cfg.theme === "cream" ? "#f3efe6" : "#1c1c1a";
  const { page, tab } = route(); const fn = PAGES[page] || PAGES.home; const out = fn(tab);
  const act = page === "more" || ["reports", "goals", "settings"].includes(page) ? "more" : page; const st = S.syncStatus.state;
  const keepY = window.scrollY;
  root.innerHTML = `<div class="app">
    <nav class="side" aria-label="Main"><div class="brand">${LOGO}Ledger</div>${NAV.map(([k, l, i]) => `<button class="nav-i" data-go="${k}" ${page === k ? 'aria-current="page"' : ""}>${ic(i)}${l}</button>`).join("")}<div class="grow"></div><button class="nav-i" data-a="quick">${ic("pen")}Quick add</button><p class="t2" style="padding:.5rem .75rem"><span class="dot" data-s="${st}"></span>${syncLabel()}</p></nav>
    <div><div class="mbar"><div class="brand">${LOGO}Ledger</div><div style="display:flex;align-items:center"><span class="t2" style="margin-right:.25rem"><span class="dot" data-s="${st}"></span></span><button class="btn-g btn-s" data-a="quick">${ic("pen")}Quick add</button></div></div>
    <main class="main" id="main"><div class="pagehead"><div><h1>${out.title}</h1>${out.sub ? `<p class="sub">${out.sub}</p>` : ""}</div></div>${out.body}</main></div>
    <nav class="bar" aria-label="Main">${BAR.map(([k, l, i]) => `<button data-go="${k}" ${act === k ? 'aria-current="page"' : ""}>${ic(i)}${l}</button>`).join("")}</nav>
    ${out.fab ? `<button class="btn fab" data-a="${out.fab[0]}" ${out.fab[2] ? `data-arg="${out.fab[2]}"` : ""}>${ic("plus")}${out.fab[1]}</button>` : ""}</div>`;
  window.scrollTo(0, keepY);
}
function syncLabel() { const s = S.syncStatus; if (!S.session()) return "Saved on this device"; return ({ ok: "Synced", syncing: "Syncing", offline: "Offline, will sync", error: "Sync problem", off: "Not synced yet" })[s.state] || ""; }
const recs = () => S.records();
const rows = (k) => C.rows(recs(), k);
const empty = (t, s) => `<div class="empty"><b>${t}</b>${s}</div>`;

function spark(vals, color = "var(--text)") {
  const max = Math.max(...vals, 0), min = Math.min(...vals, 0), rng = max - min || 1;
  const pts = vals.map((v, i) => `${(i / Math.max(vals.length - 1, 1)) * 100},${32 - ((v - min) / rng) * 30}`).join(" ");
  return `<svg class="spark" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function delta(a, b) { if (!b) return ""; const p = ((a - b) / Math.abs(b)) * 100; return `<p class="d ${cls(p)}">${p >= 0 ? "▲" : "▼"} ${Math.abs(p).toFixed(0)}% vs month before</p>`; }

// ---------- pages ----------
const PAGES = {
  home() {
    const R = recs(), T = C.today(), M = C.monthOf(T), L = C.shiftMonth(M, -1);
    const cur = C.summary(R, M), last = C.summary(R, L), prev = C.summary(R, C.shiftMonth(M, -2));
    const has = R.some((r) => !r.deleted && r.kind !== "setting");
    if (!has) return { title: "Overview", body: empty("Nothing here yet", `Tap <b style="display:inline">Quick add</b> and type something like <span class="mono">sold 3 diamond for 12</span>,<br>or add a purchase to start.`) + `<div style="text-align:center"><button class="btn" data-a="purchase">Add first purchase</button></div>` };
    const d30 = C.daily(R, 30).map((x) => x.v), stk = C.stock(rows("purchase"), rows("sale")), tied = stk.reduce((a, s) => a + s.tied, 0), stale = stk.filter((s) => s.age >= cfg.staleDays);
    const pays = rows("paycheck").filter((p) => p.status !== "received").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
    const todos = rows("todo").filter((t) => !t.done && t.due && t.due <= T).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
    const goals = rows("goal"); const fc = C.forecast(R, 30, +cfg.balance || 0);
    return { title: "Overview", sub: new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }), fab: ["quick", "Quick add"], body: `
      <div class="figs">
        <div class="fig"><p class="l">Income in ${mname(L).split(" ")[0]}</p><p class="v">${money(last.income)}</p>${delta(last.income, prev.income)}</div>
        <div class="fig"><p class="l">Income this month</p><p class="v">${money(cur.income)}</p>${spark(d30, "var(--c2)")}</div>
        <div class="fig"><p class="l">Profit this month</p><p class="v ${cls(cur.profit)}">${money(cur.profit)}</p><p class="d mute">${cur.count} sale${cur.count === 1 ? "" : "s"}</p></div>
        <div class="fig"><p class="l">Spent this month</p><p class="v">${money(cur.spent)}</p><p class="d mute">${money(tied)} sitting in stock</p></div>
      </div>
      ${stale.length ? `<div class="msg" style="margin-top:1rem"><span class="warn">${stale.length} item${stale.length > 1 ? "s" : ""} unsold for ${cfg.staleDays}+ days.</span> <button class="btn-g btn-s" data-go="trade/stock" style="margin-left:.5rem">See stock</button></div>` : ""}
      ${goals.length ? `<section class="sec"><div class="sec-h"><h2>Goals this month</h2></div>${goals.map((g) => { const p = C.goalProgress(g, R, M); return `<div style="margin-bottom:1rem"><div style="display:flex;justify-content:space-between"><span>${e(g.title)}</span><span class="mono mute">${g.metric === "sales" ? p.v : money(p.v)} / ${g.metric === "sales" ? g.target : money(g.target)}</span></div><div class="bar-t"><i style="width:${p.pct}%"></i></div></div>`; }).join("")}</section>` : ""}
      <section class="sec"><div class="sec-h"><h2>Next paychecks</h2><button class="btn-text mute" data-go="money">All</button></div>
        ${pays.length ? pays.map(payRow).join("") : `<p class="mute">None planned. Add one under Money.</p>`}</section>
      <section class="sec"><div class="sec-h"><h2>Due now</h2><button class="btn-text mute" data-go="todo">All</button></div>
        ${todos.length ? todos.map(todoRow).join("") : `<p class="mute">Nothing due today.</p>`}</section>
      <section class="sec"><div class="sec-h"><h2>Next 30 days</h2><button class="btn-text mute" data-go="money/forecast">Details</button></div>${forecastChart(fc)}</section>` };
  },

  trade(tab = "sales") {
    const R = recs(), buys = rows("purchase"), sales = rows("sale"), by = C.mapById(buys);
    const seg = `<div class="seg" role="tablist">${[["sales", "Sales"], ["buys", "Purchases"], ["stock", "Stock"]].map(([k, l]) => `<button aria-pressed="${tab === k}" data-go="trade/${k}">${l}</button>`).join("")}</div>`;
    const search = `<input class="input" type="search" placeholder="Search" data-search style="margin-bottom:.5rem" aria-label="Search">`;
    if (tab === "buys") return { title: "Purchases", fab: ["purchase", "Purchase"], body: seg + search + (buys.length ? buys.sort((a, b) => b.date.localeCompare(a.date)).map((p) => `<div class="row tap" data-a="purchase" data-id="${p.id}" data-q="${e((p.item + " " + (p.where || "")).toLowerCase())}"><div class="fill"><p class="t1 trunc">${p.qty} × ${e(p.item)}</p><p class="t2 trunc">${e(p.where || "")}${p.where ? " · " : ""}${dlabel(p.date)}</p></div><div class="r mono">${money(C.buyCost(p))}</div></div>`).join("") : empty("No purchases yet", "Record what you buy, with the exact price.")) };
    if (tab === "stock") { const st = C.stock(buys, sales); return { title: "Stock", sub: `${money(st.reduce((a, s) => a + s.tied, 0))} tied up in unsold items`, body: seg + search + (st.length ? st.map((s) => `<div class="row" data-q="${e(s.item.toLowerCase())}"><div class="fill"><p class="t1 trunc">${s.left} × ${e(s.item)}${s.age >= cfg.staleDays ? `<span class="pill warn">${s.age} days</span>` : ""}</p><p class="t2 trunc">Bought ${dlabel(s.date)} · ${money(C.unitCost(s))} each · ${money(s.tied)} tied up</p></div><button class="btn-g btn-s" data-a="sale" data-from="${s.id}">Sell</button></div>`).join("") : empty("Nothing in stock", "Items you bought and haven't sold show up here.")) }; }
    return { title: "Sales", fab: ["sale", "Sale"], body: seg + search + (sales.length ? sales.sort((a, b) => b.date.localeCompare(a.date)).map((s) => { const p = C.profit(s, by); return `<div class="row tap" data-a="sale" data-id="${s.id}" data-q="${e((s.item + " " + (s.buyer || "") + " " + (s.platform || "")).toLowerCase())}"><div class="fill"><p class="t1 trunc">${s.qty} × ${e(s.item)}${s.status === "pending" ? '<span class="pill warn">pending</span>' : ""}</p><p class="t2 trunc">${[s.buyer, s.platform, dlabel(s.date)].filter(Boolean).map(e).join(" · ")}</p></div><div class="r"><p class="mono">${money(C.rev(s) - C.fee(s))}</p>${s.purchaseId ? `<p class="t2 mono ${cls(p)}">${sign(p)} profit</p>` : `<p class="t2">no cost linked</p>`}</div></div>`; }).join("") : empty("No sales yet", "Record each sale and link it to what you bought.")) };
  },

  todo() {
    const all = rows("todo"), T = C.today(); const open = all.filter((t) => !t.done).sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
    const done = all.filter((t) => t.done).sort((a, b) => (b.doneAt || "").localeCompare(a.doneAt || "")).slice(0, 15);
    return { title: "To-do", sub: `${open.length} open${open.filter((t) => t.due && t.due < T).length ? `, <span class="bad">${open.filter((t) => t.due < T).length} overdue</span>` : ""}`, fab: ["todo", "Task"], body: (open.length ? open.map(todoRow).join("") : empty("All clear", "Add what you need to do.")) + (done.length ? `<section class="sec"><h2>Done</h2>${done.map(todoRow).join("")}</section>` : "") };
  },

  money(tab = "pay") {
    const seg = `<div class="seg">${[["pay", "Paychecks"], ["bills", "Bills"], ["forecast", "Forecast"]].map(([k, l]) => `<button aria-pressed="${tab === k}" data-go="money/${k}">${l}</button>`).join("")}</div>`;
    if (tab === "bills") { const b = rows("bill").sort((a, c) => a.day - c.day); return { title: "Bills", sub: "Monthly costs. They reduce your forecast.", fab: ["bill", "Bill"], body: seg + (b.length ? b.map((x) => `<div class="row tap" data-a="bill" data-id="${x.id}"><div class="fill"><p class="t1">${e(x.name)}</p><p class="t2">Every month on the ${x.day}${["th", "st", "nd", "rd"][x.day % 10 > 3 || [11, 12, 13].includes(x.day) ? 0 : x.day % 10]}</p></div><div class="r mono">${money(x.amount * (x.rate || 1))}</div></div>`).join("") : empty("No bills", "Add rent, subscriptions and other fixed costs.")) }; }
    if (tab === "forecast") {
      const fc = C.forecast(recs(), 45, +cfg.balance || 0), low = fc.reduce((m, x) => (x.cum < m.cum ? x : m), fc[0]); const ev = fc.filter((x) => x.items.length);
      return { title: "Forecast", sub: `Next 45 days from a balance of ${money(+cfg.balance || 0)}. Change it in Settings.`, body: seg + forecastChart(fc) + `<p style="margin:1rem 0">${low.cum < 0 ? `<span class="bad">Tight spot:</span> you'd dip to ${money(low.cum)} on ${dlabel(low.d)}.` : `Lowest point is ${money(low.cum)} on ${dlabel(low.d)}.`}</p>` + (ev.length ? ev.map((x) => x.items.map((i) => `<div class="row"><div class="fill"><p class="t1 trunc">${e(i.label)}</p><p class="t2">${dlabel(x.d)}</p></div><div class="r mono ${cls(i.v)}">${sign(i.v)}</div></div>`).join("")).join("") : empty("Nothing planned", "Add paychecks and bills to see your cash flow.")) };
    }
    const ex = rows("paycheck").filter((p) => p.status !== "received").sort((a, b) => a.date.localeCompare(b.date)), rc = rows("paycheck").filter((p) => p.status === "received").sort((a, b) => (b.receivedDate || "").localeCompare(a.receivedDate || "")).slice(0, 12);
    return { title: "Paychecks", fab: ["paycheck", "Paycheck"], body: seg + `<h2>Expected</h2>` + (ex.length ? ex.map(payRow).join("") : `<p class="mute">Nothing expected. Add the next one.</p>`) + (rc.length ? `<section class="sec"><h2>Received</h2>${rc.map((p) => `<div class="row tap" data-a="paycheck" data-id="${p.id}"><div class="fill"><p class="t1">${e(p.name)}</p><p class="t2">${dlabel(p.receivedDate)}${p.receivedAmount != null && p.receivedAmount !== p.amount ? ` · expected ${money(p.amount * (p.rate || 1))}` : ""}</p></div><div class="r mono ok">${money((p.receivedAmount ?? p.amount) * (p.rate || 1))}</div></div>`).join("")}</section>` : "") };
  },

  reports() {
    const R = recs(), M = reportMonth, s = C.summary(R, M), by = C.mapById(rows("purchase")), prev = C.summary(R, C.shiftMonth(M, -1));
    const items = C.groupBy(s.paid, (x) => x.item.trim().toLowerCase(), (x) => C.profit(x, by)), plats = C.groupBy(s.paid, (x) => x.platform || "Other", (x) => C.rev(x) - C.fee(x));
    const label = (k) => (s.paid.find((x) => x.item.trim().toLowerCase() === k) || { item: k }).item;
    return { title: "Reports", body: `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:.5rem"><button class="btn-g btn-s" data-a="rm" data-n="-1" aria-label="Previous month">${ic("chevL")}</button><b>${mname(M)}</b><button class="btn-g btn-s" data-a="rm" data-n="1" aria-label="Next month" ${M >= C.monthOf(C.today()) ? "disabled" : ""}>${ic("chevR")}</button></div>
      <div class="figs"><div class="fig"><p class="l">Income</p><p class="v">${money(s.income)}</p>${delta(s.income, prev.income)}</div><div class="fig"><p class="l">Profit</p><p class="v ${cls(s.profit)}">${money(s.profit)}</p></div><div class="fig"><p class="l">Sales income</p><p class="v">${money(s.salesIncome)}</p><p class="d mute">${s.count} sales</p></div><div class="fig"><p class="l">Paychecks</p><p class="v">${money(s.payIncome)}</p><p class="d mute">Spent ${money(s.spent)} on ${s.buys} purchases</p></div></div>
      <section class="sec"><h2>Best sellers by profit</h2>${items.length ? items.slice(0, 8).map((x) => `<div class="row"><div class="fill t1 trunc">${e(label(x.k))}</div><div class="t2">${x.n} sold</div><div class="r mono ${cls(x.v)}" style="min-width:5rem">${sign(x.v)}</div></div>`).join("") : `<p class="mute">No sales this month.</p>`}</section>
      <section class="sec"><h2>By platform</h2>${plats.length ? plats.map((x) => `<div class="row"><div class="fill t1">${e(x.k)}</div><div class="t2">${x.n} sold</div><div class="r mono" style="min-width:5rem">${money(x.v)}</div></div>`).join("") : `<p class="mute">No sales this month.</p>`}</section>
      <section class="sec" style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="btn" data-a="share">Share report</button><button class="btn-g" data-a="csv" data-m="${M}">Export month (CSV)</button><button class="btn-g" data-a="csv">Export everything</button></section>` };
  },

  goals() {
    const g = rows("goal"), M = C.monthOf(C.today());
    return { title: "Goals", sub: "Progress resets each month.", fab: ["goal", "Goal"], body: g.length ? g.map((x) => { const p = C.goalProgress(x, recs(), M); return `<div class="row tap" data-a="goal" data-id="${x.id}" style="display:block"><div style="display:flex;justify-content:space-between"><span class="t1">${e(x.title)}</span><span class="mono mute">${x.metric === "sales" ? p.v : money(p.v)} / ${x.metric === "sales" ? x.target : money(x.target)}</span></div><div class="bar-t"><i style="width:${p.pct}%"></i></div></div>`; }).join("") : empty("No goals", "Set a monthly target for income, profit or number of sales.") };
  },

  more() { return { title: "More", body: [["reports", "Reports", "Monthly numbers, best sellers, CSV export", "chart"], ["goals", "Goals", "Monthly targets", "target"], ["settings", "Settings", "Currency, sync, lock, backup", "gear"]].map(([k, l, s, i]) => `<button class="row" data-go="${k}"><span style="width:22px;display:grid">${ic(i)}</span><div class="fill"><p class="t1">${l}</p><p class="t2">${s}</p></div>${ic("chevR").replace("<svg", '<svg width="18" height="18"')}</button>`).join("") }; },

  settings() {
    const ses = S.session(), c = S.cfg(), pin = S.getMeta("pin", null), st = S.syncStatus;
    const nat = "Notification" in window ? Notification.permission : "denied";
    return { title: "Settings", body: `
      <form class="form" data-f="prefs"><h2>General</h2>
        <div class="two"><label class="fld"><span>Main currency</span><select class="input" name="base">${[...new Set([cfg.base, ...CURS])].map((x) => `<option ${x === cfg.base ? "selected" : ""}>${x}</option>`).join("")}</select></label>
        <label class="fld"><span>Theme</span><select class="input" name="theme"><option value="dark" ${cfg.theme === "dark" ? "selected" : ""}>Dark</option><option value="cream" ${cfg.theme === "cream" ? "selected" : ""}>Cream</option></select></label></div>
        <div class="two"><label class="fld"><span>Flag unsold stock after (days)</span><input class="input" name="staleDays" type="number" min="1" value="${cfg.staleDays}"></label>
        <label class="fld"><span>Cash on hand (for forecast)</span><input class="input" name="balance" type="number" step="any" value="${cfg.balance}"></label></div>
        <div><button class="btn">Save</button></div></form>
      <section class="sec form"><h2>Sync with Supabase</h2><p class="mute">Optional. Without it everything stays on this phone. With it your data is also backed up and shared between your devices.</p>
        <p><span class="dot" data-s="${st.state}"></span>${syncLabel()}${st.at ? ` · last ${st.at.toLocaleTimeString()}` : ""}${st.error ? `<br><span class="bad">${e(st.error)}</span>` : ""}</p>
        <form class="form" data-f="sb"><label class="fld"><span>Project URL</span><input class="input" name="url" placeholder="https://xxxx.supabase.co" value="${e(c.url)}" autocapitalize="off" autocomplete="off"></label>
          <label class="fld"><span>Publishable (anon) key</span><input class="input" name="key" value="${e(c.key)}" autocapitalize="off" autocomplete="off"></label>
          ${ses ? `<p>Signed in as <b>${e(ses.email)}</b></p><div style="display:flex;gap:.5rem"><button class="btn" name="do" value="sync">Sync now</button><button class="btn-g" name="do" value="out">Sign out</button></div>` : `<label class="fld"><span>Email</span><input class="input" name="email" type="email" autocomplete="email"></label><label class="fld"><span>Password</span><input class="input" name="pw" type="password" autocomplete="current-password"></label><div style="display:flex;gap:.5rem"><button class="btn" name="do" value="in">Sign in</button><button class="btn-g" name="do" value="up">Create account</button></div>`}</form></section>
      <section class="sec form"><h2>Reminders</h2><p class="mute">Notifies you when you open the app about to-dos due or overdue and paychecks due or late.</p><div><button class="btn-g" data-a="notify">${cfg.remind && nat === "granted" ? "Reminders on. Turn off" : "Turn on reminders"}</button></div></section>
      <section class="sec form"><h2>App lock</h2><p class="mute">Ask for a PIN when the app opens and after it has been in the background for a minute.</p><div><button class="btn-g" data-a="pin">${pin ? "Change or remove PIN" : "Set a PIN"}</button></div></section>
      <section class="sec form"><h2>Backup</h2><div style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="btn-g" data-a="backup">Save backup file</button><label class="btn-g" style="cursor:pointer">Restore from file<input type="file" accept=".json,application/json" data-restore hidden></label></div></section>
      ${installEvt ? `<section class="sec"><button class="btn" data-a="install">Install app</button></section>` : ""}
      <section class="sec"><button class="btn-g btn-d" data-a="wipe">Delete data on this device</button><p class="t2" style="margin-top:.5rem">Data already synced stays in Supabase.</p></section>` };
  },
};

function forecastChart(fc) {
  const vals = fc.map((x) => x.cum), max = Math.max(...vals, 0), min = Math.min(...vals, 0), rng = max - min || 1, y = (v) => 8 + (1 - (v - min) / rng) * 124, W = 300;
  const pts = fc.map((x, i) => `${(i / (fc.length - 1)) * W},${y(x.cum).toFixed(1)}`).join(" "), neg = min < 0;
  return `<svg class="chart" viewBox="0 0 ${W} 140" preserveAspectRatio="none" role="img" aria-label="Projected cash over the next days"><line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="var(--border)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/><polyline points="${pts}" fill="none" stroke="${neg ? "var(--warn)" : "var(--c2)"}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg><div style="display:flex;justify-content:space-between" class="t2"><span>${dlabel(fc[0].d)}</span><span class="mono ${cls(vals.at(-1))}">${money(vals.at(-1))}</span><span>${dlabel(fc.at(-1).d)}</span></div>`;
}
function payRow(p) {
  const late = p.date < C.today();
  return `<div class="row"><div class="fill tap" data-a="paycheck" data-id="${p.id}" style="cursor:pointer"><p class="t1 trunc">${e(p.name)}${p.exact ? "" : '<span class="pill">estimate</span>'}${late ? '<span class="pill warn">late</span>' : ""}</p><p class="t2">${p.exact ? "" : "around "}${dlabel(p.date)}${p.repeat && p.repeat !== "none" ? ` · ${p.repeat}` : ""}</p></div><div class="r mono">${money(p.amount * (p.rate || 1))}</div><button class="btn btn-s" data-a="confirm" data-id="${p.id}">Got it</button></div>`;
}
function todoRow(t) {
  const T = C.today(), od = !t.done && t.due && t.due < T;
  return `<div class="row"><button class="circ" ${t.done ? "data-on" : ""} data-a="tick" data-id="${t.id}" aria-label="${t.done ? "Mark not done" : "Mark done"}">${t.done ? ic("todo") : ""}</button><div class="fill tap" data-a="todo" data-id="${t.id}" style="cursor:pointer"><p class="t1 trunc" ${t.done ? 'style="text-decoration:line-through;opacity:.6"' : ""}>${e(t.title)}</p><p class="t2 ${od ? "bad" : ""}">${t.due ? dlabel(t.due) : "No date"}${t.repeat && t.repeat !== "none" ? ` · repeats ${t.repeat}` : ""}</p></div></div>`;
}

// ---------- sheets & forms ----------
function toast(m) { document.querySelector(".toast")?.remove(); const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 2600); }
function sheet({ title, body, submit = "Save", onSubmit, onDelete, delLabel = "Delete" }) {
  closeSheet(); const sc = document.createElement("div"); sc.className = "scrim"; sc.dataset.sheet = ""; const sh = document.createElement("div"); sh.className = "sheet"; sh.dataset.sheet = ""; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", title);
  sh.innerHTML = `<div class="sheet-h"><h2>${e(title)}</h2><button class="btn-g btn-s" data-close aria-label="Close">${ic("close")}</button></div><form class="form" novalidate><div data-err></div>${body}<div style="display:flex;gap:.5rem">${onSubmit ? `<button class="btn" style="flex:1">${submit}</button>` : ""}${onDelete ? `<button type="button" class="btn-g btn-d" data-del>${delLabel}</button>` : ""}</div></form>`;
  document.body.append(sc, sh); sc.onclick = closeSheet; sh.querySelector("[data-close]").onclick = closeSheet;
  const form = sh.querySelector("form"), err = (m) => { sh.querySelector("[data-err]").innerHTML = m ? `<p class="msg bad" role="alert">${e(m)}</p>` : ""; };
  form.onsubmit = async (ev) => { ev.preventDefault(); const r = await onSubmit?.(new FormData(form), form); if (typeof r === "string") err(r); else closeSheet(); };
  if (onDelete) sh.querySelector("[data-del]").onclick = async () => { if (confirm(`${delLabel}?`)) { await onDelete(); closeSheet(); } };
  sh.addEventListener("change", (ev) => { if (ev.target.name === "cur") sh.querySelectorAll(".ratefld").forEach((x) => (x.hidden = ev.target.value === cfg.base)); });
  sh.querySelector("input:not([type=hidden]),select")?.focus({ preventScroll: true }); return sh;
}
const closeSheet = () => { const n = document.querySelectorAll("[data-sheet]"); n.forEach((x) => x.remove()); if (n.length) render(); };
const v = (x) => (x == null ? "" : e(x));
const fld = (label, name, val, o = "") => `<label class="fld"><span>${label}</span><input class="input" name="${name}" value="${v(val)}" ${o}></label>`;
const sel = (label, name, val, opts) => `<label class="fld"><span>${label}</span><select class="input" name="${name}">${opts.map(([k, l]) => `<option value="${e(k)}" ${k === val ? "selected" : ""}>${e(l)}</option>`).join("")}</select></label>`;
const curFld = (d = {}) => `<div class="two"><label class="fld"><span>Currency</span><select class="input" name="cur">${[...new Set([cfg.base, ...CURS])].map((x) => `<option ${x === (d.cur || cfg.base) ? "selected" : ""}>${x}</option>`).join("")}</select></label><label class="fld ratefld" ${(d.cur || cfg.base) === cfg.base ? "hidden" : ""}><span>1 unit = ? ${cfg.base}</span><input class="input" name="rate" type="number" step="any" inputmode="decimal" value="${v(d.rate)}"></label></div>`;
const num = (fd, k) => { const x = parseFloat(String(fd.get(k) ?? "").replace(",", ".")); return Number.isFinite(x) ? x : NaN; };
const cr = (fd) => { const cur = fd.get("cur") || cfg.base; return cur === cfg.base ? { cur } : { cur, rate: num(fd, "rate") }; };
const names = () => [...new Set([...rows("purchase"), ...rows("sale")].map((x) => x.item))].sort();
const datalist = () => `<datalist id="items">${names().map((n) => `<option value="${e(n)}">`).join("")}</datalist>`;
const badCur = (o) => (o.cur && o.cur !== cfg.base && !(o.rate > 0) ? "Enter the exchange rate for this currency." : "");

async function shrink(file) { const img = await createImageBitmap(file); const s = Math.min(1, 900 / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.7); }

function saleSheet(id, fromId) {
  const d = id ? S.get(id) : {}; const buys = rows("purchase"), sales = rows("sale"), stk = C.stock(buys, sales); const pre = fromId ? stk.find((x) => x.id === fromId) : null;
  const opts = [["", "Not linked (no cost counted)"], ...stk.map((s) => [s.id, `${s.left} × ${s.item} (${dlabel(s.date)})`])];
  if (d.purchaseId && !stk.some((s) => s.id === d.purchaseId)) { const p = buys.find((x) => x.id === d.purchaseId); if (p) opts.push([p.id, `${p.item} (${dlabel(p.date)})`]); }
  sheet({ title: id ? "Edit sale" : "New sale", body: datalist() + fld("Item", "item", d.item ?? pre?.item, 'list="items" required autocomplete="off"') + `<div class="two">${fld("Quantity", "qty", d.qty ?? pre?.left ?? 1, 'type="number" step="any" inputmode="decimal"')}${fld("Price each", "unit", d.unit, 'type="number" step="any" inputmode="decimal"')}</div><div class="two">${fld("Fees", "fees", d.fees || "", 'type="number" step="any" inputmode="decimal" placeholder="0"')}${fld("Date", "date", d.date ?? C.today(), 'type="date"')}</div><div class="two">${fld("Buyer", "buyer", d.buyer)}${fld("Platform", "platform", d.platform, 'placeholder="Eldorado, Discord…"')}</div>` + sel("Payment", "status", d.status || "paid", [["paid", "Paid"], ["pending", "Waiting for payment"]]) + sel("Bought as", "purchaseId", d.purchaseId ?? fromId ?? "", opts) + curFld(d) + fld("Note", "note", d.note),
    onSubmit: async (fd) => { const o = { item: fd.get("item").trim(), qty: num(fd, "qty"), unit: num(fd, "unit"), fees: num(fd, "fees") || 0, date: fd.get("date") || C.today(), buyer: fd.get("buyer").trim(), platform: fd.get("platform").trim(), status: fd.get("status"), purchaseId: fd.get("purchaseId") || null, note: fd.get("note").trim(), ...cr(fd) };
      if (!o.item) return "Enter the item name."; if (!(o.qty > 0)) return "Quantity must be more than 0."; if (!(o.unit >= 0)) return "Enter the price."; if (badCur(o)) return badCur(o);
      if (o.purchaseId) { const s = stk.find((x) => x.id === o.purchaseId); const own = id && d.purchaseId === o.purchaseId ? d.qty : 0; const left = (s ? s.left : 0) + own; if (o.qty > left) return `Only ${left} left of that purchase.`; }
      await S.put("sale", o, id); toast(id ? "Sale updated" : "Sale added"); }, onDelete: id ? () => S.remove(id) : null });
}
function buySheet(id) {
  const d = id ? S.get(id) : {}; let photo = d.photo || null;
  const sh = sheet({ title: id ? "Edit purchase" : "New purchase", body: datalist() + fld("Item", "item", d.item, 'list="items" required autocomplete="off"') + `<div class="two">${fld("Quantity", "qty", d.qty ?? 1, 'type="number" step="any" inputmode="decimal"')}${fld("Price each", "unit", d.unit, 'type="number" step="any" inputmode="decimal"')}</div><div class="two">${fld("Fees / shipping", "fees", d.fees || "", 'type="number" step="any" inputmode="decimal" placeholder="0"')}${fld("Date", "date", d.date ?? C.today(), 'type="date"')}</div>` + fld("Bought from", "where", d.where) + curFld(d) + fld("Note", "note", d.note) + `<label class="fld"><span>Receipt photo</span><input class="input" type="file" accept="image/*" name="pic" style="padding-top:.5rem"></label><div data-pv>${photo ? `<img class="photo" src="${photo}" alt="Receipt">` : ""}</div>`,
    onSubmit: async (fd) => { const f = fd.get("pic"); if (f && f.size) photo = await shrink(f); const o = { item: fd.get("item").trim(), qty: num(fd, "qty"), unit: num(fd, "unit"), fees: num(fd, "fees") || 0, date: fd.get("date") || C.today(), where: fd.get("where").trim(), note: fd.get("note").trim(), photo, ...cr(fd) };
      if (!o.item) return "Enter the item name."; if (!(o.qty > 0)) return "Quantity must be more than 0."; if (!(o.unit >= 0)) return "Enter the price you paid."; if (badCur(o)) return badCur(o);
      if (id) { const sold = rows("sale").filter((s) => s.purchaseId === id).reduce((a, s) => a + s.qty, 0); if (o.qty < sold) return `You already sold ${sold} from this purchase.`; }
      await S.put("purchase", o, id); toast(id ? "Purchase updated" : "Purchase added"); },
    onDelete: id ? async () => { for (const s of rows("sale").filter((x) => x.purchaseId === id)) await S.patch(s.id, { purchaseId: null }); await S.remove(id); } : null });
}
function todoSheet(id) {
  const d = id ? S.get(id) : {};
  sheet({ title: id ? "Edit task" : "New task", body: fld("Task", "title", d.title, "required") + `<div class="two">${fld("Due", "due", d.due, 'type="date"')}${sel("Repeat", "repeat", d.repeat || "none", [["none", "Never"], ["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"]])}</div>` + fld("Note", "note", d.note),
    onSubmit: async (fd) => { const t = fd.get("title").trim(); if (!t) return "Enter what you need to do."; const rep = fd.get("repeat"); const due = fd.get("due"); if (rep !== "none" && !due) return "Pick a due date for a repeating task."; await S.put("todo", { ...d, title: t, due, repeat: rep, note: fd.get("note").trim(), done: d.done || false }, id); toast("Task saved"); }, onDelete: id ? () => S.remove(id) : null });
}
function paySheet(id) {
  const d = id ? S.get(id) : {};
  sheet({ title: id ? "Edit paycheck" : "New paycheck", body: fld("Name", "name", d.name ?? "Paycheck", "required") + `<div class="two">${fld(d.exact === false ? "Estimated amount" : "Amount", "amount", d.amount, 'type="number" step="any" inputmode="decimal"')}${fld("Date", "date", d.date ?? C.today(), 'type="date"')}</div><label class="chk"><input type="checkbox" name="exact" ${d.exact === false ? "" : "checked"}>I know the exact date</label>` + sel("Repeats", "repeat", d.repeat || "none", [["none", "Once"], ["weekly", "Weekly"], ["biweekly", "Every 2 weeks"], ["monthly", "Monthly"]]) + curFld(d),
    onSubmit: async (fd) => { const o = { ...d, name: fd.get("name").trim(), amount: num(fd, "amount"), date: fd.get("date"), exact: fd.get("exact") === "on", repeat: fd.get("repeat"), status: d.status || "expected", ...cr(fd) }; if (!o.name) return "Enter a name."; if (!(o.amount >= 0)) return "Enter the amount."; if (!o.date) return "Pick a date."; if (badCur(o)) return badCur(o); await S.put("paycheck", o, id); toast("Paycheck saved"); }, onDelete: id ? () => S.remove(id) : null });
}
function confirmSheet(id) {
  const p = S.get(id), T = C.today();
  sheet({ title: "Confirm paycheck", submit: "Mark received", body: `<p class="mute">${e(p.name)}, ${p.exact ? "due" : "expected around"} ${dlabel(p.date)}. Expected ${money(p.amount * (p.rate || 1))}.</p><div class="two">${fld("Amount you got", "got", p.amount, 'type="number" step="any" inputmode="decimal"')}${fld("Date received", "on", p.date <= T ? p.date : T, 'type="date"')}</div>`,
    onSubmit: async (fd) => { const got = num(fd, "got"); if (!(got >= 0)) return "Enter the amount you received."; await S.put("paycheck", { ...p, status: "received", receivedAmount: got, receivedDate: fd.get("on") || T }, id); if (p.repeat && p.repeat !== "none") await S.put("paycheck", { name: p.name, amount: p.amount, date: C.nextDate(p.date, p.repeat), exact: p.exact, repeat: p.repeat, status: "expected", cur: p.cur, rate: p.rate }); toast(got === p.amount ? "Paycheck received" : `Received ${sign(got - p.amount)} vs expected`); } });
}
function billSheet(id) {
  const d = id ? S.get(id) : {};
  sheet({ title: id ? "Edit bill" : "New bill", body: fld("Name", "name", d.name, "required") + `<div class="two">${fld("Amount", "amount", d.amount, 'type="number" step="any" inputmode="decimal"')}${fld("Day of month", "day", d.day ?? 1, 'type="number" min="1" max="31"')}</div>` + curFld(d),
    onSubmit: async (fd) => { const o = { name: fd.get("name").trim(), amount: num(fd, "amount"), day: Math.round(num(fd, "day")), ...cr(fd) }; if (!o.name) return "Enter a name."; if (!(o.amount >= 0)) return "Enter the amount."; if (!(o.day >= 1 && o.day <= 31)) return "Day must be 1 to 31."; if (badCur(o)) return badCur(o); await S.put("bill", o, id); toast("Bill saved"); }, onDelete: id ? () => S.remove(id) : null });
}
function goalSheet(id) {
  const d = id ? S.get(id) : {};
  sheet({ title: id ? "Edit goal" : "New goal", body: fld("Name", "title", d.title, 'required placeholder="Earn 1,000 this month"') + `<div class="two">${sel("Measure", "metric", d.metric || "income", [["income", "Income"], ["profit", "Profit"], ["sales", "Number of sales"]])}${fld("Target", "target", d.target, 'type="number" step="any" inputmode="decimal"')}</div>`,
    onSubmit: async (fd) => { const o = { title: fd.get("title").trim(), metric: fd.get("metric"), target: num(fd, "target") }; if (!o.title) return "Enter a name."; if (!(o.target > 0)) return "Target must be more than 0."; await S.put("goal", o, id); toast("Goal saved"); }, onDelete: id ? () => S.remove(id) : null });
}
function quickSheet() {
  const sh = sheet({ title: "Quick add", submit: "Add", body: `<label class="fld"><span>Type it</span><input class="input" name="q" autocomplete="off" autocapitalize="off" placeholder="sold 3 diamond for 12" style="height:3rem"></label><div data-pv class="mute" style="min-height:3.5rem"></div><p class="t2">Examples: <span class="mono">bought 10 sand at 2 each</span> · <span class="mono">sold 2 gem for 30 total</span> · <span class="mono">todo ship order tomorrow</span> · <span class="mono">paycheck 400 on 2026-12-15</span></p>`,
    onSubmit: async (fd) => { const p = C.parseQuick(fd.get("q")); if (!p) return "Couldn't read that. Try: sold 3 diamond for 12"; await S.put(p.kind, p.data); toast(`${p.kind[0].toUpperCase() + p.kind.slice(1)} added`); } });
  const q = sh.querySelector("[name=q]"), pv = sh.querySelector("[data-pv]");
  q.addEventListener("input", () => { const p = C.parseQuick(q.value); pv.innerHTML = !q.value ? "" : p ? `<b style="color:var(--text)">${p.kind === "sale" ? "Sale" : p.kind === "purchase" ? "Purchase" : p.kind === "todo" ? "Task" : "Paycheck"}:</b> ${e(p.data.item || p.data.title || p.data.name)}${p.data.qty ? ` · ${p.data.qty} × ${money(p.data.unit)}` : ""}${p.kind === "paycheck" ? ` · ${money(p.data.amount)} on ${dlabel(p.data.date)}` : ""}${p.data.due ? ` · ${dlabel(p.data.due)}` : ""}` : "Keep typing…"; });
  q.focus();
}

// ---------- security, reminders, files ----------
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
let hiddenAt = 0;
function lockScreen() {
  const pin = S.getMeta("pin", null); if (!pin || document.querySelector(".lock")) return;
  const d = document.createElement("div"); d.className = "lock"; d.innerHTML = `<div class="brand" style="justify-content:center;padding:0">${LOGO}Ledger</div><label class="fld"><span>Enter your PIN</span><input class="input" type="password" inputmode="numeric" autocomplete="off" maxlength="${pin.len}" aria-label="PIN"></label><p class="bad" data-m></p>`;
  document.body.append(d); const i = d.querySelector("input"); i.focus();
  i.oninput = async () => { if (i.value.length === pin.len) { if ((await sha(pin.salt + i.value)) === pin.hash) d.remove(); else { d.querySelector("[data-m]").textContent = "Wrong PIN"; i.value = ""; } } };
}
document.addEventListener("visibilitychange", () => { if (document.hidden) hiddenAt = Date.now(); else { if (hiddenAt && Date.now() - hiddenAt > 60000) lockScreen(); S.syncNow(); remind(); } });
async function remind(force) {
  if (!cfg.remind || !("Notification" in window) || Notification.permission !== "granted") return;
  const T = C.today(); if (!force && S.getMeta("lastNotify") === T) return;
  const td = rows("todo").filter((t) => !t.done && t.due && t.due <= T).length, pd = rows("paycheck").filter((p) => p.status !== "received" && p.date <= T);
  const bits = [td && `${td} task${td > 1 ? "s" : ""} due`, pd.length && `${pd.length} paycheck${pd.length > 1 ? "s" : ""} due: ${pd.map((p) => p.name).join(", ")}`].filter(Boolean); if (!bits.length) return;
  await S.setMeta("lastNotify", T); const reg = await navigator.serviceWorker?.getRegistration(); const o = { body: bits.join(". "), icon: "icon-192.png", tag: "ledger-due" };
  reg ? reg.showNotification("Ledger", o) : new Notification("Ledger", o);
}
function download(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

// ---------- events ----------
const A = {
  quick: quickSheet, sale: (el) => saleSheet(el.dataset.id, el.dataset.from), purchase: (el) => buySheet(el.dataset.id), todo: (el) => todoSheet(el.dataset.id), paycheck: (el) => paySheet(el.dataset.id), bill: (el) => billSheet(el.dataset.id), goal: (el) => goalSheet(el.dataset.id), confirm: (el) => confirmSheet(el.dataset.id),
  async tick(el) { const t = S.get(el.dataset.id); if (!t.done) { await S.put("todo", { ...t, done: true, doneAt: new Date().toISOString() }, el.dataset.id); if (t.repeat && t.repeat !== "none" && t.due) await S.put("todo", { title: t.title, due: C.nextDate(t.due, t.repeat), repeat: t.repeat, note: t.note, done: false }); toast(t.repeat !== "none" ? "Done. Next one added" : "Done"); } else await S.put("todo", { ...t, done: false, doneAt: null }, el.dataset.id); },
  rm(el) { reportMonth = C.shiftMonth(reportMonth, +el.dataset.n); render(); },
  csv(el) { const m = el.dataset.m; download(`ledger-${m || "all"}.csv`, C.csv(recs(), m), "text/csv"); },
  async share() { const s = C.summary(recs(), reportMonth); const t = `Ledger ${mname(reportMonth)}\nIncome ${money(s.income)} (sales ${money(s.salesIncome)}, paychecks ${money(s.payIncome)})\nProfit ${money(s.profit)}\nSpent ${money(s.spent)}\n${s.count} sales`; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast("Copied"); } } catch { /* cancelled */ } },
  async backup() { download(`ledger-backup-${C.today()}.json`, await S.exportAll(), "application/json"); },
  async notify() { if (cfg.remind) { await S.saveSettings({ remind: false }); return toast("Reminders off"); } if (!("Notification" in window)) return toast("This browser can't show notifications."); const p = await Notification.requestPermission(); if (p !== "granted") return toast("Notifications are blocked for this app."); await S.saveSettings({ remind: true }); toast("Reminders on"); remind(true); },
  pin() { const has = S.getMeta("pin", null); sheet({ title: "App lock", submit: "Save PIN", body: `<label class="fld"><span>New PIN (4 to 8 digits)</span><input class="input" name="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label>`, onSubmit: async (fd) => { const p = fd.get("pin"); if (!/^\d{4,8}$/.test(p)) return "Use 4 to 8 digits."; const salt = crypto.randomUUID(); await S.setMeta("pin", { salt, hash: await sha(salt + p), len: p.length }); toast("PIN set"); render(); }, onDelete: has ? async () => { await S.delMeta("pin"); render(); } : null, delLabel: "Remove PIN" }); },
  async wipe() { if (confirm("Delete all data on this device? Synced data stays in Supabase.") && confirm("Really delete?")) { await S.wipeLocal(); toast("Deleted"); } },
  async install() { installEvt?.prompt(); installEvt = null; render(); },
};
document.addEventListener("click", (ev) => {
  const t = ev.target.closest("[data-go],[data-a]"); if (!t) return;
  if (t.dataset.go) { ev.preventDefault(); go(t.dataset.go); window.scrollTo(0, 0); return; }
  if (t.closest("[data-sheet]") && !["quick"].includes(t.dataset.a)) return; A[t.dataset.a]?.(t);
});
document.addEventListener("input", (ev) => { if (ev.target.matches("[data-search]")) { const q = ev.target.value.trim().toLowerCase(); document.querySelectorAll("#main [data-q]").forEach((r) => (r.hidden = q && !r.dataset.q.includes(q))); } });
document.addEventListener("change", async (ev) => { if (ev.target.matches("[data-restore]")) { const f = ev.target.files[0]; if (!f) return; try { toast(`Restored ${await S.importAll(await f.text())} records`); } catch (x) { toast(x.message); } } });
document.addEventListener("submit", async (ev) => {
  const f = ev.target.dataset.f; if (!f) return; ev.preventDefault(); const fd = new FormData(ev.target);
  if (f === "prefs") { await S.saveSettings({ base: fd.get("base"), theme: fd.get("theme"), staleDays: Math.max(1, +fd.get("staleDays") || 30), balance: +fd.get("balance") || 0 }); return toast("Saved"); }
  if (f === "sb") { const how = ev.submitter?.value; await S.setMeta("sb_url", (fd.get("url") || "").trim()); await S.setMeta("sb_key", (fd.get("key") || "").trim());
    try { if (how === "in") await S.signIn(fd.get("email"), fd.get("pw")); else if (how === "up") toast((await S.signUp(fd.get("email"), fd.get("pw"))) === "confirm" ? "Check your email to confirm, then sign in." : "Account created"); else if (how === "out") await S.signOut(); else if (how === "sync") await S.syncNow(); } catch (x) { toast(x.message); } render(); }
});
addEventListener("hashchange", () => { if (route().page === "quick") { history.replaceState(null, "", "#/home"); render(); quickSheet(); } else render(); });
addEventListener("keydown", (ev) => { if (ev.key === "Escape") closeSheet(); });
addEventListener("beforeinstallprompt", (ev) => { ev.preventDefault(); installEvt = ev; });
addEventListener("appinstalled", () => { installEvt = null; });

(async () => {
  await S.init(); cfg = S.settings(); S.onChange(() => { if (!document.querySelector("[data-sheet]") && !document.activeElement?.matches?.("input,select,textarea")) render(); });
  if (S.session()) { S.syncNow(); setInterval(S.syncNow, 90000); }
  render(); lockScreen(); remind(); setInterval(remind, 300000);
  if (route().page === "quick") { history.replaceState(null, "", "#/home"); quickSheet(); }
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
