// Telegram asistento atminties žemėlapis (Telegram Mini App).
// Kortelės ateina adreso dalyje po „#“ (į serverį ji nesiunčiama). Pakeitimai grąžinami botui per
// Telegram.WebApp.sendData. Puslapis pats niekur nesijungia (žr. CSP index.html) ir nieko neišsaugo telefone.
// Visas tekstas rodomas per textContent, value ar canvas – jis niekada nevykdomas kaip kodas.
"use strict";

const tg = window.Telegram && window.Telegram.WebApp;
const inTelegram = !!(tg && tg.platform && tg.platform !== "unknown");
const COLORS = ["#a08cff", "#22b79a", "#f2805c", "#e2a72c", "#4a9ff2", "#ea6aa0", "#98a1ab"];
const LIMIT = 4000;                       // Telegram.sendData priima iki 4096 baitų
const DAY0 = Date.UTC(2026, 0, 1);
const TOP = 112;                          // paieškos ir temų juostos aukštis
const $ = id => document.getElementById(id);
const canvas = $("map"), ctx = canvas.getContext("2d");

let themes = [], nodes = [], edges = [], gone = [], sel = null, linking = false, scope = "", created = 0;
const off = new Set();
const view = { x: 0, y: 0, k: 1 };
let W = 0, H = 0, frame = 0;
let before = null, reshape = false;   // vaizdas prieš atveriant kortelę; ar pasikeitė ryšiai

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function btn(text, fn, cls, label) {
  const b = el("button", cls, text);
  b.type = "button";
  if (label) b.setAttribute("aria-label", label);
  b.addEventListener("click", fn);
  return b;
}
const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const day = n => new Date(DAY0 + n * 864e5).toISOString().slice(0, 10);

// ---- duomenys ----
async function decode(hash) {
  if (hash.charAt(0) !== "z") throw new Error("nežinomas formatas");
  let s = hash.slice(1).replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bytes = Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return JSON.parse(await new Response(stream).text());
}
function load(d) {
  themes = d.t;
  scope = d.r || "";
  nodes = d.k.map(([id, name, theme, short, facts, , hidden]) => ({
    id, name, theme, short, hidden, links: new Set(), lost: [],
    facts: (facts || []).map(([text, n], i) => ({ text, day: n, at: i, old: text })),
    was: { name, theme, short, links: new Set() },
  }));
  d.k.forEach((c, i) => c[5].forEach(j => { if (nodes[j] && j !== i) { nodes[i].links.add(nodes[j]); nodes[j].links.add(nodes[i]); } }));
  nodes.forEach(n => { n.was.links = new Set(n.links); });
  const parts = [];
  if (scope) parts.push(`Rodoma dalis: ${scope}.`);
  if (d.cut) parts.push(`Netilpo kortelių: ${d.cut}. Rašyk botui, pvz., „parodyk atmintį apie Palangą“.`);
  $("note").textContent = parts.join(" ");
  $("note").hidden = !parts.length;
  rebuild();
  layout();
  drawChips();
  refresh();
}
function rebuild() {
  edges = [];
  const at = new Map(nodes.map((n, i) => [n, i]));
  nodes.forEach((a, i) => a.links.forEach(b => { if (at.get(b) > i) edges.push([a, b]); }));
  nodes.forEach(n => { n.r = 4 + Math.sqrt(n.links.size) * 2.1; });
}

// ---- išdėstymas: kortelės stumia viena kitą, ryšiai traukia ----
function layout() {
  const c = nodes.length, T = 300, push = c > 250 ? 170 : 230, gx = c > 250 ? .05 : .035, gy = gx * .55;
  nodes.forEach((n, i) => { const a = i * 2.4, r = 16 * Math.sqrt(i); n.x = Math.cos(a) * r; n.y = Math.sin(a) * r * 1.4; n.vx = n.vy = 0; });
  for (let t = 0; t < T; t++) {
    const al = Math.pow(1 - t / T, 1.5);
    for (let i = 0; i < c; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < c; j++) {
        const b = nodes[j];
        let dx = a.x - b.x, dy = a.y - b.y;
        const d = Math.max(dx * dx + dy * dy, 60);
        if (d > 160000) continue;
        const f = push * al / d;
        dx *= f; dy *= f; a.vx += dx; a.vy += dy; b.vx -= dx; b.vy -= dy;
      }
      a.vx -= a.x * gx * al; a.vy -= a.y * gy * al;
    }
    for (const [a, b] of edges) {
      const p = a.links.size, q = b.links.size, dx = b.x + b.vx - a.x - a.vx, dy = b.y + b.vy - a.y - a.vy;
      const d = Math.hypot(dx, dy) || 1, len = 24 + a.r + b.r + Math.min(p, q) * 3, f = (d - len) / d * al / Math.min(p, q), w = p / (p + q);
      b.vx -= dx * f * w; b.vy -= dy * f * w; a.vx += dx * f * (1 - w); a.vy += dy * f * (1 - w);
    }
    for (const n of nodes) { n.x += n.vx; n.y += n.vy; n.vx *= .6; n.vy *= .6; }
  }
}

// ---- piešimas ----
const visible = n => !off.has(n.theme);
const color = n => COLORS[n.theme % COLORS.length];
function fit() {
  const shown = nodes.filter(visible);
  if (!shown.length) { draw(); return; }
  const xs = shown.map(n => n.x), ys = shown.map(n => n.y);
  const a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
  view.k = Math.min((W - 76) / (b - a || 1), (H - TOP - 110) / (d - c || 1), 2.2);
  view.x = W / 2 - (a + b) / 2 * view.k;
  view.y = TOP + (H - TOP - 50) / 2 - (c + d) / 2 * view.k;
  draw();
}
function resize() {
  const first = !W, d = window.devicePixelRatio || 1;
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = W * d; canvas.height = H * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  if (first) fit(); else draw();
}
function draw() { if (!frame) frame = requestAnimationFrame(paint); }
function paint() {
  frame = 0;
  const css = getComputedStyle(document.documentElement), line = css.getPropertyValue("--line"), text = css.getPropertyValue("--text"), bg = css.getPropertyValue("--bg");
  const X = n => n.x * view.k + view.x, Y = n => n.y * view.k + view.y, scale = Math.pow(view.k, .6), R = n => Math.max(2.2, n.r * scale);
  const near = sel ? new Set([sel, ...sel.links]) : null;
  ctx.clearRect(0, 0, W, H);
  for (const [a, b] of edges) {
    if (!visible(a) || !visible(b)) continue;
    const hot = sel && (a === sel || b === sel);
    ctx.globalAlpha = sel && !hot ? .25 : 1;
    ctx.strokeStyle = hot ? color(sel) : line;
    ctx.lineWidth = hot ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(X(a), Y(a)); ctx.lineTo(X(b), Y(b)); ctx.stroke();
  }
  for (const n of nodes) {
    if (!visible(n)) continue;
    ctx.globalAlpha = near && !near.has(n) ? .22 : 1;
    ctx.fillStyle = color(n);
    ctx.beginPath(); ctx.arc(X(n), Y(n), R(n), 0, 7); ctx.fill();
    if (n === sel) { ctx.strokeStyle = text; ctx.lineWidth = 2.5; ctx.stroke(); }
  }
  ctx.globalAlpha = 1; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.lineJoin = "round";
  const used = [];
  const order = nodes.filter(n => visible(n) && (!near || near.has(n))).sort((a, b) => (b === sel) - (a === sel) || b.links.size - a.links.size);
  for (const n of order) {   // pavadinimai, kurie nesikerta; pirmi – daugiausia ryšių turintys
    const x = X(n), y = Y(n) + R(n) + 3;
    if (x < -40 || x > W + 40 || y < 0 || y > H) continue;
    const size = n === sel ? 15 : Math.min(14, 11 + n.links.size * .15), name = n.name.length > 26 ? n.name.slice(0, 25) + "…" : n.name || "(be pavadinimo)";
    ctx.font = `${n === sel || n.links.size > 8 ? 600 : 400} ${size}px -apple-system,"Segoe UI",sans-serif`;
    const w = ctx.measureText(name).width / 2 + 3, box = [x - w, y - 1, x + w, y + size + 3];
    if (n !== sel && used.some(q => q[0] < box[2] && q[2] > box[0] && q[1] < box[3] && q[3] > box[1])) continue;
    used.push(box);
    ctx.strokeStyle = bg; ctx.lineWidth = 3.5; ctx.strokeText(name, x, y);
    ctx.fillStyle = text; ctx.fillText(name, x, y);
  }
}
function select(n) {
  if (n && !sel) before = { ...view };
  sel = n; linking = false;
  $("msg").hidden = true;
  if (n && off.delete(n.theme)) drawChips();
  sheet();
  if (n) { center(); return; }
  if (reshape) { reshape = false; layout(); fit(); } else { if (before) Object.assign(view, before); draw(); }
  before = null;
}
function center() {   // pasirinkta kortelė ir jos ryšiai – virš atverto lapo
  if (!sel) { draw(); return; }
  const free = H - ($("sheet").offsetHeight || 0), shown = [sel, ...sel.links].filter(visible);
  const rx = Math.max(20, ...shown.map(m => Math.abs(m.x - sel.x))), ry = Math.max(20, ...shown.map(m => Math.abs(m.y - sel.y)));
  view.k = Math.max(.45, Math.min(2, (W / 2 - 34) / rx, ((free - TOP) / 2 - 22) / ry));
  view.x = W / 2 - sel.x * view.k;
  view.y = TOP + (free - TOP) / 2 - 8 - sel.y * view.k;
  draw();
}

// ---- pirštai ir pelė ----
const touches = new Map();
let moved = 0, pinch = 0;
const point = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function zoom(cx, cy, f) {
  const k = Math.min(6, Math.max(.15, view.k * f));
  view.x = cx - (cx - view.x) * k / view.k; view.y = cy - (cy - view.y) * k / view.k; view.k = k;
  draw();
}
canvas.addEventListener("pointerdown", e => {
  try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* nieko */ }
  touches.set(e.pointerId, point(e)); pinch = 0;
  if (touches.size === 1) moved = 0;
  if (document.activeElement) document.activeElement.blur();
});
canvas.addEventListener("pointermove", e => {
  if (!touches.has(e.pointerId)) return;
  const a = touches.get(e.pointerId), b = point(e);
  touches.set(e.pointerId, b);
  if (touches.size === 1) {
    moved += Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (moved > 6) { view.x += b[0] - a[0]; view.y += b[1] - a[1]; draw(); }
  } else {
    moved = 99;
    const [p, q] = [...touches.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (pinch) zoom((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d / pinch);
    pinch = d;
  }
});
function release(e) {
  if (!touches.has(e.pointerId)) return;
  const [a, b] = touches.get(e.pointerId);
  touches.delete(e.pointerId); pinch = 0;
  if (e.type !== "pointerup" || moved > 6 || touches.size) return;
  let best = null, dist = 26;
  for (const n of nodes) {
    if (!visible(n)) continue;
    const d = Math.hypot(n.x * view.k + view.x - a, n.y * view.k + view.y - b) - n.r * Math.pow(view.k, .6);
    if (d < dist) { dist = d; best = n; }
  }
  select(best);
}
canvas.addEventListener("pointerup", release);
canvas.addEventListener("pointercancel", release);
canvas.addEventListener("wheel", e => { e.preventDefault(); const [a, b] = point(e); zoom(a, b, Math.exp(-e.deltaY * .0015)); }, { passive: false });

// ---- temos ir paieška ----
function drawChips() {
  const box = $("chips");
  box.textContent = "";
  themes.forEach((t, i) => {
    const count = nodes.filter(n => n.theme === i).length;
    if (!count) return;
    const b = btn("", () => { if (!off.delete(i)) off.add(i); if (sel && off.has(sel.theme)) select(null); drawChips(); draw(); });
    b.setAttribute("aria-pressed", String(!off.has(i)));
    const dot = el("i"); dot.style.background = COLORS[i % COLORS.length];
    b.append(dot, `${t} ${count}`);
    box.append(b);
  });
}
function matches(text, skip) {
  const q = norm(text.trim());
  return nodes.filter(n => !(skip && skip.has(n)) && norm([n.name, n.short, ...n.facts.map(f => f.text)].join(" ")).includes(q))
    .sort((a, b) => norm(b.name).startsWith(q) - norm(a.name).startsWith(q) || b.links.size - a.links.size).slice(0, 30);
}
function results(box, found, fn) {
  box.textContent = "";
  if (!found.length) box.append(el("div", "empty", "Nieko neradau."));
  for (const n of found) {
    const b = btn("", () => fn(n));
    b.append(el("div", "", n.name), el("small", "", [themes[n.theme], n.short].filter(Boolean).join(" · ")));
    box.append(b);
  }
}
$("q").addEventListener("input", () => {
  const on = !!$("q").value.trim();
  $("res").hidden = !on; $("chips").hidden = on;
  if (on) results($("res"), matches($("q").value), n => { $("q").value = ""; $("res").hidden = true; $("chips").hidden = false; select(n); });
});

// ---- kortelės lapas ----
function field(label, value, fn, cls, placeholder) {
  const l = el("label", "", label), i = el("input", cls);
  i.value = value; i.maxLength = 60; i.placeholder = placeholder || ""; i.autocomplete = "off";
  i.addEventListener("input", () => { fn(i.value); refresh(); draw(); });
  l.append(i);
  return l;
}
function sheet() {
  const s = $("sheet"), n = sel;
  s.textContent = ""; s.hidden = !n; $("add").hidden = !!n;
  refresh();
  if (!n) return;
  const head = el("div", "row"), name = el("input", "title");
  name.value = n.name; name.maxLength = 60; name.placeholder = "Pavadinimas"; name.setAttribute("aria-label", "Pavadinimas"); name.autocomplete = "off";
  name.addEventListener("input", () => { n.name = name.value; refresh(); draw(); });
  head.append(name, btn("Uždaryti", () => select(null)));
  s.append(head);
  const theme = el("select");
  themes.forEach((t, i) => { const o = el("option", "", t); o.value = i; theme.append(o); });
  theme.value = n.theme;
  theme.addEventListener("change", () => { n.theme = Number(theme.value); off.delete(n.theme); drawChips(); refresh(); draw(); });
  const themeLabel = el("label", "", "Tema");
  themeLabel.append(theme);
  s.append(field("Trumpai (pagal tai botas atpažįsta kortelę)", n.short, v => { n.short = v; }, "", "pvz., mano kirpėjas"), themeLabel);

  s.append(el("label", "", "Faktai"));
  if (n.hidden) s.append(el("div", "empty", n.hidden === 2
    ? `Jautri kortelė, faktai čia nerodomi. Parašyk botui „parodyk atmintį apie ${n.was.name}“.`
    : `Faktai netilpo. Parašyk botui „parodyk atmintį apie ${n.was.name}“.`));
  n.facts.forEach((f, i) => {
    const row = el("div", "row"), inp = el("input");
    inp.value = f.text; inp.maxLength = 300; inp.setAttribute("aria-label", "Faktas " + (i + 1)); inp.autocomplete = "off";
    inp.addEventListener("input", () => { f.text = inp.value; refresh(); });
    row.append(inp, btn("✕", () => { if (f.old !== undefined) n.lost.push(f); n.facts.splice(i, 1); sheet(); }, "del", "Pamiršti: " + f.text));
    s.append(row, el("small", "", f.old === undefined ? "naujas" : "įsiminta " + day(f.day)));
  });
  const actions = el("div", "wrap");
  actions.append(btn("+ Faktas", () => { n.facts.push({ text: "" }); sheet(); const all = s.querySelectorAll(".row input"); all[all.length - 1].focus(); }));
  s.append(actions);

  s.append(el("label", "", `Susiję (${n.links.size})`));
  const links = el("div", "wrap");
  [...n.links].sort((a, b) => b.links.size - a.links.size).forEach(m => {
    const pair = el("span", "link");
    pair.append(btn(m.name || "(be pavadinimo)", () => select(m)));
    if (linking) pair.append(btn("✕", () => { connect(n, m, false); }, "del", "Nuimti ryšį: " + m.name));
    links.append(pair);
  });
  links.append(btn(linking ? "Baigti" : "Keisti ryšius", () => { linking = !linking; sheet(); center(); }));
  s.append(links);
  if (linking) {
    const find = el("input"), box = el("div", "pick");
    find.placeholder = "Su kuo susieti?"; find.setAttribute("aria-label", "Su kuo susieti"); find.autocomplete = "off";
    const show = () => { box.hidden = !find.value.trim(); if (!box.hidden) results(box, matches(find.value, new Set([n, ...n.links])), m => connect(n, m, true)); };
    find.addEventListener("input", show); show();
    const wrap = el("div", "row"); wrap.append(find);
    s.append(wrap, box);
  }
  const end = el("div", "wrap");
  end.append(btn("Ištrinti kortelę", () => {
    n.links.forEach(m => m.links.delete(n));
    nodes = nodes.filter(m => m !== n);
    if (!n.fresh) gone.push(n);
    reshape = true;
    rebuild(); drawChips(); select(null);
  }, "del"));
  s.append(end);
}
function connect(a, b, on) {
  for (const [p, q] of [[a, b], [b, a]]) { if (on) p.links.add(q); else p.links.delete(q); }
  reshape = true;
  rebuild();
  const top = $("sheet").scrollTop;
  sheet(); $("sheet").scrollTop = top; center();
}
$("add").addEventListener("click", () => {
  created += 1;
  const n = { id: "+" + created, name: "", theme: themes.length - 1, short: "", hidden: 0, links: new Set(), lost: [], facts: [], fresh: true, was: { name: "", theme: -1, short: "", links: new Set() },
    x: (W / 2 - view.x) / view.k, y: (H / 3 - view.y) / view.k, r: 4 };
  nodes.push(n);
  reshape = true;
  rebuild(); drawChips(); select(n);
  $("sheet").querySelector(".title").focus();
});

// ---- pakeitimai botui (tie patys veiksmai, kuriuos supranta zemelapis.py) ----
function changes() {
  const out = [], live = new Set(nodes);
  for (const n of nodes) if (n.fresh && n.name.trim()) out.push(["c", n.id, n.name.trim(), n.theme]);
  for (const n of nodes) {
    if (n.fresh && !n.name.trim()) continue;
    if (!n.fresh) {
      if (n.name.trim() && n.name.trim() !== n.was.name) out.push(["n", n.id, n.name.trim()]);
      if (n.theme !== n.was.theme) out.push(["t", n.id, n.theme]);
    }
    if (n.short.trim() !== n.was.short) out.push(["k", n.id, n.short.trim()]);
    if (!n.hidden) for (const f of n.facts) if (f.old !== undefined && f.text.trim() !== f.old) out.push(["e", n.id, f.at, f.old.slice(0, 40), f.text.trim()]);
    for (const f of n.lost) out.push(["e", n.id, f.at, f.old.slice(0, 40), ""]);
    for (const f of n.facts) if (f.old === undefined && f.text.trim()) out.push(["e", n.id, -1, "", f.text.trim()]);
  }
  const named = n => !n.fresh || n.name.trim();
  for (const a of nodes) {
    for (const b of a.links) if (!a.was.links.has(b) && a.id < b.id && named(a) && named(b)) out.push(["l", a.id, b.id, 1]);
    for (const b of a.was.links) if (!a.links.has(b) && live.has(b) && a.id < b.id) out.push(["l", a.id, b.id, 0]);
  }
  for (const n of gone) out.push(["d", n.id]);
  return out;
}
const pack = list => JSON.stringify({ v: 1, m: "k", c: list });
const bytes = s => new TextEncoder().encode(s).length;
let asking = false, warned = false;
function refresh() {
  const list = changes(), size = bytes(pack(list)), b = $("save");
  b.hidden = !list.length || !!sel;
  b.textContent = `Išsaugoti (${list.length})`;
  if (size > LIMIT) { warned = true; say(`Per daug pakeitimų vienam kartui (${size} iš ${LIMIT}). Kelis atšauk, išsaugok ir atsidaryk atmintį iš naujo.`); }
  else if (warned) { warned = false; $("msg").hidden = true; }
  if (inTelegram && tg.isVersionAtLeast("6.2") && asking !== !!list.length) {
    asking = !!list.length;
    if (asking) tg.enableClosingConfirmation(); else tg.disableClosingConfirmation();
  }
}
function say(text) { $("msg").textContent = text; $("msg").hidden = false; }
$("save").addEventListener("click", () => {
  const out = pack(changes());
  if (bytes(out) > LIMIT) { refresh(); return; }
  if (inTelegram) { try { tg.disableClosingConfirmation(); } catch (_) { /* sena versija */ } tg.sendData(out); }   // Telegram langą uždaro pats
  else say("Čia ne Telegram, todėl nieko neišsaugojau.");
});

// ---- pradžia ----
function theme() {
  const dark = inTelegram ? tg.colorScheme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  draw();
}
async function start() {
  theme();
  if (inTelegram) {
    tg.ready(); tg.expand();
    if (tg.isVersionAtLeast("7.7")) tg.disableVerticalSwipes();   // kad stumdant žemėlapį langas neužsidarytų
    tg.onEvent("themeChanged", theme);
  } else matchMedia("(prefers-color-scheme: dark)").addEventListener("change", theme);
  // Telegram savo duomenis prideda prie tos pačios adreso dalies: „#z…&tgWebApp…“
  const hash = location.hash.slice(1).split("&")[0].split("?")[0];
  try { load(await decode(hash)); } catch (_) {
    $("top").hidden = true; $("add").hidden = true;
    say("Atidaryk šį langą mygtuku „🧠 Atmintis“ Telegram pokalbyje su botu."); return;
  }
  new ResizeObserver(resize).observe(canvas);
  if (!nodes.length) say("Atmintis dar tuščia. Pridėk pirmą kortelę arba parašyk botui „įsimink…“.");
}
start();
