import { state, api, save, person, birth, esc, route_, renderSide, applySettings, ensureChart } from "./app.js";
import { drawChart, discSvg, NAMES, SIGNS, ORDER, ASPECTS, COLORS } from "./charts.js";
import { term, G } from "./glossary.js";

// ---------------------------------------------------------------- helpers
const PL = (c, id) => c.planets.find(p => p.id === id);
const HT = (c, h) => c.houses[h - 1];
const nth = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const fmtDate = iso => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const fmtTime = iso => iso ? iso.slice(11, 16) : "–";
const TINT = { sun: "#fde2c4", moon: "#e9edf3", mars: "#fbd0c9", mercury: "#d3f2da", jupiter: "#fbefc4", venus: "#f8e3ec", saturn: "#d9e0fb", rahu: "#e3e5ea", ketu: "#f2dccb" };
const DIGN = { exalted: ["Exalted", "good"], moolatrikona: ["Moolatrikona", "good"], own: ["Own sign", "good"], great_friend: ["Great friend", "good"], friend: ["Friend's sign", ""], neutral: ["Neutral", ""], enemy: ["Enemy's sign", "mixed"], great_enemy: ["Great enemy", "hard"], debilitated: ["Debilitated", "hard"] };
const ageAt = (c, iso) => ((new Date(iso) - new Date(c.input.date + "T" + c.input.time)) / (365.25 * 864e5));

function posFor(c, varga = "D1") {
  const pos = {};
  if (varga === "D1") {
    c.planets.forEach(p => (pos[p.id] = { sign: p.sign, deg: p.degree }));
    return [pos, { sign: c.ascendant.sign, deg: c.ascendant.degree }];
  }
  const v = c.vargas[varga];
  ORDER.forEach(p => (pos[p] = { sign: v[p], deg: null }));
  return [pos, { sign: v.ascendant, deg: null }];
}

function houseOf(c, sign, from) {
  const base = from || c.ascendant.sign;
  return ((sign - base + 12) % 12) + 1;
}

function bornPhrase(c) {
  const pan = c.panchanga;
  const t = new Date(c.input.date + "T" + c.input.time);
  const day = t.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  if (!pan.sunrise) return `Born ${day}, ${c.input.time.slice(0, 5)}`;
  const toMin = iso => +iso.slice(11, 13) * 60 + +iso.slice(14, 16);
  const m = +c.input.time.slice(0, 2) * 60 + +c.input.time.slice(3, 5);
  const sr = toMin(pan.sunrise), ss = toMin(pan.sunset);
  let when = "in the night";
  if (Math.abs(m - sr) <= 40) when = "at dawn";
  else if (m > sr && m < sr + 240) when = "in the morning";
  else if (m >= sr + 240 && m < ss - 180) when = "around midday";
  else if (m >= ss - 180 && m < ss - 30) when = "in the afternoon";
  else if (Math.abs(m - ss) <= 30) when = "at dusk";
  else if (m > ss && m < ss + 240) when = "in the evening";
  return `Born ${when}, ${day}, ${c.input.time.slice(0, 5)}`;
}

function periodsText(c) {
  const cp = c.current_periods || [];
  if (!cp.length) return "";
  const verbs = ["leads", "speaks", "whispers"];
  return cp.slice(0, 3).map((x, i) => `<b>${NAMES[x.lord]}</b> ${verbs[i]}`).join(", ") + ".";
}

// ---------------------------------------------------------------- overview
export async function overview(main) {
  const c = state.chart, p = person();
  const moon = PL(c, "moon"), sun = PL(c, "sun");
  const good = c.yogas.filter(y => y.nature === "good" && !y.cancelled).slice(0, 4);
  const cp = c.current_periods || [];
  main.innerHTML = `
  <section class="hero">
    <div>
      <h1>${esc(p.name)}</h1>
      <div style="margin-top:8px;font-size:15px">${bornPhrase(c)}</div>
      <div class="small" style="opacity:.75">${esc(p.place || "")} (${(+p.lat).toFixed(2)}°, ${(+p.lon).toFixed(2)}°)</div>
      <div class="trio">
        <div><div class="k">${term("lagna", "Rising")}</div><div class="v">${c.ascendant.sign_name}</div><div class="s">${c.ascendant.nakshatra}</div></div>
        <div><div class="k">Moon</div><div class="v">${moon.sign_name}</div><div class="s">${moon.nakshatra}</div></div>
        <div><div class="k">Sun</div><div class="v">${sun.sign_name}</div><div class="s">${sun.nakshatra}</div></div>
      </div>
      <div class="row">
        <a class="btn" href="#/sky">Enter the sky</a>
        <a class="btn dark" href="#/chart">Open the chart</a>
        <a class="btn dark" href="#/new?edit" title="Edit birth details">✎</a>
      </div>
    </div>
    <div id="heroWheel" style="max-width:340px;justify-self:end;width:100%"></div>
  </section>
  <div class="learnbox" style="margin-top:16px">New here? Every <span class="term" data-term="lagna">underlined word</span> explains itself when you point at it. Start with <b>Sky</b> to see how your chart comes from the real sky, then open <b>Birth chart</b> and tap any planet.</div>
  <div class="grid3">
    <div class="card"><h3>Running now</h3>
      <p style="margin:8px 0">${periodsText(c)}</p>
      ${cp.map((x, i) => `<div class="row small" style="justify-content:space-between"><span>${discSvg(x.lord, 16)} ${["Main period", "Sub-period", "Sub-sub"][i]}: ${NAMES[x.lord]}</span><span class="muted">until ${fmtDate(x.end)}</span></div>`).join("")}
      <p class="small muted" style="margin-top:10px">${term("dasha", "Vimshottari dasha")} from the Moon in ${moon.nakshatra}. <a href="#/periods">See all periods →</a></p>
    </div>
    <div class="card"><h3>Combinations found</h3>
      ${good.map(y => `<div style="margin:9px 0"><b>${esc(y.name)}</b><div class="small muted">${esc(y.effect)}</div></div>`).join("") || `<p class="muted">None of the main yogas.</p>`}
      <p class="small"><a href="#/yogas">All ${c.yogas.length} with reasons →</a></p>
    </div>
    <div class="card"><h3>How exact is the birth time?</h3>
      <p class="small muted" style="margin:6px 0 10px">Seconds the birth time could move before each of these changes.</p>
      <table class="t">${c.reliability.map(r => `<tr><td>${r.what}</td><td class="small muted">−${secs(r.changes_before_s)} / +${secs(r.changes_after_s)}</td></tr>`).join("")}</table>
    </div>
  </div>`;
  const [pos, asc] = posFor(c);
  drawChart(document.getElementById("heroWheel"), pos, asc, { style: "wheel", display: state.settings.display });
}
const secs = s => (s == null ? "6h+" : s >= 3600 ? (s / 3600).toFixed(1) + " h" : s >= 60 ? Math.round(s / 60) + " min" : s + " s");

// ---------------------------------------------------------------- chart page
export async function chartPage(main) {
  const c = state.chart, ui = state.ui;
  const vopts = Object.entries(c.varga_names).map(([k, v]) => `<option value="${k}" ${ui.varga === k ? "selected" : ""}>${k} ${v.name}</option>`).join("");
  const styles = [["north", "North"], ["south", "South"], ["east", "East"], ["wheel", "Wheel"]];
  main.innerHTML = `
  <div class="page-head">
    <h1>Birth chart</h1><div class="grow"></div>
    <select class="pill" id="vsel">${vopts}</select>
    ${ui.from && ui.from !== c.ascendant.sign ? `<button class="pill" id="resetFrom">Counting from house ${houseOf(c, ui.from)} · reset</button>` : ""}
    <div class="seg" id="styleSeg">${styles.map(([k, l]) => `<button data-s="${k}" class="${state.settings.style === k ? "on" : ""}">${l}</button>`).join("")}</div>
  </div>
  <div class="grid2">
    <div class="card chartbox"><div id="chartSvg"></div>
      <div class="small muted" style="margin-top:8px">${ui.varga === "D1" ? "Tap a planet or a house. Double-tap a house to count the chart from it." : `${c.varga_names[ui.varga].name}: ${c.varga_names[ui.varga].about}.`}</div>
    </div>
    <div class="card detail" id="side2"></div>
  </div>`;
  document.getElementById("vsel").onchange = e => { ui.varga = e.target.value; ui.sel = null; ui.house = null; chartPage(main); };
  document.getElementById("styleSeg").onclick = e => { const b = e.target.closest("button"); if (b) { state.settings.style = b.dataset.s; save(); chartPage(main); } };
  const rf = document.getElementById("resetFrom");
  if (rf) rf.onclick = () => { ui.from = null; chartPage(main); };
  drawMain(c);
  renderSidePanel(c);
}

function drawMain(c) {
  const ui = state.ui;
  const [pos, asc] = posFor(c, ui.varga);
  drawChart(document.getElementById("chartSvg"), pos, asc, {
    style: state.settings.style, from: ui.from, selected: ui.sel, selHouse: ui.house, display: state.settings.display,
    center: [state.people.length ? person().name : "", ui.varga],
    onPlanet: p => { ui.sel = p === ui.sel ? null : p; ui.house = null; drawMain(c); renderSidePanel(c); },
    onHouse: s => { ui.house = s === ui.house ? null : s; ui.sel = null; drawMain(c); renderSidePanel(c); },
    onHouseDbl: s => { ui.from = s; ui.house = s; ui.sel = null; chartPage(document.getElementById("main")); },
  });
}

function renderSidePanel(c) {
  const el = document.getElementById("side2");
  const ui = state.ui;
  if (ui.sel && ui.sel !== "ascendant") el.innerHTML = planetDetail(c, ui.sel);
  else if (ui.house) el.innerHTML = houseDetail(c, ui.house);
  else el.innerHTML = listPanel(c);
  el.querySelectorAll("[data-pick]").forEach(r => r.onclick = () => { ui.sel = r.dataset.pick; ui.house = null; drawMain(c); renderSidePanel(c); });
  el.querySelectorAll("[data-house]").forEach(r => r.onclick = () => { ui.house = +r.dataset.house; ui.sel = null; drawMain(c); renderSidePanel(c); });
  const cl = el.querySelector(".close");
  if (cl) cl.onclick = () => { ui.sel = null; ui.house = null; drawMain(c); renderSidePanel(c); };
  const cf = el.querySelector("#countFrom");
  if (cf) cf.onclick = () => { ui.from = +cf.dataset.sign; chartPage(document.getElementById("main")); };
}

function listPanel(c) {
  const ui = state.ui;
  const [pos, asc] = posFor(c, ui.varga);
  const rows = ORDER.map(id => {
    const p = PL(c, id);
    const sign = pos[id].sign;
    const d = ui.varga === "D1" ? DIGN[p.dignity] : null;
    return `<div class="prow" data-pick="${id}">${discSvg(id)}<div><b>${NAMES[id]}</b> <span class="muted">in ${SIGNS[sign - 1]}</span>${p.retrograde && !["rahu", "ketu"].includes(id) ? ` <span class="badge">${term("retrograde", "R")}</span>` : ""}</div>
      <span class="tag">${d ? d[0] : "house " + houseOf(c, sign, null)}</span><span class="deg">${ui.varga === "D1" ? p.dm : ""}</span></div>`;
  }).join("");
  return `<h2>${SIGNS[asc.sign - 1]} rising</h2>
    <p class="muted small" style="margin:6px 0 12px">Select a house or planet to inspect it. In this chart the rising sign (${term("lagna", "Lagna")}) is house 1; every other house follows it.</p>
    <div class="plist">${rows}</div>
    ${ui.varga === "D1" ? `<div class="learnbox">${term("ayanamsa", "Ayanamsa")}: ${c.ayanamsa.name} ${c.ayanamsa.dms}. Positions are ${term("sidereal", "sidereal")}, from NASA JPL DE440.</div>` : ""}`;
}

function planetDetail(c, id) {
  const p = PL(c, id), ui = state.ui;
  if (ui.varga !== "D1") {
    const s = c.vargas[ui.varga][id];
    return `<button class="close">×</button><div>${discSvg(id, 64)}</div><h2>${NAMES[id]} <span class="sk">${p.sanskrit}</span></h2>
      <p class="lead">In ${ui.varga} ${c.varga_names[ui.varga].name}, ${NAMES[id]} is in <b>${SIGNS[s - 1]}</b>, house ${houseOf(c, s, c.vargas[ui.varga].ascendant)}.</p>
      <p class="muted">${c.varga_names[ui.varga].about}. In the birth chart it is in ${p.sign_name}, house ${p.house}.</p>
      ${c.vargas.D1[id] === c.vargas.D9[id] ? `<span class="badge good">Vargottama: same sign in D1 and D9, a strengthening sign</span>` : ""}`;
  }
  const [dl, dc] = DIGN[p.dignity];
  const h = HT(c, p.house);
  const cond = [p.dignity_text];
  if (p.retrograde && !["rahu", "ketu"].includes(id)) cond.push(`It is ${term("retrograde", "retrograde")}.`);
  if (p.combust) cond.push(`It is ${term("combust", "combust")}, close to the Sun.`);
  return `<button class="close">×</button>
    <div>${discSvg(id, 72)}</div>
    <h2>${NAMES[id]} <span class="sk">${p.sanskrit}</span></h2>
    <div class="muted">${p.meaning}</div>
    <p class="lead">In ${p.sign_name}, house ${p.house}: ${h.title}, at ${p.dm}.</p>
    <span class="badge ${dc}"><span class="dot" style="background:currentColor"></span>${dl}</span>
    <div class="kv">
      <div class="k">${term("dignity", "Condition")}</div><div>${cond.join(" ")}</div>
      <div class="k">${term("lord", "Rules")}</div><div>${p.rules.length ? p.rules.map(r => `<a href="javascript:void 0" data-house="${(c.ascendant.sign - 1 + r - 1) % 12 + 1}">house ${r} (${HT(c, r).title})</a>`).join(" and ") : "No house: shadow planets rule none"}</div>
      <div class="k">${term("aspect", "Looks at")}</div><div>Houses ${p.looks_at.join(", ")}</div>
      <div class="k">Seen by</div><div>${p.seen_by.length ? p.seen_by.map(q => `<a href="javascript:void 0" data-pick="${q}">${NAMES[q]}</a>`).join(", ") + (p.seen_by.length > 1 ? " look at it." : " looks at it.") : "No planet looks at it."}</div>
      <div class="k">${term("nakshatra", "Nakshatra")}</div><div>${p.nakshatra}, ${term("pada", "pada")} ${p.pada}, ruled by ${NAMES[p.nakshatra_lord]}</div>
      <div class="k">In D9</div><div>${SIGNS[c.vargas.D9[id] - 1]}${c.vargas.D1[id] === c.vargas.D9[id] ? " (vargottama: same as birth chart, strengthening)" : ""}</div>
      <div class="k">${term("kp", "KP lords")}</div><div>${p.kp_lords.map(x => NAMES[x]).join(" · ")}</div>
      <div class="k">Exact</div><div>${p.dms} ${p.sign_name} · speed ${p.speed.toFixed(3)}°/day</div>
    </div>
    <div class="learnbox">The gold lines on the chart show where ${NAMES[id]} looks. A planet affects the house it sits in, the houses it rules, and the houses it looks at.</div>`;
}

function houseDetail(c, sign) {
  const h = houseOf(c, sign, c.ascendant.sign);
  const H = HT(c, h);
  const lordP = PL(c, H.lord);
  const from = state.ui.from;
  return `<button class="close">×</button>
    <h2>House ${h}: ${H.title}</h2>
    <div class="muted">${H.meaning}</div>
    <p class="lead">${H.sign_name} falls here (${H.nature}).</p>
    <div class="kv">
      <div class="k">${term("lord", "Lord")}</div><div><a href="javascript:void 0" data-pick="${H.lord}">${NAMES[H.lord]}</a>, sitting in house ${H.lord_house} (${HT(c, H.lord_house).title}) in ${lordP.sign_name}, ${DIGN[lordP.dignity][0].toLowerCase()}.</div>
      <div class="k">Planets here</div><div>${H.planets.length ? H.planets.map(q => `<a href="javascript:void 0" data-pick="${q}">${NAMES[q]}</a>`).join(", ") : "None. That is common; the lord then tells the story."}</div>
      <div class="k">${term("aspect", "Looked at by")}</div><div>${H.seen_by.length ? H.seen_by.map(q => NAMES[q]).join(", ") : "No planet"}</div>
      <div class="k">Type</div><div>${[1, 4, 7, 10].includes(h) ? term("kendra", "Angle (kendra)") : [5, 9].includes(h) ? term("trikona", "Trine (trikona)") : [6, 8, 12].includes(h) ? term("dusthana", "Dusthana") : "Growth house (upachaya)"}</div>
    </div>
    <p style="margin-top:16px"><button class="btn alt" id="countFrom" data-sign="${sign}">Count the chart from this house</button></p>
    <div class="learnbox">Counting from a house shows life from that person's point of view: from the 4th you see the mother, from the 7th the partner, from the 10th the work.${from ? "" : ""}</div>`;
}

// ---------------------------------------------------------------- houses (plain reading)
export async function houses(main) {
  const c = state.chart;
  main.innerHTML = `<div class="page-head"><h1>House by house</h1></div>
  <div class="learnbox">Each house is one part of life. Read three things: the sign on it, the planets in it, and where its ${term("lord", "lord")} went.</div>
  <div class="grid3">${c.houses.map(H => {
    const L = PL(c, H.lord);
    const occ = H.planets.map(q => `${NAMES[q]} (${DIGN[PL(c, q).dignity][0].toLowerCase()})`).join(", ");
    return `<div class="card"><div class="muted small">House ${H.house}</div><h3>${H.title[0].toUpperCase() + H.title.slice(1)}</h3>
      <div class="small muted" style="margin:2px 0 10px">${H.meaning}</div>
      <p style="margin:0 0 6px">${H.sign_name} is here. Its lord <b>${NAMES[H.lord]}</b> went to house ${H.lord_house} (${HT(c, H.lord_house).title}), so ${H.title} matters connect with ${HT(c, H.lord_house).title}.</p>
      <p class="small" style="margin:0">${occ ? "Planets here: " + occ + "." : "No planets here."} ${H.seen_by.length ? "Looked at by " + H.seen_by.map(q => NAMES[q]).join(", ") + "." : ""}</p></div>`;
  }).join("")}</div>`;
}

// ---------------------------------------------------------------- periods
export async function periods(main) {
  const c = state.chart, ui = state.ui;
  const ps = c.dashas.periods;
  const now = Date.now();
  const idxNow = arr => Math.max(0, arr.findIndex(x => new Date(x.start) <= now && now < new Date(x.end)));
  if (ui.pm == null || ui.pmKey !== state.chartKey) { ui.pm = idxNow(ps); ui.pa = idxNow(ps[ui.pm].children); ui.pmKey = state.chartKey; }
  const birthT = new Date(c.input.date + "T" + c.input.time).getTime();
  const band = (items, start, end, selIdx, onKey) => {
    const span = end - start;
    let h = `<div class="band">`;
    items.forEach((x, i) => {
      const a = Math.max(start, new Date(x.start).getTime()), b = Math.min(end, new Date(x.end).getTime());
      if (b <= a) return;
      const left = ((a - start) / span) * 100, w = ((b - a) / span) * 100;
      h += `<div class="seg-p ${i === selIdx ? "on" : ""}" data-k="${onKey}" data-i="${i}" style="left:${left}%;width:calc(${w}% - 3px);background:${TINT[x.lord]}" title="${NAMES[x.lord]}: ${fmtDate(x.start)} to ${fmtDate(x.end)}">
        ${w > 4 ? discSvg(x.lord, 16) : ""}${w > 7 ? `<span>${NAMES[x.lord]}</span>` : `<span>${NAMES[x.lord].slice(0, 2)}</span>`}${w > 11 ? `<span class="yr">${new Date(x.start).getFullYear()}</span>` : ""}</div>`;
    });
    if (now > start && now < end) h += `<div class="nowline" style="left:${((now - start) / span) * 100}%"></div>`;
    return h + "</div>";
  };
  const start = birthT, end = birthT + 100 * 365.25 * 864e5;
  const M = ps[ui.pm], A = M.children[ui.pa];
  let axis = `<div class="axis">`;
  for (let y = 0; y <= 100; y += 10) axis += `<span style="left:${y}%">${y ? "Age " + y : "Birth"}<br>${new Date(birthT).getFullYear() + y}</span>`;
  axis += "</div>";
  const lordLine = (id, role) => {
    const p = PL(c, id);
    return `<div class="row" style="margin:10px 0;align-items:flex-start">${discSvg(id, 28)}<div><b>${NAMES[id]}</b> <span class="muted small">${role}</span><div class="small">Sits in house ${p.house} (${HT(c, p.house).title}) in ${p.sign_name}${p.rules.length ? `, rules house ${p.rules.join(" and ")} (${p.rules.map(r => HT(c, r).title).join(", ")})` : ""}. ${DIGN[p.dignity][0]}.</div></div></div>`;
  };
  main.innerHTML = `<div class="page-head"><h1>Life periods</h1><div class="grow"></div><span class="muted small">${term("dasha", "Vimshottari")} · balance at birth: ${NAMES[c.dashas.birth_lord]} ${c.dashas.balance_years.toFixed(2)} years</span></div>
  <div class="card">
    <div class="bands">${axis}
      ${band(ps, start, end, ui.pm, "m")}
      <div class="bandlabel">Inside ${NAMES[M.lord]} (${fmtDate(M.start)} – ${fmtDate(M.end)})</div>
      ${band(M.children, new Date(M.start).getTime(), new Date(M.end).getTime(), ui.pa, "a")}
      <div class="bandlabel">Inside ${NAMES[M.lord]} · ${NAMES[A.lord]}</div>
      ${band(A.children, new Date(A.start).getTime(), new Date(A.end).getTime(), -1, "x")}
    </div>
    <p class="small muted">Tap a band to open it. The orange line is today.</p>
  </div>
  <div class="grid2" style="margin-top:18px">
    <div class="card"><h2>${NAMES[M.lord]}, ${NAMES[A.lord]}</h2>
      <div class="muted">${fmtDate(A.start)} to ${fmtDate(A.end)}, from age ${ageAt(c, A.start).toFixed(1)}</div>
      ${lordLine(M.lord, "main period: sets the theme")}
      ${lordLine(A.lord, "sub-period: the current chapter")}
      <div class="learnbox">Read the main planet first: its house and the houses it rules are the stage. The sub-period planet decides which scene is playing now.</div>
    </div>
    <div class="card"><h3>Inside ${NAMES[M.lord]}, ${NAMES[A.lord]}</h3>
      <table class="t"><tr><th>Period</th><th>Begins</th><th>Ends</th></tr>
      ${A.children.map(x => `<tr class="${new Date(x.start) <= now && now < new Date(x.end) ? "now" : ""}"><td>${discSvg(x.lord, 14)} ${NAMES[x.lord]}</td><td>${fmtDate(x.start)}</td><td>${fmtDate(x.end)}</td></tr>`).join("")}</table>
    </div>
  </div>`;
  main.querySelectorAll(".seg-p").forEach(s => s.onclick = () => {
    const i = +s.dataset.i;
    if (s.dataset.k === "m") { ui.pm = i; ui.pa = 0; }
    else if (s.dataset.k === "a") ui.pa = i;
    else return;
    periods(main);
  });
}

// ---------------------------------------------------------------- yogas
const GROUPS = { great: "Great persons (Mahapurusha)", royal: "Royal and rise", moon: "Moon yogas", sun: "Sun yogas", fame: "Fame", wealth: "Wealth", reversal: "Reversal (Viparita)", exchange: "Exchanges", dosha: "Doshas" };
export async function yogas(main) {
  const c = state.chart, ui = state.ui;
  const ys = c.yogas;
  if (ui.yoga == null || ui.yoga >= ys.length) ui.yoga = 0;
  const groups = {};
  ys.forEach((y, i) => (groups[y.group] = groups[y.group] || []).push([y, i]));
  main.innerHTML = `<div class="page-head"><h1>Yogas</h1><div class="grow"></div><span class="muted">${ys.length} found in this chart</span></div>
  <div class="learnbox">A ${term("yoga", "yoga")} is a combination named in the classical books. Each one below says <b>why</b> it holds in this chart and <b>where</b> it comes from. Results show up most in the periods of the planets involved.</div>
  <div class="grid2"><div class="card">${Object.entries(groups).map(([g, list]) => `<div class="navgroup" style="color:var(--ink-3);opacity:1">${GROUPS[g] || g}</div>` + list.map(([y, i]) => `
    <div class="yoga" data-i="${i}" style="${i === ui.yoga ? "background:var(--hl)" : ""}"><div class="nm">${esc(y.name)} <span class="badge ${y.nature === "good" ? "good" : y.nature === "hard" ? "hard" : "mixed"}">${y.nature}</span>${y.cancelled ? `<span class="badge">softened</span>` : ""}</div>
    <div class="why">${esc(y.because)}</div><div class="src">${esc(y.source)}</div></div>`).join("")).join("")}</div>
  <div class="card" id="ydet"></div></div>`;
  const show = () => {
    const y = ys[ui.yoga];
    if (!y) return;
    document.getElementById("ydet").innerHTML = `<h2>${esc(y.name)}</h2><p class="lead">${esc(y.because)}</p>
      <div class="kv"><div class="k">The texts say</div><div>${esc(y.effect)}</div><div class="k">Source</div><div>${esc(y.source)}</div>
      <div class="k">Planets</div><div>${y.planets.map(q => discSvg(q, 16) + " " + NAMES[q]).join(", ")}</div>
      ${y.cancelled ? `<div class="k">Note</div><div>${esc(y.cancelled)}</div>` : ""}</div><div id="ychart" style="margin-top:14px;max-width:380px"></div>`;
    const [pos, asc] = posFor(c);
    drawChart(document.getElementById("ychart"), pos, asc, { style: state.settings.style === "wheel" ? "north" : state.settings.style, highlight: y.planets, display: state.settings.display });
  };
  main.querySelectorAll(".yoga").forEach(d => d.onclick = () => { ui.yoga = +d.dataset.i; main.querySelectorAll(".yoga").forEach(x => x.style.background = ""); d.style.background = "var(--hl)"; show(); });
  show();
}

// ---------------------------------------------------------------- divisions
export async function divisions(main) {
  const c = state.chart, ui = state.ui;
  const follow = ui.follow || "";
  main.innerHTML = `<div class="page-head"><h1>Divisions</h1><div class="grow"></div>
    <label class="small muted">Follow a planet</label><select class="pill" id="follow"><option value="">–</option>${ORDER.map(p => `<option value="${p}" ${follow === p ? "selected" : ""}>${NAMES[p]}</option>`).join("")}</select></div>
  <div class="learnbox">One birth, many charts. Each ${term("varga", "divisional chart")} slices every sign finer and is read for one part of life. The higher the number, the more an exact birth time matters.</div>
  <div class="vgrid">${Object.entries(c.varga_names).map(([k, v]) => `<div class="card vcard" data-v="${k}"><h3>${k} ${v.name}</h3><div class="small muted">${v.about}</div><div class="mini" id="mv-${k}"></div>
    ${follow ? `<div class="small" style="margin-top:4px">${NAMES[follow]} in <b>${SIGNS[c.vargas[k][follow] - 1]}</b></div>` : ""}</div>`).join("")}</div>`;
  Object.keys(c.varga_names).forEach(k => {
    const [pos, asc] = posFor(c, k);
    drawChart(document.getElementById("mv-" + k), pos, asc, { style: state.settings.style === "wheel" ? "north" : state.settings.style, display: "letters", highlight: follow ? [follow] : [] });
  });
  document.getElementById("follow").onchange = e => { ui.follow = e.target.value; divisions(main); };
  main.querySelectorAll(".vcard").forEach(v => v.onclick = () => { ui.varga = v.dataset.v; ui.sel = null; ui.house = null; location.hash = "#/chart"; });
}

// ---------------------------------------------------------------- today
export async function today(main) {
  const c = state.chart;
  main.innerHTML = `<div class="loading">Looking at today's sky…</div>`;
  const t = await api("/api/today", { birth: birth() });
  const pan = t.panchanga;
  const d = new Date(t.when.slice(0, 19));
  main.innerHTML = `<div class="page-head"><h1>Today</h1><div class="grow"></div><span class="muted">${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${t.when.slice(11, 16)} at ${esc(person().placeShort || "")}</span></div>
  <div class="grid3">
    <div class="card"><h3>${term("panchanga", "Panchanga")}</h3><table class="t">
      <tr><td>${term("vara", "Vara")}</td><td>${pan.vara || "–"}${pan.vara && pan.vara !== d.toLocaleDateString("en-GB", { weekday: "long" }) ? `<div class="small muted">The Jyotish day runs sunrise to sunrise, so before sunrise it is still ${pan.vara}.</div>` : ""}</td></tr>
      <tr><td>${term("tithi", "Tithi")}</td><td>${pan.tithi.paksha} ${pan.tithi.name}<div class="small muted">until ${fmtTime(pan.tithi.ends)}</div></td></tr>
      <tr><td>${term("nakshatra", "Nakshatra")}</td><td>${pan.nakshatra.name}<div class="small muted">until ${fmtTime(pan.nakshatra.ends)}</div></td></tr>
      <tr><td>${term("pyoga", "Yoga")}</td><td>${pan.yoga.name}</td></tr>
      <tr><td>${term("karana", "Karana")}</td><td>${pan.karana.name}</td></tr>
      <tr><td>Sunrise / sunset</td><td>${fmtTime(pan.sunrise)} / ${fmtTime(pan.sunset)}</td></tr>
    </table></div>
    <div class="card"><h3>Times of the day</h3><table class="t">
      <tr><td>${term("rahukala", "Rahu kala")}</td><td>${fmtTime(pan.rahu_kala?.[0])}–${fmtTime(pan.rahu_kala?.[1])}</td></tr>
      <tr><td>Yamaganda</td><td>${fmtTime(pan.yamaganda?.[0])}–${fmtTime(pan.yamaganda?.[1])}</td></tr>
      <tr><td>Gulika kala</td><td>${fmtTime(pan.gulika_kala?.[0])}–${fmtTime(pan.gulika_kala?.[1])}</td></tr>
      <tr><td>Abhijit (good)</td><td>${fmtTime(pan.abhijit?.[0])}–${fmtTime(pan.abhijit?.[1])}</td></tr></table>
      <p class="small muted">For the birthplace. These follow the traditional eighths of the day.</p></div>
    <div class="card"><h3>For you now</h3>
      <p>${periodsText(c)}</p>
      <p>${t.sade_sati ? `${term("sadesati", "Sade Sati")} is running: ${t.sade_sati}.` : `Saturn is ${nth(t.saturn_from_moon)} from your Moon, so no ${term("sadesati", "Sade Sati")} now.`}</p>
    </div>
  </div>
  <div class="card" style="margin-top:18px"><h3>Planets today, in your chart</h3>
    <table class="t"><tr><th>Planet</th><th>Sign</th><th>Nakshatra</th><th>House from Lagna</th><th>From Moon</th></tr>
    ${t.planets.map(p => `<tr><td>${discSvg(p.id, 16)} ${p.name}${p.retrograde && !["rahu", "ketu"].includes(p.id) ? " (R)" : ""}</td><td>${p.sign_name} ${p.dm}</td><td>${p.nakshatra} ${p.pada}</td><td>${p.house_from_lagna} · ${HT(c, p.house_from_lagna).title}</td><td>${p.house_from_moon}</td></tr>`).join("")}</table>
    <div class="learnbox">Transits (gochara) are read from the Moon sign most of all. Slow planets (Saturn, Jupiter, Rahu, Ketu) matter more than fast ones.</div>
  </div>`;
}

// ---------------------------------------------------------------- sky
export async function sky(main) {
  const c = state.chart;
  main.innerHTML = `<div class="loading">Turning the sky back to that minute…</div>`;
  const F = await api("/api/skyframes", { birth: birth() });
  const birthLocal = new Date(F.birth_local.slice(0, 19));
  let m = 0, playing = null;
  main.innerHTML = `<div class="page-head"><h1>Sky</h1><div class="grow"></div><span class="muted small">Drag the day and watch the rising sign change</span></div>
  <div class="skywrap">
    <div class="card"><div id="dome"></div>
      <div class="row" style="margin-top:10px"><button class="pill" id="play">▶ Play</button><input type="range" id="slider" min="-720" max="720" step="6" value="0" style="flex:1"><button class="pill" id="back">Birth</button></div>
    </div>
    <div class="card">
      <div class="row" style="gap:26px"><div class="stat"><span class="k">Time</span><span class="v" id="sTime"></span></div><div class="stat"><span class="k">${term("lagna", "Rising")}</span><span class="v" id="sAsc"></span></div></div>
      <div id="miniN" style="margin:14px 0"></div>
      <div class="learnbox" id="skyText"></div>
    </div>
  </div>`;
  const lerpAng = (a, b, f) => (a + (((b - a + 540) % 360) - 180) * f + 360) % 360;
  const at = mm => {
    const i = Math.round((mm + 720) / 6);
    const fr = F.frames[Math.max(0, Math.min(F.frames.length - 1, i))];
    const k = Math.min(F.hourly.length - 2, Math.floor((mm + 720) / 60));
    const f = ((mm + 720) - k * 60) / 60;
    const lons = {};
    for (const p of ORDER) lons[p] = lerpAng(F.hourly[k].lons[p], F.hourly[k + 1].lons[p], f);
    return { asc: fr.asc, mc: fr.mc, lons };
  };
  const draw = () => {
    const s = at(m);
    const pos = {};
    for (const p of ORDER) pos[p] = { sign: Math.floor(s.lons[p] / 30) + 1, deg: s.lons[p] % 30 };
    const asc = { sign: Math.floor(s.asc / 30) + 1, deg: s.asc % 30 };
    document.getElementById("dome").innerHTML = domeSvg(s, pos);
    drawChart(document.getElementById("miniN"), pos, asc, { style: "north", display: state.settings.display });
    const tt = new Date(birthLocal.getTime() + m * 60000);
    document.getElementById("sTime").textContent = tt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + (m ? ` (${m > 0 ? "+" : "−"}${Math.abs(m / 60).toFixed(1)} h)` : " · birth");
    document.getElementById("sAsc").textContent = SIGNS[asc.sign - 1];
    const sunH = ((pos.sun.sign - asc.sign + 12) % 12) + 1;
    document.getElementById("skyText").innerHTML = `The ring is the ${term("sidereal", "zodiac")}. The left edge of the horizon is <b>east</b>: whatever sign is rising there is house 1. Signs above the horizon are houses 7–12, below it 1–6.<br><br>The Sun is in house ${sunH}, so it is ${sunH >= 7 ? "<b>up in the sky</b> (day)" : "<b>below the horizon</b> (night)"}. ${m === 0 ? "This is the moment of birth." : "Notice how the whole chart turns while the planets barely move. That is why the birth time matters so much."}`;
  };
  const slider = document.getElementById("slider");
  slider.oninput = () => { m = +slider.value; draw(); };
  document.getElementById("back").onclick = () => { m = 0; slider.value = 0; draw(); };
  document.getElementById("play").onclick = e => {
    if (playing) { clearInterval(playing); playing = null; e.target.textContent = "▶ Play"; return; }
    e.target.textContent = "❚❚ Pause";
    playing = setInterval(() => { if (!document.getElementById("slider")) { clearInterval(playing); return; } m = m >= 720 ? -720 : m + 6; slider.value = m; draw(); }, 60);
  };
  draw();
}

function domeSvg(s, pos) {
  const W = 640, H = 470, cx = W / 2, cy = 235, R = 200;
  const sunUp = (((pos.sun.sign - (Math.floor(s.asc / 30) + 1) + 12) % 12) + 1) >= 7;
  const ang = lon => Math.PI + ((lon - s.asc) * Math.PI) / 180; // asc on the left (east), houses 1-6 below
  const xy = (lon, r) => [cx + r * Math.cos(ang(lon)), cy - r * Math.sin(ang(lon))];
  const sky = sunUp ? ["#8ec5ff", "#dcefff"] : ["#0b1030", "#2a2f66"];
  let g = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;border-radius:14px;display:block">
    <defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
    <linearGradient id="earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2f2a"/><stop offset="1" stop-color="#1b1512"/></linearGradient>
    ${Object.entries(COLORS).map(([p, c]) => `<radialGradient id="g-${p}" cx="35%" cy="32%" r="75%"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`).join("")}</defs>
    <rect width="${W}" height="${cy}" fill="url(#skyg)"/><rect y="${cy}" width="${W}" height="${H - cy}" fill="url(#earth)" opacity=".92"/>`;
  if (!sunUp) for (let i = 0; i < 40; i++) g += `<circle cx="${(i * 97) % W}" cy="${(i * 53) % (cy - 10)}" r="${i % 3 ? 0.8 : 1.3}" fill="#fff" opacity=".7"/>`;
  g += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${sunUp ? "rgba(20,26,51,.35)" : "rgba(255,255,255,.35)"}" stroke-width="22"/>`;
  for (let i = 0; i < 12; i++) {
    const [x1, y1] = xy(i * 30, R - 11), [x2, y2] = xy(i * 30, R + 11);
    g += `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${sunUp ? "rgba(20,26,51,.4)" : "rgba(255,255,255,.4)"}"/>`;
    const [tx, ty] = xy(i * 30 + 15, R);
    g += `<text x="${tx}" y="${ty + 4}" font-size="11" text-anchor="middle" fill="${ty > cy ? "#e9e1d8" : sunUp ? "#141a33" : "#e8ebf7"}">${SIGNS[i].slice(0, 3)}</text>`;
  }
  ORDER.forEach((p, k) => {
    const lon = (pos[p].sign - 1) * 30 + pos[p].deg;
    const [x, y] = xy(lon, R - 38 - (k % 2) * 16);
    const r = p === "sun" ? 13 : p === "moon" ? 10 : 7;
    g += p === "saturn" ? `<ellipse cx="${x}" cy="${y}" rx="12" ry="3.5" fill="none" stroke="#9aa7d8" stroke-width="1.3" transform="rotate(-18 ${x} ${y})"/>` : "";
    const below = y > cy;
    g += `<g opacity="${below ? 0.55 : 1}"><circle cx="${x}" cy="${y}" r="${r}" fill="url(#g-${p})"/><text x="${x}" y="${y - r - 4}" font-size="10.5" text-anchor="middle" fill="${below ? "#d8cfc8" : sunUp ? "#141a33" : "#e8ebf7"}">${NAMES[p]}</text></g>`;
  });
  g += `<line x1="0" y1="${cy}" x2="${W}" y2="${cy}" stroke="#e8a33d" stroke-width="2"/>
    <text x="10" y="${cy - 8}" font-size="12" fill="#e8a33d" font-weight="700">EAST · rising</text><text x="${W - 10}" y="${cy - 8}" font-size="12" fill="#e8a33d" font-weight="700" text-anchor="end">WEST · setting</text>
    <text x="${cx}" y="${H - 10}" font-size="11" fill="#cbbfb6" text-anchor="middle">below the horizon: houses 1–6, not visible at that moment</text></svg>`;
  return g;
}

// ---------------------------------------------------------------- ask (AI guide)
export async function ask(main) {
  const p = person();
  state.ui.chats = state.ui.chats || {};
  const chat = (state.ui.chats[p.id] = state.ui.chats[p.id] || []);
  state.ui.mode = state.ui.mode || "ask";
  const modes = [["ask", "Ask"], ["teach", "Teach me"], ["check", "Check my reading"]];
  const ideas = ["What does my chart say about career?", "Explain my Moon in simple words", "What is my current dasha about?", "Which yogas are strongest in my chart?"];
  const render = () => {
    main.innerHTML = `<div class="page-head"><h1>Ask the guide</h1><div class="grow"></div><div class="seg" id="modeSeg">${modes.map(([k, l]) => `<button data-m="${k}" class="${state.ui.mode === k ? "on" : ""}">${l}</button>`).join("")}</div></div>
    <div class="learnbox">The guide never calculates. It reads the facts the engine worked out, and every claim it makes about a planet's sign or house is <b>checked</b> afterwards: ✓ correct, ✗ wrong.</div>
    <div class="chat" id="chat">${chat.map(msgHtml).join("") || `<div class="row">${ideas.map(i => `<button class="pill idea">${i}</button>`).join("")}</div>`}</div>
    <div class="composer"><textarea id="q" placeholder="Ask about this chart in any language…"></textarea><button class="btn" id="send">Ask</button></div>`;
    document.getElementById("modeSeg").onclick = e => { const b = e.target.closest("button"); if (b) { state.ui.mode = b.dataset.m; render(); } };
    main.querySelectorAll(".idea").forEach(b => b.onclick = () => { document.getElementById("q").value = b.textContent; send(); });
    document.getElementById("send").onclick = send;
    document.getElementById("q").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } };
  };
  const msgHtml = m => m.role === "user" ? `<div class="msg user">${esc(m.content)}</div>` :
    `<div class="msg ai">${md(m.content)}${m.checks && m.checks.length ? `<div class="check">${m.checks.map(k => `<span class="${k.ok ? "ok" : "bad"}">${k.ok ? "✓" : "✗"} ${esc(k.claim)}${k.ok ? "" : ` → ${esc(k.truth)}`}</span>`).join(" · ")}</div>` : ""}</div>`;
  const send = async () => {
    const q = document.getElementById("q").value.trim();
    if (!q) return;
    const history = chat.map(m => ({ role: m.role, content: m.content }));
    chat.push({ role: "user", content: q });
    render();
    document.getElementById("chat").insertAdjacentHTML("beforeend", `<div class="msg ai muted" id="thinking">Reading the chart…</div>`);
    try {
      const r = await api("/api/ask", { birth: birth(), question: q, mode: state.ui.mode, history });
      chat.push({ role: "assistant", content: r.answer, checks: r.checks });
    } catch (e) {
      chat.push({ role: "assistant", content: "Sorry, " + e.message });
    }
    render();
  };
  render();
}
function md(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").split(/\n{2,}/).map(p => `<p>${p.replace(/\n- /g, "<br>• ").replace(/^- /, "• ").replace(/\n/g, "<br>")}</p>`).join("");
}

// ---------------------------------------------------------------- learn
export async function learn(main) {
  const P = [["sun", "Soul and confidence: father, authority, vitality."], ["moon", "Mind and feelings: mother, comfort, memory."], ["mars", "Energy and courage: siblings, property, sport."], ["mercury", "Thinking and speech: learning, trade, writing."], ["jupiter", "Wisdom: teachers, children, faith, fortune."], ["venus", "Love and pleasure: partner, beauty, art, comfort."], ["saturn", "Time and discipline: work, delay, endurance."], ["rahu", "Hunger and ambition: the foreign and the new."], ["ketu", "Detachment: the past, insight, spirituality."]];
  const HOUSES = ["Self, body", "Money, family, speech", "Courage, siblings, skills", "Home, mother, peace", "Children, creativity, learning", "Work, health, rivals", "Partner, marriage", "Change, secrets, longevity", "Luck, teachers, faith", "Career, status", "Gains, friends, wishes", "Expenses, foreign, liberation"];
  main.innerHTML = `<div class="page-head"><h1>Learn Jyotish</h1></div>
  <div class="card"><h2>How a birth chart is made, in four steps</h2>
    <ol style="line-height:1.9;margin:10px 0 0">
      <li><b>The sky at that minute.</b> From the date, time and place we work out where the Sun, Moon and planets were, using NASA's planetary tables.</li>
      <li><b>The star zodiac.</b> Jyotish measures against the stars (${term("sidereal", "sidereal")}), so we subtract the ${term("ayanamsa", "ayanamsa")}, about 24° today.</li>
      <li><b>The rising sign.</b> Whichever sign is coming up on the eastern horizon is the ${term("lagna", "Lagna")}: house 1.</li>
      <li><b>The houses.</b> The next sign is house 2, and so on round the circle. Each planet now sits in one house, one part of life.</li>
    </ol><p><a class="btn alt" href="#/sky">See it happen in the Sky page</a></p></div>
  <div class="grid2" style="margin-top:18px">
    <div class="card"><h3>The nine grahas</h3>${P.map(([p, t]) => `<div class="row" style="margin:8px 0">${discSvg(p, 24)}<div><b>${NAMES[p]}</b><div class="small muted">${t}</div></div></div>`).join("")}</div>
    <div class="card"><h3>The twelve houses</h3><table class="t">${HOUSES.map((h, i) => `<tr><td>${i + 1}</td><td>${h}</td></tr>`).join("")}</table></div>
  </div>
  <div class="card" style="margin-top:18px"><h3>Words you will meet</h3><div class="grid3" style="margin-top:10px">${Object.values(G).map(([t, d]) => `<div><b>${t}</b><div class="small muted">${d}</div></div>`).join("")}</div></div>`;
}

// ---------------------------------------------------------------- accuracy
export async function accuracy(main) {
  let a = null;
  try { a = await api("/accuracy.json"); } catch (e) {}
  main.innerHTML = `<div class="page-head"><h1>How accurate</h1></div>
  <div class="grid2"><div class="card"><h3>Where the numbers come from</h3><table class="t">
    <tr><td>Planets</td><td>NASA JPL DE440 planetary ephemeris (the one NASA flies spacecraft with)</td></tr>
    <tr><td>Earth's wobble</td><td>IAU 2000A nutation and IAU 2006 precession</td></tr>
    <tr><td>Clock vs Earth rotation</td><td>Delta-T tables from Skyfield; UT1 for births before 1972</td></tr>
    <tr><td>Ayanamsa</td><td>Lahiri (Indian Astronomical Ephemeris definition), also KP and Raman</td></tr>
    <tr><td>Places</td><td>GeoNames: 70,000+ towns with historical time-zone rules (IANA)</td></tr></table></div>
  <div class="card"><h3>Checked against Swiss Ephemeris</h3>${a ? `<p>${a.charts} random births from ${a.years}: the largest difference in any planet was <b>${a.max_planet_arcsec.toFixed(2)}″</b> (arc-seconds) and in the Ascendant <b>${a.max_asc_arcsec.toFixed(2)}″</b>.</p>
    <p class="small muted">For scale: one nakshatra pada is 12,000″. Rahu uses the true (osculating) node.</p>` : `<p class="muted">Run tests/accuracy_vs_swiss.py to fill this in.</p>`}</div></div>`;
}

// ---------------------------------------------------------------- new birth / people / settings
export async function newBirth(main) {
  const editing = location.hash.includes("edit") && person();
  const p = editing ? person() : { name: "", date: "", time: "", place: "", certainty: "exact" };
  let place = editing ? { name: p.place, lat: p.lat, lon: p.lon, tz: p.tz, short: p.placeShort } : null;
  main.innerHTML = `<div class="page-head"><h1>${editing ? "Edit birth" : "A new birth"}</h1></div>
  <div class="card form">
    <div><label>Name</label><input id="fName" value="${esc(p.name)}" placeholder="Who is this chart for?"></div>
    <div class="row" style="gap:14px"><div style="flex:1"><label>Date of birth</label><input id="fDate" type="date" value="${p.date}"></div><div style="flex:1"><label>Time of birth</label><input id="fTime" type="time" step="1" value="${p.time}"></div></div>
    <div><label>How sure is the time?</label><select id="fCert">${[["exact", "Exact (birth certificate)"], ["5", "Within 5 minutes"], ["15", "Within 15 minutes"], ["60", "Within an hour"], ["unknown", "Unknown"]].map(([k, l]) => `<option value="${k}" ${p.certainty === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    <div><label>Birthplace</label><input id="fPlace" value="${esc(p.place || "")}" placeholder="City, town or village" autocomplete="off"><div id="sug" class="suggest hidden"></div></div>
    <div class="small muted" id="placeInfo">${place ? `${place.lat.toFixed?.(3) ?? place.lat}°, ${place.lon.toFixed?.(3) ?? place.lon}° · ${place.tz}` : ""}</div>
    <div class="row"><button class="btn" id="fSave">${editing ? "Save" : "Make the chart"}</button><span class="small muted" id="fErr"></span></div>
    <p class="small muted">Nothing leaves this computer except the question you send to the guide.</p>
  </div>`;
  const inp = document.getElementById("fPlace"), sug = document.getElementById("sug");
  let tmr;
  inp.oninput = () => {
    clearTimeout(tmr);
    place = null;
    tmr = setTimeout(async () => {
      const list = await api("/api/places?q=" + encodeURIComponent(inp.value));
      sug.classList.toggle("hidden", !list.length);
      sug.innerHTML = list.map((x, i) => `<div data-i="${i}"><b>${esc(x.name)}</b> <span class="muted">${esc(x.region)}, ${esc(x.country)}</span></div>`).join("");
      sug.onclick = e => {
        const d = e.target.closest("[data-i]");
        if (!d) return;
        const x = list[+d.dataset.i];
        place = { name: `${x.name}, ${x.region ? x.region + ", " : ""}${x.country}`, short: x.name, lat: x.lat, lon: x.lon, tz: x.tz };
        inp.value = place.name;
        sug.classList.add("hidden");
        document.getElementById("placeInfo").textContent = `${x.lat.toFixed(3)}°, ${x.lon.toFixed(3)}° · ${x.tz}`;
      };
    }, 180);
  };
  document.getElementById("fSave").onclick = async () => {
    const err = document.getElementById("fErr");
    const v = id => document.getElementById(id).value;
    if (!v("fName") || !v("fDate") || !v("fTime") || !place) { err.textContent = "Please fill in the name, date, time and choose a place from the list."; return; }
    const rec = { id: editing ? p.id : Math.random().toString(36).slice(2, 10), name: v("fName"), date: v("fDate"), time: v("fTime").length === 5 ? v("fTime") + ":00" : v("fTime"), certainty: v("fCert"), place: place.name, placeShort: place.short, lat: place.lat, lon: place.lon, tz: place.tz };
    if (editing) state.people = state.people.map(x => (x.id === rec.id ? rec : x));
    else state.people.push(rec);
    state.currentId = rec.id;
    state.chart = null;
    state.ui = { sel: null, house: null, from: null, varga: "D1" };
    save();
    location.hash = "#/";
  };
}

export async function people(main) {
  main.innerHTML = `<div class="page-head"><h1>Saved people</h1><div class="grow"></div><a class="btn" href="#/new">+ New birth</a></div>
  <div class="card">${state.people.length ? `<table class="t"><tr><th>Name</th><th>Born</th><th>Place</th><th></th></tr>${state.people.map(p => `<tr><td><b>${esc(p.name)}</b></td><td>${p.date} ${p.time.slice(0, 5)}</td><td>${esc(p.place)}</td><td style="text-align:right"><button class="pill" data-open="${p.id}">Open</button> <button class="pill" data-del="${p.id}">Delete</button></td></tr>`).join("")}</table>` : `<div class="empty">No one saved yet.</div>`}</div>`;
  main.querySelectorAll("[data-open]").forEach(b => b.onclick = () => { state.currentId = b.dataset.open; state.ui = { sel: null, house: null, from: null, varga: "D1" }; save(); location.hash = "#/"; });
  main.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
    if (!confirm("Delete this person?")) return;
    state.people = state.people.filter(p => p.id !== b.dataset.del);
    if (state.currentId === b.dataset.del) state.currentId = state.people[0]?.id || null;
    state.chart = null; save(); people(main); renderSide();
  });
}

export async function settings(main) {
  const s = state.settings;
  const seg = (key, opts) => `<div class="seg" data-key="${key}">${opts.map(([k, l]) => `<button data-v="${k}" class="${s[key] === k ? "on" : ""}">${l}</button>`).join("")}</div>`;
  main.innerHTML = `<div class="page-head"><h1>Settings</h1></div>
  <div class="card" style="max-width:720px"><table class="t">
    <tr><td>${term("ayanamsa", "Ayanamsa")}</td><td>${seg("ayanamsa", [["lahiri", "Lahiri"], ["kp", "KP"], ["raman", "Raman"]])}</td></tr>
    <tr><td>Rahu and Ketu</td><td>${seg("node", [["true", "True node"], ["mean", "Mean node"]])}</td></tr>
    <tr><td>Chart drawing</td><td>${seg("style", [["north", "North"], ["south", "South"], ["east", "East"], ["wheel", "Wheel"]])}</td></tr>
    <tr><td>Planets shown as</td><td>${seg("display", [["discs", "Coloured discs"], ["letters", "Letters"]])}</td></tr>
    <tr><td>Theme</td><td>${seg("theme", [["light", "Light"], ["dark", "Dark"]])}</td></tr>
    <tr><td>Learn mode</td><td>${seg("learn", [[true, "On"], [false, "Off"]])}</td></tr>
  </table>
  <p class="small muted" style="margin-top:14px">Your people are kept in this browser only. <button class="pill" id="wipe">Delete all my data</button></p></div>`;
  main.querySelectorAll(".seg").forEach(g => g.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    let v = b.dataset.v;
    if (v === "true") v = g.dataset.key === "learn" ? true : "true";
    if (v === "false") v = false;
    s[g.dataset.key] = v;
    save(); applySettings(); state.chart = null; settings(main);
  });
  document.getElementById("wipe").onclick = () => { if (confirm("Delete every saved person and setting?")) { localStorage.clear(); location.hash = "#/new"; location.reload(); } };
}
