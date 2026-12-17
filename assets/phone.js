/* Interactive chat demo inside the phone.
   Plays a short scripted conversation when the phone scrolls into view.
   Buttons respond to taps; the EN / LT switch re-renders the same state. */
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
    this.state = { shown: 0, pressed: {}, heard: {} };
    this.timers = [];
    this.run = 0;
    this.fieldHTML = this.field ? this.field.innerHTML : '';
    this.micHTML = this.mic ? this.mic.innerHTML : '';
    root.querySelectorAll('.ph-lang button').forEach(b => b.addEventListener('click', () => this.setLang(b.dataset.lang)));
    this.syncLang();
  }

  Chat.prototype.later = function (ms, fn) { const id = setTimeout(fn, reduce ? 0 : ms); this.timers.push(id); return id; };

  Chat.prototype.setLang = function (lang) {
    if (lang === this.lang) return;
    this.lang = lang; this.syncLang(); this.renderAll();
  };
  Chat.prototype.syncLang = function () {
    this.root.querySelectorAll('.ph-lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === this.lang)));
    const ph = this.root.querySelector('.ph-field-text');
    if (ph) ph.textContent = this.lang === 'lt' ? 'Žinutė' : 'Message';
    const sub = this.root.querySelector('.ph-who small');
    if (sub) sub.textContent = this.lang === 'lt' ? 'botas' : 'bot';
  };

  Chat.prototype.renderAll = function () {
    this.body.innerHTML = '';
    this.body.appendChild(el('div', 'ph-day', this.lang === 'lt' ? 'Šiandien' : 'Today'));
    for (let i = 0; i < this.state.shown; i++) this.renderStep(i, false);
    this.toBottom(false);
  };

  Chat.prototype.toBottom = function (smooth = true) {
    this.body.scrollTo({ top: this.body.scrollHeight, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  };

  Chat.prototype.renderStep = function (i, animate) {
    const s = this.script[i], L = this.lang, frag = [];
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
      const done = this.state.heard[i] || !animate;
      const m = el('div', 'ph-msg in', done
        ? `<span class="ttl">${T(s.label, L)}</span>${T(s.text, L)}${time}`
        : `<span class="ph-shimmer">${T(s.pending, L)}</span>`);
      if (!done) this.later(1400, () => {
        this.state.heard[i] = true;
        m.innerHTML = `<span class="ttl">${T(s.label, L)}</span>${T(s.text, L)}${time}`;
        this.toBottom();
      });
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
      if (s.buttons) {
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
              btn.addEventListener('click', () => {
                this.state.pressed[i] = n;
                const top = this.body.scrollTop; this.renderAll(); this.body.scrollTop = top;
                const added = this.body.querySelector(`[data-id="${s.id}"]`);
                const after = added && added.nextElementSibling;
                if (after) { after.classList.add('ph-enter'); if (getComputedStyle(this.body).overflowY !== 'hidden' && after.getBoundingClientRect().bottom > this.body.getBoundingClientRect().bottom) after.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
              });
              r.appendChild(btn);
            });
            kb.appendChild(r);
          });
          frag.push(kb);
        }
      }
    }
    if (s.id && frag[0]) frag[0].dataset.id = s.id;
    frag.forEach(f => { if (animate) f.classList.add('ph-enter'); this.body.appendChild(f); });
  };

  Chat.prototype.playVoice = function (m, s) {
    const prog = m.querySelector('.prog'); const icon = m.querySelector('.play i');
    if (reduce) return;
    icon.className = 'ph-fill ph-pause';
    prog.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: 2600, easing: 'linear' })
      .onfinish = () => { icon.className = 'ph-fill ph-play'; };
  };

  Chat.prototype.record = function (done) {
    // composer turns into a short "recording" state, then the voice note is sent
    const f = this.field, keep = this.fieldHTML;
    const bars = Array.from({ length: 18 }, (_, k) => `<span style="animation-delay:${(k * 73) % 500}ms"></span>`).join('');
    f.innerHTML = `<span class="rec"></span><span class="tc">0:00</span><span class="live">${bars}</span>`;
    this.mic.classList.add('on');
    const tc = f.querySelector('.tc'); let sec = 0;
    clearInterval(this.tick);
    const tick = this.tick = setInterval(() => { sec = Math.min(sec + 1, 14); tc.textContent = `0:${String(sec).padStart(2, '0')}`; }, 110);
    this.later(1700, () => { clearInterval(tick); f.innerHTML = keep; this.syncLang(); this.mic.classList.remove('on'); done(); });
  };

  Chat.prototype.resetComposer = function () {
    clearInterval(this.tick);
    if (this.field) { this.field.innerHTML = this.fieldHTML; this.syncLang(); }
    if (this.mic) { this.mic.classList.remove('on'); if (this.micHTML) this.mic.innerHTML = this.micHTML; }
  };

  Chat.prototype.play = function () {
    this.timers.forEach(clearTimeout); this.timers = []; this.resetComposer();
    this.state = { shown: 0, pressed: {}, heard: {} };
    this.renderAll();
    const run = ++this.run;
    const next = () => {
      if (run !== this.run || this.state.shown >= this.script.length) return;
      const i = this.state.shown, s = this.script[i];
      const show = () => { this.state.shown++; this.renderStep(i, true); this.toBottom(); this.later(s.type === 'heard' ? 2000 : 900, next); };
      if (s.type === 'voice') return this.record(show);
      if (s.who === 'me') return show();
      const typing = s.wait
        ? el('div', 'ph-msg in ph-enter', `<span class="ph-shimmer">${T(s.wait, this.lang)}</span>`)
        : el('div', 'ph-typing ph-enter', '<span></span><span></span><span></span>');
      this.body.appendChild(typing); this.toBottom();
      this.later(s.wait ? 900 : 650, () => { typing.remove(); show(); });
    };
    this.later(500, next);
  };

  Chat.prototype.showAll = function () {
    this.timers.forEach(clearTimeout); this.timers = []; this.run++; this.resetComposer();
    this.state.shown = this.script.length;
    this.script.forEach((s, i) => { if (s.type === 'heard') this.state.heard[i] = true; });
    this.renderAll();
  };

  Chat.prototype.focus = function (id) {
    if (this.state.shown < this.script.length) this.showAll();
    const m = this.body.querySelector(`[data-id="${id}"]`);
    if (!m) return;
    this.body.scrollTo({ top: m.offsetTop - this.body.offsetTop - 14, behavior: reduce ? 'auto' : 'smooth' });
    m.classList.remove('flash'); void m.offsetWidth; m.classList.add('flash');
  };

  Chat.statusBar = () => `
    <div class="ph-island" aria-hidden="true"></div>
    <div class="ph-status" aria-hidden="true"><span data-clock="hm">9:41</span><span class="sb"><i class="ph-fill ph-cell-signal-full"></i><i class="ph-fill ph-wifi-high"></i><i class="ph-fill ph-battery-full"></i></span></div>`;

  Chat.appMarkup = (withBack) => `
    <div class="ph-chat">
      <div class="ph-top">
        ${withBack ? '<button class="ph-back" data-home aria-label="Back to home screen"><i class="ph ph-caret-left"></i></button>' : '<span></span>'}
        <div class="ph-who"><span class="ph-ava"><i class="ph-fill ph-paper-plane-tilt"></i></span><div><b>Asistentas</b><small>bot</small></div></div>
        <div class="ph-lang" role="group" aria-label="Chat language"><button data-lang="en">EN</button><button data-lang="lt">LT</button></div>
      </div>
      <div class="ph-body" aria-live="polite"></div>
      <div class="ph-comp"><div class="ph-field"><span class="ph-field-text">Message</span></div><button class="ph-mic" aria-label="Record a voice message"><i class="ph-fill ph-microphone"></i></button></div>
    </div>`;

  Chat.mount = (host, script, opts = {}) => {
    host.innerHTML = `<div class="phone" role="img" aria-label="${opts.label || 'Phone showing a private chat with the assistant'}"><div class="ph-screen">${Chat.statusBar()}${Chat.appMarkup(false)}<button class="ph-home-ind" aria-label="Replay"></button></div></div>`;
    host.firstElementChild.removeAttribute('role');
    const chat = new Chat(host.querySelector('.phone'), script, opts);
    host.querySelector('.ph-mic').addEventListener('click', () => chat.play());
    host.querySelector('.ph-home-ind').addEventListener('click', () => chat.play());
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); chat.play(); } }, { threshold: .35 });
    io.observe(host);
    return chat;
  };

  /* Live clock: any [data-clock="hm"] shows the visitor's time, [data-clock="date"] the date. */
  function tick() {
    const now = new Date();
    const hm = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const date = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    document.querySelectorAll('[data-clock="hm"]').forEach(e => { if (e.textContent !== hm) e.textContent = hm; });
    document.querySelectorAll('[data-clock="date"]').forEach(e => { if (e.textContent !== date) e.textContent = date; });
  }
  Chat.startClock = () => { tick(); setTimeout(() => { tick(); setInterval(tick, 1000); }, 1000 - (Date.now() % 1000)); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Chat.startClock); else Chat.startClock();

  window.PhoneChat = Chat;
})();
