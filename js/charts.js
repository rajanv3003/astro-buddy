// SVG chart drawings for Astro Buddy: North, South, East (Bengal) and Wheel.
export const ORDER = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"];
export const SHORT = { sun: "Su", moon: "Mo", mars: "Ma", mercury: "Me", jupiter: "Ju", venus: "Ve", saturn: "Sa", rahu: "Ra", ketu: "Ke", ascendant: "As" };
export const NAMES = { sun: "Sun", moon: "Moon", mars: "Mars", mercury: "Mercury", jupiter: "Jupiter", venus: "Venus", saturn: "Saturn", rahu: "Rahu", ketu: "Ketu", ascendant: "Ascendant" };
export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
export const SIGN_SHORT = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
// Colours follow the traditional gem / colour of each graha.
export const COLORS = {
  sun: ["#ffe08a", "#f08c00", "#b8420b"], moon: ["#ffffff", "#dfe3ea", "#9aa3b2"], mars: ["#ffb199", "#e0412b", "#8f1d12"],
  mercury: ["#c8f7cf", "#3bb35b", "#1b6b33"], jupiter: ["#fff1b8", "#f2c230", "#a9770a"], venus: ["#ffffff", "#f6dbe6", "#c9a1b7"],
  saturn: ["#b7c6ff", "#3e56b8", "#16245e"], rahu: ["#b8bec8", "#5b6270", "#1f232b"], ketu: ["#f4cda0", "#b5733a", "#5e3517"],
};
export const ASPECTS = { mars: [4, 7, 8], jupiter: [5, 7, 9], saturn: [3, 7, 10], rahu: [5, 7, 9], ketu: [5, 7, 9] };
const NS = "http://www.w3.org/2000/svg";

export function defs() {
  let s = "<defs>";
  for (const [p, c] of Object.entries(COLORS)) {
    s += `<radialGradient id="g-${p}" cx="35%" cy="32%" r="75%"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`;
  }
  return s + "</defs>";
}

export function disc(p, x, y, r = 8) {
  if (p === "saturn") {
    return `<g><ellipse cx="${x}" cy="${y}" rx="${r * 1.75}" ry="${r * .5}" fill="none" stroke="#9aa7d8" stroke-width="1.4" transform="rotate(-18 ${x} ${y})"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#g-saturn)"/></g>`;
  }
  if (p === "rahu") return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#g-rahu)"/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="#0d0f14"/>`;
  if (p === "ketu") return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#g-ketu)"/><path d="M${x - r * .6} ${y} h${r * 1.2}" stroke="#3b210d" stroke-width="1.3"/>`;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#g-${p})"/>`;
}

export function discSvg(p, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24">${defs()}${disc(p, 12, 12, 8.5)}</svg>`;
}

const fmtDeg = d => (d == null ? "" : `${Math.floor(d)}°`);

// geometry for the North Indian diamond chart (400 x 400)
const N_POLY = {
  1: [[200, 0], [300, 100], [200, 200], [100, 100]], 2: [[0, 0], [200, 0], [100, 100]], 3: [[0, 0], [100, 100], [0, 200]],
  4: [[0, 200], [100, 100], [200, 200], [100, 300]], 5: [[0, 200], [100, 300], [0, 400]], 6: [[0, 400], [100, 300], [200, 400]],
  7: [[200, 400], [100, 300], [200, 200], [300, 300]], 8: [[200, 400], [300, 300], [400, 400]], 9: [[400, 400], [300, 300], [400, 200]],
  10: [[400, 200], [300, 300], [200, 200], [300, 100]], 11: [[400, 200], [300, 100], [400, 0]], 12: [[400, 0], [300, 100], [200, 0]],
};
const N_CENTER = { 1: [200, 92], 2: [100, 36], 3: [36, 100], 4: [92, 200], 5: [36, 300], 6: [100, 364], 7: [200, 308], 8: [300, 364], 9: [364, 300], 10: [308, 200], 11: [364, 100], 12: [300, 36] };
const N_NUM = { 1: [200, 182], 2: [100, 84], 3: [84, 100], 4: [182, 200], 5: [84, 300], 6: [100, 318], 7: [200, 222], 8: [300, 318], 9: [318, 300], 10: [222, 200], 11: [318, 100], 12: [300, 84] };

// South Indian: fixed signs, 4x4 grid. sign index -> [col,row]
const S_CELL = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];

function placeItems(items, cx, cy, maxCols, spacing = 34, rowH = 30) {
  const n = items.length;
  if (!n) return [];
  const cols = Math.min(maxCols, n);
  const rows = Math.ceil(n / cols);
  const out = [];
  items.forEach((it, i) => {
    const r = Math.floor(i / cols), c = i % cols;
    const inRow = r === rows - 1 ? n - r * cols : cols;
    out.push([it, cx + (c - (inRow - 1) / 2) * spacing * 1.25, cy + (r - (rows - 1) / 2) * rowH]);
  });
  return out;
}

function planetGlyph(p, x, y, deg, opts) {
  const sel = opts.selected === p || (opts.highlight || []).includes(p) ? " sel" : "";
  const label = SHORT[p];
  const showDisc = opts.display !== "letters";
  const lx = showDisc ? x + 4 : x - 8;
  let s = `<g class="pl${sel}" data-p="${p}"><rect x="${x - 15}" y="${y - 12}" width="${showDisc ? 46 : 34}" height="24" rx="7" fill="transparent" stroke="none"/>`;
  if (showDisc) s += disc(p, x - 4, y, 7.5);
  s += `<text x="${lx}" y="${y + 1}" fill="${p === "ascendant" ? "var(--saffron)" : ""}">${label}</text>`;
  if (deg != null && opts.showDeg !== false) s += `<text class="d" x="${lx}" y="${y + 12}">${fmtDeg(deg)}</text>`;
  return s + "</g>";
}

/**
 * pos: {planet: {sign:1..12, deg}} ; asc: {sign, deg}
 * opts: {style, from (sign 1..12 used as house 1), selected, selHouse, display, onPlanet, onHouse, onHouseDbl, center}
 */
export function drawChart(el, pos, asc, opts = {}) {
  const style = opts.style || "north";
  const base = opts.from || asc.sign; // sign in house 1
  let svg = "";
  if (style === "north") svg = north(pos, asc, base, opts);
  else if (style === "south") svg = south(pos, asc, base, opts);
  else if (style === "east") svg = east(pos, asc, base, opts);
  else svg = wheel(pos, asc, base, opts);
  el.innerHTML = svg;
  const root = el.querySelector("svg");
  root.querySelectorAll(".pl").forEach(g => g.addEventListener("click", e => { e.stopPropagation(); opts.onPlanet && opts.onPlanet(g.dataset.p); }));
  root.querySelectorAll(".house").forEach(h => {
    h.addEventListener("click", () => opts.onHouse && opts.onHouse(+h.dataset.sign));
    h.addEventListener("dblclick", () => opts.onHouseDbl && opts.onHouseDbl(+h.dataset.sign));
  });
}

function itemsBySign(pos, asc) {
  const m = {};
  for (let s = 1; s <= 12; s++) m[s] = [];
  m[asc.sign].push(["ascendant", asc.deg]);
  for (const p of ORDER) if (pos[p]) m[pos[p].sign].push([p, pos[p].deg]);
  return m;
}

function aspectLines(pos, centerOfSign, opts, from) {
  const p = opts.selected;
  if (!p || p === "ascendant" || !pos[p]) return "";
  const offs = ASPECTS[p] || [7];
  const [x0, y0] = from;
  let s = "";
  for (const o of offs) {
    const sign = ((pos[p].sign - 1 + o - 1) % 12) + 1;
    const [x1, y1] = centerOfSign(sign);
    const mx = (x0 + x1) / 2 + (y1 - y0) * 0.18, my = (y0 + y1) / 2 - (x1 - x0) * 0.18;
    s += `<path class="aspect" d="M${x0} ${y0} Q${mx} ${my} ${x1} ${y1}"/><circle cx="${x1}" cy="${y1}" r="3.5" fill="var(--gold)"/>`;
  }
  return s;
}

function seenSigns(pos, opts) {
  const p = opts.selected;
  if (!p || p === "ascendant" || !pos[p]) return new Set();
  return new Set((ASPECTS[p] || [7]).map(o => ((pos[p].sign - 1 + o - 1) % 12) + 1));
}

function north(pos, asc, base, opts) {
  const signOfHouse = h => ((base - 1 + h - 1) % 12) + 1;
  const houseOfSign = s => ((s - base + 12) % 12) + 1;
  const by = itemsBySign(pos, asc);
  const seen = seenSigns(pos, opts);
  let s = `<svg class="chart" viewBox="-6 -6 412 412">${defs()}`;
  for (let h = 1; h <= 12; h++) {
    const sg = signOfHouse(h);
    const cls = ["house", sg === asc.sign ? "lagna" : "", opts.selHouse === sg ? "sel" : "", seen.has(sg) ? "seen" : ""].join(" ");
    s += `<polygon class="${cls}" data-sign="${sg}" points="${N_POLY[h].map(p => p.join(",")).join(" ")}"/>`;
  }
  s += `<g class="lines"><rect x="0" y="0" width="400" height="400"/><path d="M0 0 L400 400 M400 0 L0 400 M200 0 L400 200 L200 400 L0 200 Z"/></g>`;
  for (let h = 1; h <= 12; h++) {
    const [x, y] = N_NUM[h];
    s += `<text class="num" x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle">${signOfHouse(h)}</text>`;
  }
  let selXY = null;
  for (let h = 1; h <= 12; h++) {
    const sg = signOfHouse(h);
    const [cx, cy] = N_CENTER[h];
    const diamond = [1, 4, 7, 10].includes(h);
    const placed = placeItems(by[sg], cx, cy, diamond ? 3 : 2, 34, 28);
    for (const [[p, d], x, y] of placed) {
      s += planetGlyph(p, x, y, d, opts);
      if (p === opts.selected) selXY = [x - 4, y];
    }
  }
  if (selXY) s += aspectLines(pos, sg => N_CENTER[houseOfSign(sg)], opts, selXY);
  return s + "</svg>";
}

function south(pos, asc, base, opts) {
  const by = itemsBySign(pos, asc);
  const W = 100;
  const seen = seenSigns(pos, opts);
  let s = `<svg class="chart" viewBox="-6 -6 412 412">${defs()}`;
  const center = sg => { const [c, r] = S_CELL[sg - 1]; return [c * W + W / 2, r * W + W / 2 + 4]; };
  for (let sg = 1; sg <= 12; sg++) {
    const [c, r] = S_CELL[sg - 1];
    const cls = ["house", sg === asc.sign ? "lagna" : "", opts.selHouse === sg ? "sel" : "", seen.has(sg) ? "seen" : ""].join(" ");
    s += `<rect class="${cls}" data-sign="${sg}" x="${c * W}" y="${r * W}" width="${W}" height="${W}"/>`;
  }
  s += `<g class="lines"><rect x="0" y="0" width="400" height="400"/>`;
  for (let i = 1; i < 4; i++) s += `<path d="M${i * W} 0 V${i === 2 ? W : 400} M0 ${i * W} H${i === 2 ? W : 400}"/>`;
  s += `<path d="M${2 * W} ${3 * W} V400 M${3 * W} ${2 * W} H400 M${W} ${W} H${3 * W} V${3 * W} H${W} Z"/></g>`;
  for (let sg = 1; sg <= 12; sg++) {
    const [c, r] = S_CELL[sg - 1];
    const h = ((sg - base + 12) % 12) + 1;
    s += `<text class="num" x="${c * W + 6}" y="${r * W + 14}">${SIGN_SHORT[sg - 1]}</text><text class="num" x="${c * W + W - 6}" y="${r * W + 14}" text-anchor="end">${h}</text>`;
    if (sg === asc.sign) s += `<path d="M${c * W} ${r * W + 24} L${c * W + 24} ${r * W}" stroke="var(--saffron)" stroke-width="1.6"/>`;
  }
  let selXY = null;
  for (let sg = 1; sg <= 12; sg++) {
    const [cx, cy] = center(sg);
    for (const [[p, d], x, y] of placeItems(by[sg].filter(i => i[0] !== "ascendant"), cx, cy, 2, 34, 27)) {
      s += planetGlyph(p, x, y, d, opts);
      if (p === opts.selected) selXY = [x - 4, y];
    }
  }
  if (opts.center) s += `<text class="center-text" x="200" y="192" text-anchor="middle">${opts.center[0] || ""}</text><text class="center-text" x="200" y="212" text-anchor="middle">${opts.center[1] || ""}</text>`;
  if (selXY) s += aspectLines(pos, center, opts, selXY);
  return s + "</svg>";
}

function east(pos, asc, base, opts) {
  // 3x3 grid, centre empty, corners split on the diagonal. Aries top middle, counter-clockwise.
  const W = 400 / 3;
  const by = itemsBySign(pos, asc);
  const seen = seenSigns(pos, opts);
  const P = {
    1: [[W, 0], [2 * W, 0], [2 * W, W], [W, W]],
    2: [[0, 0], [W, 0], [W, W]], 3: [[0, 0], [W, W], [0, W]],
    4: [[0, W], [W, W], [W, 2 * W], [0, 2 * W]],
    5: [[0, 2 * W], [W, 2 * W], [0, 400]], 6: [[W, 2 * W], [W, 400], [0, 400]],
    7: [[W, 2 * W], [2 * W, 2 * W], [2 * W, 400], [W, 400]],
    8: [[2 * W, 2 * W], [400, 400], [2 * W, 400]], 9: [[2 * W, 2 * W], [400, 2 * W], [400, 400]],
    10: [[2 * W, W], [400, W], [400, 2 * W], [2 * W, 2 * W]],
    11: [[2 * W, W], [400, 0], [400, W]], 12: [[2 * W, 0], [400, 0], [2 * W, W]],
  };
  const cen = sg => { const pts = P[sg]; return [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length]; };
  let s = `<svg class="chart" viewBox="-6 -6 412 412">${defs()}`;
  for (let sg = 1; sg <= 12; sg++) {
    const cls = ["house", sg === asc.sign ? "lagna" : "", opts.selHouse === sg ? "sel" : "", seen.has(sg) ? "seen" : ""].join(" ");
    s += `<polygon class="${cls}" data-sign="${sg}" points="${P[sg].map(p => p.join(",")).join(" ")}"/>`;
  }
  s += `<g class="lines"><rect x="0" y="0" width="400" height="400"/><path d="M${W} 0 V400 M${2 * W} 0 V400 M0 ${W} H400 M0 ${2 * W} H400 M0 0 L${W} ${W} M400 0 L${2 * W} ${W} M0 400 L${W} ${2 * W} M400 400 L${2 * W} ${2 * W}"/></g>`;
  let selXY = null;
  for (let sg = 1; sg <= 12; sg++) {
    const [cx, cy] = cen(sg);
    const h = ((sg - base + 12) % 12) + 1;
    s += `<text class="num" x="${cx}" y="${cy - ([1, 4, 7, 10].includes(sg) ? 44 : 22)}" text-anchor="middle">${SIGN_SHORT[sg - 1]} · ${h}</text>`;
    for (const [[p, d], x, y] of placeItems(by[sg].filter(i => i[0] !== "ascendant"), cx, cy + 4, [1, 4, 7, 10].includes(sg) ? 3 : 1, 34, 26)) {
      s += planetGlyph(p, x, y, d, opts);
      if (p === opts.selected) selXY = [x - 4, y];
    }
    if (sg === asc.sign) s += `<text x="${cx}" y="${cy + ([1, 4, 7, 10].includes(sg) ? 50 : 30)}" text-anchor="middle" font-size="11" fill="var(--saffron)" font-weight="700">Lagna</text>`;
  }
  if (opts.center) s += `<text class="center-text" x="200" y="192" text-anchor="middle">${opts.center[0] || ""}</text><text class="center-text" x="200" y="212" text-anchor="middle">${opts.center[1] || ""}</text>`;
  if (selXY) s += aspectLines(pos, cen, opts, selXY);
  return s + "</svg>";
}

// Wheel: the ecliptic as a circle, ascendant on the left (east), houses counter-clockwise.
export function wheel(pos, asc, base, opts, size = 400) {
  const c = size / 2, R = size / 2 - 8, r1 = R - 34, r2 = R - 92;
  const ascLon = (asc.sign - 1) * 30 + (asc.deg || 0);
  const ang = lon => Math.PI + ((lon - ascLon) * Math.PI) / 180; // asc on the left (east); signs run down from it, counter-clockwise
  const xy = (lon, r) => [c + r * Math.cos(ang(lon)), c - r * Math.sin(ang(lon))];
  let s = `<svg class="chart" viewBox="0 0 ${size} ${size}">${defs()}`;
  s += `<circle cx="${c}" cy="${c}" r="${R}" fill="var(--card)" stroke="var(--line-2)"/><circle cx="${c}" cy="${c}" r="${r1}" fill="none" stroke="var(--line-2)"/><circle cx="${c}" cy="${c}" r="${r2}" fill="none" stroke="var(--line)"/>`;
  for (let i = 0; i < 12; i++) {
    const lon = i * 30;
    const [x1, y1] = xy(lon, R), [x2, y2] = xy(lon, r2);
    s += `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="var(--line)"/>`;
    const [tx, ty] = xy(lon + 15, (R + r1) / 2);
    s += `<text class="num" x="${tx}" y="${ty}" text-anchor="middle" dominant-baseline="middle">${SIGN_SHORT[i]}</text>`;
  }
  const [ax1, ay1] = xy(ascLon, R), [ax2, ay2] = xy(ascLon + 180, R);
  s += `<path d="M${ax1} ${ay1} L${ax2} ${ay2}" stroke="var(--saffron)" stroke-width="1.4" stroke-dasharray="4 4"/><text x="${ax1 + 6}" y="${ay1 - 6}" font-size="11" fill="var(--saffron)">ASC</text>`;
  const used = [];
  for (const p of ORDER) {
    if (!pos[p]) continue;
    const lon = (pos[p].sign - 1) * 30 + (pos[p].deg || 0);
    let rr = (r1 + r2) / 2 + 4;
    for (const u of used) if (Math.abs(((lon - u + 540) % 360) - 180) < 7) rr -= 22;
    used.push(lon);
    const [x, y] = xy(lon, rr);
    s += planetGlyph(p, x + 4, y, pos[p].deg, { ...opts, showDeg: false });
  }
  return s + "</svg>";
}
