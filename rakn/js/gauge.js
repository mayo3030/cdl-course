// gauge.js: the round meter on the dash. A needle, a green zone where it should be, and the gap still to cover.
const Gauge = (() => {
  const D = Math.PI / 180, F = 'Alexandria, "Segoe UI", Tahoma, sans-serif';
  const INK = { ok: '#3ddc78', low: '#ffc53d', other: '#ffc53d', over: '#ff6b57', idle: '#f2f6f8' };
  const KINDS = {
    wheel: { max: 540, sweep: 138, marks: [0, 180, 360, 540], every: 45, labels: [0, 180, 360], red: 0 },
    bend: { max: 90, sweep: 126, marks: [0, 30, 60, 90], every: 10, labels: [0, 30, 60], red: 72 },
    tail: { max: 40, sweep: 126, marks: [0, 20, 40], every: 5, labels: [0, 20], red: 0 },
  };
  // o = {kind, value, zone: {at, tol} | null, state, word, hide, bare (a small one without figures round the dial)}
  function draw(cv, size, dpr, o) {
    const px = Math.round(size * dpr); if (cv.width !== px) cv.width = cv.height = px;
    const g = cv.getContext('2d'), k = KINDS[o.kind], R = size / 2 * 0.862, to = v => Math.max(-k.max, Math.min(k.max, v)) / k.max * k.sweep, at = (v, r) => { const t = to(v) * D; return [r * Math.sin(t), -r * Math.cos(t)]; };
    const arc = (a, b, r) => { g.beginPath(); g.arc(0, 0, r, (Math.min(to(a), to(b)) - 90) * D, (Math.max(to(a), to(b)) - 90) * D); };
    g.setTransform(dpr, 0, 0, dpr, px / 2, px / 2); g.clearRect(-size, -size, size * 2, size * 2);
    const f = g.createRadialGradient(0, -R * 0.3, R * 0.1, 0, 0, R); f.addColorStop(0, '#20262b'); f.addColorStop(1, '#0a0d0f'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
    g.lineCap = 'butt'; g.lineWidth = R * 0.13; g.strokeStyle = 'rgba(255,255,255,.07)'; arc(-k.max, k.max, R * 0.88); g.stroke();
    if (k.red) { g.strokeStyle = 'rgba(226,44,44,.75)'; for (const s of [-1, 1]) { arc(s * k.red, s * k.max, R * 0.88); g.stroke(); } }
    const z = o.zone; if (z) { const ok = o.state === 'ok'; g.save(); g.strokeStyle = ok ? '#35e07a' : '#23a457'; if (ok) { g.shadowColor = '#35e07a'; g.shadowBlur = 9 * dpr; } arc(z.at - z.tol, z.at + z.tol, R * 0.88); g.stroke(); g.restore(); }
    for (let v = -k.max; v <= k.max + 0.1; v += k.every) { const big = k.marks.includes(Math.abs(Math.round(v))), [x, y] = at(v, R * 0.945), [a, b] = at(v, R * (big ? 0.78 : 0.86)); g.strokeStyle = big ? '#fff' : 'rgba(255,255,255,.5)'; g.lineWidth = big ? 1.9 : 1; g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#dbe3e8'; g.font = `600 ${Math.max(12.5, R * 0.225)}px ${F}`; g.direction = 'ltr';
    if (!o.bare) for (const v of k.labels) for (const s of v ? [-1, 1] : [1]) { const [x, y] = at(v * s, R * (v ? 0.55 : 0.6)); g.fillText(String(v), x * (v ? 1.04 : 1), y + 1); }
    if (z && !o.hide && o.state !== 'ok' && o.state !== 'idle') { // what is still missing, as an arrow toward the zone
      const edge = z.at + (o.value > z.at ? z.tol : -z.tol); g.strokeStyle = INK[o.state]; g.lineWidth = R * 0.055; arc(o.value, edge, R * 0.7); g.stroke(); const t = to(edge) * D, s = o.value > z.at ? -1 : 1, [x, y] = at(edge, R * 0.7); g.save(); g.translate(x, y); g.rotate(t + (s < 0 ? Math.PI : 0)); g.fillStyle = INK[o.state]; g.beginPath(); g.moveTo(R * 0.02, -R * 0.1); g.lineTo(R * 0.17, 0); g.lineTo(R * 0.02, R * 0.1); g.fill(); g.restore();
    }
    const ink = INK[o.state] || INK.idle; g.fillStyle = ink; g.font = `800 ${R * 0.44}px ${F}`; g.fillText(o.hide ? '؟' : String(Math.abs(Math.round(o.value))), 0, R * (o.bare ? 0.6 : 0.47)); g.direction = 'rtl'; if (!o.bare) { g.font = `700 ${Math.max(13, R * 0.235)}px ${F}`; g.fillText(o.word, 0, R * 0.79); }
    if (!o.hide) { const t = to(o.value) * D; g.save(); g.rotate(t); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 5 * dpr; g.shadowOffsetY = 2 * dpr; g.fillStyle = o.needle || '#ff6a2b'; g.beginPath(); g.moveTo(-R * 0.045, R * 0.1); g.lineTo(-R * 0.018, -R * 0.93); g.lineTo(R * 0.018, -R * 0.93); g.lineTo(R * 0.045, R * 0.1); g.fill(); g.restore(); }
    const c = g.createRadialGradient(-R * 0.03, -R * 0.04, 0, 0, 0, R * 0.12); c.addColorStop(0, '#6d767d'); c.addColorStop(1, '#1a1e21'); g.fillStyle = c; g.beginPath(); g.arc(0, 0, R * 0.12, 0, 7); g.fill();
  }
  return { draw };
})();
