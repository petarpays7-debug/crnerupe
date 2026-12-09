/* =========================================================
   CRNE RUPE — interaktivni dodaci
   squeeze · collapse · lens · sizes · waves · hawking · eht · spaghetti
   sve se crta u kodu (Canvas 2D i WebGL2)
   ========================================================= */
(function () {
  'use strict';

  const G = 6.674e-11, c = 299792458, MSUN = 1.989e30;
  const rsOf = (m) => 2 * G * m / (c * c);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const NFc = {};
  const nf = (x, d = 0) => { if (!NFc[d]) NFc[d] = new Intl.NumberFormat('hr-HR', { maximumFractionDigits: d, minimumFractionDigits: d }); return NFc[d].format(x); };
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const sci = (x, d = 1) => { if (!isFinite(x)) return '∞'; if (x === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(x))); const m = x / Math.pow(10, e); return nf(m, d) + '·10' + String(e).split('').map((ch) => SUP[ch]).join(''); };
  const big = (x, d = 1) => (Math.abs(x) >= 1e5 || (Math.abs(x) < 0.01 && x !== 0)) ? sci(x, d) : nf(x, x < 10 ? 2 : x < 100 ? 1 : 0);
  function len(m) {
    if (m >= 1.496e11 * 0.5) return big(m / 1.496e11) + ' AJ';
    if (m >= 1e9) return nf(m / 1e9, 1) + ' mil. km';
    if (m >= 1e3) return big(m / 1e3) + ' km';
    if (m >= 1) return nf(m, 1) + ' m';
    if (m >= 1e-3) return nf(m * 1000, 1) + ' mm';
    return sci(m, 1) + ' m';
  }
  function years(y) {
    if (y < 1 / 365) return nf(y * 3.156e7, 1) + ' s';
    if (y < 1) return nf(y * 365, 0) + ' dana';
    if (y < 1e6) return nf(y) + ' god.';
    return sci(y, 1) + ' god.';
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function canvas2d(host, aspect) {
    const cv = el('canvas');
    host.appendChild(cv);
    const ctx = cv.getContext('2d');
    const o = { cv, ctx, w: 0, h: 0, dpr: 1 };
    o.resize = () => {
      const w = host.clientWidth || 380;
      const h = Math.round(w * aspect);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      if (o.w === w && o.h === h && o.dpr === dpr) return;
      o.w = w; o.h = h; o.dpr = dpr;
      cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    o.resize();
    return o;
  }
  function bar(host, top) { const b = el('div', 'wg-bar' + (top ? ' top' : '')); host.appendChild(b); return b; }
  function outs(host, keys) {
    const o = el('div', 'wg-out');
    const m = {};
    keys.forEach(([k, label]) => { const d = el('div', '', `<span class="k">${label}</span><span class="v">—</span>`); o.appendChild(d); m[k] = d.querySelector('.v'); });
    host.appendChild(o);
    return m;
  }
  function cap(host) { const d = el('div', 'wg-cap'); host.appendChild(d); return d; }
  function chip(t, on) { const b = el('button', 'wg-chip' + (on ? ' on' : ''), t); b.type = 'button'; return b; }
  function slider(min, max, step, val) { const s = el('input'); s.type = 'range'; s.min = min; s.max = max; s.step = step; s.value = val; const upd = () => s.style.setProperty('--p', ((s.value - min) / (max - min) * 100) + '%'); s.addEventListener('input', upd); upd(); return s; }
  function loop(fn) {
    let raf = 0, on = false, last = 0;
    const tick = (now) => { if (!on) return; raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; fn(dt, now / 1000); };
    return { start() { if (on) return; on = true; last = 0; raf = requestAnimationFrame(tick); }, stop() { on = false; cancelAnimationFrame(raf); } };
  }
  const starsBG = (n, seed = 1) => { let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: n }, () => ({ x: rnd(), y: rnd(), r: rnd() < 0.08 ? 1.3 : 0.6, a: 0.2 + rnd() * 0.7, t: rnd() * 6 })); };
  function drawStars(ctx, w, h, stars, t, k = 1) {
    stars.forEach((s) => { ctx.globalAlpha = s.a * k * (0.75 + 0.25 * Math.sin(t * 1.5 + s.t)); ctx.fillStyle = '#fff'; ctx.fillRect(s.x * w, s.y * h, s.r, s.r); });
    ctx.globalAlpha = 1;
  }
  function bhDraw(ctx, x, y, R, t, glow = 1) {
    // crna rupa: sjaj, fotonski prsten, sjena
    const g = ctx.createRadialGradient(x, y, R * 0.9, x, y, R * 3.2);
    g.addColorStop(0, `rgba(255,190,110,${0.55 * glow})`); g.addColorStop(0.25, `rgba(255,140,60,${0.22 * glow})`); g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 3.2, 0, 7); ctx.fill();
    ctx.lineWidth = Math.max(1, R * 0.12);
    ctx.strokeStyle = `rgba(255,236,200,${0.9 * glow})`;
    ctx.beginPath(); ctx.arc(x, y, R * 1.04, 0, 7); ctx.stroke();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
    void t;
  }
  // kugla s proceduralnom površinom (za „Stisni Zemlju”)
  function vn2(x, y, seed) {
    const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(h(i, j), h(i + 1, j), ux), lerp(h(i, j + 1), h(i + 1, j + 1), ux), uy);
  }
  function fbm2(x, y, seed, o = 5) { let a = 0.5, s = 0; for (let k = 0; k < o; k++) { s += a * vn2(x, y, seed + k * 13); x *= 2.03; y *= 2.03; a *= 0.5; } return s; }
  function sphereImage(kind, N = 240) {
    const cv = el('canvas'); cv.width = cv.height = N;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1;
      const r2 = x * x + y * y;
      const o = (j * N + i) * 4;
      if (r2 > 1) { img.data[o + 3] = 0; continue; }
      const z = Math.sqrt(1 - r2);
      const lon = Math.atan2(x, z), lat = Math.asin(-y);
      const u = lon * 1.6, v = lat * 1.6;
      const light = Math.max(0.08, 0.35 + 0.75 * (-0.45 * x - 0.35 * y + 0.8 * z));
      let col;
      if (kind === 'zemlja') {
        const n = fbm2(u * 1.4 + 3, v * 1.4, 1);
        const cl = fbm2(u * 2.6, v * 3.4 + 9, 5);
        const ice = Math.abs(lat) > 1.2;
        col = ice ? [235, 242, 250] : n > 0.53 ? (n > 0.62 ? [150, 130, 90] : [70, 120, 60]) : [25, 70, 150];
        if (cl > 0.58) { const k = Math.min(1, (cl - 0.58) * 5); col = col.map((cc) => lerp(cc, 245, k)); }
        const rim = Math.pow(1 - z, 3);
        col = col.map((cc, k) => cc * light + [70, 140, 255][k] * rim * 0.8);
      } else if (kind === 'sunce') {
        const n = fbm2(u * 6, v * 6, 3, 4);
        const ld = 0.45 + 0.55 * Math.pow(z, 0.6);
        col = [255, lerp(150, 230, n) * ld + 10, lerp(30, 120, n) * ld].map((cc, k) => (k ? cc : 255 * ld + 20));
      } else if (kind === 'mjesec') {
        const n = fbm2(u * 3, v * 3, 7);
        const cr = fbm2(u * 9, v * 9, 11, 3);
        const g = (n > 0.55 ? 95 : 160) + (cr - 0.5) * 60;
        col = [g, g, g * 1.02].map((cc) => cc * light);
      } else {
        const g = 0.5 + 0.5 * z;
        col = [250 * g * light + 20, 190 * g * light + 10, 150 * g * light];
      }
      img.data[o] = clamp(col[0], 0, 255); img.data[o + 1] = clamp(col[1], 0, 255); img.data[o + 2] = clamp(col[2], 0, 255); img.data[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    if (kind === 'ti') {
      ctx.fillStyle = '#2a1608';
      ctx.beginPath(); ctx.arc(N * 0.4, N * 0.42, N * 0.045, 0, 7); ctx.arc(N * 0.6, N * 0.42, N * 0.045, 0, 7); ctx.fill();
      ctx.strokeStyle = '#2a1608'; ctx.lineWidth = N * 0.03; ctx.beginPath(); ctx.arc(N * 0.5, N * 0.52, N * 0.17, 0.25, Math.PI - 0.25); ctx.stroke();
    }
    return cv;
  }

  const W = {};

  /* =========================================================
     1) STISNI ZEMLJU
     ========================================================= */
  W.squeeze = function (host, X) {
    const OBJ = {
      zemlja: { name: 'Zemlja', m: 5.972e24, R: 6.371e6 },
      sunce: { name: 'Sunce', m: MSUN, R: 6.957e8 },
      mjesec: { name: 'Mjesec', m: 7.35e22, R: 1.737e6 },
      ti: { name: 'Ti (60 kg)', m: 60, R: 0.3 }
    };
    let cur = 'zemlja', t = 0, wasBH = false, spin = 0, pop = 0;
    const top = bar(host, true);
    Object.entries(OBJ).forEach(([k, o]) => { const b = chip(o.name, k === cur); b.onclick = () => { cur = k; top.querySelectorAll('.wg-chip').forEach((x) => x.classList.toggle('on', x === b)); sl.value = 0; sl.dispatchEvent(new Event('input')); }; top.appendChild(b); });
    const C2 = canvas2d(host, 0.6);
    const b2 = bar(host);
    b2.appendChild(el('span', 'wg-lbl', 'Stisni'));
    const sl = slider(0, 1, 0.001, 0); b2.appendChild(sl);
    const O = outs(host, [['r', 'Polumjer'], ['rho', 'Gustoća'], ['v', 'Brzina oslobađanja'], ['rs', 'Horizont bi bio']]);
    const cp = cap(host);
    const imgs = {};
    const stars = starsBG(90, 7);
    sl.addEventListener('input', () => { t = +sl.value; });
    const L = loop((dt, time) => {
      C2.resize();
      const { ctx, w, h } = C2;
      const o = OBJ[cur];
      const rs = rsOf(o.m);
      const Rmin = rs * 0.55;
      const R = Math.exp(lerp(Math.log(o.R), Math.log(Rmin), t));
      const isBH = R <= rs;
      if (isBH && !wasBH) { X.audio && X.audio.sfx('bh'); pop = 1; }
      pop = Math.max(0, pop - dt * 1.4);
      wasBH = isBH;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#050302'; ctx.fillRect(0, 0, w, h);
      drawStars(ctx, w, h, stars, time);
      const maxR = h * 0.36, minR = h * 0.06;
      const disp = lerp(maxR, minR, Math.pow(t, 0.9));
      const cx = w * 0.5, cy = h * 0.47;
      spin += dt * 0.15;
      if (!isBH) {
        if (!imgs[cur]) imgs[cur] = sphereImage(cur);
        // sjaj gustoće
        const heat = sstep(0.5, 1, t);
        if (heat > 0) { const g = ctx.createRadialGradient(cx, cy, disp, cx, cy, disp * 2.4); g.addColorStop(0, `rgba(160,200,255,${0.4 * heat})`); g.addColorStop(1, 'rgba(160,200,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, disp * 2.4, 0, 7); ctx.fill(); }
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(spin) * 0.08);
        ctx.drawImage(imgs[cur], -disp, -disp, disp * 2, disp * 2);
        ctx.restore();
        if (heat > 0.3) { ctx.globalAlpha = (heat - 0.3) * 0.9; ctx.fillStyle = '#dfeaff'; ctx.beginPath(); ctx.arc(cx, cy, disp, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      } else {
        const Rb = Math.max(disp * 1.3, h * 0.085);
        if (pop > 0) {
          ctx.fillStyle = `rgba(255,245,230,${pop * pop * 0.8})`; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = `rgba(255,200,140,${pop})`; ctx.lineWidth = 2 + 4 * pop;
          ctx.beginPath(); ctx.arc(cx, cy, Rb + (1 - pop) * w * 0.5, 0, 7); ctx.stroke();
        }
        bhDraw(ctx, cx, cy, Rb, time, 1);
        // vrtlog
        for (let i = 0; i < 40; i++) {
          const a = time * (1.5 + (i % 5) * 0.3) + i * 2.4;
          const rr = Rb * (1.6 + (i % 7) * 0.25);
          ctx.fillStyle = `rgba(255,${180 + (i % 3) * 25},120,${0.25 + (i % 4) * 0.1})`;
          ctx.fillRect(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.32, 1.6, 1.6);
        }
      }
      // traka brzine oslobađanja
      const v = Math.sqrt(2 * G * o.m / R);
      const f = Math.min(1, v / c);
      const bw = w * 0.7, bx = (w - bw) / 2, by = h - 22;
      ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(bx, by, bw, 5);
      const grd = ctx.createLinearGradient(bx, 0, bx + bw, 0); grd.addColorStop(0, '#8ec3ff'); grd.addColorStop(0.8, '#ffb35c'); grd.addColorStop(1, '#ff5a4e');
      ctx.fillStyle = grd; ctx.fillRect(bx, by, Math.max(2, bw * Math.pow(f, 0.35)), 5);
      ctx.font = '600 9.5px "JetBrains Mono", monospace'; ctx.fillStyle = 'rgba(255,230,200,.6)'; ctx.textAlign = 'left';
      ctx.fillText('BRZINA OSLOBAĐANJA', bx, by - 6); ctx.textAlign = 'right'; ctx.fillText('BRZINA SVJETLOSTI', bx + bw, by - 6);
      // ispis
      const rho = o.m / (4 / 3 * Math.PI * R * R * R) / 1000;
      O.r.textContent = len(R);
      O.rho.textContent = big(rho) + ' g/cm³';
      O.v.textContent = isBH ? 'veća od c!' : v > 1e6 ? nf(v / c * 100, v / c > 0.1 ? 0 : 2) + ' % c' : nf(v / 1000, 1) + ' km/s';
      O.v.classList.toggle('hot', isBH);
      O.rs.textContent = len(rs);
      const msg = isBH ? `<b>Crna rupa!</b> ${o.name.split(' ')[0]} je manja od svojeg horizonta (${len(rs)}). Ni svjetlost više ne može pobjeći.`
        : rho > 1e14 ? '<b>Gušće od neutronske zvijezde.</b> Žličica ove tvari bila bi teška milijarde tona.'
        : rho > 1e5 ? '<b>Gušće od bijelog patuljka.</b> Atomi su zgnječeni — elektroni su stisnuti jedan uz drugi.'
        : rho > 22.6 ? '<b>Gušće od bilo čega na Zemlji.</b> Najgušći element, osmij, ima 22,6 g/cm³.'
        : t > 0.001 ? 'Stišćemo… masa ostaje ista, samo se smanjuje polumjer.' : `Povuci klizač i stisni ${o.name.split(' ')[0] === 'Ti' ? 'sebe' : o.name.toLowerCase() === 'sunce' ? 'Sunce' : o.name}. Koliko mora biti malen da postane crna rupa?`;
      if (cp._m !== msg) { cp._m = msg; cp.innerHTML = msg; }
    });
    return L;
  };

  /* =========================================================
     2) NASTANAK (urušavanje zvijezde i supernova)
     ========================================================= */
  W.collapse = function (host, X) {
    const C2 = canvas2d(host, 0.7);
    const b = bar(host);
    const play = chip('▶ Pokreni', false); play.classList.add('go');
    b.appendChild(play);
    b.appendChild(el('span', 'wg-lbl', 'zvijezda od 25 Sunaca · ubrzano'));
    const cp = cap(host);
    const stars = starsBG(120, 3);
    const T = 14;
    let t = 0, run = false, boomed = false, autoplayed = false, parts = [];
    const layers = [['H', '#ff6a3d'], ['He', '#ff9a4a'], ['C', '#ffc65c'], ['O', '#ffe28a'], ['Ne', '#cfe39a'], ['Si', '#9fc7d8'], ['Fe', '#8a8f99']];
    const caps = [
      [0, '<b>Masivna zvijezda</b>, 25 puta teža od Sunca. Milijunima godina sjaji, a fuzijom u jezgri stvara sve teže elemente.'],
      [2.6, '<b>Crveni superdiv.</b> Pri kraju života napuhne se stotinama puta, a unutra slaže slojeve kao luk: vodik, helij, ugljik, kisik, neon, silicij — i u sredini željezo.'],
      [6.0, '<b>Željezo ne gori.</b> Fuzija staje, a jezgra se urušava — u manje od sekunde, brzinom 70.000 km/s.'],
      [7.4, '<b>Supernova!</b> Udarni val raznosi zvijezdu. Na nekoliko tjedana sjaji jače od milijardi zvijezda.'],
      [9.5, '<b>U sredini ostaje crna rupa.</b> Plin oko nje polako se širi i hladi — iz njega jednom mogu nastati nove zvijezde i planeti.']
    ];
    play.onclick = () => { t = 0; run = true; boomed = false; parts = []; play.textContent = '↻ Ponovi'; };
    function spawn(cx, cy) {
      parts = [];
      const U = Math.min(C2.w, C2.h);
      for (let i = 0; i < 900; i++) {
        // nakupine (prsti Rayleigh–Taylorove nestabilnosti)
        const lobe = Math.floor(Math.random() * 14) / 14 * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const a = Math.random() < 0.6 ? lobe : Math.random() * Math.PI * 2;
        const sp = U * (0.25 + Math.pow(Math.random(), 0.7) * 1.05);
        const col = layers[Math.floor(Math.random() * 6)][1];
        parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, c: col, s: 0.8 + Math.random() * 2.4, l: 1, d: 0.25 + Math.random() * 0.4 });
      }
    }
    const L = loop((dt, time) => {
      C2.resize();
      const { ctx, w, h } = C2;
      if (run) t += dt;
      if (t > T) { t = T; run = false; }
      const cx = w * 0.5, cy = h * 0.5, U = Math.min(w, h);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#050302'; ctx.fillRect(0, 0, w, h);
      drawStars(ctx, w, h, stars, time, t > 7.4 && t < 8.2 ? 0.2 : 1);
      // faze
      const p1 = sstep(2.4, 5.2, t);            // napuhavanje
      const pc = sstep(6.0, 7.2, t);            // urušavanje jezgre
      const boom = t >= 7.4;
      if (boom && !boomed) {
        boomed = true; spawn(cx, cy);
        X.audio && X.audio.sfx('boom');
        if (!reduce && window.APP) { window.APP.shake(); window.APP.flash(); }
      }
      if (t >= 6.0 && t < 6.05 && run) X.audio && X.audio.sfx('collapse');
      if (!boom) {
        const R = lerp(U * 0.1, U * 0.36, p1) * (1 - 0.06 * pc);
        const col1 = [lerp(170, 255, p1), lerp(200, 90, p1), lerp(255, 50, p1)];
        // korona
        const g = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 2);
        g.addColorStop(0, `rgba(${col1[0]},${col1[1]},${col1[2]},.5)`); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 2, 0, 7); ctx.fill();
        const flick = 1 + 0.02 * Math.sin(time * 7) * (1 - p1);
        const g2 = ctx.createRadialGradient(cx - R * 0.2, cy - R * 0.2, R * 0.1, cx, cy, R * flick);
        g2.addColorStop(0, `rgb(255,${lerp(250, 200, p1)},${lerp(255, 150, p1)})`);
        g2.addColorStop(1, `rgb(${col1[0] * 0.8},${col1[1] * 0.7},${col1[2] * 0.7})`);
        ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(cx, cy, R * flick, 0, 7); ctx.fill();
        // presjek: slojevi
        if (p1 > 0.4) {
          const k = sstep(0.4, 1, p1);
          ctx.save(); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R * 1.001, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 0.62 * k); ctx.closePath(); ctx.clip();
          layers.forEach(([n, col], i) => {
            let rr = R * (1 - i / layers.length * 0.86);
            if (i === layers.length - 1) rr *= (1 - pc * 0.97) * (1 + 0.05 * Math.sin(time * 30) * pc);
            ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.fill();
          });
          ctx.restore();
          ctx.font = '700 10px "JetBrains Mono", monospace'; ctx.textAlign = 'left';
          const lx = cx + R * 1.18 + 10;
          if (lx + 26 < w) layers.forEach(([n, col], i) => {
            const rr = R * (1 - (i + 0.5) / layers.length * 0.86);
            const a = -Math.PI * 0.5 + 0.18;
            const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
            const ly = cy - R * 0.85 + i * (R * 1.7 / (layers.length - 1));
            ctx.globalAlpha = k * (i === layers.length - 1 ? 1 - pc * 0.7 : 1);
            ctx.strokeStyle = 'rgba(255,240,220,.35)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(lx - 4, ly); ctx.stroke();
            ctx.fillStyle = col; ctx.fillText(n, lx, ly + 3.5);
          });
          ctx.globalAlpha = 1;
        }
        // strelice urušavanja
        if (pc > 0 && pc < 1) {
          ctx.strokeStyle = `rgba(255,255,255,${0.7 * Math.sin(pc * Math.PI)})`; ctx.lineWidth = 2;
          for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const r0 = R * 0.5 * (1 - pc * 0.5); ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r0 * 0.6, cy + Math.sin(a) * r0 * 0.6); ctx.stroke(); }
        }
      } else {
        const tb = t - 7.4;
        // bljesak
        const fl = Math.exp(-tb * 2.6);
        if (fl > 0.01) {
          ctx.fillStyle = `rgba(255,248,235,${fl * 0.9})`; ctx.fillRect(0, 0, w, h);
          const gf = ctx.createRadialGradient(cx, cy, 0, cx, cy, U * 0.6);
          gf.addColorStop(0, `rgba(255,255,255,${fl})`); gf.addColorStop(0.3, `rgba(190,220,255,${fl * 0.6})`); gf.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gf; ctx.beginPath(); ctx.arc(cx, cy, U * 0.6, 0, 7); ctx.fill();
        }
        // udarni val
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 3; k++) {
          const rr = (tb * (U * 0.55) - k * 14);
          if (rr <= 0) continue;
          ctx.strokeStyle = `rgba(255,${200 - k * 50},${140 - k * 40},${Math.max(0, 0.6 - tb * 0.12)})`; ctx.lineWidth = 3 - k;
          ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.stroke();
        }
        // maglica
        const neb = sstep(0, 1.2, tb) * (0.55 + 0.45 * Math.exp(-Math.max(0, tb - 2) * 0.5));
        const nr = U * (0.12 + 0.42 * (1 - Math.exp(-tb * 0.9)));
        const g = ctx.createRadialGradient(cx, cy, nr * 0.35, cx, cy, nr);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, `rgba(255,110,90,${0.16 * neb})`); g.addColorStop(0.8, `rgba(110,140,255,${0.14 * neb})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, nr, 0, 7); ctx.fill();
        // čestice
        const drag = Math.pow(0.35, dt);
        parts.forEach((q) => {
          q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= drag; q.vy *= drag; q.l = Math.max(q.d, q.l - dt * 0.18);
          ctx.globalAlpha = q.l; ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, q.s, q.s);
        });
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        // crna rupa
        const bk = sstep(0.6, 2.2, tb);
        if (bk > 0) {
          // zadnji plin pada spiralno u novu crnu rupu
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 60; i++) {
            const ph = (i * 0.618 + time * 0.25) % 1;
            const rr = U * 0.05 * (1 + 3.2 * (1 - ph));
            const a = i * 2.4 + time * (1.2 + 3 * ph);
            ctx.fillStyle = `rgba(255,${170 + (i % 3) * 30},110,${0.5 * bk * ph})`;
            ctx.fillRect(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.4, 1.6, 1.6);
          }
          ctx.globalCompositeOperation = 'source-over';
          bhDraw(ctx, cx, cy, U * 0.05 * bk, time, bk);
        }
      }
      // vremenska crta
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(14, h - 10, w - 28, 3);
      ctx.fillStyle = '#ffb35c'; ctx.fillRect(14, h - 10, (w - 28) * (t / T), 3);
      let txt = caps[0][1];
      caps.forEach(([tt, s]) => { if (t >= tt) txt = s; });
      if (!run && t === 0) txt = 'Pritisni <b>Pokreni</b> i gledaj kako umire masivna zvijezda — i kako se rađa crna rupa.';
      if (cp._m !== txt) { cp._m = txt; cp.innerHTML = txt; }
    });
    return {
      start() { L.start(); if (!autoplayed) { autoplayed = true; setTimeout(() => { if (!run && t === 0) play.click(); }, 900); } },
      stop() { L.stop(); }
    };
  };

  /* =========================================================
     WebGL leća (za gravitacijsku leću i valove)
     ========================================================= */
  const LENS_FS = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uT; uniform int uMode;
uniform vec4 uL; uniform vec2 uE;     // dvije leće (xy, zw), Einsteinovi polumjeri
uniform float uWave, uPhase, uK;
uniform vec2 uGal;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h12(i), h12(i+vec2(1,0)), f.x), mix(h12(i+vec2(0,1)), h12(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p*=2.03; a*=.5; } return s; }
vec3 stars(vec2 p, float sc, float d){
  vec2 c = floor(p*sc); vec2 f = fract(p*sc);
  float h = h12(c);
  if (h > d) return vec3(0);
  vec2 sp = vec2(h12(c+3.1), h12(c+7.7))*0.7+0.15;
  float r = length(f - sp);
  float b = pow(h12(c+1.3), 6.)*6. + 0.25;
  vec3 col = mix(vec3(1.,.85,.7), vec3(.7,.8,1.), h12(c+9.));
  return col * b * exp(-r*r*900.);
}
vec3 galaxy(vec2 p){
  p -= uGal;
  float ca = cos(0.6), sa = sin(0.6);
  p = mat2(ca, -sa, sa, ca)*p;
  p.y /= 0.55;
  float r = length(p), a = atan(p.y, p.x);
  float arms = pow(0.5+0.5*cos(2.*a - log(r+1e-3)*5.5), 3.);
  float dust = fb(p*30.);
  vec3 col = vec3(1., .85, .6)*exp(-r*r*900.)*2.2;
  col += vec3(1., .78, .55)*exp(-r*28.)*0.9;
  col += mix(vec3(.45,.6,1.), vec3(1.,.55,.7), step(0.82, fb(p*60.)))*arms*exp(-r*12.)*(0.4+dust)*1.1;
  return col;
}
vec3 field(vec2 p){
  vec3 c = vec3(0.004, 0.003, 0.006);
  if (uMode == 1) {
    vec2 g = abs(fract(p*14.) - 0.5);
    float l = smoothstep(0.47, 0.5, max(g.x, g.y));
    c += vec3(0.25, 0.55, 1.0)*l*0.6;
    c += galaxy(p)*0.6;
    return c;
  }
  c += stars(p, 22., 0.5) + stars(p+3.7, 48., 0.4)*0.6;
  c += vec3(.5,.3,.7)*smoothstep(.55,.9,fb(p*3.+2.))*0.06;
  c += galaxy(p);
  vec2 q = p - vec2(-0.32, 0.18); c += vec3(1.,.8,.6)*exp(-dot(q*vec2(1.,2.2), q*vec2(1.,2.2))*4000.)*0.8;
  q = p - vec2(0.36, -0.2); c += vec3(.8,.85,1.)*exp(-dot(q*vec2(2.,1.), q*vec2(2.,1.))*3000.)*0.7;
  return c;
}
void main(){
  vec2 th = (gl_FragCoord.xy - 0.5*uRes)/uRes.y;
  vec2 be = th;
  float sh = 1e9, wv = 0.;
  for (int i = 0; i < 2; i++) {
    vec2 L = i == 0 ? uL.xy : uL.zw;
    float E = i == 0 ? uE.x : uE.y;
    if (E <= 0.) continue;
    vec2 d = th - L; float r2 = dot(d, d);
    be -= E*E*d/max(r2, 1e-6);
    sh = min(sh, sqrt(r2)/E);
  }
  if (uWave > 0.) {
    vec2 cc = (uL.xy*uE.x*uE.x + uL.zw*uE.y*uE.y)/max(uE.x*uE.x + uE.y*uE.y, 1e-6);
    vec2 d = th - cc; float r = length(d); float a = atan(d.y, d.x);
    float w = sin(2.*a - 2.*uPhase + r*uK) * uWave * exp(-r*1.6) / (r + 0.12);
    be += d/max(r, 1e-4) * w * 0.03;
    wv = w;
  }
  vec3 col = field(be);
  col *= 1. + wv*0.35;
  col += vec3(1., .62, .3) * max(wv, 0.) * 0.05;
  if (sh < 0.42) col = vec3(0.);
  else col += vec3(1., .75, .45) * exp(-pow((sh - 0.5)*9., 2.)) * 0.35;
  col = col/(1. + col*0.6);
  col = pow(col, vec3(1./2.2));
  o = vec4(col, 1.);
}`;
  function lensGL(host, aspect) {
    const cv = el('canvas');
    host.appendChild(cv);
    const gl = cv.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) return null;
    const vs = `#version 300 es
in vec2 aP; void main(){ gl_Position = vec4(aP,0.,1.); }`;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, LENS_FS));
    gl.bindAttribLocation(p, 0, 'aP');
    gl.linkProgram(p);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(p, n);
    const u = { res: U('uRes'), t: U('uT'), mode: U('uMode'), L: U('uL'), E: U('uE'), wave: U('uWave'), phase: U('uPhase'), k: U('uK'), gal: U('uGal') };
    const o = { cv, gl, w: 0, h: 0 };
    o.resize = () => {
      const w = host.clientWidth || 380, h = Math.round(w * aspect);
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      if (o.w === w && o.h === h) return;
      o.w = w; o.h = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px';
    };
    o.draw = (s) => {
      o.resize();
      gl.viewport(0, 0, cv.width, cv.height);
      gl.useProgram(p);
      gl.uniform2f(u.res, cv.width, cv.height);
      gl.uniform1f(u.t, s.t || 0);
      gl.uniform1i(u.mode, s.mode || 0);
      gl.uniform4fv(u.L, s.L);
      gl.uniform2fv(u.E, s.E);
      gl.uniform1f(u.wave, s.wave || 0);
      gl.uniform1f(u.phase, s.phase || 0);
      gl.uniform1f(u.k, s.k || 40);
      gl.uniform2fv(u.gal, s.gal || [0.06, 0.02]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    o.toLens = (px, py) => { const b = cv.getBoundingClientRect(); return [((px - b.left) - b.width / 2) / b.height, (b.height / 2 - (py - b.top)) / b.height]; };
    return o;
  }

  /* =========================================================
     3) GRAVITACIJSKA LEĆA
     ========================================================= */
  W.lens = function (host, X) {
    const top = bar(host, true);
    const m0 = chip('Galaksija', true), m1 = chip('Mreža prostora', false);
    top.append(m0, m1);
    const lg = lensGL(host, 0.72);
    const cp = cap(host);
    if (!lg) { cp.textContent = 'Za ovaj pokus treba WebGL 2.'; return {}; }
    const b2 = bar(host);
    b2.appendChild(el('span', 'wg-lbl', 'Masa'));
    const sl = slider(0.04, 0.16, 0.001, 0.09); b2.appendChild(sl);
    host.appendChild(cp);
    let mode = 0, L = [0.3, 0.15], user = false, dragging = false, ringed = false;
    const gal = [0.06, 0.02];
    m0.onclick = () => { mode = 0; m0.classList.add('on'); m1.classList.remove('on'); };
    m1.onclick = () => { mode = 1; m1.classList.add('on'); m0.classList.remove('on'); };
    lg.cv.style.cursor = 'grab';
    lg.cv.addEventListener('pointerdown', (e) => { dragging = true; user = true; lg.cv.setPointerCapture(e.pointerId); L = lg.toLens(e.clientX, e.clientY); lg.cv.style.cursor = 'grabbing'; });
    lg.cv.addEventListener('pointermove', (e) => { if (dragging) L = lg.toLens(e.clientX, e.clientY); });
    const up = () => { dragging = false; lg.cv.style.cursor = 'grab'; };
    lg.cv.addEventListener('pointerup', up); lg.cv.addEventListener('pointercancel', up);
    const Lp = loop((dt, t) => {
      if (!user) { L = [gal[0] + Math.cos(t * 0.35) * 0.26, gal[1] + Math.sin(t * 0.5) * 0.13]; }
      const E = +sl.value;
      lg.draw({ t, mode, L: [L[0], L[1], 0, 0], E: [E, 0], gal });
      const d = Math.hypot(L[0] - gal[0], L[1] - gal[1]);
      const aligned = d < E * 0.25;
      if (aligned && !ringed) { ringed = true; X.audio && X.audio.sfx('lens'); }
      if (d > E * 0.5) ringed = false;
      const msg = aligned ? '<b>Einsteinov prsten!</b> Kad su crna rupa i galaksija točno u liniji, svjetlost galaksije stiže oko crne rupe sa svih strana.'
        : d < E * 1.2 ? '<b>Lukovi.</b> Galaksija se razvlači u lukove i pojavljuje dvaput — s obje strane crne rupe.'
        : user ? 'Primakni crnu rupu galaksiji.' : '<b>Povuci crnu rupu</b> preko galaksije (ili prebaci na mrežu prostora i vidi kako se savija).';
      if (cp._m !== msg) { cp._m = msg; cp.innerHTML = msg; }
    });
    return Lp;
  };

  /* =========================================================
     4) VELIČINE
     ========================================================= */
  W.sizes = function (host) {
    const Rs1 = 2.953; // km promjer = 2·Rs po Sunčevoj masi… (Rs ≈ 2,953 km)
    const OBJ = [
      { n: 'Mount Everest', s: 8.849, k: 'mount', note: 'visok 8,8 km' },
      { n: 'Crna rupa mase Sunca', s: 2 * Rs1, k: 'bh', note: 'promjer horizonta 5,9 km' },
      { n: 'Gaia BH1', s: 2 * Rs1 * 9.6, k: 'bh', note: '57 km' },
      { n: 'Cygnus X-1', s: 2 * Rs1 * 21, k: 'bh', note: '124 km' },
      { n: 'Gaia BH3', s: 2 * Rs1 * 33, k: 'bh', note: '195 km' },
      { n: 'Mjesec', s: 3474, k: 'moon', note: '3.474 km' },
      { n: 'Zemlja', s: 12742, k: 'earth', note: '12.742 km' },
      { n: 'ω Centauri (8.200 Sunaca)', s: 2 * Rs1 * 8200, k: 'bh', note: '48.000 km — kao četiri Zemlje' },
      { n: 'Jupiter', s: 139820, k: 'jup', note: '139.820 km' },
      { n: 'Sunce', s: 1392700, k: 'sun', note: '1,39 milijuna km' },
      { n: 'Strijelac A*', s: 2 * Rs1 * 4.3e6, k: 'bh', note: '25 milijuna km — 18 Sunaca u nizu' },
      { n: 'Merkurova putanja', s: 1.16e8, k: 'orbit', note: '116 milijuna km' },
      { n: 'Zemljina putanja', s: 2.99e8, k: 'orbit', note: '2 AJ' },
      { n: 'Neptunova putanja', s: 9.0e9, k: 'orbit', note: '60 AJ' },
      { n: 'M87*', s: 2 * Rs1 * 6.5e9, k: 'bh', note: '256 AJ — veća od Sunčeva sustava planeta' },
      { n: 'TON 618', s: 2 * Rs1 * 4e10, k: 'bh', note: 'oko 1.600 AJ' }
    ];
    let x = 0;
    OBJ.forEach((o, i) => { if (i) x += OBJ[i - 1].s * 0.5 + o.s * 0.5 + Math.max(o.s, OBJ[i - 1].s * 2) * 0.45; o.x = x; });
    const C2 = canvas2d(host, 0.62);
    const b = bar(host);
    const prev = chip('◀', false), next = chip('▶', false);
    const sl = slider(0, OBJ.length - 1, 0.001, 1);
    b.append(prev, sl, next);
    const cp = cap(host);
    let u = 1, target = null;
    sl.addEventListener('input', () => { u = +sl.value; target = null; });
    prev.onclick = () => { target = Math.max(0, Math.round(u) - 1); };
    next.onclick = () => { target = Math.min(OBJ.length - 1, Math.round(u) + 1); };
    const stars = starsBG(80, 11);
    function niceKm(km) {
      const p = Math.pow(10, Math.floor(Math.log10(km)));
      const m = km / p; const n = m >= 5 ? 5 : m >= 2 ? 2 : 1; const v = n * p;
      const lbl = v >= 1e9 ? nf(v / 1e9) + ' mlrd. km' : v >= 1e6 ? nf(v / 1e6) + ' mil. km' : nf(v) + ' km';
      return { v, lbl };
    }
    const L = loop((dt, t) => {
      if (target != null) { u = lerp(u, target, 1 - Math.exp(-dt * 4)); if (Math.abs(u - target) < 0.002) { u = target; target = null; } sl.value = u; sl.dispatchEvent(new Event('input')); target = target; }
      C2.resize();
      const { ctx, w, h } = C2;
      const i0 = Math.floor(clamp(u, 0, OBJ.length - 1.0001)), f = u - i0;
      const a = OBJ[i0], bb = OBJ[Math.min(i0 + 1, OBJ.length - 1)];
      const Wa = a.s * 3.2, Wb = bb.s * 3.2;
      const Wv = Math.exp(lerp(Math.log(Wa), Math.log(Wb), f));
      const ff = Wb === Wa ? 0 : (Wv - Wa) / (Wb - Wa);
      const xc = lerp(a.x, bb.x, ff);
      ctx.fillStyle = '#050302'; ctx.fillRect(0, 0, w, h);
      drawStars(ctx, w, h, stars, t, 0.6);
      const sc = w / Wv, cy = h * 0.46;
      ctx.textAlign = 'center';
      OBJ.forEach((o) => {
        const X = w / 2 + (o.x - xc) * sc, R = o.s * 0.5 * sc;
        if (R < 0.25 || X + R < -50 || X - R > w + 50) return;
        if (o.k === 'bh') bhDraw(ctx, X, cy, Math.max(R, 0.8), t, 1);
        else if (o.k === 'orbit') {
          ctx.strokeStyle = 'rgba(142,195,255,.55)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(X, cy, R, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          if (R > 40) { ctx.fillStyle = '#ffd66b'; ctx.beginPath(); ctx.arc(X, cy, Math.max(1.5, 696000 * sc), 0, 7); ctx.fill(); }
        } else if (o.k === 'mount') {
          ctx.fillStyle = '#6b5a4a'; ctx.beginPath(); ctx.moveTo(X - R * 1.4, cy + R); ctx.lineTo(X, cy - R); ctx.lineTo(X + R * 1.4, cy + R); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#eef3f8'; ctx.beginPath(); ctx.moveTo(X - R * 0.35, cy - R * 0.5); ctx.lineTo(X, cy - R); ctx.lineTo(X + R * 0.35, cy - R * 0.5); ctx.closePath(); ctx.fill();
        } else {
          const cols = { moon: ['#ddd', '#777'], earth: ['#6fb3ff', '#1a3f7a'], jup: ['#f0d2a8', '#9a6a3c'], sun: ['#fff6c8', '#ff9a2a'] }[o.k];
          const g = ctx.createRadialGradient(X - R * 0.3, cy - R * 0.3, R * 0.1, X, cy, R);
          g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
          if (o.k === 'sun') { const gg = ctx.createRadialGradient(X, cy, R, X, cy, R * 1.6); gg.addColorStop(0, 'rgba(255,170,60,.45)'); gg.addColorStop(1, 'rgba(255,170,60,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(X, cy, R * 1.6, 0, 7); ctx.fill(); }
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, cy, Math.max(R, 0.8), 0, 7); ctx.fill();
        }
        if (R > 1.5 && R < w * 0.7) {
          ctx.font = '700 11px Manrope, sans-serif'; ctx.fillStyle = o.k === 'bh' ? '#ffcf96' : '#f7efe4';
          const ly = o.k === 'orbit' ? cy - R - 8 : cy + Math.max(R, 6) * (o.k === 'bh' ? 1.5 : 1) + 16;
          ctx.fillText(o.n, X, Math.min(ly, h - 30));
        }
      });
      // mjerilo
      const nk = niceKm(Wv * 0.22);
      const bw = nk.v * sc;
      ctx.fillStyle = 'rgba(255,230,200,.7)'; ctx.fillRect(16, h - 18, bw, 2); ctx.fillRect(16, h - 22, 1.5, 10); ctx.fillRect(16 + bw - 1.5, h - 22, 1.5, 10);
      ctx.textAlign = 'left'; ctx.font = '600 10px "JetBrains Mono", monospace'; ctx.fillText(nk.lbl, 16, h - 26);
      const fo = OBJ[Math.round(u)];
      const msg = `<b>${fo.n}</b> — ${fo.note}. <span style="opacity:.7">Klizač ili strelice za sljedeće.</span>`;
      if (cp._m !== msg) { cp._m = msg; cp.innerHTML = msg; }
    });
    return L;
  };

  /* =========================================================
     5) GRAVITACIJSKI VALOVI
     ========================================================= */
  W.waves = function (host, X) {
    const lg = lensGL(host, 0.6);
    const cp = cap(host);
    if (!lg) { cp.textContent = 'Za ovaj prikaz treba WebGL 2.'; return {}; }
    const C2 = canvas2d(host, 0.16);
    const b = bar(host);
    const go = chip('▶ Pokreni sudar', false); go.classList.add('go');
    b.appendChild(go);
    b.appendChild(el('span', 'wg-lbl', 'sa zvukom · ubrzano'));
    host.appendChild(cp);
    const T = 5.2;
    let st = 'idle', t = 0, ph = 0, hist = [];
    const a0 = 0.2, E1 = 0.066, E2 = 0.056;
    go.onclick = () => { st = 'in'; t = 0; hist = []; X.audio && X.audio.chirp(T, 30, 300); go.textContent = '↻ Ponovi'; };
    const L = loop((dt, time) => {
      let a = a0, om = 1.8, Ef = 0, ring = 0, amp = 0.5;
      if (st === 'in') {
        t += dt;
        const x = Math.min(t / T, 0.9995);
        a = a0 * Math.pow(1 - x, 0.25);
        om = 1.8 * Math.pow(a0 / a, 1.5);
        amp = 0.5 * Math.pow(om / 1.8, 0.66);
        if (t >= T) { st = 'ring'; t = 0; }
      } else if (st === 'ring') {
        t += dt; a = 0; om = 20;
        ring = Math.exp(-t * 2.5);
        Ef = Math.sqrt(E1 * E1 + E2 * E2) * 0.95;
        amp = 3.2 * ring;
        if (t > 2.5) { st = 'done'; }
      } else if (st === 'done') { a = 0; Ef = Math.sqrt(E1 * E1 + E2 * E2) * 0.95; amp = 0; om = 0; }
      ph += om * dt;
      const m1 = E2 * E2 / (E1 * E1 + E2 * E2), m2 = 1 - m1;
      const Lv = st === 'ring' || st === 'done'
        ? [0, 0, 0, 0]
        : [Math.cos(ph) * a * m1, Math.sin(ph) * a * m1 * 0.75, -Math.cos(ph) * a * m2, -Math.sin(ph) * a * m2 * 0.75];
      const Ev = st === 'ring' || st === 'done' ? [Ef * (1 + 0.06 * ring * Math.sin(t * 40)), 0] : [E1, E2];
      lg.draw({ t: time, mode: 0, L: Lv, E: Ev, wave: Math.min(amp, 3), phase: ph, k: 42, gal: [0.05, 0.03] });
      const fl = st === 'ring' ? Math.exp(-t * 4) : 0;
      lg.cv.style.filter = fl > 0.01 ? `brightness(${1 + fl * 2.2}) saturate(${1 - fl * 0.5})` : '';
      if (st === 'ring' && t < dt * 1.5 && window.APP && !reduce) window.APP.shake();
      // signal
      const hval = st === 'idle' ? Math.cos(2 * ph) * 0.18 : st === 'in' ? Math.cos(2 * ph) * Math.min(1, amp / 1.4) : st === 'ring' ? Math.cos(t * 50) * ring : 0;
      hist.push(hval); if (hist.length > 260) hist.shift();
      C2.resize();
      const { ctx, w, h } = C2;
      ctx.fillStyle = '#080503'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
      ctx.strokeStyle = '#ffb35c'; ctx.lineWidth = 1.6; ctx.beginPath();
      hist.forEach((v, i) => { const xx = w - (hist.length - 1 - i) * (w / 260); const yy = h / 2 - v * h * 0.4; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); });
      ctx.stroke();
      ctx.font = '600 9px "JetBrains Mono", monospace'; ctx.fillStyle = 'rgba(255,230,200,.5)'; ctx.fillText('SIGNAL U DETEKTORU (pojednostavljeno)', 8, 12);
      const msg = st === 'idle' ? 'Dvije crne rupe kruže jedna oko druge i šire valove u prostor-vremenu. Pritisni <b>Pokreni sudar</b>.'
        : st === 'in' ? (t / T < 0.7 ? '<b>Sve bliže i sve brže…</b> valovi odnose energiju pa se crne rupe primiču.' : '<b>Stotine krugova u sekundi!</b> Ton cvrkuta raste.')
        : st === 'ring' ? '<b>Spajanje!</b> Nova crna rupa titra poput zvona i smiruje se.'
        : 'Ostala je jedna, teža crna rupa. Dio mase (kod GW150914 tri Sunca) pretvorio se u energiju valova.';
      if (cp._m !== msg) { cp._m = msg; cp.innerHTML = msg; }
    });
    return L;
  };

  /* =========================================================
     6) HAWKING
     ========================================================= */
  W.hawking = function (host, X) {
    const PRE = [['Brdo', 1e11], ['Mjesec', 7.35e22], ['Zemlja', 5.97e24], ['Sunce', MSUN], ['Strijelac A*', 4.3e6 * MSUN], ['TON 618', 4e10 * MSUN]];
    const top = bar(host, true);
    const C2 = canvas2d(host, 0.56);
    const b = bar(host);
    b.appendChild(el('span', 'wg-lbl', 'Masa'));
    const sl = slider(11, 41.2, 0.01, Math.log10(MSUN)); b.appendChild(sl);
    PRE.forEach(([n, m]) => { const c0 = chip(n, n === 'Sunce'); c0.onclick = () => { sl.value = Math.log10(m); sl.dispatchEvent(new Event('input')); top.querySelectorAll('.wg-chip').forEach((x) => x.classList.toggle('on', x === c0)); }; top.appendChild(c0); });
    const O = outs(host, [['d', 'Promjer horizonta'], ['T', 'Temperatura'], ['t', 'Ispari za'], ['u', 'U usporedbi sa svemirom']]);
    const cp = cap(host);
    let parts = [], acc = 0, crack = 0;
    const stars = starsBG(170, 7);
    const L = loop((dt, time) => {
      const M = Math.pow(10, +sl.value);
      const T = 6.17e-8 * MSUN / M;
      const life = 2.67e-24 * Math.pow(M, 3) / 1;   // godine (≈ 2,1·10⁶⁷ g za 1 M☉)
      const age = 1.38e10;
      C2.resize();
      const { ctx, w, h } = C2;
      ctx.fillStyle = '#050302'; ctx.fillRect(0, 0, w, h);
      drawStars(ctx, w, h, stars, time, 0.75);
      const lm = +sl.value;
      const R = lerp(h * 0.05, h * 0.3, (lm - 11) / 30.2);
      const cx = w / 2, cy = h / 2;
      const lt = Math.log10(T);                     // −18 … +11
      const hot = clamp((lt + 2) / 13, 0, 1);       // 0 hladno … 1 vruće
      const rate = T > 2.725 ? clamp(4 + (lt - 0.4) * 22, 2, 300) : 0;
      acc += rate * dt;
      while (acc > 1) { acc--; const a = Math.random() * 7; parts.push({ a, r: R * 1.05, v: 40 + hot * 160, l: 1, out: true }); }
      // upijanje pozadinskog zračenja
      if (T < 2.725) for (let i = 0; i < 2; i++) if (Math.random() < 0.7) { const a = Math.random() * 7; parts.push({ a, r: Math.max(w, h) * (0.4 + Math.random() * 0.2), v: -(45 + Math.random() * 45), l: 0.35 + Math.random() * 0.45, out: false }); }
      ctx.globalCompositeOperation = 'lighter';
      parts = parts.filter((p) => p.l > 0 && (p.out ? p.r < Math.max(w, h) : p.r > R));
      parts.forEach((p) => {
        p.r += p.v * dt; if (p.out) p.l -= dt * 0.6;
        const col = p.out ? (hot > 0.75 ? '170,200,255' : hot > 0.45 ? '255,245,220' : '255,150,90') : '120,140,170';
        const ca = Math.cos(p.a), sa = Math.sin(p.a);
        if (p.out) {
          const L = 3 + hot * 9;
          ctx.strokeStyle = `rgba(${col},${p.l})`; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(cx + ca * p.r, cy + sa * p.r); ctx.lineTo(cx + ca * (p.r - L), cy + sa * (p.r - L)); ctx.stroke();
        } else {
          // pozadinsko zračenje pada unutra (blijedi tragovi koji se ubrzavaju)
          const k = clamp(1 - (p.r - R) / (Math.max(w, h) * 0.5), 0, 1), L = 4 + k * 10;
          p.v -= dt * 60 * k;
          ctx.strokeStyle = `rgba(150,175,215,${p.l * (0.3 + 0.7 * k)})`; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(cx + ca * p.r, cy + sa * p.r); ctx.lineTo(cx + ca * (p.r + L), cy + sa * (p.r + L)); ctx.stroke();
        }
      });
      ctx.globalCompositeOperation = 'source-over';
      if (hot > 0.5) { const fk = 0.85 + 0.15 * Math.sin(time * 23) * Math.sin(time * 7.3); const g = ctx.createRadialGradient(cx, cy, R, cx, cy, R * 3 * fk); g.addColorStop(0, `rgba(200,220,255,${(hot - 0.5) * 1.2})`); g.addColorStop(1, 'rgba(200,220,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 3 * fk, 0, 7); ctx.fill(); }
      { const g2 = ctx.createRadialGradient(cx, cy, R * 0.98, cx, cy, R * 1.6); g2.addColorStop(0, `rgba(255,190,130,${0.28 * (1 - hot)})`); g2.addColorStop(1, 'rgba(255,190,130,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(cx, cy, R * 1.6, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
      ctx.strokeStyle = `rgba(255,220,180,${0.25 + hot * 0.6})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
      crack += dt;
      if (rate > 20 && crack > 0.12) { crack = 0; X.audio && X.audio.sfx('crackle', { n: Math.min(10, rate / 25), v: 0.6 }); }
      const rs = rsOf(M);
      O.d.textContent = len(2 * rs);
      O.T.textContent = T > 1e4 ? sci(T, 1) + ' K' : T > 0.01 ? nf(T, 2) + ' K' : sci(T, 1) + ' K';
      O.T.classList.toggle('hot', T > 2.725);
      O.t.textContent = years(life);
      O.u.textContent = life > age ? sci(life / age, 1) + ' × starost svemira' : 'manje od starosti svemira';
      const msg = T < 2.725 ? '<b>Hladnija od svemira</b> (pozadinsko zračenje ima 2,7 K): zasad više upija nego što zrači — i raste.'
        : life < age ? '<b>Vruća i brza!</b> Ispari brže nego što je svemir star. Ako su u ranom svemiru nastale takve mini crne rupe, neke bi baš sada mogle nestajati u bljesku gama-zraka.'
        : '<b>Toplija od svemira</b> — zrači više nego što upija i polako se smanjuje.';
      if (cp._m !== msg) { cp._m = msg; cp.innerHTML = msg; }
    });
    return L;
  };

  /* =========================================================
     7) EHT POGLED
     ========================================================= */
  W.eht = function (host, X) {
    const b = el('div', 'wg-bar top');
    const t1 = chip('Oči EHT-a', false); t1.classList.add('go');
    b.appendChild(t1);
    b.appendChild(el('span', 'wg-lbl', 'zumira i mijenja pozadinu'));
    host.appendChild(b);
    const cp = cap(host);
    const TXT0 = 'Odavde je Strijelac A* samo točkica. Uključi <b>oči EHT-a</b>: teleskop zumira milijun puta i „vidi” u radiovalovima.';
    const TXT1 = 'Tanki prsten i disk stapaju se u mutni narančasti prsten oko tamne sjene — baš kao na pravim slikama. Svjetlija strana je ona na kojoj plin juri prema nama.';
    cp.innerHTML = TXT0;
    let on = false, k = 0, raf = 0, live = false;
    const apply = () => {
      const r = X.bh(); if (!r) return;
      r.s.ehtZoom = k < 0.002 ? 0 : sstep(0, 0.55, k);
      r.s.eht = k < 0.002 ? 0 : sstep(0.45, 1, k);
    };
    t1.onclick = () => {
      on = !on;
      t1.textContent = on ? 'Natrag na pravi pogled' : 'Oči EHT-a';
      cp.innerHTML = on ? TXT1 : TXT0;
      X.audio && X.audio.sfx(on ? 'open' : 'close');
      cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    };
    const tick = () => {
      const goal = on && live ? 1 : 0;
      k += (goal - k) * 0.045;
      if (Math.abs(goal - k) < 0.002) k = goal;
      apply();
      if (k !== goal) raf = requestAnimationFrame(tick);
    };
    return {
      start() { live = true; },
      stop() { live = false; if (on) { on = false; t1.textContent = 'Oči EHT-a'; cp.innerHTML = TXT0; } cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
    };
  };

  /* =========================================================
     8) ŠPAGETIFIKACIJA
     ========================================================= */
  W.spaghetti = function (host) {
    const C2 = canvas2d(host, 0.55);
    const b = bar(host);
    b.appendChild(el('span', 'wg-lbl', 'Masa crne rupe'));
    const sl = slider(0.5, 10.6, 0.01, Math.log10(4.3e6)); b.appendChild(sl);
    const O = outs(host, [['m', 'Masa'], ['d', 'Promjer horizonta'], ['tid', 'Plimna sila na horizontu'], ['k', 'Razvlačenje od 10 g počinje']]);
    const cp = cap(host);
    const L = loop((dt, time) => {
      const m = Math.pow(10, +sl.value);
      const rs = rsOf(m * MSUN);
      const Lh = 1.8;
      const tidH = c * c * Lh / (rs * rs) / 9.81;
      const r10 = Math.cbrt(c * c * rs * Lh / (10 * 9.81));
      C2.resize();
      const { ctx, w, h } = C2;
      ctx.fillStyle = '#050302'; ctx.fillRect(0, 0, w, h);
      const cx = w * 0.32, cy = h * 0.5, R = h * 0.2;
      const k = r10 / rs;
      const Rk = R * Math.pow(k, 0.33);
      bhDraw(ctx, cx, cy, R, time, 0.9);
      ctx.setLineDash([6, 5]); ctx.lineWidth = 1.6;
      ctx.strokeStyle = k > 1 ? 'rgba(255,90,78,.9)' : 'rgba(255,90,78,.45)';
      ctx.beginPath(); ctx.arc(cx, cy, Math.min(Rk, w), 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '700 10px "JetBrains Mono", monospace'; ctx.fillStyle = '#ff8f84'; ctx.textAlign = 'center';
      if (k > 1 && Rk < h * 0.48) ctx.fillText('SMRTONOSNA ZONA', cx, cy - Rk - 6);
      // putnik na horizontu
      const px = cx + R + 30, py = cy;
      const st = clamp(1 + Math.log10(1 + tidH / 2) * 1.6, 1, 7);
      const sq = 1 / Math.sqrt(st);
      ctx.save(); ctx.translate(px + 40, py); ctx.rotate(-Math.PI / 2);
      ctx.scale(Math.min(st, 3.2), sq);
      ctx.strokeStyle = st > 2 ? '#ffb35c' : '#f7efe4'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 2.2 / Math.max(sq, 0.3); ctx.lineCap = 'round';
      const wob = st > 2 ? Math.sin(time * 9) * 0.6 : 0;
      ctx.beginPath(); ctx.arc(14, wob, 4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, 0); ctx.moveTo(4, 0); ctx.lineTo(0, -7); ctx.moveTo(4, 0); ctx.lineTo(0, 7); ctx.moveTo(-6, 0); ctx.lineTo(-16, -5); ctx.moveTo(-6, 0); ctx.lineTo(-16, 5); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,230,200,.6)'; ctx.textAlign = 'left'; ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.fillText('TI NA HORIZONTU', px, py + 44);
      ctx.fillText('glava ← → noge', px, py + 57);
      O.m.textContent = (m >= 1e6 ? sci(m, 1) : nf(m, m < 10 ? 1 : 0)) + ' Sunaca';
      O.d.textContent = len(2 * rs);
      O.tid.textContent = tidH > 1e4 || tidH < 0.01 ? sci(tidH, 1) + ' g' : nf(tidH, 1) + ' g';
      O.tid.classList.toggle('hot', tidH > 10);
      O.k.textContent = k > 1 ? len(r10 - rs) + ' prije horizonta' : 'tek unutar horizonta';
      const msg = k > 1 ? `<b>Razvukla bi te prije horizonta.</b> Kod male crne rupe plimne sile ubijaju ${len(r10 - rs)} prije horizonta — nikad ga ne bi ni prešao u komadu.`
        : `<b>Horizont prelaziš neozlijeđen.</b> Kod velike crne rupe plimna sila na horizontu je zanemariva (${tidH < 0.01 ? sci(tidH, 1) : nf(tidH, 2)} g). Razvlačenje dolazi tek duboko unutra.`;
      if (cp._m !== msg) { cp._m = msg; cp.innerHTML = msg; }
    });
    return L;
  };

  window.WIDGETS = W;
})();
