// ground.js: paints the surface of one lot (asphalt, wear, lines, the blue bay) onto a canvas that becomes the 3D ground.
const Ground = (() => {
  const D = Math.PI / 180, TAU = Math.PI * 2, PAINT = '#e2b93b';
  const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const poly = (g, p) => { g.beginPath(); p.forEach((v, i) => i ? g.lineTo(v.x, v.y) : g.moveTo(v.x, v.y)); g.closePath(); };

  function surface(g, [x0, y0, x1, y1], seed = 3) {
    const r = seeded(seed), w = x1 - x0, h = y1 - y0; g.fillStyle = '#6f7173'; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < w * h / 420; i++) { const x = x0 + r() * w, y = y0 + r() * h, s = 5 + r() * 26, l = r() > 0.5, k = g.createRadialGradient(x, y, 0, x, y, s); k.addColorStop(0, l ? 'rgba(205,200,190,.07)' : 'rgba(20,22,26,.085)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
    for (let i = 0; i < 5; i++) { const x = x0 + r() * w, y = y0 + r() * h; g.fillStyle = `rgba(28,30,33,${0.10 + r() * 0.12})`; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.2); g.fillRect(0, 0, 8 + r() * 26, 6 + r() * 12); g.restore(); } // patches
    g.lineJoin = 'round'; // cracks, some sealed with tar
    for (let i = 0; i < w * h / 1500; i++) { let x = x0 + r() * w, y = y0 + r() * h, a = r() * TAU; const tar = r() < 0.3; g.strokeStyle = tar ? 'rgba(20,21,23,.42)' : 'rgba(26,28,31,.34)'; g.lineWidth = tar ? 0.22 : 0.09; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 12; j++) { a += (r() - 0.5) * 0.95; x += Math.cos(a) * 2.8; y += Math.sin(a) * 2.8; g.lineTo(x, y); } g.stroke(); }
  }
  function worn(g, box, scale, paint, wear = 1) {
    const [x0, y0, x1, y1] = box, c = sheet((x1 - x0) * scale, (y1 - y0) * scale), k = c.getContext('2d'), r = seeded(11); k.scale(scale, scale); k.translate(-x0, -y0); paint(k);
    k.globalCompositeOperation = 'destination-out'; for (let i = 0; i < (x1 - x0) * (y1 - y0) / 5 * wear; i++) { k.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.6})`; k.beginPath(); k.arc(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 0.05 + r() * 0.26, 0, TAU); k.fill(); }
    g.drawImage(c, x0, y0, x1 - x0, y1 - y0);
  }
  function bake(site, goal, scale) {
    const [x0, y0, x1, y1] = site.box, c = sheet((x1 - x0) * scale, (y1 - y0) * scale), g = c.getContext('2d'), r = seeded(23); g.scale(scale, scale); g.translate(-x0, -y0); surface(g, site.box);
    if (site.look === 'dock') { const d = site.docks, a = d.face > 0 ? d.x : d.x - 60; g.fillStyle = '#a3a49f'; g.fillRect(a, y0, 60, y1 - y0); g.strokeStyle = 'rgba(50,52,52,.45)'; g.lineWidth = 0.18; for (let y = y0; y < y1; y += 13) { g.beginPath(); g.moveTo(a, y + 1); g.lineTo(a + 60, y + 1); g.stroke(); } for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(a + i * 15, y0); g.lineTo(a + i * 15, y1); g.stroke(); } for (let i = 0; i < 90; i++) { const x = a + r() * 60, y = y0 + r() * (y1 - y0), s = 1 + r() * 5, k = g.createRadialGradient(x, y, 0, x, y, s); k.addColorStop(0, 'rgba(40,38,34,.22)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(x - s, y - s, 2 * s, 2 * s); } }
    for (const [x, a, b, w] of site.curbs || []) { g.fillStyle = '#b4b2ab'; g.fillRect(Math.min(x, x - w), a, Math.abs(w), b - a); g.strokeStyle = 'rgba(60,60,58,.4)'; g.lineWidth = 0.12; for (let y = a; y < b; y += 5) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - w, y); g.stroke(); } }
    g.lineCap = 'round'; // tyre marks: down the aisle and curving into the bays
    for (let i = 0; i < 11; i++) { const x = -24 + r() * 44, d = (r() - 0.5) * 36; g.strokeStyle = 'rgba(16,17,19,.055)'; g.lineWidth = 1.7; for (const o of [0, 6.4]) { g.beginPath(); g.moveTo(x + o, y0); g.bezierCurveTo(x + o + d, y0 + (y1 - y0) * 0.35, x + o - d, y0 + (y1 - y0) * 0.65, x + o + d * 0.4, y1); g.stroke(); } }
    site.trucks.concat(site.trailers).forEach(([x, y, h], i) => { const c1 = Math.cos(h * D), s1 = Math.sin(h * D), far = 40 + (i * 7) % 20; if (i % 2) return; g.strokeStyle = 'rgba(14,15,17,.10)'; g.lineWidth = 1.6; for (const k of [-3.1, 3.1]) { g.beginPath(); g.moveTo(x - c1 * 10 - s1 * k, y - s1 * 10 + c1 * k); g.quadraticCurveTo(x + c1 * 16 - s1 * k, y + s1 * 16 + c1 * k, x + c1 * far * 0.8 - s1 * k, y + s1 * far * 0.5 + c1 * k + (i % 4 ? 30 : -30)); g.stroke(); } });
    if (goal) {
      const w = site.width - 0.6, p = Rig.corners(Rig.box(goal.x, goal.y, goal.h, -76, 0.5, w / 2)); poly(g, p); g.fillStyle = 'rgba(22,92,214,.62)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 0.6; g.setLineDash([3.4, 2.1]); g.stroke(); g.setLineDash([]);
      for (const t of [13, 44]) { g.save(); g.translate(goal.x - Math.cos(goal.h) * t, goal.y - Math.sin(goal.h) * t); let a = Rig.wrap(goal.h); if (Math.abs(a) > Math.PI / 2 + 0.01) a += Math.PI; g.rotate(Math.abs(Math.cos(a)) < 0.35 ? 0 : a); g.fillStyle = 'rgba(255,255,255,.96)'; g.font = '800 9px Alexandria, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', 0, 0.6); g.restore(); }
    }
    worn(g, site.box, scale, k => {
      k.strokeStyle = site.look === 'lot' ? PAINT : '#e9e7dc'; k.lineWidth = 0.55; k.lineCap = 'butt'; for (const [x, y, d, l] of site.lines) { k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(d * D) * l, y + Math.sin(d * D) * l); k.stroke(); }
      if (site.hatch) { k.save(); poly(k, site.hatch.map(([x, y]) => ({ x, y }))); k.clip(); for (let t = -160; t < 200; t += 7) { k.beginPath(); k.moveTo(t, -120); k.lineTo(t + 170, 120); k.stroke(); } k.restore(); }
      if (site.striped) { const p = Rig.corners(Rig.box(site.striped.x, site.striped.y, site.striped.h, -76, 0, 5.6)); poly(k, p); k.lineWidth = 1.3; k.strokeStyle = '#17181a'; k.stroke(); k.strokeStyle = PAINT; k.setLineDash([2.4, 2.4]); k.stroke(); k.setLineDash([]); }
    });
    site.trucks.concat(site.trailers).forEach(([x, y, h], i) => { const t = h * D, a = x - Math.cos(t) * 9, b = y - Math.sin(t) * 9; for (let j = 0; j < 4; j++) { const dx = (r() - 0.5) * 12, dy = (r() - 0.5) * 5, s = 0.6 + r() * 2.4, k = g.createRadialGradient(a + dx, b + dy, 0, a + dx, b + dy, s); k.addColorStop(0, 'rgba(12,11,10,.4)'); k.addColorStop(1, 'rgba(12,11,10,0)'); g.fillStyle = k; g.fillRect(a + dx - s, b + dy - s, 2 * s, 2 * s); } });
    return c;
  }
  return { bake, seeded, sheet, poly };
})();
