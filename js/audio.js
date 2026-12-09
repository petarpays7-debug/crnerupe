/* =========================================================
   CRNE RUPE — sintetizirani zvuk (Web Audio)
   Galaksija: tihi akord, vjetar leta, svjetlucanje.
   Blizu crne rupe: rezonantni dron (šum kroz češljaste
   rezonatore, kao vjetar kroz golemu cijev), huk diska koji
   kruži oko glave sve brže, beskrajno uzlazni šum napetosti
   (Shepardov efekt) i duboka, zasićena tutnjava.
   Iza horizonta svijet se priguši, a tijelo škripi i stenje
   dok ga plimne sile razvlače; zvuk se doslovno razdvaja
   lijevo-desno. Na singularnosti: udah, udar, tišina.
   Sve nastaje u kodu — bez snimki.
   ========================================================= */
(function () {
  'use strict';
  let ctx = null, master = null, comp = null, verbIn = null, bigIn = null;
  let amb = null;
  const A = { on: false };
  const B = {};
  // glasnoće slojeva (prije kompresora)
  const LV = { pad: 1, drone: 0.01, roar: 0.55, shep: 0.8, sub: 0.22, body: 1, groan: 0.9, creak: 2.2, whine: 0.35 };

  const c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const sstep = (a, b, x) => { const t = c01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- gradivni blokovi ---------- */
  function noiseBuffer(sec, type, ch = 1) {
    const n = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(ch, n, ctx.sampleRate);
    for (let c = 0; c < ch; c++) {
      const d = b.getChannelData(c);
      let last = 0, b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else if (type === 'pink') { b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
        else d[i] = w;
      }
      // mekani spoj kraja i početka petlje
      const f = Math.min(2048, n >> 3);
      for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; }
    }
    return b;
  }
  function impulse(sec, decay, dark) {
    const n = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        let w = Math.random() * 2 - 1;
        if (dark) { const a = 0.08 + 0.5 * Math.pow(1 - i / n, 3); lp += (w - lp) * a; w = lp * 2.2; }
        d[i] = w * Math.pow(1 - i / n, decay);
      }
    }
    return b;
  }
  const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  function filt(type, f, q) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; return b; }
  function pan(v) { const p = ctx.createStereoPanner(); p.pan.value = v; return p; }
  function loopSrc(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * buf.duration); return s; }
  function shaper(drive) {
    const n = 2048, c = new Float32Array(n), t = Math.tanh(drive);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(x * drive) / t; }
    const w = ctx.createWaveShaper(); w.curve = c; w.oversample = '2x'; return w;
  }
  // češljasti rezonator: šum ulazi, izlazi ton s prirodnim alikvotima (kao zrak u cijevi)
  function comb(input, f, fb, damp) {
    const d = ctx.createDelay(1); d.delayTime.value = 1 / f;
    // Q niskopropusnog filtra u Web Audiu je u dB: −6 dB = bez izbočine, pa petlja ostaje stabilna
    const lp = filt('lowpass', damp, -6);
    const g = gain(fb);
    input.connect(d); d.connect(lp); lp.connect(g); g.connect(d);
    return d;
  }

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = gain(0);
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.006; comp.release.value = 0.25;
    master.connect(comp); comp.connect(ctx.destination);
    const verb = ctx.createConvolver(); verb.buffer = impulse(4.5, 2.6);
    verbIn = gain(0.6); verbIn.connect(verb); verb.connect(master);
    const big = ctx.createConvolver(); big.buffer = impulse(8, 2.4, true);
    bigIn = gain(0.7); bigIn.connect(big); big.connect(master);

    B.white = noiseBuffer(4, 'white', 2);
    B.pink = noiseBuffer(6, 'pink', 2);
    B.brown = noiseBuffer(6, 'brown');
    B.pinkM = noiseBuffer(5, 'pink');
    B.click = (() => {
      const n = Math.floor(ctx.sampleRate * 0.006), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.18));
      return b;
    })();

    // sve stalne slojeve vodi "život" (na singularnosti se presiječe)
    const lifeG = gain(1); lifeG.connect(master);
    // vanjski svijet: iza horizonta se priguši
    const worldF = filt('lowpass', 18000, 0.5);
    const worldG = gain(1); worldG.connect(worldF); worldF.connect(lifeG);
    const worldV = gain(0.45); worldF.connect(worldV); worldV.connect(verbIn);
    // tijelo: blizu, neprigušeno
    const bodyG = gain(0); bodyG.connect(lifeG);
    const bodyV = gain(0.3); bodyG.connect(bodyV); bodyV.connect(verbIn);

    // ---- galaksija: akord ----
    const padF = filt('lowpass', 700, 0.7);
    const padG = gain(0);
    padF.connect(padG); padG.connect(worldG); padG.connect(verbIn);
    const base = [55, 82.41, 110, 164.8, 220];
    const oscs = base.map((f, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f;
      o.detune.value = (i - 2) * 4;
      const g = gain([0.5, 0.32, 0.28, 0.16, 0.08][i]);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05 + i * 0.023;
      const lg = gain(0.12);
      lfo.connect(lg); lg.connect(g.gain); lfo.start();
      o.connect(g); g.connect(padF); o.start();
      return o;
    });
    // vjetar leta
    const windF = filt('bandpass', 500, 0.9);
    const windG = gain(0);
    loopSrc(B.pinkM).connect(windF); windF.connect(windG); windG.connect(worldG);
    // svjetlucanje
    const shF = filt('highpass', 1800);
    const shG = gain(0);
    [1318.5, 1760, 1975.5, 2637].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = gain(0);
      const l = ctx.createOscillator(); l.frequency.value = 0.07 + i * 0.05;
      const lg = gain(0.05);
      l.connect(lg); lg.connect(g.gain); l.start();
      o.connect(g); g.connect(shF); o.start();
    });
    shF.connect(shG); shG.connect(verbIn);

    // ---- blizu: rezonantni dron ----
    const dIn = filt('lowpass', 650, 0.5); loopSrc(B.pinkM).connect(dIn);
    const droneG = gain(0); droneG.connect(worldG);
    const DR = [55, 82.41, 110, 130.81].map((f, i) => {
      const g = gain(0.6); dIn.connect(g);
      const d = comb(g, f, [0.993, 0.99, 0.987, 0.983][i], 1700 - i * 220);
      const o = gain([1, 0.75, 0.55, 0.4][i]);
      const p = pan([-0.4, 0.35, -0.15, 0.5][i]);
      d.connect(o); o.connect(p); p.connect(droneG);
      return { g, d, f };
    });

    // ---- huk akrecijskog diska: kruži oko glave ----
    const orbit = ctx.createOscillator(); orbit.frequency.value = 0.04; orbit.start();
    const roarG = gain(0); roarG.connect(worldG);
    const rAM = gain(0.7); rAM.connect(roarG);
    const r1 = filt('bandpass', 300, 0.8), r2 = filt('bandpass', 1150, 1.4);
    loopSrc(B.pink).connect(r1); loopSrc(B.white).connect(r2);
    const r2g = gain(0.22); r2.connect(r2g);
    const p1 = pan(0), p2 = pan(0);
    r1.connect(p1); r2g.connect(p2); p1.connect(rAM); p2.connect(rAM);
    const lp1 = gain(0.85), lp2 = gain(-0.65);
    orbit.connect(lp1); lp1.connect(p1.pan); orbit.connect(lp2); lp2.connect(p2.pan);
    const ld = gain(420); orbit.connect(ld); ld.connect(r1.detune); ld.connect(r2.detune);   // Doppler
    const la = gain(0.3); orbit.connect(la); la.connect(rAM.gain);

    // ---- napetost: beskrajni uzlazni šum ----
    const shpG = gain(0); shpG.connect(lifeG);
    const shpV = gain(0.5); shpG.connect(shpV); shpV.connect(verbIn);
    const shpSrc = loopSrc(B.pink);
    const SH = [];
    for (let i = 0; i < 6; i++) { const f = filt('bandpass', 100, 13); const g = gain(0); shpSrc.connect(f); f.connect(g); g.connect(shpG); SH.push({ f, g, x: -1 }); }

    // ---- tutnjava: šum kroz zasićenje + niski ton (osjeti se i iza horizonta) ----
    const subG = gain(0); subG.connect(lifeG);
    const sn = filt('lowpass', 85, 0.7); loopSrc(B.brown).connect(sn);
    const snPre = gain(2.2), snSh = shaper(2.5), snLp = filt('lowpass', 340, 0.6);
    sn.connect(snPre); snPre.connect(snSh); snSh.connect(snLp); snLp.connect(subG);
    const sub = ctx.createOscillator(); sub.frequency.value = 33; sub.start();
    const subO = gain(0.35); sub.connect(subO); subO.connect(subG);

    // ---- tijelo: stenjanje (rezonancije koje klize prema dolje) ----
    const grIn = filt('highpass', 45, 0.7); loopSrc(B.pinkM).connect(grIn);
    const grBus = gain(3.5), grSh = shaper(2.2), grOut = gain(LV.groan);
    grBus.connect(grSh); grSh.connect(grOut); grOut.connect(bodyG);
    const GR = [64, 97, 143].map((f, i) => {
      const b = filt('bandpass', f, 22), g = gain(0), p = pan([-0.5, 0.5, 0][i]);
      grIn.connect(b); b.connect(g); g.connect(p); p.connect(grBus);
      return { b, g, p, f };
    });
    // ---- tijelo: škripa (trzaji "zapni-pusti" kroz drvene/metalne rezonancije) ----
    const crIn = gain(1), crPan = pan(0), crOut = gain(LV.creak);
    const CR = [233, 377, 611, 989, 1597].map((f, i) => {
      const b = filt('bandpass', f, 34), g = gain([1, 0.8, 0.6, 0.4, 0.25][i]);
      crIn.connect(b); b.connect(g); g.connect(crPan);
      return { b, f };
    });
    crPan.connect(crOut); crOut.connect(bodyG);
    // ---- tijelo: zviždanje napetosti, razdvaja se lijevo-desno ----
    const whG = gain(0); whG.connect(bodyG);
    const wSrc = loopSrc(B.white);
    const W1 = filt('bandpass', 1600, 18), W2 = filt('bandpass', 1610, 18);
    const wp1 = pan(-0.2), wp2 = pan(0.2);
    wSrc.connect(W1); wSrc.connect(W2); W1.connect(wp1); W2.connect(wp2); wp1.connect(whG); wp2.connect(whG);

    amb = { lifeG, worldF, bodyG, padF, padG, oscs, base, windF, windG, shG, droneG, DR, orbit, roarG, shpG, SH, subG, sub, subO, sn, GR, crPan, crIn, CR, whG, W1, W2, wp1, wp2 };
  }

  const set = (p, v, t = 0.25) => { if (p) p.setTargetAtTime(v, ctx.currentTime, t); };

  A.toggle = function () {
    init();
    if (!ctx) return false;
    A.on = !A.on;
    if (ctx.state === 'suspended') ctx.resume();
    set(master.gain, A.on ? 0.9 : 0, 0.4);
    // ugašen zvuk ne troši bateriju
    if (!A.on) setTimeout(() => { if (!A.on && ctx.state === 'running') ctx.suspend(); }, 900);
    return A.on;
  };
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (A.on) ctx.resume();
  });

  let duck = 1, duckT = 0, voided = false, voidAt = 0;
  let last = 0, nextGroan = 0, nextCreak = 0, nextBreath = 0, nextSub = 0, shPh = 0;

  function creak(t0, st, k) {
    const n = 5 + Math.floor(rnd(0, 16) * (0.5 + st));
    let per = rnd(0.007, 0.024), t = t0;
    const vol = rnd(0.45, 1);
    amb.crPan.pan.setValueAtTime(rnd(-1, 1) * (0.25 + 0.7 * st), t0);
    amb.CR.forEach((c) => c.b.frequency.setValueAtTime(c.f * k * rnd(0.93, 1.07), t0));
    for (let j = 0; j < n; j++) {
      const s = ctx.createBufferSource(); s.buffer = B.click;
      const g = gain(vol * Math.sin(Math.PI * (j + 0.5) / n) * rnd(0.45, 1));
      s.connect(g); g.connect(amb.crIn); s.start(t);
      t += per * rnd(0.75, 1.3); per *= rnd(0.97, 1.07);
    }
  }

  A.update = function (p) {
    if (!ctx || !A.on || !amb) return;
    const now = ctx.currentTime;
    if (now - last < 0.08) return;
    const dt = Math.min(0.5, now - last);
    last = now;
    const s = p.s, r = p.r, post = p.post || 0;
    const gal = s > 4.3, inside = r < 1;
    const near = c01((3.2 - s) / 3.2);                 // 0 daleko … 1 horizont
    const disk = sstep(1.7, 0.3, s);                   // huk diska
    const stretch = inside ? sstep(0.09, 0.012, r) : 0; // špagetifikacija
    const crush = inside ? sstep(0.03, 0.007, r) : 0;   // posljednji trenuci
    const sp = Math.min(1, p.speed * 0.6);
    const k = 1 - 0.4 * stretch - 0.15 * crush;         // razvlačenje spušta visinu
    if (duckT && now > duckT) { duck = 1; duckT = 0; }
    if (voided && r > 0.012) voided = false;
    const live = (voided ? 0 : 1) * (1 - post);

    // presijecanje na singularnosti, povratak u epilogu ili pri povratku gore
    if (!(voided && now < voidAt + 0.15)) set(amb.lifeG.gain, voided && post < 0.03 ? 0 : 1, voided ? 0.05 : 1.2);
    // iza horizonta vanjski svijet zvuči prigušeno i daleko
    set(amb.worldF.frequency, post > 0.03 ? 2600 : inside ? lerp(900, 240, stretch) * (1 - 0.4 * crush) : 18000, inside ? 0.35 : 0.8);

    // galaksija
    const padK = gal ? 0.11 : 0.09 * (1 - sstep(0.1, 0.6, near));
    set(amb.padG.gain, (padK * live + post * 0.08) * duck * LV.pad, 0.8);
    set(amb.padF.frequency, gal ? 900 : post > 0.03 ? 600 : 700 - near * 300, 0.5);
    set(amb.windG.gain, gal ? (0.02 + sp * 0.16) * duck : 0.008 * live, 0.2);
    set(amb.windF.frequency, 260 + sp * 1400, 0.2);
    set(amb.shG.gain, gal ? 0.5 : post * 0.2, 0.8);

    // rezonantni dron: diše i spušta se kad te razvlači
    const droneK = sstep(2.8, 0.9, s) * (inside ? 0.75 : 1);
    set(amb.droneG.gain, droneK * live * duck * LV.drone, 0.8);
    amb.DR.forEach((d) => set(d.d.delayTime, 1 / (d.f * k), 0.7));
    if (now > nextBreath) { nextBreath = now + rnd(1.4, 3.4); amb.DR.forEach((d) => set(d.g.gain, rnd(0.3, 1), rnd(0.7, 1.8))); }

    // disk kruži sve brže kako se približavaš
    const orbitHz = inside ? 0.45 : Math.min(0.9, 2.2 / Math.pow(Math.max(r, 1), 1.5));
    set(amb.orbit.frequency, Math.max(0.03, orbitHz), 0.9);
    set(amb.roarG.gain, disk * (inside ? 0.55 : 1) * live * duck * LV.roar, 0.5);

    // napetost: uzlazna spirala koja nikad ne stiže na vrh
    const tension = inside ? 0.3 + 0.4 * stretch + 0.6 * crush : sstep(2.3, 0, s) * 0.65;
    const rate = 0.07 + 0.16 * near + (inside ? 0.22 + 0.5 * stretch + 0.8 * crush : 0) + sp * 0.08;
    shPh = (shPh + rate * dt) % 6;
    amb.SH.forEach((b, i) => {
      const x = ((i + shPh) % 6) / 6;
      const f = 70 * Math.pow(2, x * 6);
      if (x < b.x) b.f.frequency.setValueAtTime(f, now); else set(b.f.frequency, f, 0.05);
      b.x = x;
      const a = 0.5 - 0.5 * Math.cos(2 * Math.PI * x);
      set(b.g.gain, a * a, 0.06);
    });
    set(amb.shpG.gain, tension * live * LV.shep, 0.4);

    // tutnjava
    const subK = inside ? 0.6 + 0.25 * stretch + 0.6 * crush : sstep(1.3, 0, s) * 0.65;
    set(amb.subG.gain, subK * live * (0.55 + 0.45 * duck) * LV.sub, 0.4);
    set(amb.sn.frequency, 70 + 60 * crush, 0.4);
    set(amb.sub.frequency, 33 * (inside ? 0.88 : 1) * (1 - 0.25 * crush), 0.8);
    if (now > nextSub) { nextSub = now + rnd(1.5, 3); set(amb.subO.gain, rnd(0.2, 0.45), rnd(0.6, 1.5)); }

    // tijelo
    const bodyK = stretch * live;
    set(amb.bodyG.gain, bodyK * LV.body, 0.3);
    if (bodyK > 0.02 && now > nextGroan) {
      const d = amb.GR[(Math.random() * 3) | 0];
      const dur = rnd(0.6, 1.6) * (1 - 0.35 * stretch);
      const f1 = d.f * k * rnd(1.1, 1.3), f2 = d.f * k * rnd(0.7, 0.88);
      d.b.frequency.cancelScheduledValues(now); d.b.frequency.setValueAtTime(f1, now); d.b.frequency.exponentialRampToValueAtTime(f2, now + dur);
      d.g.gain.cancelScheduledValues(now); d.g.gain.setTargetAtTime(rnd(0.55, 1), now, dur * 0.2); d.g.gain.setTargetAtTime(0, now + dur * 0.55, dur * 0.25);
      d.p.pan.setValueAtTime(rnd(-1, 1) * (0.3 + 0.6 * stretch), now);
      nextGroan = now + rnd(0.25, 1.5) * (1.25 - stretch);
    }
    if (bodyK > 0.02 && now > nextCreak) {
      creak(now + rnd(0, 0.06), stretch, k);
      nextCreak = now + rnd(0.15, 1.1) * (1.3 - stretch) * (1 - 0.6 * crush);
    }
    const wf = 1600 + 1400 * stretch + 400 * crush;
    set(amb.W1.frequency, wf, 0.3);
    set(amb.W2.frequency, wf * (1.004 + 0.02 * stretch), 0.3);
    set(amb.wp1.pan, -0.2 - 0.75 * stretch, 0.3);
    set(amb.wp2.pan, 0.2 + 0.75 * stretch, 0.3);
    set(amb.whG.gain, stretch * stretch * live * LV.whine, 0.3);
  };

  /* ---------- zvučni efekti ---------- */
  function env(g, t0, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }
  function tone(f, t0, dur, type = 'sine', vol = 0.2, wet = 0.3, f2) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const g = ctx.createGain();
    env(g, t0, 0.01, vol, dur);
    o.connect(g); g.connect(master);
    if (wet) { const w = gain(wet); g.connect(w); w.connect(verbIn); }
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(t0, dur, f0, f1, vol, type = 'lowpass', q = 0.8) {
    const s = ctx.createBufferSource(); s.buffer = B.white; s.loop = true;
    const f = filt(type, f0, q);
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain();
    s.connect(f); f.connect(g); g.connect(master);
    const w = gain(0.5); g.connect(w); w.connect(verbIn);
    return { s, g };
  }
  // udar: niski ton koji pada kroz zasićenje (fizički, ne čisti sinus) + šum koji tamni + dugi tamni odjek
  function impact(t0, o) {
    const dur = o.dur;
    const os = ctx.createOscillator(); os.type = 'sine';
    os.frequency.setValueAtTime(o.f0, t0); os.frequency.exponentialRampToValueAtTime(o.f1 * 1.6, t0 + dur * 0.12); os.frequency.exponentialRampToValueAtTime(o.f1, t0 + dur * 0.6);
    const pre = gain(2.6), sh = shaper(3), lp = filt('lowpass', 420, 0.7), g = gain(0);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(o.vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    os.connect(pre); pre.connect(sh); sh.connect(lp); lp.connect(g); g.connect(master);
    const gw = gain(0.3 * o.wet); g.connect(gw); gw.connect(bigIn);
    os.start(t0); os.stop(t0 + dur + 0.1);
    const ns = ctx.createBufferSource(); ns.buffer = B.white; ns.loop = true;
    const nf = filt('lowpass', o.bright, 0.6);
    nf.frequency.setValueAtTime(o.bright, t0); nf.frequency.exponentialRampToValueAtTime(70, t0 + dur * 0.5);
    const nsh = shaper(2), ng = gain(0);
    ng.gain.setValueAtTime(0.0001, t0); ng.gain.exponentialRampToValueAtTime(o.noise, t0 + 0.006); ng.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.55);
    ns.connect(nf); nf.connect(nsh); nsh.connect(ng); ng.connect(master);
    const nw = gain(o.wet); ng.connect(nw); nw.connect(bigIn);
    ns.start(t0, Math.random() * 2); ns.stop(t0 + dur);
  }
  // udah: šum koji naraste i naglo se prekine (kao odjek pušten unatrag)
  function swell(t0, dur, f0, f1, vol) {
    const s = ctx.createBufferSource(); s.buffer = B.white; s.loop = true;
    const f = filt('bandpass', f0, 0.8);
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = gain(0);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.96); g.gain.linearRampToValueAtTime(0, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master);
    const w = gain(0.6); g.connect(w); w.connect(verbIn);
    s.start(t0, Math.random() * 2); s.stop(t0 + dur + 0.05);
  }

  A.sfx = function (name, opt) {
    if (!ctx || !A.on) return;
    const t = ctx.currentTime + 0.01;
    switch (name) {
      case 'tick': tone(1400, t, 0.05, 'sine', 0.05, 0.1); break;
      case 'open': tone(392, t, 0.6, 'sine', 0.07, 0.6); tone(587.3, t + 0.05, 0.7, 'sine', 0.05, 0.6); break;
      case 'close': tone(523, t, 0.18, 'sine', 0.05, 0.2, 300); break;
      case 'ok': tone(659, t, 0.15, 'sine', 0.09, 0.3); tone(988, t + 0.09, 0.3, 'sine', 0.08, 0.4); break;
      case 'bad': tone(180, t, 0.3, 'sawtooth', 0.05, 0.1, 120); break;
      case 'discover': [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, t + i * 0.07, 0.8, 'sine', 0.05, 0.8)); break;
      case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, t + i * 0.09, 0.9, 'triangle', 0.06, 0.7)); break;
      case 'whoosh': { const n = noise(t, 1.2, 300, 3000, 0.3, 'bandpass', 1.2); env(n.g, t, 0.5, 0.25, 0.7); n.s.start(t); n.s.stop(t + 1.3); break; }
      case 'boom': impact(t, { f0: 80, f1: 20, dur: 3.6, vol: 0.85, noise: 0.8, bright: 7000, wet: 0.9 }); break;
      case 'collapse': swell(t, 0.9, 3200, 160, 0.2); break;
      case 'horizon':
        // udar u trenutku prelaska, zatim sve postaje prigušeno i daleko
        impact(t, { f0: 74, f1: 22, dur: 3.4, vol: 0.85, noise: 0.35, bright: 2400, wet: 0.9 });
        swell(t + 0.05, 0.5, 5000, 400, 0.12);
        duck = 0.25; duckT = ctx.currentTime + 4;
        break;
      case 'singularity': {
        // udah → udar → tišina; dugi tamni odjek u praznini
        const T = t + 0.5;
        swell(t, 0.5, 220, 7500, 0.42);
        voided = true; voidAt = T;
        const L = amb.lifeG.gain;
        L.cancelScheduledValues(t); L.setValueAtTime(L.value, t); L.linearRampToValueAtTime(L.value, T - 0.03); L.linearRampToValueAtTime(0, T);
        impact(T, { f0: 115, f1: 14, dur: 3.6, vol: 1, noise: 0.75, bright: 9000, wet: 0.6 });
        break;
      }
      case 'crackle': {
        const k = (opt && opt.n) || 6;
        for (let i = 0; i < k; i++) tone(2000 + Math.random() * 5000, t + Math.random() * 0.25, 0.015, 'square', 0.02 * ((opt && opt.v) || 1), 0.2);
        break;
      }
      case 'bh': impact(t, { f0: 70, f1: 26, dur: 2.2, vol: 0.55, noise: 0.18, bright: 1300, wet: 0.7 }); break;
      case 'lens': tone(330, t, 0.9, 'sine', 0.05, 0.8, 660); break;
      default: break;
    }
  };

  // cvrkut gravitacijskih valova: f(t) ∝ (T − t)^(−3/8), A ∝ f^(2/3), pa titranje nakon spajanja
  A.chirp = function (dur = 3.2, f0 = 32, f1 = 280) {
    if (!ctx || !A.on) return;
    const t0 = ctx.currentTime + 0.05;
    const o = ctx.createOscillator(); o.type = 'sine';
    const o2 = ctx.createOscillator(); o2.type = 'triangle';
    const g = gain(0);
    const g2 = gain(0.25);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(master);
    const w = gain(0.25); g.connect(w); w.connect(verbIn);
    const N = 80, Tc = dur * 1.003;
    for (let i = 0; i <= N; i++) {
      const tt = (i / N) * dur;
      const f = Math.min(f1, f0 * Math.pow(1 - tt / Tc, -3 / 8));
      o.frequency.setValueAtTime(f, t0 + tt);
      o2.frequency.setValueAtTime(f * 2, t0 + tt);
      g.gain.setValueAtTime(Math.min(0.55, 0.04 * Math.pow(f / f0, 2 / 3) * 1.4), t0 + tt);
    }
    o.frequency.setValueAtTime(f1, t0 + dur);
    o.frequency.exponentialRampToValueAtTime(f1 * 1.15, t0 + dur + 0.35);
    g.gain.setValueAtTime(0.5, t0 + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.45);
    o.start(t0); o2.start(t0); o.stop(t0 + dur + 0.6); o2.stop(t0 + dur + 0.6);
  };

  A._LV = LV;
  window.AUDIO = A;
})();
