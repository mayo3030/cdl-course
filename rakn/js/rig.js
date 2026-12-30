// rig.js: size, motion, collision and coaching maths for one tractor + 53 ft trailer.
// Units are feet and radians. x points right, y points down (screen), angles grow clockwise.
// State q = {x, y, a, b}: kingpin position (over the drive axles), tractor heading a, trailer heading b.
const Rig = (() => {
  const L1 = 19.2;            // steer axle to drive axles
  const L2 = 36.3;            // kingpin to trailer tandem
  const TRACTOR = { x0: -5, x1: 22.7, hw: 4.1 };
  const TRAILER = { x0: -50, x1: 3, hw: 4.25 };
  const LOCK = 540;           // steering wheel degrees each way
  const RATIO = 12;           // wheel degrees per degree at the steer tires
  const JACK = 84 * Math.PI / 180; // cab meets trailer
  const DS = 0.25;            // one integration step

  const D = Math.PI / 180;
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const copy = q => ({ x: q.x, y: q.y, a: q.a, b: q.b });

  // Move the drive axles by ds feet (negative = reverse) with the wheel at `wheel` degrees (+ = right).
  function step(q, ds, wheel) {
    const k = Math.tan(wheel / RATIO * D) / L1;
    const a1 = q.a + k * ds / 2, b1 = q.b + Math.sin(q.a - q.b) / L2 * ds / 2;
    q.x += Math.cos(a1) * ds; q.y += Math.sin(a1) * ds;
    q.a += k * ds; q.b += Math.sin(a1 - b1) / L2 * ds;
    return q;
  }

  // Oriented boxes
  function box(x, y, th, x0, x1, hw) {
    const c = Math.cos(th), s = Math.sin(th), m = (x0 + x1) / 2;
    return { x: x + c * m, y: y + s * m, hx: (x1 - x0) / 2, hy: hw, c, s };
  }
  const tractorBox = q => box(q.x, q.y, q.a, TRACTOR.x0, TRACTOR.x1, TRACTOR.hw);
  const trailerBox = q => box(q.x, q.y, q.b, TRAILER.x0, TRAILER.x1, TRAILER.hw);
  function corners(o) {
    return [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([i, j]) => ({
      x: o.x + o.c * o.hx * i - o.s * o.hy * j, y: o.y + o.s * o.hx * i + o.c * o.hy * j }));
  }
  function overlap(p, o) { // separating axis test
    const dx = o.x - p.x, dy = o.y - p.y, cc = Math.abs(p.c * o.c + p.s * o.s), ss = Math.abs(p.c * o.s - p.s * o.c);
    return Math.abs(dx * p.c + dy * p.s) < p.hx + o.hx * cc + o.hy * ss &&
      Math.abs(-dx * p.s + dy * p.c) < p.hy + o.hx * ss + o.hy * cc &&
      Math.abs(dx * o.c + dy * o.s) < o.hx + p.hx * cc + p.hy * ss &&
      Math.abs(-dx * o.s + dy * o.c) < o.hy + p.hx * ss + p.hy * cc;
  }
  function toBox(p, o) { // nearest point of box o to point p
    const dx = p.x - o.x, dy = p.y - o.y;
    const u = Math.max(-o.hx, Math.min(o.hx, dx * o.c + dy * o.s)), v = Math.max(-o.hy, Math.min(o.hy, -dx * o.s + dy * o.c));
    const x = o.x + u * o.c - v * o.s, y = o.y + u * o.s + v * o.c;
    return { d: Math.hypot(p.x - x, p.y - y), x, y };
  }
  function gap(p, o) { // true distance between two boxes with the two nearest points
    let best = { d: Infinity };
    for (const c of corners(p)) { const n = toBox(c, o); if (n.d < best.d) best = { d: n.d, ax: c.x, ay: c.y, bx: n.x, by: n.y }; }
    for (const c of corners(o)) { const n = toBox(c, p); if (n.d < best.d) best = { d: n.d, ax: n.x, ay: n.y, bx: c.x, by: c.y }; }
    if (overlap(p, o)) best.d = 0;
    return best;
  }
  function hits(q, solids) {
    const t = tractorBox(q), r = trailerBox(q);
    for (const o of solids) {
      if (Math.hypot(o.x - q.x, o.y - q.y) > 110) continue;
      if (overlap(t, o)) return { part: 'tractor', solid: o };
      if (overlap(r, o)) return { part: 'trailer', solid: o };
    }
    return null;
  }
  function nearest(q, solids) {
    const t = tractorBox(q), r = trailerBox(q); let best = { d: Infinity };
    for (const o of solids) {
      if (Math.hypot(o.x - q.x, o.y - q.y) > 110) continue;
      const g1 = gap(t, o); if (g1.d < best.d) best = { ...g1, part: 'tractor' };
      const g2 = gap(r, o); if (g2.d < best.d) best = { ...g2, part: 'trailer' };
    }
    return best;
  }
  const nose = q => ({ x: q.x + TRACTOR.x1 * Math.cos(q.a), y: q.y + TRACTOR.x1 * Math.sin(q.a) });
  const tail = q => ({ x: q.x + TRAILER.x0 * Math.cos(q.b), y: q.y + TRAILER.x0 * Math.sin(q.b) });
  const tandem = q => ({ x: q.x - L2 * Math.cos(q.b), y: q.y - L2 * Math.sin(q.b) });
  const bend = q => wrap(q.a - q.b);       // + = tail swung to the driver's right

  // How well the rig sits in a bay. goal = {x, y, h}: mouth centre and parked heading.
  function park(q, goal) {
    const c = Math.cos(goal.h), s = Math.sin(goal.h), n = nose(q), t = tail(q);
    const side = p => -(p.x - goal.x) * s + (p.y - goal.y) * c, deep = p => (p.x - goal.x) * c + (p.y - goal.y) * s;
    return { nose: side(n), tail: side(t), out: deep(n), turn: wrap(q.b - goal.h) / D, bend: bend(q) / D };
  }

  // Turn a list of steps [{dir, wheel, len}] into a dense path plus steering corrections around it.
  function compile(start, steps, calm = 1) {
    const pts = [], q = copy(start);
    pts.push({ ...copy(q), k: 0, wheel: steps[0].wheel, dir: steps[0].dir });
    const ends = [];
    steps.forEach((st, k) => {
      const n = Math.max(1, Math.round(st.len / DS));
      for (let i = 0; i < n; i++) {
        step(q, st.dir * DS, st.wheel);
        pts.push({ ...copy(q), k, wheel: st.wheel, dir: st.dir });
      }
      ends.push(pts.length - 1);
    });
    gains(pts, calm);
    return { pts, ends };
  }
  // The same coaching around any recorded track: pts = [{x, y, a, b, wheel, dir, k}], one every DS feet.
  function track(pts, calm = 1) { const ends = []; pts.forEach((p, i) => { ends[p.k] = i; }); gains(pts, calm); return { pts, ends }; }
  // Time-varying LQR: how many wheel degrees to add per foot / radian of error. calm > 1 = gentler hands.
  function gains(pts, calm) {
    const N = pts.length - 1, eps = 1e-5, keys = ['x', 'y', 'a', 'b'];
    const mul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, i) => s + v * B[i][j], 0)));
    const tr = A => A[0].map((_, j) => A.map(r => r[j]));
    const cost = (p, w) => {
      const C = [[-Math.sin(p.b), Math.cos(p.b), 0, -L2], [0, 0, 0, 1], [0, 0, 1, 0]], W = [0.012 * w, 3 * w, 0.6 * w];
      return keys.map((_, i) => keys.map((_, j) => C.reduce((s, r, m) => s + r[i] * r[j] * W[m], 0)));
    };
    let P = cost(pts[N], 60);
    for (let i = N - 1; i >= 0; i--) {
      const p = pts[i], nx = pts[i + 1], ds = nx.dir * DS, w = nx.wheel;
      const f = (q, dw) => { const r = step(copy(q), ds, w + dw); return [r.x, r.y, r.a, r.b]; };
      const f0 = f(p, 0);
      const A = keys.map(() => [0, 0, 0, 0]);
      keys.forEach((k, j) => { const z = copy(p); z[k] += eps; const f1 = f(z, 0); for (let m = 0; m < 4; m++) A[m][j] = (f1[m] - f0[m]) / eps; });
      const f2 = f(p, 0.01), B = f2.map((v, m) => [(v - f0[m]) / (0.01 / RATIO * D)]); // per radian at the tires
      const PA = mul(P, A), PB = mul(P, B), BtPB = mul(tr(B), PB)[0][0], BtPA = mul(tr(B), PA)[0];
      const K = BtPA.map(v => v / (1.2 * calm * DS + BtPB));
      const AtPA = mul(tr(A), PA), AtPB = mul(tr(A), PB), Q = cost(p, DS);
      P = AtPA.map((r, m) => r.map((v, j) => v - AtPB[m][0] * K[j] + Q[m][j]));
      p.K = K.map(v => v / D * RATIO);
    }
    pts[N].K = [0, 0, 0, 0];
  }
  // Wheel the coach wants at path index i when the rig is really at q.
  function advise(path, i, q) {
    const p = path.pts[i], nx = path.pts[Math.min(i + 1, path.pts.length - 1)];
    const e = [q.x - p.x, q.y - p.y, wrap(q.a - p.a), wrap(q.b - p.b)];
    const fix = -p.K.reduce((s, k, j) => s + k * e[j], 0);
    return Math.max(-LOCK, Math.min(LOCK, nx.wheel + fix));
  }
  return { L1, L2, TRACTOR, TRAILER, LOCK, RATIO, JACK, DS, D, wrap, copy, step, box, tractorBox, trailerBox, corners, overlap, gap, hits, nearest, nose, tail, tandem, bend, park, compile, track, advise };
})();
if (typeof module !== 'undefined') module.exports = Rig;
