/* Home page: the phone in 3D, the floating cards, the camera and torch, and the story told by scrolling.
   html.live (set in the page's head) means the full scene; without it the same things are shown as a plain page. */
(function () {
  const live = document.documentElement.classList.contains('live');
  document.documentElement.classList.add('js');
  const $ = s => document.querySelector(s);
  const scene = $('#scene'), frame = $('#frame'), world = $('#world'), cardworld = $('#cardworld'), rig = $('#rig'), ground = $('#ground');

  /* ---------- device ---------- */
  // the frame: side walls that follow the rounded outline (straight sides plus short facets around each corner),
  // 30 px deep, so the phone has a real edge from every angle. The buttons sit on the walls.
  const PW = 340, PH = 700, PR = 56, DEPTH = 30, FACETS = 7;
  let walls = '';
  const wall = (x, y, deg, len, cls = '', depth = DEPTH, out = 0, tag = 'i', attrs = '') => {
    const r = deg * Math.PI / 180, nx = Math.cos(r), ny = Math.sin(r);
    const tf = `translate3d(${(x + nx * out).toFixed(2)}px, ${(y + ny * out).toFixed(2)}px, 0) rotateZ(${deg}deg) rotateY(90deg)`;
    walls += `<${tag} class="wall${cls}" ${attrs} style="width:${depth}px;height:${len.toFixed(2)}px;margin:${(-len / 2).toFixed(2)}px 0 0 ${-depth / 2}px;--nx:${nx.toFixed(3)};--ny:${ny.toFixed(3)};transform:${tf}" data-tf="${tf}"></${tag}>`;
  };
  wall(PW / 2, 0, 0, PH - 2 * PR + 1); wall(-PW / 2, 0, 180, PH - 2 * PR + 1);
  wall(0, PH / 2, 90, PW - 2 * PR + 1); wall(0, -PH / 2, -90, PW - 2 * PR + 1);
  [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].forEach(([sx, sy, a0]) => {
    const cx = sx * (PW / 2 - PR), cy = sy * (PH / 2 - PR), d = 90 / FACETS, half = d / 2 * Math.PI / 180;
    for (let k = 0; k < FACETS; k++) {
      const deg = a0 + (k + .5) * d, r = deg * Math.PI / 180, m = PR * Math.cos(half);
      wall(cx + m * Math.cos(r), cy + m * Math.sin(r), deg, 2 * PR * Math.sin(half) + 1.2);
    }
  });
  // buttons: action and volume on the left, the side button on the right (it really locks the phone)
  const key = (side, top, len, extra = '', tag, attrs) => {
    const x = side * PW / 2, y = top + len / 2 - PH / 2, deg = side > 0 ? 0 : 180;
    wall(x, y, deg, len + 2, ' key under', 13, .9);
    wall(x, y, deg, len, ' key' + extra, 11, 2.1, tag, attrs);
  };
  key(-1, 118, 30); key(-1, 176, 54); key(-1, 242, 54);
  key(1, 196, 88, ' pwr', 'button', 'aria-label="Side button, locks the phone"');
  // the back: a camera plateau built from stacked layers so it really stands out when the phone is turned
  let bump = '';
  for (let z = .6; z <= 3.6; z += .6) bump += `<span class="bl${z > 3.5 ? ' top' : ''}" style="transform: translateZ(${z.toFixed(1)}px)"></span>`;
  const lens = cls => {
    let r = '';
    for (let z = 4.0; z <= 7.0; z += .6) r += `<span class="ring" style="transform: translateZ(${z.toFixed(1)}px)"></span>`;
    return `<span class="lens ${cls}"><span class="iris" style="transform: translateZ(4.1px)"></span>${r}<span class="glass" style="transform: translateZ(7.2px)"></span><span class="lip" style="transform: translateZ(7.6px)"></span></span>`;
  };
  $('#device').innerHTML = `<div class="back"><div class="bump">${bump}${lens('l1')}${lens('l2')}${lens('l3')}<span class="led" style="transform: translateZ(4.4px)"></span><span class="lidar" style="transform: translateZ(4.1px)"></span><span class="mic" style="transform: translateZ(3.7px)"></span></div><span class="mark"><i class="ph-fill ph-paper-plane-tilt"></i></span></div>${walls}<div id="phoneHost"></div>`;
  $('#phoneHost').innerHTML = `<div class="phone"><div class="ph-screen locked">${PhoneChat.statusBar()}${PhoneChat.appMarkup(false)}
    <div class="priv" id="priv" aria-label="Privacy summary">
      <div class="bar"><button id="toChat"><i class="ph ph-caret-left"></i>Chat</button></div>
      <h3>Privacy</h3>
      <div class="pcap">Where data lives</div>
      <div class="grp">
        <div class="it"><span class="sq"><i class="ph-fill ph-lock-key"></i></span><span>Google tokens<small>Encrypted on the home server</small></span><span></span></div>
        <div class="it"><span class="sq"><i class="ph-fill ph-microphone"></i></span><span>Voice notes<small>Transcribed by Deepgram</small></span><span></span></div>
        <div class="it"><span class="sq"><i class="ph-fill ph-clock-countdown"></i></span><span>Helper messages<small>Deleted from Telegram after 24 h</small></span><span></span></div>
        <div class="it"><span class="sq g"><i class="ph-fill ph-sparkle"></i></span><span>Anthropic Claude<small>Reads requests, writes drafts</small></span><span></span></div>
      </div>
      <div class="pcap">Never</div>
      <div class="grp">
        <div class="it"><span class="sq g"><i class="ph-fill ph-currency-eur"></i></span><span>Sold</span><span class="v">No</span></div>
        <div class="it"><span class="sq g"><i class="ph-fill ph-megaphone"></i></span><span>Used for ads</span><span class="v">No</span></div>
        <div class="it"><span class="sq g"><i class="ph-fill ph-users-three"></i></span><span>Shared with anyone else<small>Only Claude and Deepgram process requests</small></span><span class="v">No</span></div>
      </div>
      <div class="pcap">&nbsp;</div>
      <div class="grp">
        <a class="it" href="privacy.html"><span class="sq"><i class="ph-fill ph-file-text"></i></span><span>Full privacy policy</span><span class="v"><i class="ph ph-caret-right"></i></span></a>
      </div>
    </div>
    <div class="cam" id="cam" aria-label="Camera">
      <div class="cam-top"><button id="flashBtn" aria-label="Flash" aria-pressed="false"><i class="ph-fill ph-lightning-slash"></i></button></div>
      <div class="cam-view" id="camView"><div class="cam-scene" id="camScene" aria-hidden="true"></div><span class="cam-room" id="camRoom"></span><span class="cam-grid"></span><span class="cam-focus" id="camFocus"></span><span class="cam-flash" id="camFlash"></span>
        <div class="cam-zoom" id="camZoom"><button data-z=".5" aria-label="Zoom 0.5x">.5</button><button data-z="1" class="on" aria-label="Zoom 1x">1×</button><button data-z="2" aria-label="Zoom 2x">2</button></div></div>
      <div class="cam-bot"><div class="cam-modes"><b>PHOTO</b></div>
        <div class="cam-row"><button class="cam-thumb" id="camThumb" aria-label="Open the last photo" disabled></button><button class="cam-shutter" id="shutter" aria-label="Take a photo"></button><span></span></div></div>
    </div>
    <div class="cam-photos" id="camPhotos" aria-label="Photos">
      <div class="cp-top"><button class="cp-back" id="cpBack" aria-label="Back to the camera"><i class="ph-bold ph-caret-left"></i></button><div class="cp-title"><b>Today</b><small id="cpTime"></small></div><span class="cp-n" id="cpN"></span></div>
      <div class="cp-stage" id="cpStage"></div>
      <div class="cp-strip" id="cpStrip"></div>
    </div>
    <div class="lock" id="lock"><i class="ph-fill ph-lock-simple lk" id="lk"></i><div class="d" data-clock="date"></div><div class="h" data-clock="hm"></div>
      <div class="note"><span class="ph-ava"><i class="ph-fill ph-paper-plane-tilt"></i></span><span><b>Asistentas</b><span id="noteText">Ready when you are.</span></span></div>
      <button class="corner l" id="torchBtn" aria-label="Torch" aria-pressed="false"><i class="ph-fill ph-flashlight"></i></button><button class="corner r" id="camBtn" aria-label="Camera"><i class="ph-fill ph-camera"></i></button>
      <button class="up" id="lockUp">Swipe up to open</button><span class="lock-swipe" id="lockSwipe"></span></div>
    <div class="ph-off" id="phOff"></div>
    <div class="sheen" id="sheen"></div>
    <button class="ph-home-ind" aria-hidden="true" tabindex="-1"></button></div></div>`;
  PhoneChat.startClock();
  const phone = $('#phoneHost .phone'), screen = phone.querySelector('.ph-screen');
  const lock = $('#lock'), priv = $('#priv'), sheen = $('#sheen');
  const chat = new PhoneChat(phone, SCENARIO, { onPress: (s, n, b) => fromPhone(s, n, b) });
  chat.renderAll();

  const steps = [];
  /* ---------- floating cards: tap and drag ---------- */
  const fmt = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const remText = SCENARIO.find(x => x.id === 'reminder').text.en;
  const remMatch = remText.match(/: (\w+ [\d-]+) (\d\d):(\d\d)/);
  const remDay = remMatch ? remMatch[1] : 'Thu';
  const remWhen = $('#remWhen');
  let remMin = 9 * 60;
  const remLabel = () => `${remDay} ${fmt(remMin)}`;
  remWhen.textContent = remLabel();

  let sheetOpen = false, lastCx = 0;
  let curA = 0;                                    // how far the phone has turned, kept in step by the scroll loop
  const cards = [...document.querySelectorAll('.card')].map((el, i) => ({ el, inner: el.querySelector('.card-in'), i, dx: 0, dy: 0, drag: false, rot: 0, vx: 0, gone: false }));
  // places in the "Your turn" scene, as fractions of the frame from its centre: a = wide, m = on phones; za = behind the phone.
  // Cards without a place here appear only in the story, beside the phone.
  const POS = {
    draft: { a: [-.31, -.21], m: [-.2, -.075], z: 70 }, reminder: { a: [.25, .12], m: [.17, .165], za: -400 },
    list: { a: [-.262, -.068], m: [0, 0], z: 40 }, tv: { a: [.21, -.27], m: [.19, -.235], za: -400 },
  };
  // the part of the story (in chat steps) where each card is beside the phone: it comes when its message has its buttons
  const WHEN = { draft: [2.9, 3.75], reminder: [3.9, 4.6], calendar: [4.65, 5.6], game: [5.65, 6.75], tv: [6.9, 8], list: [8.6, 10.02] }, DUE = 10.9;
  // the deep cards live in the phone's own 3D space, so the phone really hides them (and never cuts through them)
  cards.forEach(c => { c.name = c.el.dataset.card; c.pos = POS[c.name]; c.back = !!c.pos && c.pos.za !== undefined; if (c.back) world.appendChild(c.el); });
  const EASE_IN_OUT = 'cubic-bezier(.65,0,.35,1)', STRONG_IN = 'cubic-bezier(.7,0,.84,0)', SPRING = 'cubic-bezier(.34,1.56,.64,1)', OUT = 'cubic-bezier(.16,1,.3,1)';
  const lock_ = (c, on) => { c.gone = on; c.el.querySelectorAll('.acts button').forEach(b => b.disabled = on); };
  // what is done stays done: a sent, cancelled or finished card leaves for good (until the page is reloaded)
  const retire = c => { c.retired = true; c.el.style.display = 'none'; };



  /* Send: the card is folded twice like a letter, slid into a small envelope,
     the flap closes, then the envelope winds up and launches to the left like a car:
     rear squats, nose lifts, a little motion blur, no shrinking. */
  const mblur = document.getElementById('mblurStd');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function send(c) {
    if (!live) return retire(c);
    lock_(c, true);
    const inn = c.inner, W = inn.offsetWidth, H = inn.offsetHeight, h2 = H / 2, w2 = W / 2;
    const EW = Math.round(W * .56), EH = Math.round(EW * .64), ET = Math.round(H + 22), EL = Math.round((W - EW) / 2);

    const env = document.createElement('div');
    env.className = 'env2';
    env.style.cssText = `width:${EW}px;height:${EH}px;left:${EL}px;top:${ET}px`;
    env.innerHTML = '<span class="eb"></span><span class="ef"></span><span class="efl"></span>';
    c.el.appendChild(env);
    const flap = env.querySelector('.efl');

    // everything paper lives in a layer inside the envelope, between its back and its pocket,
    // positioned so that it starts exactly over the card
    const layer = document.createElement('div');
    layer.className = 'paper-layer';
    layer.style.cssText = `left:${-EL}px;top:${-ET}px;width:${W}px;height:${H}px`;
    env.insertBefore(layer, env.querySelector('.ef'));

    // fold 1: the top half of the card folds down over the bottom half
    const copy = () => { const k = inn.cloneNode(true); k.removeAttribute('style'); k.querySelectorAll('button').forEach(b => b.disabled = true); k.classList.add('copy'); return k; };
    const sheet = document.createElement('div'); sheet.className = 'sheet';
    const top = document.createElement('div'); top.className = 'half top'; top.style.height = h2 + 'px';
    const front = document.createElement('div'); front.className = 'face'; front.appendChild(copy());
    const shade = document.createElement('div'); shade.className = 'shade'; front.appendChild(shade);
    const back = document.createElement('div'); back.className = 'face back paper';
    top.append(front, back);
    const bottom = document.createElement('div'); bottom.className = 'half bottom'; bottom.style.cssText = `top:${h2}px;height:${h2}px`;
    const bc = copy(); bc.style.marginTop = -h2 + 'px'; bottom.appendChild(bc);
    sheet.append(bottom, top);
    layer.appendChild(sheet);
    inn.style.visibility = 'hidden';

    // fold 2 is prepared now and swapped in after fold 1: the folded strip, left half folds over the right
    const strip = document.createElement('div'); strip.className = 'strip';
    strip.style.cssText = `top:${h2}px;width:${W}px;height:${h2}px;transform-origin:75% 50%`;
    const L = document.createElement('div'); L.className = 'paper sl'; L.style.width = w2 + 'px';
    const R = document.createElement('div'); R.className = 'paper sr'; R.style.cssText = `left:${w2}px;width:${w2}px`;
    const LS = document.createElement('div'); LS.className = 'shade'; L.appendChild(LS);
    strip.append(R, L);

    const s = (EW - 16) / w2;                                       // the folded letter just fits the envelope
    const dx = -W / 4, dy = Math.round(EH * .5 - 3 * H / 4 + ET);   // centre of the letter to the centre of the envelope

    env.querySelectorAll('.eb, .ef, .efl').forEach(l => l.animate([{ opacity: 0, transform: l === flap ? 'rotateX(180deg) translateY(8px)' : 'translateY(8px)' }, { opacity: 1, transform: l === flap ? 'rotateX(180deg)' : 'none' }], { duration: 380, easing: OUT, fill: 'forwards' }));
    top.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-180deg)' }], { duration: 440, delay: 60, easing: EASE_IN_OUT, fill: 'forwards' });
    shade.animate([{ opacity: 0 }, { opacity: .35, offset: .5 }, { opacity: 0 }], { duration: 440, delay: 60, easing: EASE_IN_OUT, fill: 'forwards' });
    wait(520)
      .then(() => { sheet.remove(); layer.appendChild(strip);
        L.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }], { duration: 400, easing: EASE_IN_OUT, fill: 'forwards' });
        return LS.animate([{ opacity: 0 }, { opacity: .35, offset: .5 }, { opacity: 0 }], { duration: 400, easing: EASE_IN_OUT, fill: 'forwards' }).finished; })
      .then(() => strip.animate([
          { transform: 'none' },
          { transform: `translate(${dx * .3}px, -12px) scale(${(1 + s) / 2})`, offset: .3 },
          { transform: `translate(${dx}px, ${dy}px) scale(${s})` }],
        { duration: 500, easing: EASE_IN_OUT, fill: 'forwards' }).finished)
      .then(() => { flap.style.zIndex = 7; return flap.animate([{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(0deg)' }], { duration: 300, easing: EASE_IN_OUT, fill: 'forwards' }).finished; })
      .then(() => { layer.remove(); return wait(70); })
      .then(() => launch(env, -1))
      .then(() => { env.remove(); retire(c); });
  }
  function launch(el, dir) {                                     // dir -1 = to the left
    return new Promise(done => {
      const r = el.getBoundingClientRect();
      const dist = (dir < 0 ? r.right : innerWidth - r.left) + 140;
      let t0 = null, lastX = 0;
      el.style.filter = 'url(#mblur)';
      el.style.transformOrigin = dir < 0 ? '72% 100%' : '28% 100%';   // the rear wheels
      const PULL = 380, GO = 580;
      const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const step = now => {
        if (t0 === null) t0 = now;
        const e = now - t0;
        let x, lift, sx = 1;
        if (e < PULL) {                                          // winding up: eases back, rear squats a touch
          const k = io(e / PULL);
          x = -26 * k; lift = 2 * k; sx = 1 - .03 * k;
        } else {                                                  // launch: hard acceleration, nose lifts, then settles a little
          const k = Math.min(1, (e - PULL) / GO);
          x = -26 + (dist + 26) * Math.pow(k, 3.1);
          lift = 2 + 7.5 * Math.min(1, k / .28) - 2.5 * Math.max(0, (k - .28) / .72);
          sx = 1 + .05 * Math.min(1, k / .3);
        }
        const v = Math.abs(x - lastX); lastX = x;
        mblur.setAttribute('stdDeviation', `${Math.min(14, v * .45).toFixed(1)} 0`);
        el.style.transform = `translateX(${dir * x}px) rotate(${-dir * lift}deg) scaleX(${sx})`;
        if (e < PULL + GO) requestAnimationFrame(step);
        else { mblur.setAttribute('stdDeviation', '0 0'); done(); }
      };
      requestAnimationFrame(step);
    });
  }

  /* Cancel: a flat bin pops up, the lid swings open on its hinge, the card is tossed in,
     the bin rocks from the hit and the lid snaps shut */
  function cancel(c) {
    if (!live) return retire(c);
    lock_(c, true);
    const inn = c.inner, W = inn.offsetWidth, H = inn.offsetHeight;
    const BW = 104, BH = 116, BT = H + 34;
    const bin = document.createElement('div');
    bin.className = 'bin3';
    bin.style.cssText = `width:${BW}px;height:${BH}px;left:${(W - BW) / 2}px;top:${BT}px`;
    bin.innerHTML = '<span class="lid"><span class="handle"></span></span><span class="body"><i></i><i></i><i></i></span>';
    c.el.appendChild(bin);
    const lid = bin.querySelector('.lid');
    inn.style.zIndex = 5;
    const open = BT + 22 - H / 2;                                 // card centre to the bin's mouth
    bin.animate([{ opacity: 0, transform: 'translateY(22px) scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: 400, easing: SPRING, fill: 'forwards' });
    lid.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(118deg)', offset: .8 }, { transform: 'rotate(110deg)' }], { duration: 420, delay: 180, easing: OUT, fill: 'forwards' });   // opens upwards
    inn.animate([
        { transform: 'none' },
        { transform: 'translateY(-52px) rotate(-12deg) scale(.72)', offset: .34 },
        { transform: `translateY(${open - 44}px) rotate(16deg) scale(.3)`, offset: .74 },
        { transform: `translateY(${open + 44}px) rotate(22deg) scale(.28)` }],
      { duration: 800, delay: 230, easing: EASE_IN_OUT, fill: 'forwards' })
      .finished.then(() => {
        inn.style.visibility = 'hidden';
        bin.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(0)' }], { duration: 520, easing: 'cubic-bezier(.33,1,.68,1)' });
        return lid.animate([{ transform: 'rotate(110deg)' }, { transform: 'rotate(0deg)', offset: .6 }, { transform: 'rotate(9deg)', offset: .8 }, { transform: 'rotate(0deg)' }], { duration: 440, delay: 60, easing: 'cubic-bezier(.5,0,.25,1)', fill: 'forwards' }).finished;
      })
      .then(() => wait(260))
      .then(() => bin.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(14px) scale(.85)' }], { duration: 300, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' }).finished)
      .then(() => { bin.remove(); retire(c); });
  }

  /* Done: a check mark draws itself, then the card slides away */
  function done(c, label = 'Done') {
    if (!live) return retire(c);
    lock_(c, true);
    const ov = document.createElement('div');
    ov.className = 'ov-done';
    ov.innerHTML = '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23"/><path d="M15 27l7.5 7.5L38 19"/></svg><b>' + label + '</b>';
    c.inner.appendChild(ov);
    const svg = ov.querySelector('svg');
    ov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'forwards' });
    svg.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1)' }], { duration: 520, easing: SPRING, fill: 'forwards' });
    ov.querySelector('circle').animate([{ strokeDashoffset: 145 }, { strokeDashoffset: 0 }], { duration: 480, easing: OUT, fill: 'forwards' });
    ov.querySelector('path').animate([{ strokeDashoffset: 36 }, { strokeDashoffset: 0 }], { duration: 360, delay: 300, easing: OUT, fill: 'forwards' })
      .finished.then(() => new Promise(r => setTimeout(r, 650)))
      .then(() => c.inner.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(46px) scale(.96)', opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' }).finished)
      .then(() => retire(c));
  }

  /* 10 min: the "+10 min" flies from the button into the time, which then rolls over */
  function snooze(c, btn, min = 10) {
    if (!live) { remMin = (remMin + min) % 1440; return; }
    const chip = document.createElement('span');
    chip.className = 'chip-fly'; chip.textContent = min < 60 ? `+${min} min` : '+1 h';
    c.inner.appendChild(chip);
    const bx = btn.offsetLeft + btn.offsetWidth / 2, by = btn.offsetTop + btn.offsetHeight / 2;
    const tx = remWhen.offsetLeft + remWhen.offsetWidth / 2, ty = remWhen.offsetTop + remWhen.offsetHeight / 2;
    chip.style.left = bx + 'px'; chip.style.top = by + 'px';
    chip.animate([
        { transform: 'translate(0, 0) scale(.85)', opacity: 0 },
        { transform: 'translate(0, -6px) scale(1.06)', opacity: 1, offset: .22 },
        { transform: `translate(${tx - bx}px, ${ty - by}px) scale(.55)`, opacity: 1, offset: .9 },
        { transform: `translate(${tx - bx}px, ${ty - by}px) scale(.45)`, opacity: 0 }],
      { duration: 680, easing: 'cubic-bezier(.55,0,.85,.35)' })
      .finished.then(() => {
        chip.remove();
        const old = remLabel(); remMin = (remMin + min) % 1440; const now = remLabel();
        remWhen.innerHTML = `<span class="roll"><span>${old}</span><span>${now}</span></span>`;
        const [o, n] = remWhen.querySelectorAll('.roll > span');
        o.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-100%)', opacity: 0 }], { duration: 460, easing: EASE_IN_OUT, fill: 'forwards' });
        n.animate([{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: EASE_IN_OUT, fill: 'forwards' })
          .finished.then(() => { remWhen.textContent = remLabel(); });
        const clk = c.el.querySelector('.clk');
        clk.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-16deg) scale(1.2)' }, { transform: 'rotate(12deg) scale(1.2)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(0)' }], { duration: 560, easing: 'ease-out' });
      });
  }

  /* GO3: a player bar. Continue resumes where it was left, From the start goes back to 0:00 */
  const TOTAL = 2 * 3600 + 11 * 60 + 40, LEFT_AT = 1 * 3600 + 14 * 60 + 2;
  const hms = s => { s = Math.round(s); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const tvCard = cards.find(c => c.name === 'tv'), pl = tvCard.el.querySelector('.player');
  const plFill = pl.querySelector('.fill'), plKnob = pl.querySelector('.knob'), plBub = pl.querySelector('.bub'), plTime = pl.querySelector('.pl-time'), plState = pl.querySelector('.pl-state');
  pl.querySelector('.mark').style.left = (LEFT_AT / TOTAL * 100) + '%';
  let plRun = 0;
  function setPos(sec) { const p = sec / TOTAL * 100; plFill.style.width = p + '%'; plKnob.style.left = p + '%'; plBub.textContent = hms(sec); plBub.style.translate = `${-p}% 0`; }
  plTime.textContent = hms(TOTAL);
  // Playing runs in real time: one second per second, from the start or from where it was left,
  // until the two-hour recording really ends. The bar is redrawn four times a second, which costs next to nothing.
  function play(c, fromStart) {
    if (!live) { c.gone = true; return; }
    lock_(c, true);
    c.el.classList.add('playing');
    const run = ++plRun;
    plState.textContent = fromStart ? 'From the start' : 'Resuming';
    setPos(LEFT_AT);
    pl.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: OUT });
    const hold = 380, back = fromStart ? 700 : 0, from = fromStart ? 0 : LEFT_AT;
    let t0 = null;
    const glide = t => {                                    // "From the start": the knob slides back to 0:00 first
      if (run !== plRun) return;
      if (t0 === null) t0 = t;
      const e = t - t0;
      if (e < hold + back) {
        if (e > hold) { const k = (e - hold) / back, q = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; setPos(LEFT_AT * (1 - q)); }
        requestAnimationFrame(glide); return;
      }
      const startedAt = performance.now();
      plKnob.classList.add('on');
      setTimeout(() => { if (run === plRun) plState.textContent = 'Playing on the TV'; }, 1600);
      const tickPlay = () => {
        if (run !== plRun) return;
        const pos = Math.min(TOTAL, from + (performance.now() - startedAt) / 1000);
        setPos(pos);
        if (pos >= TOTAL) { plState.textContent = 'Finished'; plKnob.classList.remove('on'); return; }
        setTimeout(tickPlay, 250);
      };
      tickPlay();
    };
    requestAnimationFrame(glide);
  }

  /* ---------- one action, two places ----------
     A card and its message in the phone are the same thing. Whichever is pressed, decide() presses the twin button,
     then changes both. What has been decided is kept in chat.state.pressed, so it also survives scrolling back. */
  const step = id => SCENARIO.findIndex(s => s.id === id), cardOf = n => cards.find(c => c.name === n);
  const LINK = {                                           // action: chat step, button number there, card, card button
    send: ['mail', 0, 'draft', 'send'], keep: ['mail', 1, 'draft', null], cancel: ['mail', 2, 'draft', 'cancel'],
    unset: ['reminder', 0, 'reminder', 'unset'], done: ['due', 0, 'reminder', 'done'], snooze: ['due', 1, 'reminder', 'snooze'],
    continue: ['tv', 0, 'tv', 'continue'], start: ['tv', 1, 'tv', 'start'],
  };
  const noteText = $('#noteText'), noteEl = $('#lock .note');
  function notify(text) {                                  // the locked phone tells it on the lock screen
    noteText.textContent = text;
    noteEl.animate([{ transform: 'scale(.94)', opacity: .5 }, { transform: 'scale(1.03)', opacity: 1, offset: .55 }, { transform: 'none' }], { duration: 480, easing: OUT });
  }
  function redraw(keys) {                                  // the plain page keeps its place in the chat; in the scene the scroll loop does it
    const top = chat.body.scrollTop;
    chat.renderAll();
    if (!live) chat.body.scrollTop = top;
    if (keys) chat.body.focus({ preventScroll: true });
  }
  let busy = false, focusStep = -1, focusUntil = 0, news = -1;
  function decide(kind, from, min = 10) {
    const [id, n0, cn, cb] = LINK[kind], i = step(id), c = cardOf(cn);
    if (busy || chat.state.pressed[i] != null || c.retired || c.gone) return;
    busy = true;
    const ae = document.activeElement, keys = ae && ae.matches(':focus-visible') && (c.el.contains(ae) || chat.body.contains(ae));
    const n = kind === 'snooze' ? { 10: 1, 30: 2, 60: 3 }[min] : n0;
    c.force = performance.now() + 2600;                    // the card comes on stage even if its part of the story has passed
    focusStep = i; focusUntil = performance.now() + 2600;  // and the chat shows the message that changes
    const twin = from === 'card' ? steps[i] && steps[i].extra.map(e => e.querySelector && e.querySelector(`button[data-n="${n}"]`)).find(Boolean)
                                 : cb && c.el.querySelector(`[data-act="${cb}"]`);
    const late = live && from === 'phone' && !(c.k > .9) ? 420 : 0;   // wait until the card has arrived
    setTimeout(() => { if (twin) { twin.classList.add('press'); setTimeout(() => twin.classList.remove('press'), 260); } }, late);
    setTimeout(() => {
      busy = false;
      if (kind === 'snooze') return snoozeBoth(c, min, keys);
      chat.state.pressed[i] = n; news = i; redraw(keys);
      if (kind === 'send') { send(c); notify('Sent to Tomas Petraitis'); }
      if (kind === 'keep') { done(c, 'Kept in Gmail'); notify('Draft kept in Gmail'); }
      if (kind === 'cancel') { cancel(c); notify('Draft cancelled'); }
      if (kind === 'unset') { SCENARIO[step('due')].skip = true; cancel(c); notify('Reminder cancelled'); }
      if (kind === 'done') { SCENARIO[step('reminder')].hold = true; done(c); notify('Done: pay for the internet'); }
      if (kind === 'continue') { play(c, false); notify('Die Hard continues on the TV'); }
      if (kind === 'start') { play(c, true); notify('Die Hard plays from the start'); }
    }, late + 200);
  }
  // when the reminder goes off, the phone is already in that morning: its clock starts from the message's time.
  // Scrolling back before it returns the clock to the real time
  let thatDay = false;
  function dueMoment() { const s = SCENARIO[step('due')], [h, m] = s.time.split(':'), d = new Date(s.date); d.setHours(+h, +m, 0, 0); return d; }
  function clockFor(on) {
    if (on === thatDay) return;
    thatDay = on; PhoneChat.setClock(on ? dueMoment() : null);
  }
  function snoozeBoth(c, min, keys) {                            // the message says until when, then comes back at that time
    const s = SCENARIO[step('due')], btns = c.el.querySelectorAll('.acts button');
    const at = remMin;
    btns.forEach(b => b.disabled = true);
    snooze(c, c.el.querySelector('[data-act="snooze"]'), min);
    const till = fmt((at + min) % 1440);
    s.hold = true; s.note = { en: `Snoozed until ${till}.`, lt: `Atidėta iki ${till}.` }; news = step('due'); redraw(keys);
    notify(`Reminder snoozed until ${till}`);
    setTimeout(() => { s.hold = false; s.note = null; s.time = till; if (thatDay) PhoneChat.setClock(dueMoment()); news = step('due'); redraw(); btns.forEach(b => b.disabled = false); notify('Reminder: pay for the internet'); }, 2400);
    focusUntil = c.force = performance.now() + 4200;
  }
  function fromPhone(s, n, b) {
    if (b.snooze) return decide('snooze', 'phone', b.snooze);
    const kind = Object.keys(LINK).find(k => k !== 'snooze' && LINK[k][0] === s.id && LINK[k][1] === n);
    if (kind) decide(kind, 'phone');
  }
  function act(c, kind) { decide(kind, 'card'); }
  cards.forEach(c => {
    c.el.querySelectorAll('button[data-act]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); act(c, b.dataset.act, b); }));
    let start = null;
    c.el.addEventListener('pointerdown', e => {
      const btn = e.target.closest('button, [data-tap]');
      if (btn) { try { btn.setPointerCapture(e.pointerId); } catch (_) {} return; }   // the card keeps floating: the press stays on the button
      if (c.gone && !c.el.classList.contains('playing')) return;   // a playing card can still be moved
      start = { x: e.clientX, y: e.clientY, dx: c.dx, dy: c.dy };
      c.drag = true;
      c.el.setPointerCapture(e.pointerId); c.el.classList.add('dragging');
    });
    c.el.addEventListener('pointermove', e => {
      if (!start) return;
      const k = c.pf || 1;
      const nx = start.dx + (e.clientX - start.x) / k, ny = start.dy + (e.clientY - start.y) / k;
      c.vx = nx - c.dx; c.dx = nx; c.dy = ny;
    });
    const end = () => { start = null; c.drag = false; c.el.classList.remove('dragging'); };
    c.el.addEventListener('pointerup', end); c.el.addEventListener('pointercancel', end);
  });

  /* ---------- lists card: the same logic as the real Lists window (sarasai/app.js) and the bot that saves it ----------
     Ticks, clearing, deleting and recipes are only marked here; Save sends them to the bot, which applies them:
     bought items stay ticked, cleared ones go, deleted notes go, and a recipe's ingredients are added
     to the main shopping list, skipping what is already there (same item; a quantity on only one side still counts as the same). */
  const GROUPS = ['Household and hygiene', 'Groceries', 'Sweets and snacks', 'Dairy and eggs', 'Cold cuts', 'Meat and fish',
                  'Fruit and vegetables', 'Bread and bakery', 'Frozen', 'Drinks', 'Other'];
  const MAIN_LIST = 'Everyday';                                    // the bot's default list ("Pirkiniai")
  // groups the bot has learned for items it has seen before; a new item goes to Other until it is sorted
  const KNOWN = { coffee: 'Groceries', milk: 'Dairy and eggs', butter: 'Dairy and eggs', onions: 'Fruit and vegetables', eggs: 'Dairy and eggs',
                  bread: 'Bread and bakery', kefir: 'Dairy and eggs', cucumbers: 'Fruit and vegetables', dill: 'Fruit and vegetables', flour: 'Groceries' };
  let nextId = 1; const nid = () => 'i' + nextId++;
  const it = (text, g) => ({ id: nid(), text, g, bought: false });
  const DB = {
    p: [
      { id: 'maxima', name: 'Maxima', items: [it('Coffee', 'Groceries'), it('Milk 3 cartons', 'Dairy and eggs'), it('Butter', 'Dairy and eggs'), it('Onions', 'Fruit and vegetables')] },
      { id: 'senukai', name: 'Senukai', items: [it('Light bulb E27', 'Other'), it('Silicone sealant', 'Other')] },
      { id: 'main', name: MAIN_LIST, items: [it('Milk', 'Dairy and eggs'), it('Bread', 'Bread and bakery')] },
    ],
    u: [
      { id: 'home', name: 'Home', notes: [{ id: nid(), title: 'Call the plumber', text: 'About the kitchen tap. Any weekday after 17:00, the number is in the contacts as "Plumber Jonas".', date: '12-17', done: false },
                                          { id: nid(), title: 'Winter tyres', text: 'Book the change before the first snow.', date: '12-15', done: false }] },
      { id: 'backlog', name: 'Bot backlog', notes: [{ id: nid(), title: 'Weekly TV report', text: 'A short Sunday summary of what was watched.', date: '12-14', done: false }] },
    ],
    r: [
      { id: 'pancakes', name: 'Pancakes', items: ['Flour 200 g', 'Milk 300 ml', 'Eggs 2'], steps: 'Whisk, rest 10 min, fry thin on a hot pan.' },
      { id: 'beet', name: 'Cold beetroot soup', items: ['Kefir 1 l', 'Pickled beetroot', 'Cucumbers', 'Dill'], steps: 'Mix, chill for an hour, serve with hot potatoes.' },
    ],
  };
  const listCard = document.querySelector('.card[data-card="list"]');
  const phSheet = $('#phSheet');
  const views = [listCard, phSheet].map(el => ({ el, body: el.querySelector('.lc-body'), chips: el.querySelector('.lc-chips'), act: el.querySelector('.lc-act'), save: el.querySelector('.lc-save'), reply: el.querySelector('.lc-reply') }));
  let lcBody, lcChips, lcAct;                                     // the view being drawn
  let sheetMan = null, sheetAt = 0;                               // the phone's Lists window: opened or closed by hand (otherwise the scroll does it)
  function setSheet(on) { sheetMan = on; sheetAt = lastCx; if (!live) { sheetOpen = on; phSheet.classList.toggle('on', on); phSheet.inert = !on; } }
  const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';
  let lcTab = 'p';
  const lcSel = { p: 'maxima', u: 'home' }, lcOpen = new Set();
  let pend = { p: {}, pc: [], u: {}, ux: [], r: [] };
  const K = (a, b) => a + ':' + b;
  const bought = (l, x) => K(l.id, x.id) in pend.p ? !!pend.p[K(l.id, x.id)] : x.bought;
  const clearedOut = (l, x) => pend.pc.includes(l.id) && bought(l, x);
  const noteDone = (c, n) => K(c.id, n.id) in pend.u ? !!pend.u[K(c.id, n.id)] : n.done;
  const noteGone = (c, n) => pend.ux.includes(K(c.id, n.id));
  const nChanges = () => Object.keys(pend.p).length + pend.pc.length + Object.keys(pend.u).length + pend.ux.length + pend.r.length;
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const box = () => { const b = mk('span', 'lc-box'); b.innerHTML = CHECK; return b; };
  function setPend(fn) {
    fn();
    for (const l of DB.p) for (const x of l.items) { const k = K(l.id, x.id); if (k in pend.p && !!pend.p[k] === x.bought) delete pend.p[k]; }      // back to how it was: no change
    for (const c of DB.u) for (const n of c.notes) { const k = K(c.id, n.id); if (k in pend.u && !!pend.u[k] === n.done) delete pend.u[k]; }
    views.forEach(v => { v.reply.hidden = true; });
    if (!sheetOpen) setSheet(true);
    lcRender(false);
  }
  function lcChipsFor(items, kind, count) {
    lcChips.replaceChildren(...items.map(x => {
      const c = mk('button', 'lc-chip', x.name);
      c.setAttribute('aria-pressed', String(lcSel[kind] === x.id)); c.dataset.k = 'c' + x.id;
      const n = count(x); c.append(mk('span', 'n', n ? String(n) : ''));
      c.onclick = () => { if (lcSel[kind] !== x.id) { lcSel[kind] = x.id; lcRender(true); } };
      return c;
    }));
  }
  function lcShopping() {
    lcChipsFor(DB.p, 'p', l => l.items.filter(x => !bought(l, x)).length);
    const l = DB.p.find(x => x.id === lcSel.p), out = [];
    const visible = l.items.filter(x => !clearedOut(l, x));
    if (!visible.length) out.push(mk('div', 'lc-empty', 'The list is empty.'));
    for (const g of GROUPS) {
      const rows = visible.filter(x => (x.g || 'Other') === g);
      if (!rows.length) continue;
      out.push(mk('div', 'lc-group', g));
      for (const x of rows) {
        const row = mk('button', 'lc-row' + (bought(l, x) ? ' done' : '')); row.dataset.k = x.id;
        row.setAttribute('role', 'checkbox'); row.setAttribute('aria-checked', String(bought(l, x)));
        const txt = mk('span', 'lc-txt'); txt.append(mk('span', 'lc-strike', x.text));
        row.append(box(), txt);
        row.onclick = () => {
          const was = bought(l, x);
          setPend(() => { pend.p[K(l.id, x.id)] = was ? 0 : 1; });
          if (!was) views.forEach(v => { const b = v.body.querySelector(`[data-k="${x.id}"]`); b && b.querySelector('.lc-box').animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.16)', offset: .55 }, { transform: 'none' }], { duration: 360, easing: OUT }); });
        };
        out.push(row);
      }
    }
    const nB = l.items.filter(x => bought(l, x) && !clearedOut(l, x)).length;
    lcAct.hidden = !(nB || pend.pc.includes(l.id));
    if (nB) { lcAct.textContent = `Clear bought (${nB})`; lcAct.onclick = () => clearBought(l); }
    else if (pend.pc.includes(l.id)) { lcAct.textContent = 'Undo clearing'; lcAct.onclick = () => setPend(() => { pend.pc = pend.pc.filter(x => x !== l.id); }); }
    return out;
  }
  function clearBought(l) {                                   // the ticked rows slide out, then the clearing is marked
    const rows = views.flatMap(v => [...v.body.querySelectorAll('.lc-row.done')]);
    Promise.all(rows.map((r, i) => r.animate([
        { height: r.offsetHeight + 'px', opacity: 1, transform: 'none' },
        { height: r.offsetHeight + 'px', opacity: 0, transform: 'translateX(16px)', offset: .5 },
        { height: '0px', opacity: 0, transform: 'translateX(16px)', paddingTop: '0px', paddingBottom: '0px' }],
      { duration: 460, delay: (i % (rows.length / 2)) * 50, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }).finished))
      .then(() => setPend(() => { if (!pend.pc.includes(l.id)) pend.pc.push(l.id); }));
  }
  function lcNotes() {
    lcAct.hidden = true;
    lcChipsFor(DB.u, 'u', c => c.notes.filter(n => !noteDone(c, n) && !noteGone(c, n)).length);
    const c = DB.u.find(x => x.id === lcSel.u);
    if (!c.notes.length) return [mk('div', 'lc-empty', 'No notes in this folder.')];
    return c.notes.map((n, i) => {
      const k = K(c.id, n.id), gone = noteGone(c, n);
      const row = mk('div', 'lc-row lc-note-row' + (noteDone(c, n) ? ' done' : '') + (lcOpen.has(k) ? ' open' : '') + (gone ? ' gone' : ''));
      const tick = mk('button', 'lc-boxbtn'); tick.dataset.k = 't' + n.id; tick.setAttribute('role', 'checkbox'); tick.setAttribute('aria-checked', String(noteDone(c, n))); tick.setAttribute('aria-label', n.title); tick.append(box());
      tick.onclick = () => { if (!gone) setPend(() => { pend.u[k] = noteDone(c, n) ? 0 : 1; }); };
      const main = mk('div', 'lc-nmain lc-txt'); main.dataset.tap = '';
      const title = mk('b', 'lc-strike', `${i + 1}. ${n.title}`);
      const meta = mk('div', 'lc-nmeta'); meta.append(mk('span', '', 'Saved ' + n.date));
      main.append(title, mk('div', 'lc-ntext', n.text), meta);
      if (gone) {
        const bar = mk('div', 'lc-gonebar', 'Will be deleted');
        const undo = mk('button', '', 'Undo');
        undo.onclick = e => { e.stopPropagation(); setPend(() => { pend.ux = pend.ux.filter(x => x !== k); }); };
        bar.append(undo); main.append(bar);
      } else {
        const del = mk('button', 'lc-delbtn', 'Delete');       // like the real window: shown once the note is opened
        del.onclick = e => { e.stopPropagation(); setPend(() => { pend.ux.push(k); }); };
        meta.append(del);
      }
      main.onclick = () => { lcOpen.has(k) ? lcOpen.delete(k) : lcOpen.add(k); lcRender(false); };
      row.append(tick, main);
      return row;
    });
  }
  function lcRecipes() {
    lcAct.hidden = true; lcChips.replaceChildren();
    return DB.r.map(r => {
      const k = 'r:' + r.id, queued = pend.r.includes(r.id);
      const wrap = mk('div', 'lc-rec' + (lcOpen.has(k) ? ' open' : ''));
      const head = mk('button', 'lc-rhead'); head.append(mk('b', '', r.name)); const chev = mk('i', 'ph ph-caret-right'); head.append(chev);
      head.onclick = () => { lcOpen.has(k) ? lcOpen.delete(k) : lcOpen.add(k); views.forEach(v => v.body.querySelectorAll(`[data-r="${r.id}"]`).forEach(w => w.classList.toggle('open', lcOpen.has(k)))); };
      wrap.dataset.r = r.id;
      const body = mk('div', 'lc-rbody'), inner = mk('div');
      const ul = mk('ul'); r.items.forEach(x => ul.append(mk('li', '', x)));
      const add = mk('button', 'lc-cart' + (queued ? ' on' : ''), queued ? `✓ Will go to ${MAIN_LIST}` : `🛒 To ${MAIN_LIST}`);
      add.dataset.k = 'a' + r.id;
      add.onclick = () => setPend(() => { pend.r = queued ? pend.r.filter(x => x !== r.id) : [...pend.r, r.id]; });
      inner.append(mk('div', 'lc-group', 'Ingredients'), ul, mk('div', 'lc-group', 'Method'), mk('p', '', r.steps), add);
      body.append(inner); wrap.append(head, body);
      return wrap;
    });
  }
  function lcCounts() {
    const counts = { p: DB.p.reduce((s, l) => s + l.items.filter(x => !bought(l, x)).length, 0),
                     u: DB.u.reduce((s, c) => s + c.notes.filter(n => !noteDone(c, n) && !noteGone(c, n)).length, 0), r: DB.r.length };
    document.querySelectorAll('.lc-seg button').forEach(b => {
      const el = b.querySelector('.n'), txt = counts[b.dataset.tab] ? String(counts[b.dataset.tab]) : '';
      if (el.textContent !== txt) { el.textContent = txt; el.replaceWith(el.cloneNode(true)); }
    });
  }
  function lcRender(animate) {
    const ae = document.activeElement, at = views.find(v => v.el.contains(ae)), key = at && ae.dataset.k;      // the keyboard stays on the same row
    for (const v of views) { lcBody = v.body; lcChips = v.chips; lcAct = v.act;
    lcBody.replaceChildren(...(lcTab === 'p' ? lcShopping() : lcTab === 'u' ? lcNotes() : lcRecipes()));
    if (animate) lcBody.animate([{ opacity: 0, transform: 'translateX(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: OUT }); }
    lcCounts();
    const n = nChanges();
    views.forEach(v => { v.save.hidden = !n; v.save.textContent = `Save (${n})`; });
    const again = key && at.el.querySelector(`[data-k="${key}"]`); if (again) again.focus({ preventScroll: true });
  }
  document.querySelectorAll('.lc-seg button').forEach(b => b.onclick = () => {
    if (b.dataset.tab === lcTab) return;
    lcTab = b.dataset.tab;
    document.querySelectorAll('.lc-seg button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.tab === lcTab)));
    lcRender(true);
  });
  // what the bot does with the saved changes, step for step like asistentas/miniapp.py
  const keyOf = t => t.toLowerCase().split(/\s+/).filter(Boolean).join(' ');
  const splitQty = t => { const w = keyOf(t).split(' '), i = w.findIndex(x => /\d/.test(x)); return i < 0 ? [w.join(' '), false] : [w.slice(0, i).join(' '), true]; };
  const sameItem = (a, b) => { if (keyOf(a) === keyOf(b)) return true; const [na, qa] = splitQty(a), [nb, qb] = splitQty(b); return !!na && na === nb && !(qa && qb); };
  const knownGroup = t => KNOWN[keyOf(t).split(/[\s,]/)[0]] || 'Other';
  function lcSaveNow() {
    const lines = [], bought_ = [], unbought = [], doneN = [], undoneN = [], deleted = [], cleared = [];
    for (const [k, v] of Object.entries(pend.p)) { const [lid, iid] = k.split(':'); const l = DB.p.find(x => x.id === lid), x = l && l.items.find(y => y.id === iid); if (x && x.bought !== !!v) { x.bought = !!v; (v ? bought_ : unbought).push(x.text); } }
    for (const [k, v] of Object.entries(pend.u)) { const [cid, nid_] = k.split(':'); const c = DB.u.find(x => x.id === cid), n = c && c.notes.find(y => y.id === nid_); if (n && n.done !== !!v) { n.done = !!v; (v ? doneN : undoneN).push(n.title); } }
    for (const lid of pend.pc) { const l = DB.p.find(x => x.id === lid), n = l.items.filter(x => x.bought).length; if (n) { l.items = l.items.filter(x => !x.bought); cleared.push(`${l.name} (${n})`); } }
    for (const k of pend.ux) { const [cid, nid_] = k.split(':'); const c = DB.u.find(x => x.id === cid), n = c && c.notes.find(y => y.id === nid_); if (n) { c.notes = c.notes.filter(y => y !== n); deleted.push(n.title); } }
    if (bought_.length) lines.push('Bought: ' + bought_.join(', '));
    if (unbought.length) lines.push('Unticked: ' + unbought.join(', '));
    if (cleared.length) lines.push('Cleared bought: ' + cleared.join(', '));
    if (doneN.length) lines.push('Done: ' + doneN.join(', '));
    if (undoneN.length) lines.push('Not done again: ' + undoneN.join(', '));
    if (deleted.length) lines.push('Deleted notes: ' + deleted.join(', '));
    for (const rid of pend.r) {
      const r = DB.r.find(x => x.id === rid);
      let l = DB.p.find(x => keyOf(x.name) === keyOf(MAIN_LIST));
      if (!l) { l = { id: 'main', name: MAIN_LIST, items: [] }; DB.p.push(l); }
      const added = [];
      for (const raw of r.items) {
        const old = l.items.find(x => sameItem(x.text, raw));
        if (old) { if (old.bought) { old.bought = false; added.push(old.text); } continue; }   // already on the list
        l.items.push(it(raw, knownGroup(raw))); added.push(raw);
      }
      lines.push(`From the recipe “${r.name}” into “${l.name}”: ` + (added.length ? added.join(', ') : 'everything was already on the list'));
    }
    pend = { p: {}, pc: [], u: {}, ux: [], r: [] };
    lcRender(false);
    const lcReply = views[0].reply;
    lcReply.replaceChildren(mk('b', '', '✅ Saved'), ...lines.map(x => mk('div', '', x)));
    lcReply.hidden = false;
    if (views.some(v => v.save === document.activeElement)) lcReply.focus({ preventScroll: true });
    savedToChat(lines);
    lcReply.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: OUT });
  }
  // Save closes the window, the bot answers in the chat and its list message shows what is bought (shopping_view in botas.py)
  const LT = { Coffee: 'Kava', 'Milk 3 cartons': 'Pienas 3 pakeliai', Butter: 'Sviestas', Onions: 'Svogūnai', Groceries: 'Bakalėja', 'Dairy and eggs': 'Pieno produktai ir kiaušiniai', 'Fruit and vegetables': 'Vaisiai ir daržovės',
               'Bought:': 'Nupirkta:', 'Unticked:': 'Nuimta žyma:', 'Cleared bought:': 'Išvalyti nupirkti:', 'Done:': 'Padaryta:', 'Not done again:': 'Vėl nepadaryta:', 'Deleted notes:': 'Ištrinti užrašai:' };
  const toLt = t => Object.keys(LT).reduce((x, k) => x.replaceAll(k, LT[k]), t);
  function savedToChat(lines) {
    const l = DB.p[0], b = l.items.filter(x => x.bought).length, msg = SCENARIO[step('listbot')], sv = SCENARIO[step('saved')];
    const groups = GROUPS.map(g => [g, l.items.filter(x => x.g === g).map(x => x.bought ? `<s>${x.text}</s> ✅` : x.text)]).filter(g => g[1].length);
    msg.cart = l.items.length ? { en: `🛒 Maxima (${b} of ${l.items.length})`, lt: `🛒 Maxima (${b} iš ${l.items.length})` } : { en: '🛒 Maxima: the list is empty.', lt: '🛒 Maxima: sąrašas tuščias.' };
    msg.groups = { en: groups, lt: groups.map(([g, its]) => [toLt(g), its.map(toLt)]) };
    sv.skip = false; sv.text = { en: lines.join('<br>'), lt: toLt(lines.join('<br>')) };
    news = step('saved'); focusStep = news; focusUntil = performance.now() + 2600;
    redraw(); if (!live) chat.body.querySelector('[data-id="saved"]').scrollIntoView({ block: 'nearest' });
    notify('Saved. ' + (lines[0] || '')); setTimeout(() => setSheet(false), 180);
  }
  views.forEach(v => { v.save.onclick = lcSaveNow; });
  $('#listsKey').onclick = () => setSheet(true); $('#shClose').onclick = () => setSheet(false);
  lcRender(false);

  /* ---------- the voice note: it plays, and its words light up ---------- */
  const bubble = $('#bubble'), bIcon = $('#bPlay i');
  $('#bw').innerHTML = Array.from({ length: 34 }, (_, k) => `<i style="height:${5 + Math.abs(Math.sin(k * 1.7) * 9 + Math.sin(k * .6) * 7)}px"></i>`).join('');
  const bWords = wrapWords($('#bt')), bBars = [...$('#bw').children]; let bT = 0;
  function playNote() {
    cancelAnimationFrame(bT);
    const t0 = performance.now(); bIcon.className = 'ph-fill ph-pause';
    (function go(t) {
      const q = Math.min(1, Math.max(0, (t - t0) / 6500));
      bWords.forEach((w, k) => { w.style.opacity = k / bWords.length < q ? 1 : .3; });
      bBars.forEach((w, k) => w.classList.toggle('p', k / bBars.length < q));
      if (q < 1) bT = requestAnimationFrame(go); else bIcon.className = 'ph-fill ph-play';
    })(t0);
  }
  $('#bPlay').onclick = playNote;

  if (!live) {                                                       // the plain page: the whole conversation at once
    screen.classList.remove('locked'); lock.remove(); phone.classList.add('keys'); phSheet.inert = true;
    chat.showAll(); chat.body.scrollTop = 0;
    return;
  }
  setTimeout(playNote, 700);

  /* ---------- chat that fills continuously with the scroll ----------
     Every bit of scroll moves something: the recording timer, a status bubble,
     the words of the current message lighting up one by one, then its buttons. */
  const N = SCENARIO.length;
  const clamp0 = (v) => Math.min(1, Math.max(0, v));
  let built = -1, capIdx = -1;
  const caps = [...document.querySelectorAll('#caps .cap')];
  const ticks = $('.ticks'); caps.forEach(() => { const sp = document.createElement('span'); sp.appendChild(document.createElement('i')); ticks.appendChild(sp); });
  const tickEls = [...ticks.children];

  function setRecording(on, frac) {
    if (on) {
      if (!chat.field.querySelector('.rec')) {
        const bars = Array.from({ length: 18 }, (_, k) => `<span style="animation-delay:${(k * 73) % 500}ms"></span>`).join('');
        chat.field.innerHTML = `<span class="rec"></span><span class="tc">0:00</span><span class="live">${bars}</span>`;
        chat.mic.classList.add('on');
      }
      chat.field.querySelector('.tc').textContent = `0:${String(Math.round(frac * 16)).padStart(2, '0')}`;
    } else if (chat.field.querySelector('.rec')) chat.resetComposer();
  }
  function setTyping(text, frac) {                                // the owner types the request, letter by letter with the scroll
    if (!chat.field.querySelector('.typed')) {
      chat.field.innerHTML = '<span class="typed"></span><span class="caret"></span>';
      chat.mic.innerHTML = '<i class="ph-fill ph-paper-plane-right"></i>';
    }
    const typed = text.slice(0, Math.round(text.length * frac));
    chat.field.querySelector('.typed').textContent = typed.length > 30 ? '…' + typed.slice(-29) : typed;   // the field shows the latest words
  }
  function wrapWords(el) {
    const words = [];
    const walk = n => {
      if (n.nodeType === 3) {
        if (!n.textContent.trim()) return;
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'w'; w.textContent = part; words.push(w); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('t')) [...n.childNodes].forEach(walk);
    };
    walk(el);
    return words;
  }
  function buildStep(i) {
    const s = SCENARIO[i], before = chat.body.childElementCount;
    chat.renderStep(i);
    const nodes = [...chat.body.children].slice(before);
    const pre = nodes.filter(n => n.classList.contains('ph-day')); pre.forEach(n => nodes.splice(nodes.indexOf(n), 1));
    const st = { voice: s.type === 'voice' || s.who === 'me', empty: !nodes.length, now: s.id === 'saved', pre, msg: nodes[0], extra: nodes.slice(1), words: [], pend: null, f: -1, wo: [] };
    if (!st.voice && !st.empty) {
      st.words = wrapWords(st.msg);
      st.pend = document.createElement('div');
      st.pend.className = 'ph-msg in';
      st.pend.innerHTML = `<span class="ph-shimmer">${(s.wait || s.pending || { en: '...', lt: '...' })[chat.lang]}</span>`;
      chat.body.insertBefore(st.pend, st.msg);
    }
    steps[i] = st;
  }
  const spacer = document.createElement('div');            // keeps the chat from jumping when content above the bottom shrinks
  spacer.setAttribute('aria-hidden', 'true');
  spacer.style.flex = 'none';                              // a flex child would otherwise shrink to nothing
  let pad = 0, lastTop = 0, gen = chat.gen;
  function rebuild(upTo) {
    chat.state.shown = 0; chat.renderAll();
    steps.length = 0;
    for (let i = 0; i <= upTo; i++) buildStep(i);
    built = upTo; chat.state.shown = upTo + 1; gen = chat.gen;
    if (news >= 0 && steps[news] && !steps[news].empty) {
      const st = steps[news], el = [st.extra.find(e => !e.classList.contains('ph-kb')) || st.msg][0]; el.classList.add('ph-enter');
    }
    news = -1;
    chat.body.appendChild(spacer); chat.body.scrollTop = lastTop;
  }
  const show = (el, o, lift) => {
    el.style.display = o <= 0 ? 'none' : '';
    el.style.opacity = o;
    el.style.transform = o < 1 ? `translateY(${(1 - o) * (lift || 10)}px) scale(${.97 + .03 * o})` : '';
  };
  function apply(i, f) {
    const st = steps[i];
    if (st.empty) return; if (st.now) f = 1;
    if (st.f === f) return; st.f = f;
    st.pre.forEach(e => show(e, clamp0(f / .12)));
    if (st.voice) { show(st.msg, clamp0((f - .82) / .18)); return; }
    const m = clamp0((f - .2) / .8);                       // message part of this step
    show(st.pend, m > 0 ? 0 : clamp0(f / .14));
    show(st.msg, clamp0(m * 5));
    const n = st.words.length, r = m * 1.18 * n;             // words light up one after another
    st.words.forEach((w, j) => { const o = Math.round(clamp0(r - j) * 100) / 100; if (st.wo[j] !== o) { st.wo[j] = o; w.style.opacity = o; } });
    st.extra.forEach(e => show(e, clamp0((m - .84) / .16), 6));
  }
  function setChat(x) {                                      // x runs from 0 to N
    const k = x <= 0 ? -1 : Math.min(N - 1, Math.floor(x));
    const f = x >= N ? 1 : x - Math.max(0, k);
    if (built >= 0 && chat.gen !== gen) rebuild(built);   // a button or the EN/LT switch re-drew the chat
    while (built > k) { const st = steps[built]; [st.pend, st.msg, ...st.pre, ...st.extra].forEach(n => n && n.remove()); steps.length = built; built--; }
    chat.state.shown = built + 1;
    while (built < k) { built++; buildStep(built); chat.state.shown = built + 1; }
    if (spacer.parentNode !== chat.body || spacer.nextSibling) chat.body.appendChild(spacer);
    for (let i = 0; i < k; i++) apply(i, 1);
    if (k >= 0) apply(k, f);
    const me = k >= 0 && SCENARIO[k].who === 'me' && SCENARIO[k].type !== 'voice';
    if (me && f < .82) setTyping(SCENARIO[k].text[chat.lang], clamp0(f / .78));
    else { if (chat.field.querySelector('.typed')) chat.resetComposer(); setRecording(k === 0 && f < .82, clamp0(f / .82)); }
  }
  function setCaption(i, fill) {
    if (i !== capIdx) {
      caps.forEach((c, k) => { c.classList.toggle('on', k === i); c.classList.toggle('after', k < i); });
      tickEls.forEach((t, k) => t.classList.toggle('on', k === i));
      capIdx = i;
    }
    tickEls.forEach((t, k) => t.style.setProperty('--f', k < i ? 1 : k > i ? 0 : fill.toFixed(3)));
  }
  const privRows = [...priv.querySelectorAll('.pcap, .it')];

  /* ---------- motion ---------- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const pointer = { x: 0, y: 0 }, tilt = { x: 0, y: 0 };
  let running = false, raf = 0, ps = 0, last = 0;
  const lenis = window.Lenis ? new Lenis({ lerp: .085, wheelMultiplier: .9, smoothWheel: true }) : null;
  if (lenis) { const loop = t => { lenis.raf(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; pointer.x = e.clientX / innerWidth - .5; pointer.y = e.clientY / innerHeight - .5; }, { passive: true });
  const capsEl = $('#caps'), g1 = $('.g1'), g2 = $('.g2'), intro = $('#intro'), chatView = phone.querySelector('.ph-chat');

  /* ---------- spin the phone while it floats, and a working torch ---------- */
  const stageEl = $('#stage'), night = $('#night'), beam = $('#beam'), cone = $('#cone'), glare = $('#glare'), hint = $('#hint');
  /* browser zoom: how much the page is zoomed now compared with when it opened (or with 100 %, if it opened zoomed).
     The stage keeps the size it has at 100 %, centred in the window; zooming in magnifies it, zooming out shrinks it. */
  const htmlEl = document.documentElement;
  let dpr0 = devicePixelRatio;
  // opened already zoomed? Then the window frame is bigger than the page by the zoom factor in BOTH directions
  // (only the toolbar is left over at the top). A side panel or developer tools change one direction only, so they don't count.
  const zw = outerWidth && innerWidth ? outerWidth / innerWidth : 1, bar = outerHeight - innerHeight * zw;
  if (zw > 1.2 && bar > 0 && bar < 220) dpr0 = devicePixelRatio / zw;
  let narrow = false;
  function layoutStage() {
    const z = devicePixelRatio / dpr0;
    const vw = htmlEl.clientWidth, vh = stageEl.clientHeight;
    const W0 = vw * z, H0 = vh * z;
    narrow = W0 <= 960;
    htmlEl.classList.toggle('narrow', narrow); htmlEl.classList.toggle('short', H0 < 740);
    stageEl.style.setProperty('--vw0', W0 / 100 + 'px'); stageEl.style.setProperty('--vh0', H0 / 100 + 'px');
    const fw = Math.min(W0, 1320);
    Object.assign(frame.style, { width: fw + 'px', height: H0 + 'px', maxWidth: 'none', margin: '0', left: (vw - fw) / 2 + 'px', top: (vh - H0) / 2 + 'px' });
    hint.style.bottom = (vh - (vh + H0) / 2 + H0 * .024) + 'px';
  }
  layoutStage();
  addEventListener('resize', () => {
    // a phone turned sideways has no room for the scene: the page opens again in its plain version
    if (innerWidth > innerHeight && matchMedia('(pointer: coarse)').matches && window.tooLow()) return location.reload();
    layoutStage();
  });
  $('#toChat').onclick = () => { const y = scene.offsetTop + (scene.offsetHeight - innerHeight) * .66; lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' }); };
  const torchBtn = $('#torchBtn'), camBtn = $('#camBtn'), device = $('#device'), ledEl = device.querySelector('.led');
  const cam = $('#cam'), camView = $('#camView'), camFocus = $('#camFocus'), camFlash = $('#camFlash'), camThumb = $('#camThumb'), shutter = $('#shutter');
  const lockSwipe = $('#lockSwipe'), lockUp = $('#lockUp'), lk = $('#lk'), phOff = $('#phOff'), homeInd = phone.querySelector('.ph-home-ind');
  const pwr = device.querySelector('.wall.pwr');
  let torch = false;
  // lights off = the dark page: white letters on a dark wall are what a torch really shows off
  const root = document.documentElement;
  let themeBefore = null, themeTimer = 0;
  function themeForTorch(on) {
    root.classList.add('theme-fade'); clearTimeout(themeTimer); themeTimer = setTimeout(() => root.classList.remove('theme-fade'), 900);
    if (on) { themeBefore = root.getAttribute('data-theme'); root.setAttribute('data-theme', 'dark'); }
    else if (themeBefore === null) root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', themeBefore);
  }
  function toggleTorch() {
    torch = !torch;
    torchBtn.setAttribute('aria-pressed', String(torch));
    themeForTorch(torch);
    stageEl.classList.toggle('torch', torch);
    torchBtn.animate([{ transform: 'scale(.86)' }, { transform: 'scale(1.06)', offset: .6 }, { transform: 'none' }], { duration: 320, easing: OUT });
  }
  // a tap that survives a 3D surface: the press is captured so a tiny wobble of the floating phone cannot lose it
  function tapButton(el, fn) {
    let down = null;
    el.addEventListener('pointerdown', e => { e.stopPropagation(); down = { x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch (_) {} });
    el.addEventListener('pointerup', e => { e.stopPropagation(); if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 24) fn(); down = null; });
    el.addEventListener('pointercancel', () => { down = null; });
    el.addEventListener('click', e => { e.stopPropagation(); if (e.detail === 0) fn(); });   // keyboard
  }
  tapButton(torchBtn, toggleTorch);

  /* ---------- lock screen: swipe up to open, the side button, the camera ---------- */
  let manual = 0, manualT = 0, wasFin = false, auto = 0, swipe = null, camOpen = false, camK = 0, off = false, curS = 1;
  function padlock(open) {
    const want = open ? 'ph-lock-simple-open' : 'ph-lock-simple';
    if (lk.classList.contains(want)) return;
    lk.classList.remove('ph-lock-simple', 'ph-lock-simple-open'); lk.classList.add(want);
    lk.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.12)', offset: .6 }, { transform: 'none' }], { duration: 320, easing: OUT });
  }
  function nudge() {                                   // a tap on the lock screen: the bar hops to show the way up
    homeInd.animate([{ transform: 'none' }, { transform: 'translateY(-9px)', offset: .35 }, { transform: 'translateY(1px)', offset: .75 }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.33,1,.68,1)' });
    lockUp.animate([{ opacity: .82 }, { opacity: 1, transform: 'translateY(-3px)', offset: .35 }, { opacity: .82 }], { duration: 620 });
  }
  function wake() { off = false; phOff.classList.remove('on'); }
  /* camera: the screen shows a picture of what the main lens points at. The lens looks out of the back,
     so it sees the wall behind the phone (the big letters) and the cards floating between phone and wall.
     Turn the phone and the picture moves; point the lens at "Say it." and it is on the screen. */
  const camScene = $('#camScene'), camRoom = $('#camRoom'), flashBtn = $('#flashBtn'), burst = $('#burst');
  const lensEl = device.querySelector('.lens.l1');
  let camZoom = 1, flashOn = false, clones = [], csNight = null, aim = null;
  // copy what the WAAPI animations show right now onto a copy of the same elements (same position in the tree),
  // paused at the same moment. With bake, the values are written as plain styles, so the copy can itself be copied.
  const pathTo = (root, el) => { const p = []; while (el && el !== root) { p.unshift([...el.parentNode.children].indexOf(el)); el = el.parentNode; } return el === root ? p : null; };
  const follow = (root, p) => p.reduce((n, i) => n && n.children[i], root);
  function mirrorAnims(src, dst, bake) {
    dst.getAnimations({ subtree: true }).forEach(a => a.cancel());
    src.getAnimations({ subtree: true }).forEach(a => {
      const t = a.effect && a.effect.target, p = t && pathTo(src, t), d = p && follow(dst, p);
      if (!d || !a.effect.getKeyframes) return;
      const kf = a.effect.getKeyframes();
      const m = d.animate(kf, a.effect.getTiming()); m.pause(); m.currentTime = a.currentTime || 0;
      if (bake) {
        const cs = getComputedStyle(d), props = new Set();
        kf.forEach(f => Object.keys(f).forEach(k => { if (!['offset', 'computedOffset', 'easing', 'composite'].includes(k)) props.add(k); }));
        const vals = [...props].map(k => [k, cs[k]]);
        m.cancel(); vals.forEach(([k, v]) => { d.style[k] = v; });
      }
    });
  }
  function cloneCard(o) {
    const k = o.c.el.cloneNode(true);
    k.querySelectorAll('[id]').forEach(n => n.removeAttribute('id')); k.removeAttribute('aria-label'); k.removeAttribute('data-card'); k.inert = true;
    if (o.k) o.k.replaceWith(k); else camScene.insertBefore(k, csNight);
    o.k = k; o.dirty = false;
  }
  let noteK = null; const noteMo = new MutationObserver(() => { if ((camOpen || camK > 0) && !stageEl.classList.contains('fin')) cloneNote(); else noteMo.disconnect(); });
  function cloneNote() {
    const k = bubble.cloneNode(true); k.removeAttribute('id'); k.querySelectorAll('[id]').forEach(n => n.removeAttribute('id')); k.inert = true;
    if (noteK && noteK.isConnected) noteK.replaceWith(k); else camScene.appendChild(k);
    noteK = k;
  }
  function dropScene() { clones.forEach(o => o.mo.disconnect()); clones = []; }
  function buildScene() {
    dropScene();
    camScene.innerHTML = '<div class="glow"></div>';
    (curA < .04 && stageEl.classList.contains('fin') ? [f1, f2] : [g1, g2]).forEach(g => { const d = document.createElement('div'); d.className = g.className; d.style.opacity = 1; d.textContent = g.textContent; camScene.appendChild(d); });
    noteMo.disconnect(); noteK = null; if (!stageEl.classList.contains('fin')) cloneNote(); noteMo.observe(bubble, { subtree: true, childList: true, attributes: true });
    csNight = document.createElement('div'); csNight.className = 'cs-night'; camScene.appendChild(csNight);
    clones = cards.filter(c => c.back).map(c => {
      const o = { c, k: null, dirty: true };
      // anything that changes inside the real card (a button pressed, a player starting) marks the copy for renewal;
      // the card's own position is ignored, it is placed separately every frame
      o.mo = new MutationObserver(rs => { if (rs.some(r => !(r.target === c.el && r.attributeName === 'style'))) o.dirty = true; });
      o.mo.observe(c.el, { subtree: true, childList: true, attributes: true, characterData: true });
      cloneCard(o); return o;
    });
  }
  function stepCam(ry, rx, rz) {
    const fr = frame.getBoundingClientRect(), lr = lensEl.getBoundingClientRect();
    const vw = camView.offsetWidth, vh = camView.offsetHeight;
    const yR = ry * Math.PI / 180, xR = rx * Math.PI / 180;
    const facing = Math.cos(yR) * Math.cos(xR), f = Math.max(.3, facing), D = 430;
    const ax = clamp(lr.left + lr.width / 2 - Math.sin(yR) / f * D, fr.left - 1400, fr.right + 1400);
    const ay = clamp(lr.top + lr.height / 2 + Math.cos(yR) * Math.sin(xR) / f * D, fr.top - 1400, fr.bottom + 1400);
    aim = { x: ax, y: ay, facing };
    const k = vw * camZoom * f / 480;                         // a 1x lens sees about 480 px of wall straight on
    camScene.style.width = fr.width + 'px'; camScene.style.height = fr.height + 'px';
    camScene.style.transform = `translate(${vw / 2}px, ${vh / 2}px) rotate(${-rz}deg) scale(${k.toFixed(4)}) translate(${-(ax - fr.left)}px, ${-(ay - fr.top)}px)`;
    camRoom.style.opacity = clamp((.22 - facing) / .22).toFixed(3);   // lens turned toward you: it sees the room, not the wall
    clones.forEach(o => {
      o.k.style.display = o.c.retired ? 'none' : '';
      if (o.c.retired) return;
      if (o.dirty) cloneCard(o);
      mirrorAnims(o.c.el, o.k, false);                        // whatever the real card is animating, the picture shows too
      const { c, k: el } = o;
      // a card floats between the lens and the wall, so to the camera it looks a little bigger than the wall behind it
      const m = (c.sc || 1) * (c.pf || 1) * D / Math.max(120, -(c.zc || 0) + 40);
      el.style.visibility = c.el.style.visibility;
      el.style.transform = `translate(${fr.width / 2 + (c.tx || 0) * (c.pf || 1)}px, ${fr.height / 2 + ((c.ty || 0) + c.el.offsetHeight / 2) * (c.pf || 1)}px) rotate(${c.rot || 0}deg) scale(${m.toFixed(4)}) translate(-50%, -50%)`;
      el.style.opacity = c.el.style.opacity;
    });
    if (lit) for (const [n, v] of [['--lx', lit.lx - fr.left + 'px'], ['--ly', lit.ly - fr.top + 'px'], ['--vis', lit.vis], ['--r1', lit.r1]]) csNight.style.setProperty(n, v);
  }
  function openCam() {
    if (camOpen || curA > .04) return;
    buildScene();
    camOpen = true;
    setTimeout(() => { if (camOpen) focusAt(null); }, 420);
  }
  function closeCam() { camOpen = false; showPhotos(false); }
  function focusAt(pt) {
    const w = camView.offsetWidth, h = camView.offsetHeight;
    camFocus.style.left = (pt ? clamp(pt.x, 34, w - 34) : w / 2) + 'px';
    camFocus.style.top = (pt ? clamp(pt.y, 34, h - 34) : h / 2) + 'px';
    camFocus.getAnimations().forEach(x => x.cancel());
    camFocus.animate([{ opacity: 0, transform: 'scale(1.45)' }, { opacity: 1, transform: 'none', offset: .18 }, { opacity: 1, offset: .55 }, { opacity: .45, offset: .8 }, { opacity: 0 }],
                     { duration: 1700, easing: 'ease-out' });
  }
  function snap() {
    const fl = flashOn && aim && aim.facing > .1;
    if (fl) {                                                 // the flash really lights the wall where the lens points
      const sr = stageEl.getBoundingClientRect();
      burst.style.setProperty('--bx', aim.x - sr.left + 'px'); burst.style.setProperty('--by', aim.y - sr.top + 'px');
      burst.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
    }
    camFlash.animate([{ opacity: 0 }, { opacity: .9, offset: .2 }, { opacity: 0 }], { duration: 260, delay: fl ? 60 : 0, easing: 'ease-out' });
    // the photo is a frozen copy of what the viewfinder shows at this moment, animations included
    const vw = camView.offsetWidth, vh = camView.offsetHeight;
    const shot = document.createElement('div');
    shot.style.cssText = `width:${vw}px;height:${vh}px;${fl ? 'filter:brightness(1.35);' : ''}`;
    const pic = camScene.cloneNode(true); pic.removeAttribute('id'); shot.appendChild(pic);
    const room = camRoom.cloneNode(true); room.removeAttribute('id'); shot.appendChild(room);
    camThumb.replaceChildren(shot); mirrorAnims(camScene, pic, true);   // attached first, so the frozen values can be read
    const now = PhoneChat.now();
    photos.push({ node: shot.cloneNode(true), time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` });
    fitInto(camThumb, shot, 44, 44, true);
    camThumb.disabled = false;
    camThumb.animate([{ transform: 'scale(.6)', opacity: .2 }, { transform: 'scale(1.08)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 420, delay: 120, easing: OUT, fill: 'backwards' });
  }
  /* the photo viewer */
  const photos = [], camPhotos = $('#camPhotos'), cpStage = $('#cpStage'), cpStrip = $('#cpStrip'), cpTime = $('#cpTime'), cpN = $('#cpN');
  let photoAt = 0;
  function fitInto(box, node, w, h, cover) {               // scale a photo to fit (or fill) a box, centred
    const pw = parseFloat(node.style.width), ph = parseFloat(node.style.height);
    const k = cover ? Math.max(w / pw, h / ph) : Math.min(w / pw, h / ph);
    node.style.position = 'absolute'; node.style.transformOrigin = '0 0';
    node.style.left = (w - pw * k) / 2 + 'px'; node.style.top = (h - ph * k) / 2 + 'px';
    node.style.transform = `scale(${k})`;
    return node;
  }
  function showPhoto(i) {
    photoAt = i;
    const p = photos[i];
    const big = p.node.cloneNode(true);
    cpStage.replaceChildren(big); fitInto(cpStage, big, cpStage.offsetWidth, cpStage.offsetHeight, false);
    big.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    cpTime.textContent = p.time; cpN.textContent = `${i + 1} / ${photos.length}`;
    cpStrip.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === i));
  }
  function showPhotos(on) {
    camPhotos.classList.toggle('on', on);
    if (!on) return;
    cpStrip.replaceChildren(...photos.slice(-8).map((p, j, arr) => {
      const i = photos.length - arr.length + j, b = document.createElement('button');
      b.setAttribute('aria-label', `Photo ${i + 1}`);
      b.appendChild(fitInto(b, p.node.cloneNode(true), 40, 40, true));
      tapButton(b, () => showPhoto(i));
      return b;
    }));
    showPhoto(photos.length - 1);
  }
  tapButton(camThumb, () => { if (photos.length) showPhotos(true); });
  tapButton($('#cpBack'), () => showPhotos(false));
  tapButton(flashBtn, () => {
    flashOn = !flashOn;
    flashBtn.setAttribute('aria-pressed', String(flashOn));
    flashBtn.innerHTML = `<i class="ph-fill ${flashOn ? 'ph-lightning' : 'ph-lightning-slash'}"></i>`;
  });
  $('#camZoom').querySelectorAll('button').forEach(b => tapButton(b, () => {
    camZoom = +b.dataset.z;
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  }));
  tapButton(camBtn, openCam);
  tapButton(shutter, snap);
  tapButton(pwr, () => {
    const base = pwr.dataset.tf, inward = base.replace(/translate3d\(([-\d.]+)px/, (m0, v) => `translate3d(${(+v - .9).toFixed(2)}px`);
    pwr.animate([{ transform: base }, { transform: inward, offset: .4 }, { transform: base }], { duration: 220, easing: 'ease-out' });
    if (curA > .04) return;                            // while the story plays the phone stays awake
    if (off) { wake(); return; }
    camOpen = false; manualT = 0; padlock(false); off = true; phOff.classList.add('on');
  });
  function swipeDown(e) {
    if (curA > .04 || off) return;
    if (!camOpen && manualT === 1 && manual > .97) return;   // already open
    e.stopPropagation();
    swipe = { y0: e.clientY, y: e.clientY, t: performance.now(), v: 0, u0: camOpen ? 0 : manual, moved: 0 };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    if (!camOpen) padlock(true);
  }
  function swipeMove(e) {
    if (!swipe) return;
    const now = performance.now();
    swipe.v = swipe.v * .5 + (e.clientY - swipe.y) / Math.max(1, now - swipe.t) * .5;
    swipe.y = e.clientY; swipe.t = now;
    swipe.moved = Math.max(swipe.moved, Math.abs(e.clientY - swipe.y0));
    if (!camOpen) {
      let u = swipe.u0 - (e.clientY - swipe.y0) / (curS * 600);
      if (u < 0) u *= .25;                             // pulling down only gives a little, like rubber
      manual = clamp(u, -.06, 1);
    }
  }
  function swipeEnd(e) {
    if (!swipe) return;
    e && e.stopPropagation();
    const total = swipe.y - swipe.y0, fast = swipe.v < -.45;
    if (camOpen) { if (swipe.moved < 8 || total < -24 || fast) closeCam(); }
    else if (swipe.moved < 8) { manualT = swipe.u0 > .5 ? 1 : 0; nudge(); }
    else manualT = manual > .28 || fast ? 1 : 0;
    if (!camOpen && !manualT) padlock(false);
    swipe = null;
  }
  lockUp.addEventListener('click', e => { if (e.detail === 0 && curA < .04) { manualT = 1; padlock(true); setTimeout(() => chat.body.focus({ preventScroll: true }), 450); } });
  [lockSwipe, lockUp, homeInd].forEach(el => {
    el.addEventListener('pointerdown', swipeDown); el.addEventListener('pointermove', swipeMove);
    el.addEventListener('pointerup', swipeEnd); el.addEventListener('pointercancel', swipeEnd);
  });

  /* ---------- spin the phone by dragging ---------- */
  const spin = { x: 0, y: 0, vx: 0, vy: 0, drag: null };
  rig.addEventListener('pointerdown', e => {
    if (curA > .04 || e.target.closest('button, [data-tap]')) return;
    const view = camOpen && e.target === camView ? { x: e.offsetX, y: e.offsetY } : null;
    spin.drag = { t: performance.now(), x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, view, onLock: !!e.target.closest('.lock'), sel: false };
    spin.vx = spin.vy = 0;
    rig.setPointerCapture(e.pointerId); rig.classList.add('spinning');
  });
  rig.addEventListener('pointermove', e => {
    if (!spin.drag) return;
    const dx = e.clientX - spin.drag.x, dy = e.clientY - spin.drag.y;
    spin.drag.x = e.clientX; spin.drag.y = e.clientY;
    if (!spin.drag.sel && Math.hypot(e.clientX - spin.drag.x0, e.clientY - spin.drag.y0) > 3) { spin.drag.sel = true; getSelection().removeAllRanges(); }
    spin.drag.t = performance.now(); spin.y += dx * .5; spin.x -= dy * .32;
    spin.vy = spin.vy * .5 + dx * .5 * .5; spin.vx = spin.vx * .5 - dy * .32 * .5;
  });
  rig.addEventListener('keydown', e => {
    if (e.target !== rig || curA > .04 || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault(); spin.vy = e.key === 'ArrowLeft' ? -4 : 4;
  });
  const endSpin = () => { if (spin.drag && performance.now() - spin.drag.t > 60) spin.vx = spin.vy = 0; spin.drag = null; rig.classList.remove('spinning'); };
  rig.addEventListener('pointerup', e => {
    const d = spin.drag;
    if (d && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) {   // a tap, not a turn
      if (off) wake();
      else if (d.view) focusAt(d.view);
      else if (d.onLock && !camOpen) nudge();
    }
    endSpin();
  });
  rig.addEventListener('pointercancel', endSpin);
  rig.addEventListener('lostpointercapture', endSpin); addEventListener('pointerup', endSpin); addEventListener('blur', endSpin);
  function stepSpin(dt, a, moving) {
    if (!spin.drag) {
      const fr = Math.exp(-dt / 90);                                   // a flick glides on only a little
      spin.y += spin.vy * dt / 16; spin.x += spin.vx * dt / 16; spin.vy *= fr; spin.vx *= fr;
      const home = Math.round(spin.y / 360) * 360;                     // the nearest way to face you
      if (moving) { const k = 1 - Math.exp(-dt / 160); spin.y += (home - spin.y) * k; spin.x *= 1 - k; spin.vx = spin.vy = 0; }
    }
    spin.x = clamp(spin.x, -55, 55);
    rig.classList.toggle('spinnable', a < .04);
  }

  /* ---------- light on the frame: one soft key light from the upper left, in the phone's own frame of reference ---------- */
  const KEY = (() => { const v = [-.45, -.6, .66], n = Math.hypot(...v); return v.map(x => x / n); })();
  function shadeFrame(rx, ry, rz) {
    const R = d => d * Math.PI / 180;
    let [x, y, z] = KEY, c, s;
    c = Math.cos(R(-rx)); s = Math.sin(R(-rx)); [y, z] = [y * c - z * s, y * s + z * c];
    c = Math.cos(R(-ry)); s = Math.sin(R(-ry)); [x, z] = [x * c + z * s, -x * s + z * c];
    c = Math.cos(R(-rz)); s = Math.sin(R(-rz)); [x, y] = [x * c - y * s, x * s + y * c];
    device.style.setProperty('--Lx', x.toFixed(3)); device.style.setProperty('--Ly', y.toFixed(3));
    // the lens cover glass on the back: its highlight slides toward the light (the back is mirrored left to right)
    device.style.setProperty('--spx', (50 - x * 30).toFixed(1) + '%'); device.style.setProperty('--spy', (50 + y * 30).toFixed(1) + '%');
    device.style.setProperty('--spa', clamp(-z * 1.2 + .25).toFixed(3));
  }

  /* ---------- the torch ----------
     The LED sits on the back. Pointed at the wall, it throws a pool of light there and the dark room opens up around it.
     Pointed at you, the wall gets nothing: you see the LED itself, and the floating cards in front of it glow through. */
  let lit = null;
  function stepTorch(ry, rx) {
    if (!torch) return;
    const sr = stageEl.getBoundingClientRect(), lr = ledEl.getBoundingClientRect();
    const ledX = lr.left + lr.width / 2, ledY = lr.top + lr.height / 2;      // where the LED really is on screen, after every turn
    const yR = ry * Math.PI / 180, xR = rx * Math.PI / 180;
    const dx = -Math.sin(yR), dy = Math.cos(yR) * Math.sin(xR);
    const facing = Math.cos(yR) * Math.cos(xR);                               // 1 = the beam points at the wall behind
    const g = Math.pow(clamp(-facing * 1.6), 1.2);                            // 1 = the beam points straight at you
    glare.style.setProperty('--glare', clamp(g * 1.5).toFixed(3));
    glare.style.setProperty('--gx', (ledX - sr.left) + 'px'); glare.style.setProperty('--gy', (ledY - sr.top) + 'px');
    glare.style.setProperty('--gr', (60 + 230 * g).toFixed(0) + 'px'); glare.style.setProperty('--gs', g.toFixed(3));
    const vis = clamp(facing * 2.4);
    const f = Math.max(.3, facing), D = 430;
    const lx = clamp(ledX + dx / f * D, sr.left - 200, sr.right + 200), ly = clamp(ledY + dy / f * D - 40, sr.top - 200, sr.bottom + 200);
    const spread = .85 + .7 * (1 - clamp(facing));
    for (const el of [night, beam]) { el.style.setProperty('--lx', (lx - sr.left) + 'px'); el.style.setProperty('--ly', (ly - sr.top) + 'px'); el.style.setProperty('--vis', vis.toFixed(3)); }
    beam.style.setProperty('--ps', spread.toFixed(3));
    night.style.setProperty('--r1', (470 * spread).toFixed(0) + 'px');
    lit = { lx, ly, vis: vis.toFixed(3), r1: (470 * spread).toFixed(0) + 'px' };
    const len = Math.hypot(lx - ledX, ly - ledY), ang = Math.atan2(ly - ledY, lx - ledX);
    const cv = vis * clamp((len - 60) / 220);
    cone.style.width = len + 'px';
    cone.style.transform = `translate(${ledX - sr.left}px, ${ledY - sr.top}px) rotate(${ang}rad)`;
    beam.style.setProperty('--cv', cv.toFixed(3));
    // the floating cards: pick the light that reaches each one most, then dim the rest of the card
    cards.forEach(cd => {
      if (cd.retired) return;
      const r = cd.el.getBoundingClientRect(), k = cd.inner.offsetWidth / Math.max(1, r.width);
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, half = Math.hypot(r.width, r.height) / 2;
      let best = null, bestW = 0;
      const offer = (x, y, rad, la, ga) => {
        const w = la * clamp(1 - Math.max(0, Math.hypot(x - cx, y - cy) - half) / rad);
        if (w > bestW) { bestW = w; best = { x, y, rad, la, ga }; }
      };
      if (!cd.back) {
        // in front of the phone: the torch can only reach the side that faces the phone, never the side you see.
        // So nothing lights their face; light from behind only glows through the frosted card, and the card blocks the rest.
        if (vis > .01) offer(lx, ly, 470 * spread, vis * .12, vis * .2);                 // the lit wall seen through the card
        if (g > .01) offer(ledX, ledY, 110 + 190 * g, .001, g * .85);                    // the LED right behind the card
      } else {
        // behind the phone, between it and the wall: the beam hits their face on its way to the wall
        const dep = clamp(-(cd.zc || 0) / 430, .2, 1);
        if (vis > .01) offer(ledX + (lx - ledX) * dep, ledY + (ly - ledY) * dep, 330 * spread * dep + 40, vis * .95, vis * .32);
        if (cv > .02) {
          const t = clamp(((cx - ledX) * (lx - ledX) + (cy - ledY) * (ly - ledY)) / Math.max(1, len * len));
          const px = ledX + (lx - ledX) * t, py = ledY + (ly - ledY) * t, wdt = 40 + 110 * t;
          offer(px, py, wdt * 1.6, cv * .85, cv * .3);
        }
      }
      const st = cd.el.style;
      if (!best) { st.setProperty('--la', 0); st.setProperty('--ga', 0); return; }
      st.setProperty('--hx', ((best.x - r.left) * k).toFixed(1) + 'px'); st.setProperty('--hy', ((best.y - r.top) * k).toFixed(1) + 'px');
      st.setProperty('--hr', Math.max(1, best.rad * k).toFixed(0) + 'px');
      st.setProperty('--la', clamp(best.la).toFixed(3)); st.setProperty('--ga', clamp(best.ga).toFixed(3));
    });
  }

  const f1 = $('.f1'), f2 = $('.f2'), finEl = $('#fin');
  const setInert = (el, v) => { if (el.inert !== v) el.inert = v; };
  function tick(t) {
    if (!running) return;
    const r = scene.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight));
    const dt = Math.min(100, last ? t - last : 16); last = t;
    ps += (p - ps) * (1 - Math.exp(-dt / (lenis ? 45 : 110))); if (Math.abs(p - ps) < .0004) ps = p;   // frame-rate independent
    const fin = ease(clamp((ps - .885) / .075)), P0 = clamp(ps / .87);    // the story, then the "Your turn" scene
    const wide = !narrow;
    const W = frame.clientWidth, H = frame.clientHeight;

    const a0 = ease(clamp(P0 / .13)), a = a0 * (1 - fin);                  // turn to face
    const unlock = clamp((P0 - .1) / .05) * (fin > .02 ? clamp(1 - fin * 1.6) : 1);
    const c = clamp((P0 - .15) / .59);                // chat
    const pv = ease(clamp((P0 - .8) / .08)) * (fin > .9 ? 0 : 1);          // privacy screen
    const rows = clamp((P0 - .84) / .14);             // privacy rows, one by one
    const drift = (c - .5) * a * (1 - pv);            // a slow turn while the chat fills

    tilt.x += (pointer.x - tilt.x) * .05; tilt.y += (pointer.y - tilt.y) * .05;
    world.style.transform = cardworld.style.transform = `rotateY(${tilt.x * 7}deg) rotateX(${-tilt.y * 5}deg)`;

    stepSpin(dt, a, fin > 0 ? fin < .995 : ps > .003);
    hint.style.opacity = 1 - clamp(a * 3);
    const idle = 1 - a;
    const fit = wide ? Math.min(1.16, (H - 80) / 700) : Math.min(1, (H - 230) / 700);
    const F = !wide && !fin ? [14, -9, 5, .56] : [-33, 13, -10, wide ? .8 : .66];    // how the phone floats: three turns and its size
    const ry = lerp(F[0], 0, a) + Math.sin(t / 1700) * 7 * idle + drift * 7 + spin.y;
    const rx = lerp(F[1], 0, a) + Math.cos(t / 2300) * 3 * idle + spin.x;
    const ryN = ((ry + 180) % 360 + 360) % 360 - 180;
    const rz = lerp(F[2], 0, a) + Math.sin(t / 2900) * 1.4 * idle;
    const x = wide ? lerp(W * .03, 0, a) : 0;
    const y = (wide ? lerp(4, 10, a) : lerp(!fin ? H * .155 : -H * .06, 62, a)) - drift * 12;
    const s = lerp(F[3], 1, a) * fit;
    rig.style.transform = `translate3d(${x}px, ${y}px, 0) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale3d(${s}, ${s}, ${s})`;   // 3D scale: the depth shrinks with the phone, so it never turns into a brick
    ground.style.transform = `translate(${x}px, ${350 * s + y + 18}px) scale(${s * Math.max(.45, 1 - Math.abs(Math.sin(ryN * Math.PI / 180)) * .5)})`;
    curS = s;
    shadeFrame(rx, ry, rz);
    stepTorch(ry, rx);
    if (camK > 0) stepCam(ry, rx, rz);
    ground.style.opacity = .5 + .5 * a;
    sheen.style.setProperty('--sheen', `${50 + ryN * 2.2}%`);
    sheen.style.setProperty('--sheen-o', (.72 - .5 * a).toFixed(3));

    g1.style.transform = `translate3d(0, ${-a * 14}px, 0)`;
    g2.style.transform = `translate3d(0, ${a * 14}px, 0)`;
    // on phones there is no room to keep the backdrop words and intro next to the chat
    const kIn = wide ? 1 : 1 - clamp(a0 * 1.6), kOut = 1 - clamp(fin * 2.2), kf = clamp(fin * 2 - 1), keep = kIn * kOut;
    g2.style.opacity = intro.style.opacity = keep;
    g1.style.opacity = keep * (wide && H < 790 ? 1 - a0 : 1);          // in a low window the captions need its place
    intro.style.visibility = keep < .05 ? 'hidden' : '';
    f1.style.opacity = f2.style.opacity = finEl.style.opacity = kf; finEl.style.visibility = kf < .05 ? 'hidden' : '';
    // the note stands still until the scroll begins, then slips into the phone
    bubble.style.opacity = 1 - clamp(a0 * 1.5 - .2); bubble.style.visibility = a0 > .78 ? 'hidden' : '';
    bubble.style.transform = `translate(${a0 * W * (wide ? .27 : 0)}px, ${-a0 * H * .1}px) scale(${1 - a0 * .55})`;
    stageEl.classList.toggle('fin', fin > .5); stageEl.classList.toggle('story', a > .04);

    curA = a;
    if (fin > .55 && !wasFin) { wasFin = true; manual = manualT = 0; padlock(false); }
    if (fin < .1 && wasFin) wasFin = false;
    if (a > .06 && torch) toggleTorch();
    // the voice note is already in the chat; a phone opened by hand also shows what was heard
    auto = Math.max(manual > .5 && a0 < .02 && !fin ? 2 : 0, a0 > .02 ? 1 : 0, a0 > 0 && auto === 2 ? 2 : 0);
    // cards shrink with the stage when the window (or a zoomed-in browser) is smaller than the design
    const sc = wide ? clamp(Math.min(W / 1320, H / 860), .62, 1) : .9;
    // in the finale no card may sit on the text or under the menu, and the draft keeps clear of the lists card
    const introTop = finEl.offsetTop - 18 - H / 2, menuLine = 70 - H / 2;
    const listCd = cards.find(c => c.name === 'list'), draftCd = cards.find(c => c.name === 'draft');
    const listTop = Math.max(menuLine, Math.min(POS.list.a[1] * H, introTop - listCd.el.offsetHeight * sc));
    const cx0 = lastCx;
    // a card that has just been used stays on stage until it is finished, wherever the story is
    const tnow = performance.now(), guest = cards.find(c => !c.retired && (c.force > tnow || (c.gone && c.name !== 'tv'))) || (sheetMan === true && fin < .02 ? listCd : null);
    const end = fin > .3, low = !wide && H < 740;                  // a small phone has room for one card only
    cards.forEach(cd => {
      if (cd.retired) return;
      const P = cd.pos, h = cd.el.offsetHeight, w = WHEN[cd.name];
      if (cd.name === 'reminder') cd.el.classList.toggle('set', !(cx0 > 7 || end));        // first it is only set, at the end it goes off
      const mine = guest ? guest === cd : (cx0 >= w[0] && cx0 < w[1]) || (cd.name === 'reminder' && cx0 >= DUE);
      const want = end ? (P && !(low && cd !== draftCd) ? 1 : 0) : wide && a0 > .98 && fin < .02 && pv < .4 && mine ? 1 : 0;
      cd.k = cd.k === undefined ? want : cd.k + (want - cd.k) * (1 - Math.exp(-dt / 130));
      if (cd.k < .01 && !want) { cd.k = 0; if (!cd.drag) cd.dx = cd.dy = 0; }               // a dragged card is back in its place next time
      const bob = Math.sin(t / (1500 + cd.i * 400) + cd.i) * 6;
      cd.rot += (clamp(cd.vx * .6, -12, 12) - cd.rot) * .15; cd.vx *= .8;
      let X, Y, S = sc, Z = 40;
      if (end && P) {
        let top = low ? -.24 * H : (wide ? P.a : P.m)[1] * H;                     // where the card's visible top edge goes
        if (wide && cd === listCd) top = listTop;
        if (wide && cd === draftCd) top = Math.max(menuLine, Math.min(top, listTop - 12 - h * sc));
        X = (wide ? P.a : P.m)[0] * W; Y = top; Z = !wide ? 150 : cd.back ? P.za : P.z;
      } else { X = lerp(.2, .325, cd.k) * W; Y = -h * sc / 2; S = sc * lerp(.8, 1.2, cd.k); }
      cd.tx = X + cd.dx; cd.ty = Y - h * (1 - sc) / 2 + cd.dy + bob; cd.sc = S; cd.zc = Z;
      cd.pf = 1600 / (1600 - Z);                                 // how much the perspective shrinks a drag at this depth
      cd.el.style.transform = `translate3d(${cd.tx}px, ${cd.ty}px, ${Z}px) rotate(${cd.rot}deg) scale(${S})`;
      cd.el.style.opacity = cd.k; cd.el.style.visibility = cd.k < .02 ? 'hidden' : '';
      cd.el.style.pointerEvents = want ? '' : 'none';
    });

    // swipe up / camera / side button: only while the phone floats at the top; scrolling takes over from there
    if (P0 > .16 && fin < .02) { manual = manualT = 0; padlock(false); }
    if (a > .02) { if (camOpen) camOpen = false; if (off) wake(); }
    if (!swipe) manual += (manualT - manual) * (1 - Math.exp(-dt / 120));
    camK += ((camOpen ? 1 : 0) - camK) * (1 - Math.exp(-dt / 110)); if (Math.abs(camK - (camOpen ? 1 : 0)) < .002) camK = camOpen ? 1 : 0;
    const u = manual < 0 ? manual : Math.max(unlock, manual);
    lock.style.transform = `translate(${(-camK * 100).toFixed(2)}%, ${(-u * 100).toFixed(2)}%)`;
    screen.classList.toggle('locked', u < .5 || camK > .5);
    phone.classList.toggle('cam-on', camK > 0);
    cam.style.visibility = camK > 0 ? 'visible' : 'hidden';
    priv.style.transform = `translateX(${(1 - pv) * 100}%)`;
    chatView.style.transform = `translateX(${-pv * 28}%)`;

    // only what is on the screen can be reached with the keyboard
    const open = u > .5 && camK < .5;
    if (!swipe) { setInert(lock, open || camK > .5); setInert(chatView, !open || pv > .5); setInert(phSheet, !sheetOpen); }
    setInert(cam, camK < .5); setInert(camPhotos, !camPhotos.classList.contains('on')); setInert(priv, pv < .5);
    pwr.tabIndex = rig.tabIndex = a < .04 ? 0 : -1;

    capsEl.style.opacity = clamp((P0 - .12) / .04) * (1 - clamp(fin * 3));
    capsEl.classList.toggle('live', P0 > .14 && !fin);
    const cx = Math.max(auto, lerp(auto, N, c)); lastCx = cx;
    clockFor(cx >= step('due') && !SCENARIO[step('due')].skip);
    const body = chat.body, topBefore = body.scrollTop, hBefore = body.scrollHeight - pad;
    setChat(cx);
    const hAfter = body.scrollHeight - pad;
    if (hAfter < hBefore) {                                    // scrolling back removed something: hold the height, then let it settle
      pad += hBefore - hAfter; spacer.style.height = pad + 'px'; body.scrollTop = topBefore;
    }
    pad *= Math.exp(-dt / 160); if (pad < .5) pad = 0;
    spacer.style.height = pad + 'px';
    let target = body.scrollHeight - body.clientHeight;
    const fs = focusStep >= 0 && t < focusUntil && steps[focusStep]; if (fs && !fs.empty) target = Math.min(target, Math.max(0, fs.msg.offsetTop - body.offsetTop - 60));
    if (sheetMan !== null && Math.abs(cx - sheetAt) > .8) sheetMan = null;
    sheetOpen = sheetMan !== null ? sheetMan : cx > 9.02 && cx < 10.02 && fin < .02;
    phSheet.classList.toggle('on', sheetOpen); phone.classList.toggle('keys', cx > 8.4);
    body.scrollTop += (target - body.scrollTop) * (1 - Math.exp(-dt / 80));
    lastTop = body.scrollTop;
    privRows.forEach((el, j) => { const o = clamp(rows * privRows.length * 1.15 - j); el.style.opacity = .15 + .85 * o; el.style.transform = o < 1 ? `translateY(${(1 - o) * 6}px)` : ''; });
    let ci = 0, from = 0, to = N;
    caps.forEach((cp, k) => { const fr = +cp.dataset.from / 2; if (fr <= N && cx >= fr && !(cp.dataset.due !== undefined && SCENARIO[step('due')].skip)) { ci = k; from = fr; } });
    to = ci + 1 < caps.length - 1 ? +caps[ci + 1].dataset.from / 2 : N;
    let fill = clamp((cx - from) / (to - from));
    if (pv > .5) { ci = caps.length - 1; fill = rows; }
    setCaption(ci, fill);
    raf = requestAnimationFrame(tick);
  }
  new IntersectionObserver(es => {
    // a quick jump away and back can report both at once: only the latest state counts
    const vis = es[es.length - 1].isIntersecting;
    cancelAnimationFrame(raf);
    running = vis;
    if (vis) { last = 0; raf = requestAnimationFrame(tick); }
  }).observe(scene);
})();
