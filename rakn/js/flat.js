// flat.js: the same lot drawn flat, for phones where 3D is switched off. Same calls as World, no mirrors.
const Flat = (() => {
  const D = Math.PI / 180, CABS = ['#8e2b30', '#dfe2e1', '#1f5a4e', '#c8a04a', '#3a3f45', '#5c7796']; let g, cv, base, site, W = 1, H = 1, r = 1, q, wheel = 0, cam = { x: 0, y: 0, s: 2 }, next = null, sweep = null, spot = null;
  const start = async c => { cv = c; g = c.getContext('2d'); if (!g) throw new Error('no canvas'); };
  const size = (w, h, d) => { W = w; H = h; r = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); };
  function load(s, goal) { site = s; const b = s.box, k = Math.min(6, Math.sqrt(3e6 / ((b[2] - b[0]) * (b[3] - b[1])))); base = Ground.bake(s, goal, k); next = sweep = spot = null; }
  const pose = (a, w) => { q = a; wheel = w; };
  function guide(o) { if (o.next !== undefined) next = o.next; if (o.sweep !== undefined) sweep = o.sweep; if (o.spot !== undefined) spot = o.spot; }
  const shape = (o, fill, line, w = 0.35) => { Ground.poly(g, Rig.corners(o)); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
  function truck(x, y, h, paint, box = '#e6e8e7') { if (paint) { shape(Rig.box(x, y, h, -29, -7, 4), paint, '#0006'); shape(Rig.box(x, y, h, -8, 0, 3.3), paint, '#0006'); shape(Rig.box(x, y, h, -10, -7.5, 3.5), '#10151a'); shape(Rig.box(x, y, h, -72.7, -19.7, 4.25), box, '#0005'); } else shape(Rig.box(x, y, h, -53, 0, 4.25), box, '#0005'); }
  function above(c) {
    cam = c; g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = '#6b6d6f'; g.fillRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(c.s, c.s); g.translate(-c.x, -c.y); const b = site.box; g.drawImage(base, b[0], b[1], b[2] - b[0], b[3] - b[1]);
    if (sweep) { const p = Rig.copy(sweep.q), L = [], R = []; for (let i = 0; i < 170; i++) { if (i % 6 === 0) { const k = Rig.corners(sweep.dir < 0 ? Rig.trailerBox(p) : Rig.tractorBox(p)), m = sweep.dir < 0 ? 2 : 0; L.push(k[m]); R.unshift(k[m + 1]); } if (Math.abs(Rig.bend(p)) > Rig.JACK) break; Rig.step(p, sweep.dir * Rig.DS, sweep.wheel); } Ground.poly(g, L.concat(R)); g.fillStyle = sweep.dir < 0 ? 'rgba(255,92,28,.34)' : 'rgba(40,120,255,.34)'; g.fill(); }
    if (next) { g.setLineDash([2, 1.4]); shape(Rig.trailerBox(next), null, '#fff', 0.5); shape(Rig.tractorBox(next), null, '#fff', 0.5); g.setLineDash([]); }
    if (spot) { g.fillStyle = 'rgba(255,92,28,.5)'; g.strokeStyle = '#fff'; g.lineWidth = 0.7; g.beginPath(); g.arc(spot.x, spot.y, 6, 0, 7); g.fill(); g.stroke(); }
    site.trucks.forEach(([x, y, h], i) => truck(x, y, h * D, CABS[i % CABS.length])); site.trailers.forEach(([x, y, h]) => truck(x, y, h * D)); site.cars.forEach(([x, y, h]) => shape(Rig.box(x, y, h * D, -15.5, 0, 3), '#51626f', '#0006')); for (const [x, y, u, v] of site.walls) { g.fillStyle = '#8b8d8c'; g.fillRect(x, y, u - x, v - y); g.strokeStyle = '#33587f'; g.lineWidth = 1.4; g.strokeRect(x, y, u - x, v - y); } for (const [x, y] of site.cones) { g.fillStyle = '#f0521b'; g.beginPath(); g.arc(x, y, 0.9, 0, 7); g.fill(); }
    if (!q) return; for (const s of [-1, 1]) { const k = Math.cos(q.a), m = Math.sin(q.a); shape(Rig.box(q.x + k * Rig.L1 - m * s * 3.5, q.y + m * Rig.L1 + k * s * 3.5, q.a + wheel / Rig.RATIO * D, -1.8, 1.8, 0.6), '#111'); } shape(Rig.box(q.x, q.y, q.a, 5.5, 16, 4.05), '#1b56b8', '#0007'); shape(Rig.box(q.x, q.y, q.a, 14, 22.5, 3.3), '#1b56b8', '#0007'); shape(Rig.box(q.x, q.y, q.a, 13.6, 16, 3.5), '#10151a'); shape(Rig.trailerBox(q), '#eceeed', '#0007'); shape(Rig.box(q.x, q.y, q.b, -50, -43.6, 4.25), '#f0501a');
  }
  const project = (x, y) => ({ x: (x - cam.x) * cam.s + W / 2, y: (y - cam.y) * cam.s + H / 2 });
  return { start, load, pose, guide, size, above, project, split: () => [], inside: () => {}, flat: true };
})();
