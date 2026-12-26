/* The chat inside the phone: draws the conversation from scenario.js in the chosen language.
   What happens when a button is pressed is decided by the page (opts.onPress), because the floating cards must follow. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = (v, lang) => (v && typeof v === 'object' && !Array.isArray(v) ? v[lang] : v);
  const WAVE = [4,7,12,9,15,18,11,6,9,14,20,16,10,7,12,17,13,8,5,9,13,10,6,4,8,12,15,9,6,4];

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function Chat(root, script, opts = {}) {
    this.root = root; this.script = script; this.opts = opts;
    this.body = root.querySelector('.ph-body');
    this.field = root.querySelector('.ph-field');
    this.mic = root.querySelector('.ph-mic');
    this.lang = opts.lang || 'en';
    this.state = { shown: 0, pressed: {} };
    this.fieldHTML = this.field ? this.field.innerHTML : '';
    this.micHTML = this.mic ? this.mic.innerHTML : '';
    root.querySelectorAll('.ph-lang button').forEach(b => b.addEventListener('click', () => this.setLang(b.dataset.lang)));
    this.body.tabIndex = -1;
    this.syncLang();
  }

  Chat.prototype.setLang = function (lang) {
    if (lang === this.lang) return;
    this.lang = lang; this.syncLang(); this.renderAll();
  };
  Chat.prototype.syncLang = function () {
    this.root.querySelectorAll('.ph-lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === this.lang)));
    this.body.lang = this.lang;
    const ph = this.root.querySelector('.ph-field-text');
    if (ph) ph.textContent = this.lang === 'lt' ? 'Žinutė' : 'Message';
    const sub = this.root.querySelector('.ph-who small');
    if (sub) sub.textContent = this.lang === 'lt' ? 'botas' : 'bot';
  };

  Chat.prototype.renderAll = function () {
    this.gen = (this.gen || 0) + 1;
    this.body.innerHTML = '';
    this.body.appendChild(el('div', 'ph-day', this.lang === 'lt' ? 'Šiandien' : 'Today'));
    for (let i = 0; i < this.state.shown; i++) this.renderStep(i);
    this.toBottom(false);
  };

  Chat.prototype.toBottom = function (smooth = true) {
    this.body.scrollTo({ top: this.body.scrollHeight, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  };

  Chat.prototype.renderStep = function (i) {
    const s = this.script[i], L = this.lang, frag = [];
    if (s.skip) return;
    if (s.day) this.body.appendChild(el('div', 'ph-day', T(s.day, L)));
    const time = `<span class="t">${s.time || ''}</span>`;
    if (s.type === 'voice') {
      const bars = WAVE.map(h => `<span style="height:${h}px"></span>`).join('');
      const m = el('div', 'ph-msg out ph-voice',
        `<button class="play" aria-label="Play voice message"><i class="ph-fill ph-play"></i></button>
         <div class="ph-wave">${bars}<div class="prog">${bars}</div></div>
         <div class="dur"><span>${s.dur}</span><span>${s.time}</span></div>`);
      m.querySelector('.play').addEventListener('click', () => this.playVoice(m, s));
      frag.push(m);
    } else if (s.type === 'heard') {
      const m = el('div', 'ph-msg in', `<span class="ttl">${T(s.label, L)}</span>${T(s.text, L)}${time}`);
      frag.push(m);
    } else {
      let html = '';
      if (s.lead) html += `<span class="ph-lead">${T(s.lead, L)}</span>`;
      if (s.cart) html += `<span class="cart">${T(s.cart, L)}</span>`;
      if (s.groups) html += T(s.groups, L).map(([g, its]) => `<span class="grp">${g}</span>` + its.map(i => `<span class="bul">• ${i}</span>`).join('')).join('');
      if (s.title) html += `<span class="ttl">${T(s.title, L)}</span>`;
      if (s.meta) html += T(s.meta, L).map(x => `<span class="meta">${x}</span>`).join('');
      if (s.sub) html += `<span class="sub">${T(s.sub, L)}</span>`;
      if (s.list) html += '<ul>' + T(s.list, L).map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('') + '</ul>';
      if (s.text) html += `<span class="body">${T(s.text, L)}</span>`;
      if (s.note) html += `<span class="note">${T(s.note, L)}</span>`;
      html += time;
      const m = el('div', `ph-msg ${s.who === 'me' ? 'out' : 'in'}`, html);
      frag.push(m);
      if (s.buttons && !s.hold) {
        const pressed = this.state.pressed[i];
        if (pressed != null) {
          const b = s.buttons.flat()[pressed];
          if (b.reply) frag.push(el('div', 'ph-msg in', `${T(b.reply, L)}<span class="t">${s.time}</span>`));
          else frag.push(el('div', 'ph-receipt', `<i class="ph-bold ph-check"></i>${T(b.done, L)}`));
        } else {
          const kb = el('div', 'ph-kb');
          let idx = 0;
          s.buttons.forEach(row => {
            const r = el('div', 'row');
            row.forEach(b => {
              const n = idx++;
              const btn = el('button', b.primary ? 'primary' : '', T(b.label, L));
              btn.dataset.n = n;
              btn.addEventListener('click', () => this.opts.onPress(s, n, b));
              r.appendChild(btn);
            });
            kb.appendChild(r);
          });
          frag.push(kb);
        }
      }
    }
    if (s.id && frag[0]) frag[0].dataset.id = s.id;
    frag.forEach(f => this.body.appendChild(f));
  };

  Chat.prototype.playVoice = function (m, s) {
    const prog = m.querySelector('.prog'); const icon = m.querySelector('.play i');
    if (reduce) return;
    icon.className = 'ph-fill ph-pause';
    prog.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: 2600, easing: 'linear' })
      .onfinish = () => { icon.className = 'ph-fill ph-play'; };
  };

  Chat.prototype.resetComposer = function () {
    if (this.field) { this.field.innerHTML = this.fieldHTML; this.syncLang(); }
    if (this.mic) { this.mic.classList.remove('on'); if (this.micHTML) this.mic.innerHTML = this.micHTML; }
  };

  Chat.prototype.showAll = function () {
    this.resetComposer();
    this.state.shown = this.script.length;
    this.renderAll();
  };

  Chat.statusBar = () => `
    <div class="ph-island" aria-hidden="true"></div>
    <div class="ph-status" aria-hidden="true"><span data-clock="hm">9:41</span><span class="sb"><i class="ph-fill ph-cell-signal-full"></i><i class="ph-fill ph-wifi-high"></i><i class="ph-fill ph-battery-full"></i></span></div>`;

  Chat.appMarkup = () => `
    <div class="ph-chat">
      <div class="ph-top">
        <span></span>
        <div class="ph-who"><span class="ph-ava"><i class="ph-fill ph-paper-plane-tilt"></i></span><div><b>Asistentas</b><small>bot</small></div></div>
        <div class="ph-lang" role="group" aria-label="Chat language"><button data-lang="en">EN</button><button data-lang="lt">LT</button></div>
      </div>
      <div class="ph-body" aria-live="polite"></div>
      <div class="ph-comp"><div class="ph-field"><span class="ph-field-text">Message</span></div><span class="ph-mic" aria-hidden="true"><i class="ph-fill ph-microphone"></i></span></div>
      <div class="ph-keys"><button id="listsKey">📋 Lists</button></div>
      <div class="ph-sheet" id="phSheet" aria-label="Lists window"><div class="sh-top"><button id="shClose">Close</button><b>Lists</b><span></span></div>
        <div class="lc-seg" role="group" aria-label="Lists"><button data-tab="p" aria-pressed="true">Shopping<span class="n"></span></button><button data-tab="u" aria-pressed="false">Notes<span class="n"></span></button><button data-tab="r" aria-pressed="false">Recipes<span class="n"></span></button></div>
        <div class="lc-chips"></div><div class="sh-scroll"><div class="lc-body"></div><button class="lc-act" hidden></button><div class="lc-reply" tabindex="-1" hidden></div></div><button class="lc-save" hidden></button></div>
    </div>`;

  /* Live clock: any [data-clock="hm"] shows the visitor's time, [data-clock="date"] the date.
     Chat.setClock(moment) moves the phone to another moment, from which the clock keeps running; null brings it back. */
  let shift = 0;
  Chat.now = () => new Date(Date.now() + shift);
  Chat.setClock = moment => { shift = moment ? moment - Date.now() : 0; tick(); };
  function tick() {
    const now = Chat.now();
    const hm = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const date = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    document.querySelectorAll('[data-clock="hm"]').forEach(e => { if (e.textContent !== hm) e.textContent = hm; });
    document.querySelectorAll('[data-clock="date"]').forEach(e => { if (e.textContent !== date) e.textContent = date; });
  }
  Chat.startClock = () => { tick(); setTimeout(() => { tick(); setInterval(tick, 1000); }, 1000 - (Date.now() % 1000)); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Chat.startClock); else Chat.startClock();

  window.PhoneChat = Chat;
})();
