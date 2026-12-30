// helm.js: the steering wheel under a thumb. It is light, the way power steering is: a slow thumb moves it a degree at a time, one easy swipe
// spins it a whole turn, and near an angle the mentor has asked for it settles there by itself. Nothing jumps: the wheel always glides.
const Helm = (() => {
  const D = Math.PI / 180, LOCK = Rig.LOCK, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const GAIN = [110, 520, 1.7], CARRY = 0.2, SPIN = 1500; // where a swipe starts to count for more (degrees per second), where it counts most, how much more; seconds of roll after letting go; the fastest the rim may turn
  const h = { want: 0, at: 0, out: 0, v: 0, rate: 0, grip: null, to: null, mark: null, seat: false }, lighter = r => 1 + GAIN[2] * soft((r - GAIN[0]) / (GAIN[1] - GAIN[0]));
  let onSeat = () => { /* set by the cab */ };

  function set(w) { h.want = h.at = h.out = clamp(w, -LOCK, LOCK); h.v = h.rate = 0; h.to = null; h.seat = false; if (h.grip) h.grip.from = h.want; }
  function push(d) { h.want = clamp(h.want + d, -LOCK, LOCK); h.to = null; }
  function glide(w) { h.to = clamp(w, -LOCK, LOCK); h.v = 0; } // turn there by itself
  // mark = {at, hold: degrees either side in which the wheel sits exactly on it, reach: how much of the way there a swipe has to cover before the wheel finishes it}
  function aim(m) { if (m && h.mark && Math.abs(m.at - h.mark.at) > 0.5) h.seat = false; h.mark = m; }

  // ---------- the thumb: x and y are measured from the middle of the wheel, R is its radius ----------
  function down(id, x, y, t, R) { const r = Math.hypot(x, y); h.grip = { id, x, y, t, R, slide: r < 0.42 * R, from: h.want, far: 0 }; h.to = null; h.v = h.rate = 0; }
  function move(id, x, y, t) {
    const g = h.grip; if (!g || g.id !== id) return; const dx = x - g.x, dy = y - g.y, r = Math.hypot(g.x, g.y) || 1, dt = clamp(t - g.t, 4, 60) / 1000; if (!dx && !dy) return;
    const raw = (g.slide ? dx / (0.85 * g.R) : (g.x * dy - g.y * dx) / (r * Math.max(r, 0.55 * g.R))) / D, now = Math.abs(raw) / dt; // round the rim, or straight across when the thumb started on the hub
    h.rate += (now - h.rate) * 0.45; const d = raw * lighter(h.rate); h.want = clamp(h.want + d, -LOCK, LOCK); h.v += (d / dt - h.v) * 0.4; g.x = x; g.y = y; g.t = t; g.far += Math.abs(raw);
  }
  function up(id, t) { // letting go: a swipe rolls on a little, and ends on the mark when it was meant for it
    const g = h.grip; if (!g || (id !== undefined && g.id !== id)) return null; h.grip = null; const tap = g.far < 4; if (t - g.t > 90) h.v = 0; const m = h.mark, land = clamp(h.want + clamp(h.v * CARRY, -420, 420), -LOCK, LOCK); let to = land;
    if (m) { const need = m.at - g.from, done = Math.abs(need) < 1 ? 1 : (land - g.from) / need; if (Math.abs(land - m.at) < 2.2 * m.hold || (!tap && done >= m.reach && (land - m.at) * Math.sign(need) < 220)) to = m.at; } if (Math.abs(to) < 9) to = 0; if (Math.abs(to - h.want) > 0.5) h.to = to; h.v = 0; return { tap, hub: g.slide };
  }

  // Near the mark the wheel sits still for a moment, so there is something to feel; past it, it comes loose again without a jump.
  function sit(w) { const m = h.mark; if (!m) return w; const x = w - m.at, a = Math.abs(x), k = m.hold; return a <= k ? m.at : a < 3 * k ? m.at + Math.sign(x) * (a - k) * 1.5 : w; }
  function tick(dt, now) { // -> the angle of the wheel. now = the angle the cab has, in case something else turned it
    if (Math.abs(now - h.out) > 0.05) set(now); if (h.to !== null) { h.want += (h.to - h.want) * (1 - Math.exp(-dt / 0.1)); if (Math.abs(h.to - h.want) < 0.4) { h.want = h.to; h.to = null; } }
    const aimed = sit(h.want), d = (aimed - h.at) * (1 - Math.exp(-dt / 0.032)); h.at += clamp(d, -SPIN * dt, SPIN * dt); if (Math.abs(aimed - h.at) < 0.05) h.at = aimed; const m = h.mark, on = !!m && Math.abs(h.at - m.at) < 1; if (on && !h.seat) onSeat(m); h.seat = on; return h.out = h.at;
  }
  return { set, push, glide, aim, down, move, up, tick, seated: f => { onSeat = f; }, get busy() { return !!h.grip || h.to !== null || Math.abs(h.want - h.at) > 0.5; }, get held() { return !!h.grip; }, get mark() { return h.mark; } };
})();
if (typeof module !== 'undefined') module.exports = Helm;
