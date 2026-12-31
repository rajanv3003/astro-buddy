import { G } from "./glossary.js";
import { NAMES, SIGNS } from "./charts.js";
import * as P from "./pages.js";

// ---------------------------------------------------------------- state
const LS = k => JSON.parse(localStorage.getItem(k) || "null");
export const state = {
  people: LS("ab_people") || [],
  currentId: LS("ab_current"),
  chart: null,
  chartKey: null,
  settings: Object.assign({ style: "north", ayanamsa: "lahiri", node: "true", display: "discs", learn: true, theme: "light" }, LS("ab_settings") || {}),
  ui: { sel: null, house: null, from: null, varga: "D1" },
};
export function save() {
  localStorage.setItem("ab_people", JSON.stringify(state.people));
  localStorage.setItem("ab_current", JSON.stringify(state.currentId));
  localStorage.setItem("ab_settings", JSON.stringify(state.settings));
}
export const person = () => state.people.find(p => p.id === state.currentId) || null;
export const birth = (p = person()) => p && ({ date: p.date, time: p.time, tz: p.tz, lat: p.lat, lon: p.lon, ayanamsa: state.settings.ayanamsa, node: state.settings.node });

// On the public site (GitHub Pages) the engine runs elsewhere; its current address is in backend.json.
let BASE = "";
const onPages = location.hostname.endsWith("github.io");
let baseReady = null;
async function getBase() {
  if (!onPages) return "";
  if (BASE) return BASE;
  baseReady = baseReady || (async () => {
    for (let i = 0; i < 5; i++) {
      try {
        const j = await (await fetch("backend.json?t=" + Date.now(), { cache: "no-store" })).json();
        if (j && j.url) { BASE = j.url.replace(/\/$/, ""); return BASE; }
      } catch (e) {}
      await new Promise(r => setTimeout(r, 2000));
    }
    throw new Error("The astrology engine is restarting. Please try again in a minute.");
  })();
  try { return await baseReady; } finally { baseReady = null; }
}

export async function api(path, body) {
  if (path.startsWith("/accuracy.json")) path = path.slice(1);
  const base = path.startsWith("/") ? await getBase() : "";
  let r;
  try {
    r = await fetch(base + path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});
  } catch (e) {
    BASE = "";
    throw new Error("Could not reach the astrology engine. Please try again in a minute.");
  }
  if (!r.ok) {
    let msg = r.statusText;
    try { msg = (await r.json()).detail || msg; } catch (e) {}
    throw new Error(msg);
  }
  return r.json();
}

export async function ensureChart() {
  const b = birth();
  if (!b) return null;
  const key = JSON.stringify(b);
  if (state.chart && state.chartKey === key) return state.chart;
  state.chart = await api("/api/chart", b);
  state.chartKey = key;
  return state.chart;
}

// ---------------------------------------------------------------- nav
const NAV = [
  { group: "", items: [["/", "✦", "Overview"], ["/today", "☼", "Today"], ["/sky", "◑", "Sky"]] },
  { group: "Your chart", items: [["/chart", "◇", "Birth chart", "chart"], ["/houses", "⌂", "House by house"], ["/periods", "≋", "Life periods", "periods"], ["/yogas", "✧", "Yogas", "yogas"], ["/divisions", "▦", "Divisions", "divisions"]] },
  { group: "Learn", items: [["/ask", "✎", "Ask the guide"], ["/learn", "❖", "Learn Jyotish"], ["/accuracy", "◎", "How accurate"]] },
  { group: "People", items: [["/new", "+", "New birth"], ["/people", "☰", "Saved people"]] },
];

function chip(kind) {
  const c = state.chart;
  if (!c) return "";
  if (kind === "chart") return `${c.ascendant.sign_name} rising`;
  if (kind === "periods") return (c.current_periods || []).slice(0, 2).map(x => NAMES[x.lord]).join(", ");
  if (kind === "yogas") return `${c.yogas.filter(y => !y.cancelled).length} found`;
  if (kind === "divisions") return `${SIGNS[c.vargas.D9.ascendant - 1]} in D9`;
  return "";
}

export function renderSide() {
  const route = location.hash.slice(1) || "/";
  const nav = document.getElementById("nav");
  nav.innerHTML = NAV.map(g => (g.group ? `<div class="navgroup">${g.group}</div>` : "") + g.items.map(([href, ic, label, ch]) =>
    `<a class="navlink ${route === href ? "on" : ""}" href="#${href}"><span class="ic">${ic}</span>${label}<span class="chip">${ch ? chip(ch) : ""}</span></a>`).join("")).join("");
  const p = person();
  const box = document.getElementById("personBox");
  if (!p) { box.innerHTML = `<div class="pname">Welcome</div><div class="sub">Start with a birth</div>`; return; }
  const d = new Date(p.date + "T00:00");
  const opts = state.people.map(x => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${esc(x.name)}</option>`).join("");
  box.innerHTML = `<div class="pname">${esc(p.name)}</div><div class="sub">${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${p.time.slice(0, 5)} · ${esc(p.placeShort || p.place || "")}</div>
    ${state.people.length > 1 ? `<select id="personSel">${opts}</select>` : ""}`;
  const sel = document.getElementById("personSel");
  if (sel) sel.onchange = () => { state.currentId = sel.value; state.ui = { sel: null, house: null, from: null, varga: "D1" }; save(); route_(); };
}

export const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---------------------------------------------------------------- router
const ROUTES = {
  "/": P.overview, "/today": P.today, "/sky": P.sky, "/chart": P.chartPage, "/houses": P.houses, "/periods": P.periods,
  "/yogas": P.yogas, "/divisions": P.divisions, "/ask": P.ask, "/learn": P.learn, "/accuracy": P.accuracy,
  "/new": P.newBirth, "/people": P.people, "/settings": P.settings,
};
const NO_CHART = new Set(["/new", "/settings", "/learn", "/people", "/accuracy"]);

export async function route_() {
  const route = location.hash.slice(1).split("?")[0] || "/";
  const main = document.getElementById("main");
  closeDrawer();
  if (!person() && !NO_CHART.has(route)) { location.hash = "#/new"; return; }
  renderSide();
  const fn = ROUTES[route] || P.overview;
  if (!NO_CHART.has(route)) {
    if (!state.chart || state.chartKey !== JSON.stringify(birth())) main.innerHTML = `<div class="loading">Working out the sky…</div>`;
    try { await ensureChart(); } catch (e) { main.innerHTML = `<div class="card">Could not calculate this chart: ${esc(e.message)}</div>`; return; }
    renderSide();
  }
  try { await fn(main); } catch (e) { console.error(e); main.innerHTML = `<div class="card">Something went wrong on this page: ${esc(e.message)}</div>`; }
  main.scrollTop = 0;
}

export function closeDrawer() { document.getElementById("drawer").classList.add("hidden"); }

// ---------------------------------------------------------------- learn tooltips
function setupTips() {
  const tip = document.getElementById("tip");
  document.addEventListener("mouseover", e => {
    const t = e.target.closest("[data-term]");
    if (!t || !state.settings.learn) { tip.classList.add("hidden"); return; }
    const g = G[t.dataset.term];
    if (!g) return;
    tip.innerHTML = `<b>${g[0]}</b><br>${g[1]}`;
    tip.classList.remove("hidden");
    const r = t.getBoundingClientRect();
    const x = Math.min(window.innerWidth - 320, Math.max(10, r.left));
    const y = r.bottom + 8 + 140 > window.innerHeight ? r.top - tip.offsetHeight - 8 : r.bottom + 8;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  });
}

function applySettings() {
  document.body.classList.toggle("dark", state.settings.theme === "dark");
  document.body.classList.toggle("nolearn", !state.settings.learn);
  document.getElementById("learnToggle").textContent = state.settings.learn ? "Learn ✓" : "Learn";
}
export { applySettings };

// ---------------------------------------------------------------- palette (⌘K)
function setupPalette() {
  const pal = document.getElementById("palette"), inp = document.getElementById("palInput"), list = document.getElementById("palList");
  let items = [], idx = 0;
  const build = () => {
    const q = inp.value.toLowerCase();
    const all = [];
    NAV.forEach(g => g.items.forEach(([href, , label]) => all.push({ label: `Page · ${label}`, go: () => (location.hash = "#" + href) })));
    ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"].forEach(p => all.push({ label: `Planet · ${NAMES[p]}`, go: () => { state.ui.sel = p; state.ui.house = null; location.hash = "#/chart"; route_(); } }));
    for (let h = 1; h <= 12; h++) all.push({ label: `House ${h}`, go: () => { const c = state.chart; state.ui.house = ((c.ascendant.sign - 1 + h - 1) % 12) + 1; state.ui.sel = null; location.hash = "#/chart"; route_(); } });
    state.people.forEach(p => all.push({ label: `Person · ${p.name}`, go: () => { state.currentId = p.id; save(); route_(); } }));
    Object.entries(G).forEach(([k, g]) => all.push({ label: `Learn · ${g[0]}`, go: () => (location.hash = "#/learn") }));
    items = all.filter(i => i.label.toLowerCase().includes(q)).slice(0, 12);
    idx = 0;
    list.innerHTML = items.map((i, n) => `<div class="${n === idx ? "on" : ""}" data-n="${n}">${esc(i.label)}</div>`).join("");
  };
  const open = () => { pal.classList.remove("hidden"); inp.value = ""; build(); inp.focus(); };
  const close = () => pal.classList.add("hidden");
  document.getElementById("findBtn").onclick = open;
  document.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(); }
    if (e.key === "Escape") { close(); closeDrawer(); }
  });
  inp.oninput = build;
  inp.onkeydown = e => {
    if (e.key === "ArrowDown") { idx = Math.min(items.length - 1, idx + 1); }
    else if (e.key === "ArrowUp") { idx = Math.max(0, idx - 1); }
    else if (e.key === "Enter" && items[idx]) { close(); items[idx].go(); return; }
    else return;
    list.querySelectorAll("div").forEach((d, n) => d.classList.toggle("on", n === idx));
  };
  list.onclick = e => { const d = e.target.closest("[data-n]"); if (d) { close(); items[+d.dataset.n].go(); } };
  pal.onclick = e => { if (e.target === pal) close(); };
}

// ---------------------------------------------------------------- boot
document.getElementById("themeBtn").onclick = () => { state.settings.theme = state.settings.theme === "dark" ? "light" : "dark"; save(); applySettings(); };
document.getElementById("learnToggle").onclick = () => { state.settings.learn = !state.settings.learn; save(); applySettings(); };
window.addEventListener("hashchange", () => { document.getElementById("side").classList.remove("open"); route_(); });
document.getElementById("menuBtn").onclick = () => document.getElementById("side").classList.toggle("open");
applySettings();
setupTips();
setupPalette();
route_();
