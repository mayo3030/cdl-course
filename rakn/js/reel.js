// reel.js: short films of the rig, worked out in the simulator. The cards, the exercise screens and the mistake lessons all play them.
if (typeof require !== 'undefined' && typeof Plans === 'undefined') { globalThis.Plans = require('./plans.js'); }
const Reel = (() => {
  const D = Math.PI / 180, FAST = 13, SPIN = 640, R = -1, F = 1, at = (x, y, a, b) => ({ x, y, a: a * D, b: b * D });

  // A film is a list of moments {t, x, y, a, b, w (wheel), k (step), dir, ...}. cut = jump to a new scene here.
  function film(site, goal) { const f = []; return { site, goal, f, T: 0, end: 'ok' }; }
  const put = (m, q, w, o) => m.f.push({ t: m.T, x: q.x, y: q.y, a: q.a, b: q.b, w, ...o });
  function hold(m, q, w, sec, o) { put(m, q, w, o); m.T += sec; put(m, q, w, o); }
  function run(m, q, w, steps, o = {}) { // steps = [{dir, wheel, len}]; stops at the first contact when o.solids is given
    steps.forEach((s, k) => {
      if (m.end !== 'ok') return; const tag = { k: k + (o.k0 || 0), dir: s.dir, ...(o.tag || {}) }, from = w, n = Math.max(6, Math.round(Math.abs(s.wheel - from) / 32)), each = Math.max(0.35, Math.abs(s.wheel - from) / SPIN) / n;
      if (o.ask && k >= o.ask) hold(m, q, w, 1.5, { ...tag, ask: true });
      for (let i = 1; i <= n; i++) { put(m, q, w, tag); w = from + (s.wheel - from) * i / n; m.T += each; } put(m, q, w, tag);
      const c = Math.round(s.len / Rig.DS); for (let i = 1; i <= c; i++) { const was = Rig.copy(q); if (o.live) w = Rig.advise(o.live, Math.min(i, o.live.pts.length - 2), q); Rig.step(q, s.dir * Rig.DS, w); m.T += Rig.DS / (s.fast ? 27 : o.v || FAST);
        if (o.solids) { const b = Math.abs(Rig.bend(q)), hit = Rig.hits(q, o.solids); if (hit || (b > Rig.JACK && b > Math.abs(Rig.bend(was)))) { Object.assign(q, was); m.end = hit ? 'hit' : 'jack'; const g = hit && Rig.nearest(q, o.solids); m.spot = hit ? { x: (g.ax + g.bx) / 2, y: (g.ay + g.by) / 2 } : { x: q.x + 6 * Math.cos(q.a), y: q.y + 6 * Math.sin(q.a) }; put(m, q, w, tag); return; } }
        if (i % 3 === 0 || i === c) put(m, q, w, tag); }
    });
    return w;
  }
  const done = (m, q, w, sec, o) => { hold(m, q, w, sec, { ...(m.f.length ? { k: m.f[m.f.length - 1].k, dir: m.f[m.f.length - 1].dir } : {}), last: m.end, ...o }); return m; };
  const stepsOf = p => p.steps.map(s => ({ dir: s.dir, wheel: s.wheel, len: s.len, fast: s.fast })), fwd = (q, s) => ({ ...q, x: q.x + s * Math.cos(q.a), y: q.y + s * Math.sin(q.a) });

  function plan(id, blind, o = {}, full) { // the right way to do one situation
    const p = Plans.make(id, blind, full), m = film(p.site, p.goal), q = Rig.copy(p.start); let w = 0; m.L = p; hold(m, q, 0, 0.5, { k: 0, dir: p.steps[0].dir }); if (p.live) w = run(m, q, 0, stepsOf(p), { live: p.path }); else w = run(m, q, 0, stepsOf(p), o); return done(m, q, w, 1.5);
  }
  const DOCK = Sites.list.d90, PAD = Sites.list.pad, LANE = Sites.list.lane;
  const DRILL = {
    turn() { const m = film(PAD, null), q = at(0, 8, -90, -90); let w = 0; for (const z of [180, -180, 360, 0]) { const n = 26, from = w; for (let i = 1; i <= n; i++) { put(m, q, w, { z, view: 'front' }); w = from + (z - from) * (0.5 - 0.5 * Math.cos(Math.PI * i / n)); m.T += 0.045 + Math.abs(z - from) / 540 * 0.02; } hold(m, q, w, 0.9, { z, view: 'front' }); } return m; },
    hand() { const m = film(PAD, null); for (const s of [1, -1]) { const q = at(0, -13.6, -90, -90), z = Rig.copy(q); for (let i = 0; i < 80; i++) Rig.step(z, -Rig.DS, -440 * s); const spot = Rig.tail(z), tag = { spot, side: s, dir: R }; put(m, q, 0, { ...tag, cut: true }); hold(m, q, 0, 0.6, tag); const w = run(m, q, 0, [{ dir: R, wheel: -420 * s, len: 20 }], { tag, v: 9 }); hold(m, q, w, 1.1, tag); } return m; },
    stop() { const m = film(DOCK, DOCK.goal), q = at(DOCK.goal.x + 34 - Rig.TRACTOR.x1, 30, 0, 0); hold(m, q, 0, 0.5, { dir: R }); run(m, q, 0, [{ dir: R, wheel: 0, len: 22 }], { v: 10 }); run(m, q, 0, [{ dir: R, wheel: 0, len: 11.2 }], { v: 4.6 }); return done(m, q, 0, 1.6); },
    hold() { const m = film(PAD, null), q = at(-26, -18, -90, -120); hold(m, q, 178, 0.4, { dir: R }); run(m, q, 178, [{ dir: R, wheel: 178, len: 76 }], { v: 11 }); return done(m, q, 178, 0.9); },
    mirror() { const m = film(LANE, LANE.goal); for (const b of [10, 0, -10]) { const q = at(b * 0.12, -32, -90, -90 - b), tag = { view: 'cab', side: Math.sign(b), dir: R }; put(m, q, 0, { ...tag, cut: true }); hold(m, q, 0, 1.9, tag); } return m; },
    choose() { return plan('dock', false, { ask: 2 }); },
    when() { const p = Plans.make('a45'), m = film(p.site, p.goal), q = fwd(p.start, 20); hold(m, q, 0, 0.4, { dir: R, k: 0 }); run(m, q, 0, [{ dir: R, wheel: 0, len: 20 }], { v: 10 }); const w = run(m, q, 0, stepsOf(p), { ask: 0.5 }); return done(m, q, w, 1.4); },
  };
  const kept = {}, once = (k, f) => kept[k] || (kept[k] = f());
  const of = (id, blind, full) => once(id + (blind ? '-b' : '') + (full ? '+' : ''), () => DRILL[id] ? DRILL[id]() : ['where', 'mark', 'count', 'look'].includes(id) ? Mark.demo(id) : plan(id, blind, {}, full));

  // ---------- the same mistake, as the simulator plays it out ----------
  function bad(id, change) { const p = Plans.make(id), m = film(p.site, p.goal), c = change(p, stepsOf(p)), q = Rig.copy(c.start || p.start); hold(m, q, 0, 0.5, { k: 0, dir: c.steps[0].dir }); const w = run(m, q, 0, c.steps, { solids: p.solids }); return done(m, q, w, 1.9); }
  const grow = (st, i, d) => st.map((s, j) => j === i ? { ...s, len: s.len + d } : s), times = (st, k) => st.map(s => ({ ...s, wheel: s.wheel * k }));
  const WRONG = {
    flip: () => Object.assign(bad('a45', (p, s) => ({ steps: [{ ...s[0], wheel: -s[0].wheel, len: 22 }] })), { end: 'away' }), short: () => bad('a45', (p, s) => ({ steps: times(s, 0.8) })), long: () => bad('a45', (p, s) => ({ steps: times(s, 1.2) })), loose: () => bad('a45', (p, s) => ({ steps: [s[0], { ...s[1], wheel: s[1].wheel * 0.62 }, s[2]] })),
    kearly: () => bad('a45', (p, s) => ({ start: fwd(p.start, 7), steps: s })), klate: () => bad('a45', (p, s) => ({ start: fwd(p.start, -8), steps: s })), fearly: () => bad('a45', (p, s) => ({ steps: grow(s, 0, -6) })), flate: () => bad('a45', (p, s) => ({ steps: grow(s, 0, 11) })), slate: () => bad('a45', (p, s) => ({ steps: grow(s, 1, 14) })), searly: () => bad('a45', (p, s) => ({ steps: grow(s, 1, -9) })),
    off: () => Object.assign(bad('shift', () => ({ steps: [{ dir: R, wheel: 0, len: 3 }] })), { end: 'off' }), nose: () => bad('street', (p, s) => ({ steps: grow(s, 2, 7) })), cut: () => bad('shift', () => ({ steps: [{ dir: F, wheel: 500, len: 45 }] })), nopull: () => bad('pull', (p, s) => ({ steps: [{ dir: R, wheel: 0, len: 40 }] })), grow: () => bad('jack', () => ({ steps: [{ dir: R, wheel: 0, len: 40 }] })), over: () => bad('straight', () => ({ steps: [{ dir: R, wheel: 0, len: 26 }, { dir: R, wheel: 240, len: 14 }, { dir: R, wheel: -240, len: 14 }, { dir: R, wheel: 240, len: 14 }, { dir: R, wheel: -240, len: 14 }] })),
    invert: () => bad('straight', () => ({ steps: [{ dir: R, wheel: 0, len: 14 }, { dir: R, wheel: 90, len: 60 }] })), small: () => bad('straight', () => ({ steps: [{ dir: R, wheel: 0, len: 90 }] })),
    startshort: () => Mark.wrong(-7), startlong: () => Mark.wrong(7), startnear: () => Mark.wrong(0, -4), blindset: () => Mark.wrong(-12),
    late() { const m = film(DOCK, DOCK.goal), q = at(DOCK.goal.x + 34 - Rig.TRACTOR.x1, 30, 0, 0); hold(m, q, 0, 0.5, { dir: R }); run(m, q, 0, [{ dir: R, wheel: 0, len: 34.6 }], { v: 10 }); m.end = 'hit'; m.spot = Rig.tail(q); return done(m, q, 0, 1.7); },
    early() { const m = film(DOCK, DOCK.goal), q = at(DOCK.goal.x + 34 - Rig.TRACTOR.x1, 30, 0, 0); hold(m, q, 0, 0.5, { dir: R }); run(m, q, 0, [{ dir: R, wheel: 0, len: 26 }], { v: 8 }); m.end = 'short'; return done(m, q, 0, 1.9); },
  };
  const RIGHT = { startshort: 'count', startlong: 'mark', startnear: 'mark', blindset: 'look', nopull: 'pull', grow: 'jack', off: 'shift', cut: 'shift', nose: 'street', invert: 'straight', over: 'straight', small: 'straight', late: 'stop', early: 'stop' };
  const wrong = code => once('!' + code, WRONG[code] || WRONG.kearly), right = code => of(RIGHT[code] || 'a45');
  function tape(site, goal, hist, end, spot) { // the driver's own tape, played back
    const m = film(site, goal); hist.forEach((h, i) => { if (i) { const p = hist[i - 1].q; m.T += Math.max(0.03, Math.hypot(h.q.x - p.x, h.q.y - p.y) / 9 + Math.abs(h.w - hist[i - 1].w) / 900); } put(m, h.q, h.w, { dir: i && (h.q.x - hist[i - 1].q.x) * Math.cos(h.q.a) + (h.q.y - hist[i - 1].q.y) * Math.sin(h.q.a) > 0 ? 1 : -1 }); }); m.end = end; m.spot = spot; const l = hist[hist.length - 1]; return done(m, l.q, l.w, 1.8);
  }

  function slip(L, hist, ghosts, end, spot) { // the last stretch before a contact, with the outline of where the rig should have been
    const m = film(L.site, L.goal); hist.forEach((h, i) => { if (i) { const p = hist[i - 1].q; m.T += Math.max(0.03, Math.hypot(h.q.x - p.x, h.q.y - p.y) / 9 + Math.abs(h.w - hist[i - 1].w) / 900); } put(m, h.q, h.w, { ghost: ghosts[i] || null, dir: i && (h.q.x - hist[i - 1].q.x) * Math.cos(h.q.a) + (h.q.y - hist[i - 1].q.y) * Math.sin(h.q.a) > 0 ? 1 : -1 }); }); m.end = end; m.spot = spot; const l = hist[hist.length - 1]; return done(m, l.q, l.w, 2.2, { ghost: ghosts[hist.length - 1] || null });
  }
  function path(L, q0, pts) { const m = film(L.site, L.goal); hold(m, q0, 0, 0.8, { dir: pts[0] ? pts[0].dir : -1 }); pts.forEach((p, i) => { m.T += Rig.DS / 13; if (i && pts[i - 1].dir !== p.dir) m.T += 0.6; if (i % 3 === 0 || i === pts.length - 1) put(m, p, p.wheel, { dir: p.dir, say: p.dir > 0 ? 'اطلع لقدام' : 'وارجع' }); }); const l = pts[pts.length - 1]; hold(m, l, l.wheel, 1.4, { dir: -1, say: 'دخلت' }); return m; } // a rescue, shown before it is driven
  function check(L, hist, a) { // a drive played back against the plan: the right rig as an outline, and a pause at every moment that was checked
    const m = film(L.site, L.goal), g = Audit.ghost(L, hist, a.moments), at = new Map(); a.rows.forEach(r => { if (r.i !== undefined && !(r.effect && r.mark === 'g')) at.set(Math.min(r.i, hist.length - 1), r); });
    let far = 0; hist.forEach((h, i) => { if (i) far += Math.hypot(h.q.x - hist[i - 1].q.x, h.q.y - hist[i - 1].q.y); }); const v = Math.max(13, far / 13); let say = '';
    hist.forEach((h, i) => { if (i) { const p = hist[i - 1]; m.T += Math.max(0.012, Math.hypot(h.q.x - p.q.x, h.q.y - p.q.y) / v + Math.min(0.02, Math.abs(h.w - p.w) / 1500)); } const o = { dir: i && (h.q.x - hist[i - 1].q.x) * Math.cos(h.q.a) + (h.q.y - hist[i - 1].q.y) * Math.sin(h.q.a) > 0 ? 1 : -1, ghost: g[i], say }; put(m, h.q, h.w, o); if (at.has(i)) { const r = at.get(i); say = `${r.name}: ${r.said}`; hold(m, h.q, h.w, 1.5, { ...o, say }); } });
    const l = hist[hist.length - 1]; hold(m, l.q, l.w, 1.6, { dir: -1, say: a.root ? `ابدأ بـ «${a.root.name}»` : 'كله في مكانه' }); return m;
  }

  const mix = (a, b, u) => a + (b - a) * u, turn = (a, b, u) => a + Rig.wrap(b - a) * u;
  function look(m, t) { // the moment at time t
    const f = m.f; let lo = 0, hi = f.length - 1; if (t >= f[hi].t) return f[hi]; while (hi - lo > 1) { const c = (lo + hi) >> 1; if (f[c].t <= t) lo = c; else hi = c; } const p = f[lo], n = f[hi]; if (n.cut || n.t <= p.t) return p; const u = (t - p.t) / (n.t - p.t); return { ...p, x: mix(p.x, n.x, u), y: mix(p.y, n.y, u), a: turn(p.a, n.a, u), b: turn(p.b, n.b, u), w: mix(p.w, n.w, u) };
  }
  return { of, wrong, right, tape, check, slip, path, look, codes: Object.keys(WRONG), kit: { film, put, hold, run, done, stepsOf, fwd } };
})();
if (typeof module !== 'undefined') module.exports = Reel;
