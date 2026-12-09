/* =========================================================
   CRNE RUPE — glavna logika
   pomicanje → položaj kamere (logaritamski), instrumenti, staza,
   kartice, katalog, kviz, prozori, prijelaz horizonta
   ========================================================= */
(function () {
  'use strict';

  const D = window.DATA, C = D.C, V = window.BH ? window.BH.V : null;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const NF = {};
  const nf = (x, d = 0) => { const k = d; if (!NF[k]) NF[k] = new Intl.NumberFormat('hr-HR', { maximumFractionDigits: d, minimumFractionDigits: d }); return NF[k].format(x); };
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const sci = (x, d = 1) => { if (x === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(x))); const m = x / Math.pow(10, e); return nf(m, d) + '·10' + String(e).split('').map((c) => SUP[c]).join(''); };
  const sig = (x) => { if (x >= 1000) return nf(x); if (x >= 100) return nf(x, 0); if (x >= 10) return nf(x, 1); if (x >= 1) return nf(x, 2); return nf(x, 3); };
  const isMob = () => innerWidth <= 900;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- oblikovanje veličina ---------- */
  function fmtKm(m) {
    const km = m / 1000;
    if (km >= 1e12) return sci(km) + ' km';
    if (km >= 1e9) return nf(km / 1e9, 1) + ' mlrd. km';
    if (km >= 1e6) return nf(km / 1e6, km >= 1e8 ? 0 : 1) + ' mil. km';
    if (km >= 10) return nf(km) + ' km';
    if (km >= 1) return nf(km, 1) + ' km';
    return nf(m) + ' m';
  }
  function fmtDist(m) {
    const ly = m / C.LY;
    if (ly >= 10) return nf(ly) + ' sg';
    if (ly >= 0.1) return nf(ly, 2) + ' sg';
    const au = m / C.AU;
    if (au >= 10) return nf(au) + ' AJ';
    if (au >= 1) return nf(au, 1) + ' AJ';
    return fmtKm(m);
  }
  function fmtTime(s) {
    if (!isFinite(s)) return '∞';
    if (s <= 0) return '0 s';
    if (s < 0.01) return nf(s * 1000, s < 0.001 ? 2 : 1) + ' ms';
    if (s < 1) return nf(s, 2) + ' s';
    if (s < 60) return nf(s, 1) + ' s';
    if (s < 3600) return nf(s / 60, 1) + ' min';
    if (s < 86400) return nf(s / 3600, 1) + ' h';
    if (s < 3.156e7) return nf(s / 86400, 1) + ' dana';
    const y = s / 3.156e7;
    if (y < 1e6) return nf(y) + ' god.';
    return sci(y) + ' god.';
  }
  function fmtG(g) {
    if (!isFinite(g) || g > 1e20) return '∞';
    if (g < 0.01) return sci(g) + ' g';
    if (g < 100) return nf(g, 2) + ' g';
    if (g < 1e5) return nf(g) + ' g';
    return sci(g) + ' g';
  }

  /* ---------- stanje ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('crnerupe.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('crnerupe.' + k, JSON.stringify(v)); } catch (e) { /* */ } }
  };
  const found = new Set(store.get('found', []));
  const CAT = Object.fromEntries(D.CATALOG.map((c) => [c.id, c]));

  let bh = null, glOK = false;
  const cv = $('#gl');
  const AUDIO = window.AUDIO;

  /* ---------- učitavanje ---------- */
  const ldMsgs = ['Savijam prostor-vrijeme…', 'Palim akrecijski disk…', 'Računam putanje svjetlosti…', 'Brojim zvijezde Mliječne staze…'];
  let ldI = 0;
  const ldTimer = setInterval(() => { ldI = (ldI + 1) % ldMsgs.length; $('#ldText').textContent = ldMsgs[ldI]; }, 900);
  const ldBar = $('#ldBar');
  ldBar.style.width = '20%';

  /* =========================================================
     IZGRADNJA STRANICE
     ========================================================= */
  const journey = $('#journey');
  const blocks = [];
  let chNum = 0;

  function stationHTML(c) {
    const cold = c.view && !c.view.disk;
    return `<span class="st-ico${cold ? ' cold' : ''}"></span><span class="st-new">NOVO</span><span class="st-k">${c.type === 'srednja' ? 'Crna rupa srednje mase' : 'Crna rupa'} · ${c.dist}</span><span class="st-n">${c.name}</span><span class="st-m">${c.lead} ${c.massTxt.charAt(0).toUpperCase() + c.massTxt.slice(1)}.</span><span class="st-go">Otvori 3D →</span>`;
  }

  D.BLOCKS.forEach((b, i) => {
    if (b.t === 'hero') { blocks.push({ b, node: $('#hero'), hero: true }); return; }
    const node = el('section', 'blk ' + b.t);
    node.dataset.i = i;
    let gap = 70;
    if (b.t === 'ch') {
      chNum++;
      gap = b.ch === 'zemlja' ? 55 : 80;
      const p = el('div', 'panel');
      p.innerHTML = `<p class="kicker">${b.kicker}</p><h2>${b.title}</h2>` + b.body.map((t) => `<p>${t}</p>`).join('');
      if (b.unlock) {
        node.classList.add('unl');
        const u = el('div', 'unlocks');
        b.unlock.forEach((id) => { const m = el('button', 'mini-st', `<i></i>${CAT[id].name}`); m.onclick = () => openCard(id); u.appendChild(m); });
        p.appendChild(u);
      }
      if (b.widget) { const w = el('div', 'wg'); w.dataset.w = b.widget; p.appendChild(w); }
      node.appendChild(p);
    } else if (b.t === 'st') {
      gap = 55;
      const c = CAT[b.id];
      const s = el('button', 'station', stationHTML(c));
      s.setAttribute('aria-label', 'Otvori kartu: ' + c.name);
      s.onclick = () => openCard(b.id);
      node.appendChild(s);
    } else if (b.t === 'ms') {
      gap = b.horizon ? 120 : b.singularity ? 110 : 85;
      if (b.horizon) node.classList.add('horizon');
      const big = el('div', 'ms-big', `<p class="kicker">${b.kicker}</p><h2>${b.big}</h2>`);
      node.appendChild(big);
      const p = el('div', 'panel');
      p.innerHTML = b.body.map((t) => `<p>${t}</p>`).join('');
      if (b.widget) { const w = el('div', 'wg'); w.dataset.w = b.widget; p.appendChild(w); }
      node.appendChild(p);
    } else if (b.t === 'end') {
      gap = 60;
      node.appendChild(buildEnd());
    }
    node.style.marginTop = gap + 'vh';
    journey.appendChild(node);
    blocks.push({ b, node });
  });
  // prostor nakon zadnjeg bloka
  journey.appendChild(el('div', 'tail')).style.height = '10vh';

  function buildEnd() {
    const w = el('div', 'end-in');
    w.innerHTML = `
      <p class="kicker">Kraj putovanja</p>
      <h2>Kraj? <em>Ili početak.</em></h2>
      <p>Prešao si 27.000 svjetlosnih godina, prošao pokraj crnih rupa naše galaksije i pao kroz horizont Strijelca A*. Ono što se događa u singularnosti jedno je od najvećih neodgovorenih pitanja fizike.</p>
      <div class="end-stats">
        <div><b>27.000 sg</b><span>preleteno</span></div>
        <div><b id="endFound">0 / 13</b><span>otkrivenih crnih rupa</span></div>
        <div><b>≈ 28 s</b><span>od horizonta do kraja</span></div>
      </div>
      <div class="open-q">
        <div><h3>Kamo nestaje informacija?</h3><p>Ako crna rupa ispari Hawkingovim zračenjem, što je s podacima o svemu što je progutala? Taj „informacijski paradoks” fizičari rješavaju već 50 godina.</p></div>
        <div><h3>Što je u središtu?</h3><p>Opća relativnost predviđa beskonačnu gustoću. Većina fizičara misli da to znači samo da teorija ondje prestaje vrijediti — i da treba kvantna gravitacija.</p></div>
        <div><h3>Crvotočine i bijele rupe?</h3><p>Jednadžbe ih dopuštaju, ali nikad nisu opažene. Zasad su ideje za znanstvenu fantastiku — i za buduće fizičare. Možda baš za tebe.</p></div>
      </div>
      <div class="end-btns">
        <button class="btn primary" data-act="quiz"><span>Provjeri znanje</span></button>
        <button class="btn ghost" data-act="cat">Katalog crnih rupa</button>
        <button class="btn ghost" data-act="top">Ponovi putovanje ↑</button>
      </div>
      <div class="series"><h3>Serija putovanja</h3><div class="series-grid">${D.SERIES.map((s) => s.here ? `<div class="here"><i>${s.emoji}</i><span>${s.name}<small>ovdje si</small></span></div>` : s.url ? `<a href="${s.url}" target="_blank" rel="noopener"><i>${s.emoji}</i><span>${s.name}<small>istraži</small></span></a>` : `<div class="soon"><i>${s.emoji}</i><span>${s.name}<small>uskoro</small></span></div>`).join('')}</div></div>
      <p class="credits">Sve slike na ovoj stranici računaju se uživo u tvom pregledniku: za svaki piksel prati se put zrake svjetlosti kroz zakrivljeni prostor-vrijeme nerotirajuće (Schwarzschildove) crne rupe. Sve ilustracije i zvukovi nastaju u kodu — bez tuđih slika, snimki i modela. Pisma Fraunces, Manrope i JetBrains Mono (SIL Open Font License). Nema kolačića, oglasa ni praćenja.</p>`;
    w.addEventListener('click', (e) => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.dataset.act === 'quiz') openQuiz();
      if (a.dataset.act === 'cat') openCatalog();
      if (a.dataset.act === 'top') { scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    return w;
  }

  /* ---------- staza ---------- */
  const trList = $('#trList');
  const trBtns = D.CHAPTERS.map((c) => {
    const li = el('li');
    const b = el('button', '', `<i></i><span>${c.name}</span>`);
    b.onclick = () => { const k = blocks.find((x) => x.b.ch === c.id); if (k) scrollTo({ top: k.anchor, behavior: 'smooth' }); AUDIO && AUDIO.sfx('tick'); };
    li.appendChild(b); trList.appendChild(li);
    return { c, b };
  });

  /* =========================================================
     KLJUČNE TOČKE KAMERE
     ========================================================= */
  // s = log10(r) za r ≥ 1; s = r − 1 unutar horizonta
  const toS = (r) => r >= 1 ? Math.log10(r) : r - 1;
  const fromS = (s) => s >= 0 ? Math.pow(10, s) : s + 1;
  let keys = [], vh = innerHeight, docH = 1;
  function rOf(b) {
    if (b.r != null) return b.r;
    if (b.d != null) return Math.max((C.D_GC - b.d) * C.LY / C.RS, 1e4);
    return null;
  }
  // položaj u dokumentu bez CSS transformacija (otkrivanje blokova ih pomiče)
  function docTop(n) { let y = 0; while (n) { y += n.offsetTop; n = n.offsetParent; } return y; }
  function layout() {
    vh = innerHeight;
    keys = [];
    blocks.forEach((k) => {
      const n = k.node;
      const top = k.hero ? 0 : docTop(n);
      k.anchor = k.hero ? 0 : Math.max(0, top + n.offsetHeight * 0.5 - vh * 0.5);
      if (k.b.t === 'ms') k.anchor = Math.max(0, top - vh * 0.38);
      if (k.b.t === 'end') k.anchor = Math.max(0, top - vh * 0.2);
      const r = rOf(k.b);
      if (r != null) keys.push({ y: k.anchor, s: toS(r), k });
    });
    keys.sort((a, b) => a.y - b.y);
    docH = Math.max(1, document.documentElement.scrollHeight - vh);
    const sing = blocks.find((k) => k.b.singularity), end = blocks.find((k) => k.b.t === 'end');
    singY = sing ? sing.anchor : docH; endY = end ? end.anchor : docH;
  }
  let singY = 0, endY = 0;
  function targetS(y) {
    if (!keys.length) return 1.4;
    if (y <= keys[0].y) return keys[0].s;
    for (let i = 1; i < keys.length; i++) {
      if (y <= keys[i].y) {
        const a = keys[i - 1], b = keys[i];
        const t = (y - a.y) / Math.max(1, b.y - a.y);
        // uvod → Zemlja: brzi odlazak (potencije broja deset)
        const tt = a.k.hero ? 1 - Math.pow(1 - t, 2.2) : t;
        return lerp(a.s, b.s, tt);
      }
    }
    return keys[keys.length - 1].s;
  }

  /* =========================================================
     3D
     ========================================================= */
  const e0 = V ? V.sph(0, 9 * Math.PI / 180) : [0, 0.156, -0.988];
  let drag = { az: 0, el: 0, vaz: 0, vel: 0, on: false, x: 0, y: 0 };
  let sStars = null;

  function initGL() {
    try {
      bh = new window.BH(cv, { particles: true, maxSteps: isMob() ? 200 : 320, sky: isMob() ? 384 : 512, scale: isMob() ? 0.5 : 0.7, dprCap: isMob() ? 1.5 : 1.75 });
      const galC = V.mul(e0, -1);
      let galN = V.norm(V.cross(V.cross(galC, [0, 1, 0]), galC));
      galN = V.norm(V.rot(galN, galC, 0.42));
      bh.setGalaxy(galC, galN);
      initSStars();
      glOK = true;
    } catch (e) {
      console.warn('WebGL2 nije dostupan:', e);
      document.body.classList.add('no-gl');
      glOK = false;
    }
  }

  /* ---------- S-zvijezde (približni orbitalni elementi, Gillessen i sur.) ---------- */
  function initSStars() {
    const AU = C.AU / C.RS; // Rs po AJ
    const els = [
      ['S2', 1039, 0.8847, 134.2, 228.2, 66.3, 16.05, 2018.38],
      ['S1', 4930, 0.556, 119.1, 342.0, 122.3, 166, 2001.8],
      ['S8', 3350, 0.80, 74.4, 315.4, 346.7, 92.9, 1983.6],
      ['S12', 2480, 0.888, 33.6, 230.1, 317.9, 58.9, 1995.6],
      ['S13', 2190, 0.425, 24.7, 74.5, 245.2, 49.0, 2004.9],
      ['S14', 2120, 0.976, 100.6, 226.4, 334.6, 55.3, 2000.1],
      ['S38', 1175, 0.818, 171.1, 101.1, 17.9, 19.2, 2003.2],
      ['S55', 860, 0.721, 150.1, 325.5, 331.5, 12.8, 2009.3],
      ['S29', 3290, 0.969, 144.7, 7.0, 205.8, 90, 2021.4],
      ['S4714', 845, 0.985, 127.7, 129.3, 357.2, 12.0, 2017.3]
    ].map(([n, a, e, i, O, w, P, tp]) => ({ n, a: a * AU, e, i: i * Math.PI / 180, O: O * Math.PI / 180, w: w * Math.PI / 180, P, tp }));
    const pos = (o, nu) => {
      const r = o.a * (1 - o.e * o.e) / (1 + o.e * Math.cos(nu));
      const u = o.w + nu, cO = Math.cos(o.O), sO = Math.sin(o.O), ci = Math.cos(o.i), si = Math.sin(o.i);
      const x = r * (cO * Math.cos(u) - sO * Math.sin(u) * ci);
      const y = r * (sO * Math.cos(u) + cO * Math.sin(u) * ci);
      const z = r * (Math.sin(u) * si);
      return [x, z, y];
    };
    const segs = 180, data = [];
    els.forEach((o, k) => {
      const col = o.n === 'S2' ? [1.0, 0.72, 0.4] : [0.45, 0.6, 1.0];
      const br = o.n === 'S2' ? 0.55 : 0.22;
      let prev = pos(o, 0);
      for (let j = 1; j <= segs; j++) {
        const p = pos(o, j / segs * Math.PI * 2);
        data.push(prev[0], prev[1], prev[2], br, col[0], col[1], col[2], 1, p[0], p[1], p[2], br, col[0], col[1], col[2], 1);
        prev = p;
      }
    });
    bh.setOrbits(new Float32Array(data));
    sStars = { els, pos };
  }
  function sStarPositions(year) {
    return sStars.els.map((o) => {
      const M = 2 * Math.PI * (((year - o.tp) / o.P) % 1);
      let E = M;
      for (let k = 0; k < 12; k++) E = E - (E - o.e * Math.sin(E) - M) / (1 - o.e * Math.cos(E));
      const nu = 2 * Math.atan2(Math.sqrt(1 + o.e) * Math.sin(E / 2), Math.sqrt(1 - o.e) * Math.cos(E / 2));
      return { n: o.n, p: sStars.pos(o, nu) };
    });
  }

  /* ---------- oznake ---------- */
  const lblLayer = $('#labels');
  const lblTgt = el('div', 'lbl tgt', 'Strijelac A*');
  const lblS2 = el('div', 'lbl', 'S2');
  lblLayer.append(lblTgt, lblS2);
  const setLbl = (n, p, a) => { if (!p || a < 0.02) { n.style.opacity = 0; return; } n.style.opacity = a; n.style.transform = `translate(${p.x}px, ${p.y}px) ${n === lblTgt ? 'translate(-50%, -50%)' : 'translate(10px, -50%)'}`; };

  /* ---------- povlačenje pogleda ---------- */
  function bindDrag() {
    let last = 0;
    cv.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return; // na dodir: stranica se pomiče, pogled okreće dvoprstno nije potreban
      drag.on = true; drag.x = e.clientX; drag.y = e.clientY; cv.classList.add('drag'); cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drag.on) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      drag.vaz = -dx * 0.005; drag.vel = dy * 0.004;
      drag.az += drag.vaz; drag.el = clamp(drag.el + drag.vel, -1.2, 1.2);
    });
    const up = () => { drag.on = false; cv.classList.remove('drag'); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('dblclick', () => { drag.vaz = 0; drag.vel = 0; resetDrag = true; });
    // dodir: horizontalno povlačenje okreće pogled
    let tx = 0, ty = 0, tOn = false;
    cv.addEventListener('touchstart', (e) => { if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; tOn = true; } }, { passive: true });
    cv.addEventListener('touchmove', (e) => {
      if (!tOn || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - tx, dy = e.touches[0].clientY - ty;
      if (Math.abs(dx) > Math.abs(dy) * 1.4) { drag.az -= dx * 0.006; drag.vaz = -dx * 0.006; }
      tx = e.touches[0].clientX; ty = e.touches[0].clientY;
    }, { passive: true });
    cv.addEventListener('touchend', () => { tOn = false; }, { passive: true });
    void last;
  }
  let resetDrag = false;

  /* =========================================================
     PETLJA
     ========================================================= */
  let curS = 1.4, lastT = performance.now(), speedS = 0, prevS = 1.4, crossed = false, singDone = false;
  let introT = 0, started = false, frame = 0;
  const gov = { acc: 0, n: 0, good: 0 };
  let paused = false;

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - lastT) / 1000);
    lastT = now;
    if (document.hidden) return;
    frame++;
    const y = scrollY;
    const tS = targetS(y);
    // glatko praćenje (log-prostor)
    const k = 1 - Math.exp(-dt * (Math.abs(tS - curS) > 2 ? 3.2 : 5.5));
    curS += (tS - curS) * k;
    speedS = lerp(speedS, Math.abs(curS - prevS) / Math.max(dt, 1e-3), 0.15);
    prevS = curS;
    const r = fromS(curS);
    introT = Math.min(1, introT + dt / 4.5);

    updateCamera(now, dt, r, y);
    updateHUD(r, y);
    if (frame % 4 === 0) updateTrack(y);
    if (AUDIO) AUDIO.update({ r, s: curS, speed: speedS, post: sstep(singY + vh * 0.15, endY, y) });

    // horizont
    if (r < 1 && !crossed && started) { crossed = true; horizonFX(); }
    if (r > 1.05 && crossed) crossed = false;
    if (r < 0.007 && !singDone) { singDone = true; singularityFX(); }
    if (y < singY - vh * 0.6) singDone = false;

    if (glOK && !paused) {
      bh.draw(now);
      governor(dt);
    }
  }

  const lockQ = +new URLSearchParams(location.search).get('q') || 0;   // ?q=0.9 zaključa kvalitetu (za snimke)
  function governor(dt) {
    if (!bh) return;
    if (lockQ) { if (Math.abs(bh.scale - lockQ) > 0.01) bh.setScale(lockQ); return; }
    gov.acc += dt; gov.n++;
    if (gov.n < 40) return;
    const avg = gov.acc / gov.n;
    gov.acc = 0; gov.n = 0;
    if (avg > 0.15) return; // pozadinska kartica / zastoj — ne mjeri
    if (avg > 0.026) { bh.setScale(bh.scale * 0.85); gov.good = 0; }
    else if (avg < 0.0175) { gov.good++; if (gov.good > 3) { bh.setScale(Math.min(bh.scale * 1.08, isMob() ? 0.7 : 0.95)); gov.good = 0; } }
    else gov.good = 0;
    if (bh.scale < 0.42 && bh.steps > 200) bh.steps = 180;
  }

  function updateCamera(now, dt, r, y) {
    if (!glOK) return;
    const s = bh.s, t = now / 1000;
    const heroK = 1 - sstep(0, vh * 0.55, y);
    const mob = isMob();

    // povlačenje: inercija i povratak
    if (!drag.on) {
      drag.az += drag.vaz; drag.el = clamp(drag.el + drag.vel, -1.2, 1.2);
      drag.vaz *= 0.92; drag.vel *= 0.92;
      if (resetDrag) { drag.az *= 0.9; drag.el *= 0.9; if (Math.abs(drag.az) + Math.abs(drag.el) < 0.002) { drag.az = drag.el = 0; resetDrag = false; } }
    }

    const inside = r < 1;
    const sDive = clamp(Math.log10(Math.max(r, 1)), 0, 3);
    // smjer kamere
    let az = 0.42 * (1 - sDive / 3) * sstep(3.3, 2.6, curS);
    let elv = (lerp(5.2, 9, sstep(0.2, 1.7, curS))) * Math.PI / 180;
    // uvod: polagano kruženje + ulet
    const heroAz = t * 0.035 - 0.5;
    az = lerp(az, heroAz, heroK);
    elv = lerp(elv, 7.5 * Math.PI / 180, heroK);
    // epilog nakon singularnosti
    const endK = sstep(singY + vh * 0.15, endY, y);
    let rc = Math.max(r, 1.004);
    if (heroK > 0.001 && !started) rc = lerp(rc, rc * (1 + 2.4 * Math.pow(1 - introT, 3)), heroK);
    if (endK > 0.01) { rc = lerp(rc, 34, Math.min(1, endK * 4)); az = t * 0.03 + 1.2; elv = 12 * Math.PI / 180; }

    // EHT: gledamo disk više odozgo (prsten kao na snimkama)
    elv = lerp(elv, 38 * Math.PI / 180, s.ehtZoom || 0);
    az += drag.az; elv = clamp(elv + drag.el, -1.35, 1.35);
    const dir = V.sph(az, elv);
    const pos = V.mul(dir, rc);
    // pogled: prema crnoj rupi, blizu horizonta malo prema gore
    const f0 = V.mul(dir, -1);
    let R = V.norm(V.cross(f0, [0, 1, 0]));
    // unutra: pogled se okreće u stranu, prema prstenu neba koji se stišće
    const tilt = (endK > 0.01 ? 0 : sstep(5, 1.2, r) * 0.32 + (inside ? 0.1 + 1.05 * sstep(0.75, 0.08, r) : 0)) * (1 - heroK);
    const f = V.rot(f0, R, tilt);
    bh.lookAt(pos, V.add(pos, f), [0, 1, 0]);

    // vidno polje
    let fov = lerp(0.6, 1.0, sstep(1.7, 0.02, curS));
    if (inside) fov = 1.05;
    if (mob && innerHeight > innerWidth) fov *= 1.12;
    fov = lerp(fov, 0.6, heroK);
    if (endK > 0.01) fov = 0.62;
    s.fovY = Math.atan(Math.tan(fov));
    // „oči EHT-a”: teleskopski zum na sjenu
    const ez = s.ehtZoom || 0;
    if (ez > 0.001) s.fovY = Math.exp(lerp(Math.log(s.fovY), Math.log(Math.atan(24 / Math.max(r, 25))), ez));
    // na 1,3 mm valne duljine sjaji uglavnom plin blizu horizonta
    s.diskOut = lerp(14, 7, ez);
    // pomak središta (lijevo tekst na računalu, dolje na mobitelu)
    const sx = mob ? 0 : 0.36, sy = mob ? 0.2 : 0;
    s.shift = [lerp(sx, 0, heroK), lerp(sy, mob ? 0.05 : 0, heroK)];
    if (endK > 0.01) s.shift = [0, mob ? 0.25 : 0.1];

    // relativistički pad
    const dive = sstep(3.4, 3.0, curS) * (1 - heroK) * (1 - Math.min(1, endK * 4));
    s.beta = inside ? 0.998 * dive : Math.sqrt(1 / rc) * dive;
    // unutrašnjost: nebo se stišće u prsten
    const band = inside ? Math.pow(sstep(1, 0.0, r), 0.75) : 0;
    s.band = band * (1 - Math.min(1, endK * 4));
    s.stretch = inside ? sstep(0.07, 0.0, r) * 0.55 * (1 - endK) : 0;
    // bijeli bljesak tik pred r = 0, a onda — ništa (crno)
    s.white = (inside ? sstep(0.016, 0.006, r) * sstep(0.0, 0.004, r) : 0) * Math.pow(1 - endK, 3);
    const voidK = inside ? sstep(0.0045, 0.0, r) : 0;
    s.fade = lerp(1 - voidK, 0.42, endK);
    s.sat = lerp(1, 0.8, endK);
    // galaktičko okruženje
    s.gc = sstep(8.87, 6.35, curS);
    s.skyK = 1;
    s.starK = 1;
    s.disk = lerp(1, 1, 0) * (curS < 4 ? 1 : 1);
    s.expo = lerp(0.95, 1.15, sstep(3, 6, curS)) * lerp(1, 0.92, sstep(1.5, 0.2, curS));
    s.ca = 0.25 + 1.6 * sstep(3, 1.0, r) + (inside ? 1.5 * band : 0);
    s.vig = 0.55 + 0.4 * sstep(2, 0.5, r);
    s.bloomK = 0.06 + 0.03 * sstep(2, 1, r);
    s.flash = Math.max(0, (s.flash || 0) - dt * 1.6);

    // let kroz galaksiju: zvijezde u prolazu
    const galK = sstep(5.3, 6.3, curS) * (1 - heroK * 0.7);
    const sp = clamp(speedS * 0.9, 0, 3);
    s.warp.travel += dt * (0.8 + sp * 26);
    s.warp.streak = 0.15 + sp * 6;
    s.warp.a = galK * (0.35 + Math.min(1, sp * 0.8));

    // leća u prolazu (stanice)
    s.fly = [0, 0, 1, 0];
    s.sprites = [];
    const tanY = Math.tan(s.fovY), tanX = tanY * (innerWidth / innerHeight);
    const nearSt = blocks.find((k) => k.b.t === 'st' && Math.abs(y - k.anchor) < vh * 0.85);
    if (nearSt && curS > 5) {
      const p = clamp((y - nearSt.anchor) / (vh * 0.85), -1, 1);
      const q = (p + 1) / 2;
      const qq = Math.pow(q, 1.5);
      // izranja ispred nas i prolazi lijevo pokraj kamere (lijeva strana je slobodna od kartice)
      const nx = lerp(0.04, mob ? -1.1 : -1.3, qq), ny = lerp(0.04, mob ? 0.35 : -0.1, qq);
      const d = V.norm(V.add(V.add(s.F, V.mul(s.R, nx * tanX)), V.mul(s.U, ny * tanY)));
      const tE = lerp(0.004, mob ? 0.14 : 0.18, qq);
      s.fly = [d[0], d[1], d[2], tE];
      const v = CAT[nearSt.b.id].view || {};
      const fade = sstep(1, 0.75, Math.abs(p));
      if (v.comp) {
        const dd = V.norm(V.add(d, V.mul(s.R, tE * 2.2)));
        const ct = v.compT || 5000;
        const col = ct > 15000 ? [0.6, 0.75, 1.4] : ct > 5500 ? [1.2, 1.1, 0.95] : [1.3, 0.8, 0.45];
        s.sprites.push({ p: dd, dir: true, a: fade, c: col, size: 7 + 22 * qq });
      }
      if (v.disk) s.sprites.push({ p: d, dir: true, a: fade * 0.9, c: [1.4, 0.9, 0.5], size: 5 + 20 * qq });
    }

    // S-zvijezde
    const oA = sstep(5.7, 5.0, curS) * sstep(2.6, 3.2, curS) * (1 - heroK);
    s.orbitA = oA * 0.9;
    let s2p = null;
    if (oA > 0.01 && sStars) {
      const yr = 2018.3 + t * 0.55;
      sStarPositions(yr).forEach((o) => {
        const col = o.n === 'S2' ? [1.6, 1.2, 0.8] : [0.9, 1.0, 1.4];
        s.sprites.push({ p: o.p, a: oA, c: col, size: o.n === 'S2' ? 9 : 6 });
        if (o.n === 'S2') s2p = o.p;
      });
    }
    // oznake
    if (s2p) setLbl(lblS2, bh.project(s2p), oA); else setLbl(lblS2, null, 0);
    const tgtA = sstep(3.6, 4.6, curS) * (1 - heroK) * (1 - endK);
    setLbl(lblTgt, tgtA > 0.02 ? bh.project([0, 0, 0]) : null, tgtA * 0.9);
  }

  /* ---------- instrumenti ---------- */
  const H = {
    mode: $('#hudMode'), k1: $('#hudK1'), v1: $('#hudV1'), s1: $('#hudS1'),
    k2: $('#hudK2'), v2: $('#hudV2'), k3: $('#hudK3'), v3: $('#hudV3'),
    k4: $('#hudK4'), v4: $('#hudV4'), k5: $('#hudK5'), v5: $('#hudV5'), bar: $('#hudBar'), box: $('#hud')
  };
  const setT = (n, t) => { if (n._t !== t) { n._t = t; n.textContent = t; } };
  let hudMode = '';
  function updateHUD(r, y) {
    if (frame % 3 !== 0) return;
    const rm = r * C.RS;
    const endK = y > singY + vh * 0.2;
    let mode = r > 2.5e4 ? 'gal' : r >= 1 ? 'dive' : 'in';
    if (endK) mode = 'end';
    if (mode !== hudMode) {
      hudMode = mode;
      H.box.classList.toggle('warn', false); H.box.classList.toggle('crit', false);
      if (mode === 'gal') { setT(H.mode, 'Let kroz galaksiju'); setT(H.k1, 'Do Strijelca A*'); setT(H.k2, 'Od Zemlje'); setT(H.k3, 'Svjetlost putuje'); setT(H.k4, 'Brzina leta'); setT(H.k5, 'Smjer'); }
      if (mode === 'dive') { setT(H.mode, 'Slobodan pad'); setT(H.k1, 'Do središta'); setT(H.k2, 'Brzina pada'); setT(H.k3, '1 s tvog sata'); setT(H.k4, 'Plimna sila'); setT(H.k5, 'Do singularnosti'); }
      if (mode === 'in') { setT(H.mode, 'Unutar horizonta'); setT(H.k1, 'Do singularnosti'); setT(H.k2, 'Smjer'); setT(H.k3, 'Sat na Zemlji'); setT(H.k4, 'Plimna sila'); setT(H.k5, 'Svjetlost van'); }
      if (mode === 'end') { setT(H.mode, 'Kraj putovanja'); setT(H.k1, 'Prijeđeno'); setT(H.k2, 'Otkriveno'); setT(H.k3, 'Tvoje vrijeme'); setT(H.k4, 'Plimna sila'); setT(H.k5, 'Sljedeće'); }
    }
    const L = 1.8; // visina tijela u m
    const tidal = (C.c * C.c * L) / (C.RS * C.RS * r * r * r) / 9.81;
    const tau = (2 / 3) * (C.RS / C.c) * Math.pow(Math.max(r, 0), 1.5);
    if (mode === 'gal') {
      const ly = rm / C.LY;
      setT(H.v1, fmtDist(rm));
      setT(H.s1, sci(r, 1) + ' Rₛ');
      setT(H.v2, nf(Math.max(0, C.D_GC - ly)) + ' sg');
      setT(H.v3, fmtTime(rm / C.c));
      const lyps = speedS * Math.LN10 * ly; // sg u sekundi
      const xc = lyps * 3.156e7;
      setT(H.v4, xc > 1 && speedS > 3e-4 ? sci(xc, 1) + ' × c' : 'stojimo');
      setT(H.v5, 'Strijelac ✦');
    } else if (mode === 'dive') {
      const beta = Math.sqrt(1 / r);
      setT(H.v1, fmtKm(rm));
      setT(H.s1, sig(r) + ' Rₛ' + (r < 1.5 ? ' · fotonska sfera' : r < 3.05 ? ' · ISCO' : ''));
      setT(H.v2, nf(beta, beta < 0.1 ? 3 : 2) + ' c · ' + nf(beta * C.c / 1000) + ' km/s');
      const dil = 1 / (1 - 1 / r);
      setT(H.v3, '= ' + (dil < 100 ? nf(dil, dil < 2 ? 3 : 1) : sci(dil, 1)) + ' s na Zemlji');
      setT(H.v4, fmtG(tidal));
      setT(H.v5, fmtTime(tau));
      H.box.classList.toggle('warn', r < 3 && r >= 1.15);
      H.box.classList.toggle('crit', r < 1.15);
    } else if (mode === 'in') {
      setT(H.v1, fmtTime(tau));
      setT(H.s1, 'r = ' + fmtKm(rm));
      setT(H.v2, '↓ samo prema unutra');
      setT(H.v3, '∞');
      setT(H.v4, fmtG(tidal));
      setT(H.v5, 'nemoguće');
      H.box.classList.toggle('crit', true);
    } else {
      setT(H.v1, '27.000 sg');
      setT(H.s1, 'i jedan horizont');
      setT(H.v2, found.size + ' / ' + D.CATALOG.length);
      setT(H.v3, '≈ 28 s + let');
      setT(H.v4, '—');
      setT(H.v5, 'kviz ✦');
      H.box.classList.remove('crit', 'warn');
    }
    const prog = clamp(y / docH, 0, 1);
    H.bar.style.width = (prog * 100).toFixed(1) + '%';
    $('#mprog i').style.width = (prog * 100).toFixed(1) + '%';
  }

  function updateTrack(y) {
    const mid = y + vh * 0.5;
    let on = -1;
    trBtns.forEach((t, i) => { const k = blocks.find((x) => x.b.ch === t.c.id); if (k && k.anchor <= mid) on = i; });
    trBtns.forEach((t, i) => { t.b.classList.toggle('on', i === on); t.b.classList.toggle('past', i < on); });
    const fill = clamp(y / docH, 0, 1);
    $('#trFill').style.height = (fill * 100).toFixed(1) + '%';
    document.body.classList.toggle('travel', y > vh * 0.45);
    document.body.classList.toggle('atend', y > endY + vh * 0.45);
  }

  /* ---------- efekti ---------- */
  function shout(t) {
    const s = $('#shout');
    s.querySelector('span').innerHTML = t;
    s.classList.remove('go'); void s.offsetWidth; s.classList.add('go');
  }
  function flash() { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  function shake() { if (reduce) return; document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); setTimeout(() => document.body.classList.remove('shake'), 800); }
  function horizonFX() {
    flash(); shake();
    shout('Točka<br>bez povratka');
    if (bh) bh.s.flash = 1.2;
    AUDIO && AUDIO.sfx('horizon');
  }
  function singularityFX() {
    AUDIO && AUDIO.sfx('singularity');
    if (bh) bh.s.flash = 2;
  }

  /* ---------- obavijesti ---------- */
  function toast(html, onClick) {
    const t = el('div', 'toast', `<i></i><div>${html}</div>`);
    if (onClick) t.onclick = () => { onClick(); kill(); };
    $('#toasts').appendChild(t);
    const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 500); };
    setTimeout(kill, 4800);
  }

  /* ---------- otkrića ---------- */
  function discover(id, quiet) {
    if (found.has(id)) return;
    found.add(id);
    store.set('found', [...found]);
    updateCount();
    if (!quiet) {
      const c = CAT[id];
      toast(`<b>Otkriveno: ${c.name}</b>${found.size} / ${D.CATALOG.length} u katalogu`, () => openCard(id));
      AUDIO && AUDIO.sfx('discover');
      const b = $('#tbCat'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
      const st = blocks.find((k) => k.b.id === id);
      if (st) st.node.querySelector('.station')?.classList.add('new');
    }
  }
  function updateCount() {
    setT($('#catCount'), found.size + '/' + D.CATALOG.length);
    const ef = $('#endFound'); if (ef) ef.textContent = found.size + ' / ' + D.CATALOG.length;
  }

  /* ---------- vidljivost blokova ---------- */
  const widgetsLive = new Map();
  const io = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      const n = e.target;
      if (e.isIntersecting) {
        n.classList.add('in');
        const b = D.BLOCKS[+n.dataset.i];
        if (b && b.t === 'st' && e.intersectionRatio > 0.3) discover(b.id);
        if (b && b.unlock && e.intersectionRatio > 0.3) b.unlock.forEach((id) => discover(id));
      }
    });
  }, { threshold: [0, 0.3, 0.6] });
  const wio = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      const w = widgetsLive.get(e.target);
      if (!w) return;
      if (e.isIntersecting) w.start && w.start(); else w.stop && w.stop();
    });
  }, { rootMargin: '120px 0px' });

  function mountWidgets() {
    $$('.wg').forEach((n) => {
      const f = window.WIDGETS && window.WIDGETS[n.dataset.w];
      if (!f) return;
      try {
        const w = f(n, { audio: AUDIO, bh: () => bh, nf, sci, fmtTime, toast });
        widgetsLive.set(n, w || {});
        wio.observe(n);
      } catch (err) { console.warn('widget', n.dataset.w, err); }
    });
  }

  /* =========================================================
     KARTICA (3D prikaz crne rupe)
     ========================================================= */
  let cardBH = null, cardItem = null, cardRAF = 0, cardDrag = { on: false, x: 0, y: 0, az: 0, el: 0, v: 0 };
  function applyView(r, v, t) {
    const s = r.s;
    s.disk = v.disk || 0;
    s.diskT = v.diskT || 5200;
    s.diskIn = v.disk ? (v.in || 3) : 0;
    s.diskOut = v.disk ? (v.out || 12) : 0;
    s.jet = v.jet || 0;
    s.comp = v.comp ? v.comp.slice() : [0, 0, 0, 0];
    s.compT = v.compT || 5800;
    s.gc = v.gcSky ? 0.85 : 0.1;
    s.beta = 0; s.band = 0; s.stretch = 0; s.white = 0; s.fade = 1; s.shift = [0, 0];
    s.fovY = 0.5; s.expo = 1.0; s.bloomK = 0.07; s.ca = 0.15; s.vig = 0.5;
    void t;
  }
  function cardCam(r, v, az, elOff, dist) {
    const elv = clamp((v.el || 12) * Math.PI / 180 + elOff, -1.3, 1.3);
    const d = V.sph(az, elv);
    const R = dist || (v.comp ? 46 : v.jet > 1.5 ? 40 : 30);
    r.lookAt(V.mul(d, R), v.comp ? V.mul(v.comp, 0.28) : [0, 0, 0], [0, 1, 0]);
  }
  function openCard(id) {
    const c = CAT[id];
    if (!c) return;
    discover(id, false);
    cardItem = c;
    const typeName = { zvjezdana: 'Zvjezdana crna rupa', srednja: 'Crna rupa srednje mase', supermasivna: 'Supermasivna crna rupa', spajanje: 'Spajanje crnih rupa' }[c.type];
    const chip = $('#cdType'); chip.textContent = typeName; chip.className = 'chip ' + c.type;
    $('#cdName').textContent = c.name;
    $('#cdLead').textContent = c.lead;
    const rs = 2 * C.G * c.mass * C.MSUN / (C.c * C.c);
    const facts = [['Masa', c.massTxt], ['Udaljenost', c.dist], ['Zviježđe', c.where], ['Otkrivena', c.found], ['Promjer horizonta', fmtKm(2 * rs)], ['Od horizonta do središta', fmtTime((2 / 3) * rs / C.c)]];
    $('#cdFacts').innerHTML = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('#cdText').textContent = c.text;
    $('#cdFact').textContent = c.fact;
    showOv('cardOv');
    AUDIO && AUDIO.sfx('open');
    paused = true;
    const cvs = $('#cdGl');
    if (glOK && !cardBH) {
      try { cardBH = new window.BH(cvs, { particles: false, maxSteps: 260, sky: 256, scale: isMob() ? 0.6 : 0.75, dprCap: 1.5 }); }
      catch (e) { cardBH = null; }
    }
    if (cardBH) {
      cardDrag.az = 0.4; cardDrag.el = 0;
      applyView(cardBH, c.view || {});
      cancelAnimationFrame(cardRAF);
      const tick = (now) => {
        cardRAF = requestAnimationFrame(tick);
        if (!cardDrag.on) { cardDrag.az += 0.0025 + cardDrag.v; cardDrag.v *= 0.94; }
        cardBH.resize();
        cardCam(cardBH, c.view || {}, cardDrag.az, cardDrag.el);
        cardBH.draw(now);
      };
      cardRAF = requestAnimationFrame(tick);
    }
  }
  function bindCard() {
    const cvs = $('#cdGl');
    cvs.addEventListener('pointerdown', (e) => { cardDrag.on = true; cardDrag.x = e.clientX; cardDrag.y = e.clientY; cvs.setPointerCapture(e.pointerId); });
    cvs.addEventListener('pointermove', (e) => {
      if (!cardDrag.on) return;
      const dx = e.clientX - cardDrag.x, dy = e.clientY - cardDrag.y;
      cardDrag.x = e.clientX; cardDrag.y = e.clientY;
      cardDrag.az -= dx * 0.008; cardDrag.v = -dx * 0.0015; cardDrag.el = clamp(cardDrag.el + dy * 0.006, -1.2, 1.2);
    });
    const up = () => { cardDrag.on = false; };
    cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
    // lagani 3D nagib kartice
    const card = $('#card');
    card.addEventListener('pointermove', (e) => {
      if (cardDrag.on || isMob()) return;
      const b = card.getBoundingClientRect();
      const px = (e.clientX - b.left) / b.width - 0.5, py = (e.clientY - b.top) / b.height - 0.5;
      card.style.transform = `perspective(1400px) rotateY(${px * 3}deg) rotateX(${-py * 3}deg)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  }

  /* =========================================================
     PROZORI
     ========================================================= */
  let openOv = null;
  function showOv(id) {
    if (openOv && openOv !== id) hideOv(openOv, true);
    $('#' + id).hidden = false;
    openOv = id;
    const x = $('#' + id + ' .x'); if (x) setTimeout(() => x.focus({ preventScroll: true }), 50);
  }
  function hideOv(id, silent) {
    const o = $('#' + (id || openOv));
    if (!o) return;
    o.hidden = true;
    if ((id || openOv) === 'cardOv') { cancelAnimationFrame(cardRAF); }
    openOv = null;
    paused = false;
    if (!silent) AUDIO && AUDIO.sfx('close');
  }
  $$('.overlay').forEach((o) => {
    o.addEventListener('click', (e) => { if (e.target === o || e.target.closest('[data-close]')) hideOv(o.id); });
  });

  /* ---------- katalog ---------- */
  const thumbs = {};
  function openCatalog() {
    const g = $('#catGrid');
    g.innerHTML = '';
    D.CATALOG.forEach((c) => {
      const has = found.has(c.id);
      const b = el('button', 'cat-it' + (has ? '' : ' lock'));
      b.innerHTML = `<div class="im" data-id="${c.id}"></div><div class="tx"><b>${has ? c.name : 'Neotkriveno'}</b><small>${has ? c.massTxt : '— — —'}</small></div>`;
      if (has) b.onclick = () => openCard(c.id);
      else b.setAttribute('aria-disabled', 'true');
      g.appendChild(b);
    });
    $('#catSub').textContent = `Otkrio si ${found.size} od ${D.CATALOG.length} crnih rupa. Neke ćeš naći usput, a neke u poglavljima — putuj dalje i klikni kartice.`;
    showOv('catOv');
    paused = true;
    AUDIO && AUDIO.sfx('open');
    makeThumbs();
  }
  let thumbBH = null, thumbCv = null;
  function makeThumbs() {
    if (!glOK) return;
    const todo = D.CATALOG.filter((c) => !thumbs[c.id]);
    const paint = () => $$('#catGrid .im').forEach((n) => { if (thumbs[n.dataset.id]) n.style.backgroundImage = `url(${thumbs[n.dataset.id]})`; });
    paint();
    if (!todo.length) return;
    if (!thumbBH) {
      thumbCv = el('canvas'); thumbCv.style.cssText = 'position:fixed;left:-9999px;top:0;width:256px;height:256px';
      document.body.appendChild(thumbCv);
      try { thumbBH = new window.BH(thumbCv, { particles: false, maxSteps: 260, sky: 256, scale: 1, dprCap: 1, preserve: true }); } catch (e) { return; }
    }
    let i = 0;
    const step = () => {
      if (i >= todo.length || $('#catOv').hidden) return;
      const c = todo[i++];
      applyView(thumbBH, c.view || {});
      thumbBH.resize();
      cardCam(thumbBH, c.view || {}, 0.5, 0);
      thumbBH.t0 = performance.now() - 20000;
      thumbBH.draw(performance.now());
      thumbs[c.id] = thumbCv.toDataURL('image/jpeg', 0.85);
      paint();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  $('#catReset').onclick = () => {
    if (!confirm('Obrisati sva otkrića i rezultate kviza na ovom uređaju?')) return;
    found.clear(); store.set('found', []); store.set('best', 0);
    updateCount(); openCatalog();
    $$('.station.new').forEach((n) => n.classList.remove('new'));
  };

  /* ---------- kviz ---------- */
  let qz = null;
  function openQuiz() {
    const bank = D.QUIZ.map((q, i) => i);
    for (let i = bank.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bank[i], bank[j]] = [bank[j], bank[i]]; }
    qz = { list: bank.slice(0, 10), i: 0, score: 0 };
    showOv('quizOv');
    paused = true;
    renderQ();
  }
  function renderQ() {
    const box = $('#quiz');
    if (qz.i >= qz.list.length) {
      const best = Math.max(store.get('best', 0), qz.score);
      store.set('best', best);
      const msg = qz.score >= 9 ? 'Astrofizičar! Horizont događaja za tebe više nema tajni.' : qz.score >= 7 ? 'Odlično! Još malo i spreman si za NASA-u.' : qz.score >= 5 ? 'Dobro! Pročitaj još jednom poglavlja i pokušaj opet.' : 'Crne rupe su teške — doslovno. Prođi putovanje još jednom!';
      box.innerHTML = `<div class="qz-res"><p class="kicker">Rezultat</p><h2 id="qzTitle">Kviz završen</h2><div class="score">${qz.score}/10</div><p>${msg}</p><p class="ov-note">Najbolji rezultat na ovom uređaju: ${best}/10</p><div class="end-btns"><button class="btn primary" id="qzAgain">Novi krug</button><button class="btn ghost" data-close>Zatvori</button></div></div>`;
      $('#qzAgain').onclick = openQuiz;
      AUDIO && AUDIO.sfx(qz.score >= 7 ? 'win' : 'discover');
      return;
    }
    const q = D.QUIZ[qz.list[qz.i]];
    const order = q.a.map((t, i) => i).sort(() => Math.random() - 0.5);
    box.innerHTML = `<div class="qz-top"><span>Pitanje ${qz.i + 1} / ${qz.list.length}</span><span>Bodovi: <b id="qzScore">${qz.score}</b></span></div><div class="qz-prog"><i style="width:${qz.i * 10}%"></i></div><h2 class="qz-q" id="qzTitle">${q.q}</h2><div class="qz-a">${order.map((i) => `<button data-i="${i}">${q.a[i]}</button>`).join('')}</div><div id="qzE"></div>`;
    $$('.qz-a button', box).forEach((b) => b.onclick = () => {
      const ok = +b.dataset.i === 0;
      if (ok) {
        qz.score++;
        const sc = $('#qzScore');
        if (sc) { sc.textContent = qz.score; sc.classList.toggle('pop', false); void sc.offsetWidth; sc.classList.toggle('pop', true); }
      }
      $$('.qz-a button', box).forEach((x) => { x.disabled = true; if (+x.dataset.i === 0) x.classList.add('ok'); });
      if (!ok) b.classList.add('bad');
      $('#qzE').innerHTML = `<p class="qz-e"><b>${ok ? 'Točno!' : 'Netočno.'}</b> ${q.e}</p><div class="qz-nav"><button class="btn primary small" id="qzNext">${qz.i + 1 < qz.list.length ? 'Sljedeće →' : 'Rezultat'}</button></div>`;
      $('#qzNext').onclick = () => { qz.i++; renderQ(); };
      $('#qzNext').focus();
      AUDIO && AUDIO.sfx(ok ? 'ok' : 'bad');
    });
  }

  /* ---------- za nastavnike ---------- */
  function openTeach() {
    $('#teach').innerHTML = `
      <p class="kicker">Priručnik</p><h2 id="tcTitle">Za nastavnike</h2>
      <p class="ov-sub">Putovanje traje 15–25 minuta i pokriva gravitaciju, svjetlost, život zvijezda i osnove opće teorije relativnosti — bez formula, ali s pravim brojevima. Prikladno od 7. razreda osnovne škole (fizika, geografija — Zemlja u svemiru) do srednje škole (fizika: gravitacija, moderna fizika).</p>
      <div class="tc-grid">
        <div class="tc-box"><h3>Prijedlog sata (45 min)</h3><ol>
          <li><b>5 min</b> — Što znate o crnim rupama? Zapišite pretpostavke na ploču.</li>
          <li><b>20 min</b> — Zajedno ili u parovima prođite putovanje (način za projektor: <kbd>P</kbd>). Zaustavite se na dodacima: „Stisni Zemlju”, nastanak, gravitacijska leća.</li>
          <li><b>10 min</b> — Pad u Strijelca A*: što pokazuju instrumenti? Zašto plimne sile na horizontu gotovo ne osjetiš?</li>
          <li><b>10 min</b> — Kviz (<kbd>Q</kbd>) i rasprava o pretpostavkama s početka sata.</li></ol></div>
        <div class="tc-box"><h3>Aktivnosti</h3><ul>
          <li><b>Leća od čaše:</b> pogledajte svijeću ili točku kroz dno čaše za vino — vidjet ćete luk i prsten, kao kod gravitacijske leće.</li>
          <li><b>Izračunaj horizont:</b> Rₛ ≈ 3 km × (masa / masa Sunca). Koliki bi bio horizont za Mjesec, Jupiter, učenika?</li>
          <li><b>Mjerilo:</b> ako je Strijelac A* lopta od 25 cm, koliko je daleko S2 u najbližoj točki? (≈ 35 m)</li>
          <li><b>Cvrkut:</b> poslušajte zvuk spajanja crnih rupa i opišite kako se mijenjaju ton i glasnoća.</li></ul></div>
        <div class="tc-box"><h3>Pitanja za raspravu</h3><ul>
          <li>Zašto crna rupa ne „usisava” sve oko sebe? (Izdaleka se ponaša kao bilo koje tijelo iste mase.)</li>
          <li>Što bi se dogodilo sa Zemljom kad bi se Sunce pretvorilo u crnu rupu iste mase? (Ništa s putanjom — ali bilo bi mračno i hladno.)</li>
          <li>Kako možemo znati da postoji nešto što ne vidimo?</li>
          <li>Je li singularnost „mjesto”? Što znači da je ona trenutak u budućnosti?</li></ul></div>
        <div class="tc-box"><h3>Formule (srednja škola)</h3><ul>
          <li>Schwarzschildov polumjer: <code>Rₛ = 2GM / c²</code></li>
          <li>Brzina oslobađanja: <code>v = √(2GM / r)</code></li>
          <li>Plimno ubrzanje na tijelu duljine L: <code>Δa ≈ 2GML / r³</code></li>
          <li>Vrijeme slobodnog pada od r do središta: <code>τ = ⅔ · (Rₛ/c) · (r/Rₛ)^³ᐟ²</code></li>
          <li>Hawkingova temperatura: <code>T = ħc³ / (8πGMk)</code></li></ul></div>
        <div class="tc-box full"><h3>Točnost i pojednostavljenja</h3><ul>
          <li>Slika crne rupe računa se praćenjem zraka svjetlosti u Schwarzschildovoj (nerotirajućoj) metrici; prave crne rupe se vrte (Kerrova metrika), što malo mijenja oblik sjene.</li>
          <li>Akrecijski disk prikazan je tanak, nagnut i pojačan; Strijelac A* zapravo ima slab i rijedak tok plina. Boje diska slijede relativistički Doppler i gravitacijski crveni pomak, ali su prilagođene oku.</li>
          <li>Udaljenosti na putovanju teku logaritamski; crne rupe usput nisu na stvarnim položajima na putu prema središtu, nego na stvarnim udaljenostima od Zemlje. Zvijezde pratilice na karticama približene su da se vide.</li>
          <li>Aberacija i Dopplerov učinak računaju se za promatrača koji slobodno pada iz mirovanja izdaleka. Prikaz unutar horizonta je umjetnička interpretacija.</li>
          <li>Instrumenti: plimna sila za tijelo visine 1,8 m; „1 s tvog sata” odnosi se na sat promatrača daleko od crne rupe.</li></ul></div>
        <div class="tc-box full"><h3>Izvori</h3><ul>${D.SOURCES.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul>
          <p style="margin-top:12px"><b>Privatnost:</b> nema prijave, kolačića, oglasa ni analitike. Otkrića i najbolji rezultat kviza spremaju se samo u ovom pregledniku (localStorage) i mogu se obrisati u katalogu.</p></div>
      </div>`;
    showOv('teachOv');
    AUDIO && AUDIO.sfx('open');
  }

  /* ---------- alati ---------- */
  function toggleSound() {
    if (!AUDIO) return;
    const on = AUDIO.toggle();
    $('#tbSound').setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function fullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  }
  $('#tbSound').onclick = toggleSound;
  $('#tbCat').onclick = openCatalog;
  $('#heroCat').onclick = openCatalog;
  $('#tbQuiz').onclick = openQuiz;
  $('#tbTeach').onclick = openTeach;
  $('#tbFull').onclick = fullscreen;
  $('#tbHelp').onclick = () => { showOv('helpOv'); AUDIO && AUDIO.sfx('open'); };
  $('#startBtn').onclick = () => {
    if (AUDIO && !AUDIO.on) toggleSound();
    const k = blocks.find((x) => x.b.ch === 'zemlja');
    scrollTo({ top: k ? k.anchor : vh, behavior: 'smooth' });
  };

  addEventListener('keydown', (e) => {
    if (e.target && e.target.matches && e.target.matches('input, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { if (openOv) hideOv(openOv); return; }
    if (openOv && k !== 'm' && k !== 'f') return;
    if (k === 'm') toggleSound();
    else if (k === 'k' || k === 'b') openCatalog();
    else if (k === 'q') openQuiz();
    else if (k === 'n') openTeach();
    else if (k === 'f') fullscreen();
    else if (k === 'h' || k === '?') showOv('helpOv');
    else if (k === 'p') { document.body.classList.toggle('proj'); setTimeout(layout, 50); toast(document.body.classList.contains('proj') ? '<b>Način za projektor</b>veći tekst i instrumenti' : '<b>Obični prikaz</b>'); }
  });

  /* =========================================================
     POKRETANJE
     ========================================================= */
  function boot() {
    initGL();
    ldBar.style.width = '70%';
    if (glOK) bindDrag();
    bindCard();
    mountWidgets();
    $$('.blk').forEach((n) => io.observe(n));
    layout();
    updateCount();
    addEventListener('resize', () => { layout(); if (bh) bh.resize(); });
    addEventListener('load', layout);
    if (document.fonts) document.fonts.ready.then(layout);
    // prva sličica prije skidanja zastora
    if (glOK) { bh.resize(); updateCamera(performance.now(), 0.016, fromS(targetS(scrollY)), scrollY); bh.draw(performance.now()); }
    curS = targetS(scrollY); prevS = curS;
    ldBar.style.width = '100%';
    setTimeout(() => {
      clearInterval(ldTimer);
      $('#loader').classList.add('done');
      document.body.classList.add('ready');
      started = true;
    }, 450);
    requestAnimationFrame(loop);
    // ako se uđe usred stranice
    if (scrollY > vh) introT = 1;
    // rad bez interneta (samo na pravoj adresi, ne pri lokalnom testiranju)
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      const reg = () => navigator.serviceWorker.register('sw.js').catch(() => { /* ništa */ });
      if (document.readyState === 'complete') reg(); else addEventListener('load', reg);
    }
  }
  // pričekaj da se pisma učitaju (bez blokiranja)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.APP = { openCard, openCatalog, openQuiz, discover, toast, shake, flash, get bh() { return bh; } };
})();
