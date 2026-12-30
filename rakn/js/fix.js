// fix.js: a way out from wherever the truck stands now. It tries to back in from here; if that cannot work it pulls forward along the line the
// tractor should have come down, a little further each time, until backing in works. The answer is a normal plan, so the coach can drive it with you.
if (typeof require !== 'undefined' && typeof Plans === 'undefined') globalThis.Plans = require('./plans.js');
const Fix = (() => {
  const D = Math.PI / 180, DS = Rig.DS, FAR = 90, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // The last stretch of backing in the plan, carried on straight ahead of where it starts: pts[0] is furthest out, the last one is parked.
  function ideal(L) {
    if (L.ref) return L.ref; const p = L.path.pts; let e = p.length - 1; while (e > 0 && p[e].dir > 0) e--; let s = e; while (s > 0 && p[s].dir < 0) s--;
    const back = p.slice(s, e + 1).map((q, i, a) => ({ x: q.x, y: q.y, a: q.a, b: q.b, wheel: i ? q.wheel : (a[1] || q).wheel, dir: -1, k: 0 })), q = Rig.copy(back[0]), lead = [], ds = DS; // straight ahead of the first point
    for (let i = 0; i < FAR / ds; i++) { Rig.step(q, ds, 0); if (i % 4 === 0 && Rig.hits(q, L.solids)) break; lead.push({ ...Rig.copy(q), wheel: 0, dir: -1, k: 0 }); } while (lead.length % 4) lead.pop(); lead.reverse();
    const pts = lead.concat(back); return L.ref = { ...Rig.track(pts, L.calm || 1), from: lead.length };
  }
  const close = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) + 26 * Math.abs(Rig.wrap(p.b - q.b)) + 9 * Math.abs(Rig.wrap(p.a - q.a));
  function nearest(ref, q, all) { let b = 0, m = 1e9; const pts = ref.pts; for (let i = 0; i < pts.length; i += 4) { const d = all ? close(pts[i], q) : Math.hypot(pts[i].x - q.x, pts[i].y - q.y); if (d < m) { m = d; b = i; } } return b; }

  function room(L, q) { // feet to the nearest thing that must not be touched. The dock itself only stops counting at the very end, when the trailer is straight in front of it
    if (!L.dock) return Rig.nearest(q, L.solids).d; const p = Rig.park(q, L.goal); return Rig.nearest(q, p.out < 5 && Math.abs(p.turn) < 10 ? L.soft || (L.soft = L.solids.filter(s => s.kind !== 'wall')) : L.solids).d;
  }
  function backIn(L, ref, q0, keep) { // follow the line backwards from here. Returns how close it came to anything, or null when it does not work
    const q = Rig.copy(q0), out = keep ? [] : null; let i = nearest(ref, q, true), gap = 9;
    for (let n = 0; i < ref.pts.length - 1; i++, n++) { const w = Rig.advise(ref, i, q); Rig.step(q, -DS, w); if (out) out.push({ ...Rig.copy(q), wheel: w, dir: -1 }); if (Math.abs(Rig.bend(q)) > 76 * D) return null; if (n % 4 === 0) { const d = room(L, q); if (d < 0.35) return null; if (n > 40) gap = Math.min(gap, d); } }
    const p = Rig.park(q, L.goal), tol = L.tol || 2; return Math.abs(p.tail) < Math.min(1.3, tol) && Math.abs(p.nose) < Math.min(1.5, tol) && Math.abs(p.turn) < 3 && Math.abs(p.bend) < 9 ? { gap, out, q } : null;
  }
  function ahead(ref, q, look) { // wheel that brings the tractor onto the line while rolling forward
    const i = nearest(ref, q), t = ref.pts[Math.max(0, i - Math.round(look / DS))], g = Math.atan2(t.y - q.y, t.x - q.x), d = Math.max(6, Math.hypot(t.x - q.x, t.y - q.y)), a = Rig.wrap(g - q.a); if (i < 3 || Math.abs(a) > 1.5) return clamp(-Rig.wrap(q.a - ref.pts[0].a) / D * 9, -540, 540);
    return clamp(Math.atan(2 * Math.sin(a) / d * Rig.L1) / D * Rig.RATIO, -Rig.LOCK, Rig.LOCK);
  }
  function plan(L, q0) { // -> {pull: feet forward (0 = none), steps, path, pts} or null
    const ref = ideal(L), now = backIn(L, ref, q0); let best = now && now.gap > 0.9 ? { pull: 0, gap: now.gap, fwd: [] } : null;
    if (!best) for (const look of [17, 11, 26]) {
      const q = Rig.copy(q0), fwd = []; let w = 0; for (let n = 1; n <= 130 / DS; n++) { const want = ahead(ref, q, look); w += clamp(want - w, -34, 34); Rig.step(q, DS, w); fwd.push({ ...Rig.copy(q), wheel: w, dir: 1 }); if (n % 2 === 0 && (Rig.hits(q, L.solids) || Math.abs(Rig.bend(q)) > 80 * D && Math.abs(Rig.bend(q)) > Math.abs(Rig.bend(q0)))) break;
        if (n % 20 === 0 && n >= 24) { const r = backIn(L, ref, q); if (r && r.gap > (n < 160 ? 1.2 : 0.8)) { best = { pull: n * DS, gap: r.gap, fwd }; break; } } }
      if (best) { best.fwd = best.fwd.slice(0, Math.round(best.pull / DS)); break; }
    }
    if (!best && now) best = { pull: 0, gap: now.gap, fwd: [] }; if (!best) return null;
    const turn = best.fwd.length ? best.fwd[best.fwd.length - 1] : q0, back = backIn(L, ref, turn, true); if (!back || !back.out.length) return null; // nothing left to drive: it stands in its place already
    const first = best.fwd.length ? [{ dir: 1, len: best.fwd.length * DS, wheel: Math.round(best.fwd[Math.min(12, best.fwd.length - 1)].wheel / 10) * 10, cue: 'dist', why: 'redo' }] : [], steps = [...first, { dir: -1, len: back.out.length * DS, wheel: Math.round(back.out[0].wheel / 10) * 10, cue: 'in', why: 'again' }], k0 = first.length;
    const pts = [{ ...Rig.copy(q0), wheel: (best.fwd[0] || back.out[0]).wheel, dir: (best.fwd[0] || back.out[0]).dir, k: 0 }, ...best.fwd.map(p => ({ ...p, k: 0 })), ...back.out.map(p => ({ ...p, k: k0 }))], path = Rig.track(pts, 1.6); steps.forEach((s, k) => { s.end = path.pts[path.ends[k]]; s.bend = Rig.bend(s.end) / D; s.bend0 = Rig.bend(k ? path.pts[path.ends[k - 1]] : q0) / D; });
    return { pull: best.pull, gap: best.gap, steps, path, pts };
  }
  // ---------- the driver went the other way for a while and now wants to go on ----------
  function finishes(L, path, i, q0, shake = 0) { // the rest of a plan, driven by the coach's hand from here: does it end parked, with nothing touched? shake = degrees that an ordinary hand swings to each side, three feet at a time; it also needs time to turn the wheel while the truck rolls
    const q = Rig.copy(q0), pts = path.pts; let w = null; for (let n = 0; i < pts.length - 1; i++, n++) { const want = clamp(Rig.advise(path, i, q) + (Math.floor(n * DS / 3) % 2 ? shake : -shake), -540, 540); w = !shake || w === null || pts[i + 1].k !== pts[i].k ? want : w + clamp(want - w, -80 * DS, 80 * DS); Rig.step(q, pts[i + 1].dir * DS, w); if (Math.abs(Rig.bend(q)) > 78 * D && Math.abs(Rig.bend(q0)) < 70 * D) return false; if (n % 4 === 0 && room(L, q) < 0.3) return false; }
    const p = Rig.park(q, L.goal), tol = L.tol || 2; return Math.abs(p.nose) < tol && Math.abs(p.tail) < tol && Math.abs(p.turn) < 4 && Math.abs(p.bend) < 10;
  }
  // -> {k, prog} on the same plan, {L} with a plan that starts from here, or null when starting the step again is the honest answer
  function rejoin(L, k, q) {
    const { steps, path } = L, pts = path.pts, dir = steps[k].dir; let a = k; while (a > 0 && steps[a - 1].dir === dir) a--; const lo = a ? path.ends[a - 1] : 0, hi = path.ends[k]; let i = lo, m = 1e9; for (let j = lo; j <= hi; j++) { const d = close(pts[j], q); if (d < m) { m = d; i = j; } }
    const p = pts[lo], gap = -dir * ((q.x - p.x) * Math.cos(p.a) + (q.y - p.y) * Math.sin(p.a)); // feet still to drive before this stretch even starts
    if (gap > 1.2 && Math.abs(Rig.bend(p)) < 8 * D) { const from = { ...Rig.copy(p), x: p.x - dir * gap * Math.cos(p.a), y: p.y - dir * gap * Math.sin(p.a) }, list = [{ dir, wheel: 0, len: gap, cue: 'mark', why: 'lead' }, ...steps.slice(a).map(s => ({ dir: s.dir, wheel: s.wheel, len: s.len, cue: s.cue, why: s.why, fast: s.fast }))], way = Rig.compile(from, list, L.calm || 1); list.forEach((s, j) => { s.end = way.pts[way.ends[j]]; s.bend = Rig.bend(s.end) / D; s.bend0 = Rig.bend(j ? way.pts[way.ends[j - 1]] : from) / D; }); if (finishes(L, way, 0, q)) return { L: { ...L, base: L.base || L, steps: list, path: way, back: true } }; }
    if (m < 10 && finishes(L, path, i, q)) return { k: path.ends.findIndex(e => i < e), prog: i * DS }; const base = L.base || L, f = plan(base, q); return f ? { L: { ...base, base, steps: f.steps, path: f.path, start: Rig.copy(q), live: true, fix: true, full: false, mid: false, back: true } } : null;
  }
  // Taken back to just before a mistake: the plan again from that place, one step at a time. kind = the move that went wrong ('stop', 'break', 'follow', 'set'), or '' when it was no single move.
  function resume(L, q, kind) {
    const { steps, path } = L, first = steps.findIndex(s => s.dir < 0), at = kind === 'stop' ? first - 1 : kind ? steps.findIndex((s, i) => i >= first && s.dir < 0 && s.why === kind) : -1; let k = at < 0 ? -1 : kind === 'stop' || at === first ? at : at - 1; // a move that came at the wrong time is put right in the step before it
    if (k < 0) { let i = 0, m = 1e9; path.pts.forEach((p, j) => { const d = close(p, q); if (d < m) { m = d; i = j; } }); k = Math.max(0, path.ends.findIndex(e => i < e)); }
    const r = rejoin(L, k, q); if (!r) return null; const way = r.L ? r.L.path : path, i = r.L ? 0 : Math.round(r.prog / DS); return [26, -26].every(d => finishes(L.base || L, way, i, q, d)) ? r : null; // an ordinary hand has to be able to finish it, not only a perfect one
  }
  return { plan, ideal, rejoin, resume };
})();
if (typeof module !== 'undefined') module.exports = Fix;
