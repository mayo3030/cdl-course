// audit.js: the check after a drive. It finds the moments that decide a parking job (the stop, the break, the follow, the straighten, the way in),
// compares each with the plan, and points at the first one that went wrong, because everything after it is only its result.
if (typeof require !== 'undefined' && typeof Plans === 'undefined') globalThis.Plans = require('./plans.js');
const Audit = (() => {
  const D = Math.PI / 180, ft = n => Words.feet(Math.max(1, Math.round(Math.abs(n)))), deg = n => `${Math.round(Math.abs(n))} درجة`;
  const THREE = { break: 'break', follow: 'follow', set: 'set' }, KIND = ['a45', 'a60', 'sight', 'dock', 'dockt', 'street', 'photo', 'jack', 'three'];

  // Where the plan breaks, follows and straightens: its own poses, to compare with.
  function key(L) {
    if (L.keys) return L.keys; const k = {}, at = i => L.path.pts[i ? L.path.ends[i - 1] : 0]; L.steps.forEach((s, i) => { if (s.dir < 0 && THREE[s.why] && !k[s.why]) k[s.why] = { q: at(i), wheel: s.wheel, bend: Rig.bend(at(i)) / D }; }); const r = L.steps.findIndex(s => s.dir < 0); k.back = { q: at(r) }; if (L.steps[r].why !== 'break' && k.break && !KIND.includes(L.id)) delete k.break; const p = L.path.pts, sol = L.dock ? L.solids.filter(s => s.kind !== 'wall') : L.solids; k.gap = 9; for (let i = 0; i < p.length; i += 3) k.gap = Math.min(k.gap, Rig.nearest(p[i], sol).d); // the plan's own tightest moment
    const j = p.findIndex((q, i) => i >= (r ? L.path.ends[r - 1] : 0) && deep(L, q) < 0); k.mouth = j < 0 ? 0 : off(L, p[j]); return L.keys = k;
  }
  const off = (L, q) => { const t = Rig.tail(q), c = Math.cos(L.goal.h), s = Math.sin(L.goal.h); return -(t.x - L.goal.x) * s + (t.y - L.goal.y) * c; }; // the tail's distance from the middle line of the spot
  const deep = (L, q) => { const t = Rig.tail(q); return (t.x - L.goal.x) * Math.cos(L.goal.h) + (t.y - L.goal.y) * Math.sin(L.goal.h); };

  // hist = [{q, w}]. Returns the moments of the first try at backing in: {back, break, follow, set, mouth, end} as indexes into hist.
  function moments(L, hist) {
    const k = key(L), m = {}, n = hist.length; if (n < 4) return m; const go = hist.map((h, i) => i ? (h.q.x - hist[i - 1].q.x) * Math.cos(h.q.a) + (h.q.y - hist[i - 1].q.y) * Math.sin(h.q.a) : 0); let i = 1, run = 0;
    const mid = L.mid && L.steps[0].dir > 0; // the plan itself starts with a pull forward: judge the backing that follows one
    let from = 1; if (mid) { let f = 0; for (let j = 1; j < n; j++) if (go[j] > 0) { f += go[j]; if (f > 12) { from = j; break; } } if (from === 1) return m; }
    for (i = from; i < n; i++) { if (go[i] < -0.05) { run -= go[i]; if (run > 2) break; } else if (go[i] > 0.05) run = 0; } if (i >= n) return m; let s = i; while (s > from && go[s] < 0.05) s--; m.back = s; let e = i; run = 0; for (; e < n; e++) { if (go[e] > 0.05) { run += go[e]; if (run > 2.5) break; } } m.end = Math.min(e, n - 1);
    if (k.break) { const w = Math.sign(k.break.wheel); for (let j = m.back; j <= m.end; j++) if (go[j] < -0.05 && hist[j].w * w > Math.min(110, Math.abs(k.break.wheel) * 0.4)) { m.break = Math.max(m.back, j - 1); break; } }
    if (k.follow && (m.break !== undefined || !k.break)) { const w = Math.sign(k.follow.wheel); for (let j = m.break ?? m.back; j <= m.end; j++) if (go[j] < -0.05 && hist[j].w * w > 40) { m.follow = j; break; } }
    if (k.set && m.follow !== undefined) { for (let j = m.follow + 2; j <= m.end; j++) if (Math.abs(hist[j].w) < 100) { let far = 0, ok = true; for (let z = j + 1; z <= m.end && far < 5; z++) { far += Math.abs(go[z]); if (Math.abs(hist[z].w) > 160) { ok = false; break; } } if (ok) { m.set = j; break; } } }
    for (let j = m.back; j <= m.end; j++) if (deep(L, hist[j].q) < 0) { m.mouth = j; break; } return m;
  }

  const mark = (v, a, b) => Math.abs(v) <= a ? 'g' : Math.abs(v) <= b ? 'm' : 'b';
  // o = {hits, near: {d, at, name}, end: {off, turn}, stop: feet at the first stop when he drove in himself}
  function run(L, hist, o = {}) {
    const k = key(L), m = moments(L, hist), rows = [], add = r => { rows.push(r); return r; }, Q = i => hist[i].q, sn = Setup.has(L.id) && L.id !== 'parallel' ? Setup.geo(L).sn : 1, spin = Math.sign(Rig.wrap(L.goal.h - (L.mark || L.start).b)) || 1;
    if (KIND.includes(L.id) && m.back !== undefined) {
      const straight = ['a45', 'a60', 'photo'].includes(L.id), hasRow = Setup.has(L.id); let eb = 0;
      if (m.break !== undefined && k.break) { const want = k.break.q, th = Math.max(0.35, Math.abs(Math.sin(Rig.wrap(Q(m.break).b - L.goal.h)))); eb = straight && L.id !== 'photo' ? Setup.error(L, Q(m.break)) : (off(L, Q(m.break)) - off(L, want)) * -spin / th; }
      if (L.full && straight && o.stop !== undefined && o.stop !== null) { const e = o.stop, saved = e > 0 && Math.abs(eb) <= 3; add({ id: 'stop', name: 'الوقفة', i: m.back, v: e, mark: saved ? 'g' : mark(e, 3, 6), said: Math.abs(e) <= 3 ? 'على العلامة' : `${e < 0 ? 'ناقص' : 'زيادة'} ${ft(e)}`, tip: saved && e > 3 ? 'عدّيت زيادة ورجعتها مستقيم. صح.' : e < 0 ? `اطلع ${ft(e)} كمان قبل ما تقف.` : `ارجع مستقيم ${ft(e)} قبل ما تكسر.`, code: e < 0 ? 'startshort' : 'startlong' }); }
      if (!straight && hasRow && L.steps.some(s => s.dir > 0 && s.why !== 'find')) { const want = off(L, k.back.q), e = (off(L, Q(m.back)) - want) * -spin; add({ id: 'ready', name: 'التحضير', i: m.back, v: e, mark: mark(e, 4, 9), said: Math.abs(e) <= 4 ? 'الديل في مكانه' : `الديل ${e > 0 ? 'أبعد' : 'أقرب'} ${ft(e)}`, tip: e > 0 ? `المرة الجاية ابدأ التحضير أبدر ${ft(e)}، أو ارجع بيهم وانت عادل.` : `المرة الجاية ابدأ التحضير بعد كده بـ ${ft(e)}.`, code: e < 0 ? 'startshort' : 'startlong' }); }
      if (m.break !== undefined && k.break && straight) add({ id: 'break', name: 'الكسر', i: m.break, v: eb, mark: mark(eb, 3, 5.5), said: Math.abs(eb) <= 3 ? 'في وقته' : `${eb > 0 ? 'بدري' : 'متأخر'} ${ft(eb)}`, tip: eb > 0 ? `ارجع مستقيم ${ft(eb)} كمان، وبعدين اكسر.` : `اكسر أبدر ${ft(eb)}. لو الديل عدّى العلامة، اطلع لقدام.`, code: eb > 0 ? 'kearly' : 'klate' });
      const bend = i => -Rig.bend(Q(i)) / D * spin; // + = broken toward the spot
      if (m.follow !== undefined && k.follow) { const w = -k.follow.bend * spin, v = bend(m.follow), e = v - w; add({ id: 'follow', name: 'الاتباع', i: m.follow, v: e, mark: mark(e, 7, 13), said: Math.abs(e) <= 7 ? `عند ${deg(v)}` : `${e < 0 ? 'بدري' : 'متأخر'}، عند ${deg(v)}`, want: deg(w), tip: e < 0 ? `استنى الكسرة توصل ${deg(w)} وبعدين اتبع.` : `ابدأ لف قبل ما الكسرة تعدّي ${deg(w)}.`, code: e < 0 ? 'fearly' : 'flate' }); }
      else if (m.break !== undefined && k.follow) add({ id: 'follow', name: 'الاتباع', i: m.end, v: 99, mark: 'b', said: 'متعملش', want: deg(k.follow.bend), tip: `أول ما الكسرة توصل ${deg(k.follow.bend)} لف الناحية التانية.`, code: 'flate' });
      if (m.set !== undefined && k.set) { const w = -k.set.bend * spin, v = bend(m.set), e = v - w; add({ id: 'set', name: 'عدل الطارة', i: m.set, v: e, mark: mark(e, 9, 16), said: Math.abs(e) <= 9 ? 'في وقته' : e > 0 ? `بدري، باقي ${deg(v)}` : `متأخر، اتقلبت ${deg(v)}`, tip: e > 0 ? 'كمّل اتباع لحد ما الجرار والمقطورة يبقوا خط واحد.' : 'فك الطارة أول ما الجرار يقرّب من خط المقطورة.', code: e > 0 ? 'searly' : 'slate' }); }
    }
    if (m.mouth !== undefined && !['straight', 'parallel'].includes(L.id)) { const e = (off(L, Q(m.mouth)) - k.mouth) * -spin; add({ id: 'mouth', name: 'دخول الديل', i: m.mouth, v: e, mark: mark(e, 1.4, 2.6), said: Math.abs(e) <= 1.4 ? 'في النص' : `بعيد عن النص ${Math.abs(e).toFixed(1)} قدم`, tip: 'دي نتيجة اللي قبلها: ظبّط أول خطوة حمرا وهتتظبط لوحدها.', effect: true }); }
    if (o.near) add({ id: 'near', name: 'أقرب مسافة', i: o.near.i, v: o.near.d, mark: o.hits ? 'b' : o.near.d >= Math.min(1.2, k.gap - 0.25) ? 'g' : o.near.d >= 0.6 ? 'm' : 'b', said: o.hits ? `لمست ${o.hits > 1 ? `${o.hits} مرات` : 'مرة'}` : `${o.near.d.toFixed(1)} قدم`, tip: o.near.name || '', effect: true });
    if (o.end) add({ id: 'end', name: 'الركنة نفسها', i: hist.length - 1, v: o.end.off, mark: mark(o.end.off, 1.2, 2), said: o.end.off <= 1.2 ? 'في النص' : `${o.end.off.toFixed(1)} قدم عن النص`, tip: 'قبل ما تقفل اطلع 20 قدم، خد خط النص، وارجع مستقيم.', code: 'off' });
    const cause = rows.filter(r => !r.effect && r.id !== 'end'), root = cause.find(r => r.mark === 'b') || cause.find(r => r.mark === 'm') || rows.find(r => r.id === 'end' && r.mark !== 'g') || null; return { rows, root, moments: m };
  }

  // The plan's own film of the same job, so both can be drawn on one picture: for every point of the drive, where the rig should have been.
  function ghost(L, hist, m) { const p = L.path.pts, a = L.path.ends, r = L.steps.findIndex(s => s.dir < 0), from = r ? a[r - 1] : 0; let i = from; return hist.map((h, j) => { if (m.back === undefined || j < m.back || j > m.end) return null; let b = i, d = 1e9; for (let z = i; z < Math.min(p.length, i + 60); z += 2) { const t = Math.hypot(p[z].x - h.q.x, p[z].y - h.q.y) + 20 * Math.abs(Rig.wrap(p[z].b - h.q.b)); if (d > t) { d = t; b = z; } } i = b; return p[b]; }); }

  // How far the rig is from the right moment of a move: feet of straight backing left before the break, degrees left before the follow or the straighten, feet left before the stop.
  function ahead(L, q, kind) {
    const k = key(L), spin = Math.sign(Rig.wrap(L.goal.h - (L.mark || L.start).b)) || 1, bend = -Rig.bend(q) / D * spin; if (kind === 'stop') return Setup.has(L.id) ? -Setup.stopError(L, q) : null; if (!k[kind]) return null;
    if (kind === 'break') { if (['a45', 'a60'].includes(L.id)) return Setup.error(L, q); return (off(L, q) - off(L, k.break.q)) * -spin / Math.max(0.35, Math.abs(Math.sin(Rig.wrap(q.b - L.goal.h)))); } const want = -k[kind].bend * spin; return kind === 'follow' ? want - bend : bend - want;
  }
  // The first mistake on a tape that ended badly, and the place to go back to: just before it, with room to do it right.
  function slip(L, hist, o) {
    if (!KIND.includes(L.id) || hist.length < 6) return null; const a = run(L, hist, { stop: o.stop }), m = a.moments, last = hist.length - 1, soon = (from, kind, n) => { for (let i = from; i <= last; i++) { const d = ahead(L, hist[i].q, kind); if (d !== null && d <= n) return i; } return from; }, before = (i, ft) => { let d = 0; while (i > 0 && d < ft) { d += Math.hypot(hist[i].q.x - hist[i - 1].q.x, hist[i].q.y - hist[i - 1].q.y); i--; } return i; };
    const LIMIT = { stop: 3, ready: 4, break: 3, follow: 7, set: 9 }, real = a.rows.filter(r => LIMIT[r.id] && r.code && !(r.id === 'follow' && r.v === 99 && ahead(L, hist[last].q, 'follow') > 6)), stop = real.find(x => x.id === 'stop'), brk = real.find(x => x.id === 'break'); if (stop && brk && (stop.v * brk.v < 0 || Math.abs(stop.v - brk.v) > 1.5)) real.splice(real.indexOf(stop), 1); // he moved after stopping, so the stop is no longer what counts
    const size = x => Math.abs(x.v) / LIMIT[x.id], r = real.find(x => x.mark === 'b') || real.find(x => x.mark === 'm') || real.filter(x => size(x) > 0.55).sort((x, y) => size(y) - size(x))[0]; if (!r) return null; const at = { code: r.code, row: r, moments: m };
    if (r.id === 'stop') return { ...at, kind: r.v < 0 ? 'stop' : 'break', i: m.back }; if (r.id === 'ready') return { ...at, kind: '', i: before(m.back, 30) };
    if (r.code === 'kearly') return { ...at, kind: 'break', i: before(m.break, 2) }; if (r.code === 'klate') return { ...at, kind: 'break', i: soon(m.back, 'break', 6) }; if (r.code === 'fearly') return { ...at, kind: 'follow', i: before(m.follow, 2) }; if (r.code === 'flate') return { ...at, kind: 'follow', i: soon(m.break, 'follow', 14) }; if (r.code === 'searly') return { ...at, kind: 'set', i: before(m.set, 2) }; return { ...at, kind: 'set', i: soon(m.follow, 'set', 18) };
  }
  return { run, moments, key, ghost, off, ahead, slip, KIND };
})();
if (typeof module !== 'undefined') module.exports = Audit;
