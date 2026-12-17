// Telegram asistento sąrašai (Telegram Mini App).
// Duomenys ateina adreso dalyje po „#“ (į serverį ji nesiunčiama). Pakeitimai grąžinami
// botui per Telegram.WebApp.sendData. Puslapis pats niekur nesijungia (žr. CSP index.html).
// Visas tekstas rodomas per textContent – jis niekada nevykdomas kaip kodas.
"use strict";

const tg = window.Telegram && window.Telegram.WebApp;
// Iš mygtuko po rašymo laukeliu atidarytam langui Telegram initData neperduoda, todėl tikriname platformą.
const inTelegram = !!(tg && tg.platform && tg.platform !== "unknown");
const TABS = [["p", "Pirkiniai"], ["u", "Užrašai"], ["r", "Receptai"]];
const CHECK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';

let data = null;
let tab = "p";
const sel = { p: null, u: null };
const open = new Set();
let picking = null;  // receptas, kuriam dabar renkamas sąrašas
let pending = { p: {}, pc: [], u: {}, ux: [], r: [] };

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function checkbox() { const b = el("span", "box"); b.innerHTML = CHECK; return b; }  // CHECK – mūsų pastovus SVG, ne duomenys

// ---- duomenys ----
function b64ToBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function decode(hash) {
  const kind = hash.charAt(0), body = hash.slice(1);
  const bytes = b64ToBytes(body);
  if (kind === "j") return JSON.parse(new TextDecoder().decode(bytes));
  if (kind !== "z") throw new Error("nežinomas formatas");
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return JSON.parse(await new Response(stream).text());
}

// ---- efektyvi būsena (duomenys + dar neišsaugoti pakeitimai) ----
const key = (a, b) => a + ":" + b;
function bought(lid, item) { const k = key(lid, item[0]); return k in pending.p ? !!pending.p[k] : !!item[3]; }
function cleared(lid, item) { return pending.pc.includes(lid) && bought(lid, item); }
function noteDone(cid, n) { const k = key(cid, n[0]); return k in pending.u ? !!pending.u[k] : !!n[4]; }
function noteGone(cid, n) { return pending.ux.includes(key(cid, n[0])); }

function changes() {
  const c = [];
  for (const [k, v] of Object.entries(pending.p)) { const [l, i] = k.split(":"); c.push(["p", l, i, v]); }
  for (const l of pending.pc) c.push(["pc", l]);
  for (const [k, v] of Object.entries(pending.u)) { const [ca, n] = k.split(":"); c.push(["u", ca, n, v]); }
  for (const k of pending.ux) { const [ca, n] = k.split(":"); c.push(["ux", ca, n]); }
  // pending.r: "receptoId" (numatytasis sąrašas) arba "receptoId|sąrašoId"
  for (const r of pending.r) { const [rid, lid] = String(r).split("|"); c.push(lid ? ["r", rid, lid] : ["r", rid]); }
  return c;
}
function setPending(fn) {
  fn();
  // atsisakyti pakeitimų, kurie grąžina pradinę būseną
  for (const lst of data.p) for (const it of lst[2]) { const k = key(lst[0], it[0]); if (k in pending.p && !!pending.p[k] === !!it[3]) delete pending.p[k]; }
  for (const cat of data.u) for (const n of cat[2]) { const k = key(cat[0], n[0]); if (k in pending.u && !!pending.u[k] === !!n[4]) delete pending.u[k]; }
  persist();
  render();
}

// ---- Telegram atmintis: kad žymės nedingtų užsidarius langui prieš išsaugant ----
const storeKey = () => "pend_" + String(data.t).replace(/[^A-Za-z0-9_-]/g, "");
function persist() {
  if (!(inTelegram && tg.CloudStorage && tg.isVersionAtLeast("6.9"))) return;
  const c = changes();
  if (c.length) tg.CloudStorage.setItem(storeKey(), JSON.stringify(pending));
  else tg.CloudStorage.removeItem(storeKey());
}
function restore() {
  return new Promise(resolve => {
    if (!(inTelegram && tg.CloudStorage && tg.isVersionAtLeast("6.9"))) return resolve();
    tg.CloudStorage.getItem(storeKey(), (err, value) => {
      if (!err && value) {
        try {
          const saved = JSON.parse(value);
          pending = { p: saved.p || {}, pc: saved.pc || [], u: saved.u || {}, ux: saved.ux || [], r: saved.r || [] };
        } catch (e) { /* sugadintas įrašas – ignoruojame */ }
      }
      resolve();
    });
  });
}

// ---- piešimas ----
function renderTabs() {
  const nav = document.getElementById("tabs");
  nav.replaceChildren();
  const counts = {
    p: data.p.reduce((s, l) => s + l[2].filter(it => !bought(l[0], it)).length, 0),
    u: data.u.reduce((s, c) => s + c[2].filter(n => !noteDone(c[0], n) && !noteGone(c[0], n)).length, 0),
    r: data.r.length,
  };
  for (const [id, label] of TABS) {
    const b = el("button", "tab", label);
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(tab === id));
    if (counts[id]) b.append(el("span", "n", String(counts[id])));
    b.onclick = () => { tab = id; render(); window.scrollTo(0, 0); };
    nav.append(b);
  }
}

function renderChips(items, kind, countFn) {
  const box = document.getElementById("chips");
  box.replaceChildren();
  if (!items.length) return;  // pavadinimas rodomas visada, net kai sąrašas ar katalogas vienas
  for (const it of items) {
    const c = el("button", "chip", it[1]);
    c.setAttribute("aria-pressed", String(sel[kind] === it[0]));
    const n = countFn(it);
    if (n) c.append(el("span", "n", String(n)));
    c.onclick = () => { sel[kind] = it[0]; render(); };
    box.append(c);
  }
}

function renderShopping(list) {
  if (!data.p.length) { list.append(el("div", "empty", "Pirkinių sąrašų dar nėra. Pasakyk botui, pvz., „į pirkinius pridėk pieno“.")); return; }
  if (!data.p.some(l => l[0] === sel.p)) sel.p = data.p[0][0];
  renderChips(data.p, "p", l => l[2].filter(it => !bought(l[0], it)).length);
  const lst = data.p.find(l => l[0] === sel.p);
  const visible = lst[2].filter(it => !cleared(lst[0], it));
  if (!visible.length) { list.append(el("div", "empty", "Sąrašas tuščias.")); return; }
  const groups = data.g || [];
  const byGroup = new Map();
  for (const it of visible) {
    const g = groups[it[2]] || "Kita";
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g).push(it);
  }
  for (const g of new Set([...groups, "Kita"])) {
    if (!byGroup.has(g)) continue;
    list.append(el("div", "group", g));
    for (const it of byGroup.get(g)) {
      const row = el("button", "row wide" + (bought(lst[0], it) ? " done" : ""));
      row.append(checkbox(), el("span", "main item", it[1]));
      row.onclick = () => setPending(() => { pending.p[key(lst[0], it[0])] = bought(lst[0], it) ? 0 : 1; });
      list.append(row);
    }
  }
  const nBought = lst[2].filter(it => bought(lst[0], it) && !cleared(lst[0], it)).length;
  if (nBought) {
    const a = el("button", "action", `Išvalyti nupirktus (${nBought})`);
    a.onclick = () => setPending(() => { if (!pending.pc.includes(lst[0])) pending.pc.push(lst[0]); });
    list.append(a);
  } else if (pending.pc.includes(lst[0])) {
    const a = el("button", "action", "Atšaukti išvalymą");
    a.onclick = () => setPending(() => { pending.pc = pending.pc.filter(x => x !== lst[0]); });
    list.append(a);
  }
}

function renderNotes(list) {
  if (!data.u.length) { list.append(el("div", "empty", "Užrašų dar nėra. Pasakyk botui, pvz., „įrašyk į Bot backlog: …“.")); return; }
  if (!data.u.some(c => c[0] === sel.u)) sel.u = data.u[0][0];
  renderChips(data.u, "u", c => c[2].filter(n => !noteDone(c[0], n) && !noteGone(c[0], n)).length);
  const cat = data.u.find(c => c[0] === sel.u);
  if (!cat[2].length) { list.append(el("div", "empty", "Šiame kataloge užrašų nėra.")); return; }
  cat[2].forEach((n, i) => {
    const k = key(cat[0], n[0]);
    const gone = noteGone(cat[0], n);
    const row = el("div", "row" + (noteDone(cat[0], n) ? " done" : "") + (open.has(k) ? " open" : "") + (gone ? " gone" : ""));
    const box = el("button");
    box.append(checkbox());
    box.setAttribute("aria-label", "Pažymėti padarytu");
    box.onclick = () => { if (!gone) setPending(() => { pending.u[k] = noteDone(cat[0], n) ? 0 : 1; }); };
    const main = el("div", "main");
    main.append(el("div", "title", `${i + 1}. ${n[1]}`), el("div", "text", n[2]));
    const meta = el("div", "meta");
    meta.append(el("span", "", "Įrašyta " + n[3]));
    if (gone) {
      const bar = el("div", "gonebar", "Bus ištrinta");
      const undo = el("button", "", "Atšaukti");
      undo.onclick = e => { e.stopPropagation(); setPending(() => { pending.ux = pending.ux.filter(x => x !== k); }); };
      bar.append(undo);
      main.append(meta, bar);
    } else {
      const del = el("button", "del", "Ištrinti");
      del.onclick = e => { e.stopPropagation(); setPending(() => { pending.ux.push(k); }); };
      meta.append(del);
      main.append(meta);
    }
    main.onclick = () => { open.has(k) ? open.delete(k) : open.add(k); render(); };
    row.append(box, main);
    list.append(row);
  });
}

function renderRecipes(list) {
  document.getElementById("chips").replaceChildren();
  if (!data.r.length) { list.append(el("div", "empty", "Receptų dar nėra. Pasakyk botui, pvz., „išsaugok receptą blynai: …“.")); return; }
  for (const r of data.r) {
    const k = "r:" + r[0];
    const box = el("div", "recipe" + (open.has(k) ? " open" : ""));
    const head = el("button", "head");
    head.append(el("span", "title", r[1]), el("span", "chev", "›"));
    head.onclick = () => { open.has(k) ? open.delete(k) : open.add(k); render(); };
    const body = el("div", "body");
    body.append(el("div", "lbl", "Produktai"));
    const ul = el("ul");
    for (const x of r[2]) ul.append(el("li", "", x));
    body.append(ul);
    if (r[3]) { body.append(el("div", "lbl", "Gaminimas"), el("p", "steps", r[3])); }
    const queued = pending.r.find(x => String(x).split("|")[0] === r[0]);
    if (queued !== undefined) {
      const lid = String(queued).split("|")[1];
      const lst = lid && data.p.find(l => l[0] === lid);
      const add = el("button", "pill queued", "✓ Bus sudėta į " + (lst ? lst[1] : "pirkinius"));
      add.onclick = () => setPending(() => { pending.r = pending.r.filter(x => x !== queued); });
      body.append(add);
    } else if (data.p.length < 2) {
      // Vienas sąrašas (ar nė vieno) – rinktis nėra ko.
      const add = el("button", "pill", "🛒 Į pirkinius");
      const only = data.p[0];
      add.onclick = () => setPending(() => { pending.r = [...pending.r, only ? r[0] + "|" + only[0] : r[0]]; });
      body.append(add);
    } else if (picking === r[0]) {
      body.append(el("div", "lbl", "Į kurį sąrašą?"));
      const pick = el("div", "pick");
      for (const lst of data.p) {
        const c = el("button", "chip", lst[1]);
        c.onclick = () => { picking = null; setPending(() => { pending.r = [...pending.r, r[0] + "|" + lst[0]]; }); };
        pick.append(c);
      }
      const no = el("button", "chip ghost", "Atšaukti");
      no.onclick = () => { picking = null; render(); };
      pick.append(no);
      body.append(pick);
    } else {
      const add = el("button", "pill", "🛒 Į pirkinius…");
      add.onclick = () => { picking = r[0]; render(); };
      body.append(add);
    }
    box.append(head, body);
    list.append(box);
  }
}

function renderSave() {
  const n = changes().length;
  if (inTelegram) {
    if (n) { tg.MainButton.setText(`Išsaugoti (${n})`); tg.MainButton.show(); }
    else tg.MainButton.hide();
  } else {
    document.getElementById("fallback").hidden = false;
    document.getElementById("fallbackSave").textContent = `Išsaugoti (${n}) – peržiūra be Telegram`;
  }
}

function render() {
  renderTabs();
  const list = document.getElementById("list");
  list.replaceChildren();
  if (tab === "p") renderShopping(list);
  else if (tab === "u") renderNotes(list);
  else renderRecipes(list);
  renderSave();
}

function save() {
  const out = JSON.stringify({ v: 1, t: data.t, c: changes() });
  if (!inTelegram) { document.getElementById("fallbackOut").textContent = out; return; }
  try {
    tg.sendData(out);  // Telegram po to langą uždaro pats. Neišsaugotų žymių įrašas lieka su senu raktu ir
                       // nebebus naudojamas (po išsaugojimo duomenys kiti); seni įrašai išvalomi kitą kartą.
  } catch (e) {
    const msg = "Nepavyko išsaugoti: per daug pakeitimų vienu kartu. Išsaugok dalimis.";
    if (tg.showAlert) tg.showAlert(msg); else alert(msg);
  }
}

function cleanupOld() {  // seni neišsaugotų žymių įrašai Telegram atmintyje
  if (!(inTelegram && tg.CloudStorage && tg.isVersionAtLeast("6.9"))) return;
  try {
    tg.CloudStorage.getKeys((err, keys) => {
      if (err || !Array.isArray(keys)) return;
      const old = keys.filter(k => k.startsWith("pend_") && k !== storeKey());
      if (old.length) tg.CloudStorage.removeItems(old);
    });
  } catch (e) { /* nesvarbu */ }
}

async function main() {
  if (tg) { tg.ready(); tg.expand(); tg.MainButton.onClick(save); }
  document.getElementById("fallbackSave").onclick = save;
  // Telegram prie adreso dalies po „#“ prideda savo parametrus (pvz. „?tgWebAppData=…“ arba „&tgWebAppVersion=…“).
  // Mūsų duomenys – base64url (be „?“, „&“, „=“), todėl imame tik dalį iki pirmo tokio ženklo.
  const hash = location.hash.replace(/^#/, "").split(/[?&]/)[0];
  const notice = document.getElementById("notice");
  try {
    if (!hash) throw new Error("tuščia");
    data = await decode(hash);
    if (data.v !== 1) throw new Error("versija");
  } catch (e) {
    document.getElementById("list").append(el("div", "empty", "Atidaryk šį langą mygtuku „📋 Sąrašai“ Telegram pokalbyje su asistentu."));
    // Techninė pastaba klaidai rasti: tik ilgis ir ar yra mūsų žymė (jokio turinio).
    const tech = `Techninė informacija: ${hash ? "duomenų dalis " + hash.length + " ženkl., žymė „" + hash.charAt(0) + "“" : "duomenų dalies nėra"}; ${e && e.message ? e.message : e}`;
    document.getElementById("list").append(el("p", "notice", tech));
    return;
  }
  for (const k of ["p", "u", "r"]) if (!Array.isArray(data[k])) data[k] = [];
  tab = TABS.some(t => t[0] === data.a) ? data.a : "p";
  if (data.s) sel[tab] = data.s;
  if (data.trunc) { notice.textContent = "Dalis receptų teksto nerodoma (netilpo). Visas receptas – pokalbyje su botu."; notice.hidden = false; }
  await Promise.race([restore(), new Promise(r => setTimeout(r, 1500))]);  // jei Telegram atmintis neatsako
  render();
  cleanupOld();
}
main();
