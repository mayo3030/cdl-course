// setup.js: the part before any turn. Where the tail has to be when the first turn starts, and how a driver finds that place by counting,
// by the mirror and by the painted lines. All of it is measured on the plans themselves, so the lesson and the driving always agree.
if (typeof require !== 'undefined' && typeof Rig === 'undefined') globalThis.Rig = require('./rig.js');
const Setup = (() => {
  const D = Math.PI / 180, SEAT = 13, NOSE = Rig.TRACTOR.x1, FINE = 3; // the driver's window is 13 ft ahead of the drive axles; FINE = feet of error that still park clean
  // run = feet of straight driving that lead to the mark. by/n = what the driver lines up: his window or the grille, and how many spots past his own;
  // line = which painted or parked line, carried out over the lane, touches the truck at the mark
  const ROW = {
    a45: { run: 98, by: 'seat', n: 5, gap: 8, line: 1 }, a60: { run: 96, by: 'seat', n: 6, gap: 10, line: 1.5 }, sight: { run: 28, by: 'seat', n: 1.5, gap: 21 },
    dock: { run: 30, by: 'nose', n: 2.5, gap: 3, line: 2.5 }, dockt: { run: 30, by: 'nose', n: 2.5, gap: 3, line: 2.5 }, street: { run: 44, by: 'seat' }, parallel: { run: 60, by: 'tail' },
  };
  const has = id => !!ROW[id], info = id => ROW[id];

  // Directions of one situation: u along the lane (the way the truck drives in), v from the row out to the lane.
  function geo(L) {
    if (L.geo) return L.geo; const s = L.mark || L.start, g = L.goal, u = { x: Math.cos(s.a), y: Math.sin(s.a) }, side = Math.sign(-(s.x - g.x) * u.y + (s.y - g.y) * u.x) || 1, v = { x: -u.y * side, y: u.x * side };
    const along = p => (p.x - g.x) * u.x + (p.y - g.y) * u.y, out = p => (p.x - g.x) * v.x + (p.y - g.y) * v.y, c = Math.cos(g.h) * u.x + Math.sin(g.h) * u.y, sn = Math.sqrt(1 - c * c), t = Rig.tail(s);
    return L.geo = { u, v, side, along, out, c, sn, off: along(t) * sn - out(t) * c, stop: along(s), lane: out(s), pitch: L.site.pitch || 0 };
  }
  const point = (q, d) => ({ x: q.x + d * Math.cos(q.a), y: q.y + d * Math.sin(q.a) }), seat = q => point(q, SEAT), nose = q => point(q, NOSE);
  // Feet the tail is past (+) or short of (-) its mark. The mark moves with the distance from the row: at 45 degrees one foot for every foot.
  const want = (L, out) => { const k = geo(L); return (k.off + out * k.c) / k.sn; }, error = (L, q) => { const k = geo(L), t = Rig.tail(q); return k.along(t) - want(L, k.out(t)); };
  const stopError = (L, q) => ['a45', 'a60'].includes(L.id) ? error(L, q) : geo(L).along(q) - geo(L).stop; // for a swing, what counts is where the swing starts
  const passed = (L, q) => { const k = geo(L), r = ROW[L.id]; return k.pitch ? k.along(r && r.by === 'nose' ? nose(q) : seat(q)) / k.pitch : 0; }; // spots passed since his own
  const spot = (L, n) => { const k = geo(L); return { x: L.goal.x + k.u.x * k.pitch * n, y: L.goal.y + k.u.y * k.pitch * n }; };
  const line = (L, n = 1) => { const k = geo(L), a = spot(L, n), len = (k.lane + 9) / Math.max(0.5, k.sn); return [a, { x: a.x + Math.cos(L.goal.h) * len, y: a.y + Math.sin(L.goal.h) * len }]; }; // the middle of a parked neighbour, carried out over the lane
  function tailBox(L, q) { const k = geo(L), t = Rig.tail(q), d = error(L, q), x = t.x - k.u.x * d, y = t.y - k.u.y * d, a = Math.atan2(k.u.y, k.u.x); return Rig.box(x, y, a, 0, 9, Rig.TRAILER.hw); } // where the last nine feet of the trailer belong
  const ORD = ['', 'أول', 'تاني', 'تالت', 'رابع', 'خامس', 'سادس', 'سابع'];
  return { has, info, geo, seat, nose, want, error, stopError, passed, spot, line, tailBox, ORD, SEAT, FINE };
})();
if (typeof module !== 'undefined') module.exports = Setup;
