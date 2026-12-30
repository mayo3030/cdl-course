// voice.js: the sound of the course: the mentor's voice, a quiet truck under him, and short chimes. While he is on the line (call.js) every sentence of
// the course is his to say, live and in his own words; off the line there are the recordings. Each has its own switch and one button mutes the lot. Nothing sounds before the driver's first touch. With the sound off, or a line that has no recording, the words still
// take their time on the screen, so the lesson runs the same.
const Voice = (() => {
  const KEY = 'rakn.sound', read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }, keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ mute: st.mute, mentor: st.mentor, truck: st.truck })); } catch (e) { /* private mode */ } };
  const old = read(), st = { mute: !!old.mute, mentor: old.mentor === true, truck: old.truck !== false }, tell = new Set(), hear = new Set();
  let cx = null, out, vox, man = null, via = null, eye, road, fx, ui, wave = null, awake = false;
  const heard = () => awake && !st.mute, live = () => !!via && via.on(), speaks = () => heard() && st.mentor && !live(); // via = the captain on the line: {on, talking, say(lines, rank, {start, end}), stop, left, level}

  // ---------- the desk: mentor over truck over chimes ----------
  function wake() { // only ever from a touch or a key press
    awake = true; if (cx) { if (cx.state !== 'running' && !document.hidden) cx.resume().catch(() => { /* the next touch tries again */ }); return cx; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older phone: the ringer switch decides */ }
    cx = new A(); out = cx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; const top = cx.createGain(); top.gain.value = 0.86; out.connect(top).connect(cx.destination); const bus = v => { const g = cx.createGain(); g.gain.value = v; g.connect(out); return g; };
    vox = bus(1.15); try { const n = Math.round(0.26 * cx.sampleRate), h = cx.createBuffer(1, n, cx.sampleRate), d = h.getChannelData(0), room = cx.createConvolver(), soft = cx.createBiquadFilter(), wet = cx.createGain(); let e = 0; for (let i = Math.round(0.003 * cx.sampleRate); i < n; i++) { d[i] = (Math.random() * 2 - 1) * Math.exp(-6.9 * i / cx.sampleRate / 0.24); e += d[i] * d[i]; } for (let i = 0; i < n; i++) d[i] /= Math.sqrt(e); room.normalize = false; room.buffer = h; soft.type = 'lowpass'; soft.frequency.value = 6500; wet.gain.value = 0.25; vox.connect(room).connect(soft).connect(wet).connect(out); } catch (e) { /* an older browser: the dry voice */ } road = bus(0); const low = cx.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 62; road.disconnect(); road.connect(low).connect(out); fx = bus(0.6); ui = bus(0.8); man = bus(1.25); eye = cx.createAnalyser(); eye.fftSize = 512; vox.connect(eye); wave = new Float32Array(512); if (cx.state !== 'running') cx.resume().catch(() => { /* waits for a touch */ }); file('engine.mp3').catch(() => { /* a silent truck */ }); lines(); return cx;
  }
  for (const n of ['pointerdown', 'keydown', 'touchend']) addEventListener(n, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!cx) return; if (document.hidden) { if (live()) return; hush(); cx.suspend().catch(() => { /* already asleep */ }); } else if (heard()) cx.resume().catch(() => { /* the next touch */ }); });

  // ---------- the recordings: one index, and files that hold many lines one after the other ----------
  const files = new Map(), clips = new Map(), here = new Set(), lent = []; let index = null, book = new Map();
  const file = n => { if (!files.has(n)) files.set(n, fetch('voice/' + n).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then(b => { here.add(n); return b; }).catch(e => { files.delete(n); throw e; })); return files.get(n); };
  const lines = () => index || (index = fetch('voice/index.json').then(r => r.json()).then(a => { book = new Map(a.map(l => [l.t, l])); tell.forEach(f => f()); }).catch(() => { index = null; }));
  async function clip(t) { if (clips.has(t)) return clips.get(t); await lines(); const l = book.get(t); if (!l || !cx) return null; const b = await file(l.f), c = await cx.decodeAudioData(b.slice(l.a, l.a + l.n)); if (l.ms < 6000) { clips.set(t, c); if (clips.size > 48) clips.delete(clips.keys().next().value); } return c; }
  const load = async list => { if (st.mute || !st.mentor || live()) return; await lines(); await Promise.all([...new Set(list.map(t => (book.get(t) || {}).f).filter(Boolean))].map(f => file(f).catch(() => { /* tried again when it is needed */ }))); }; // have the files here before they are needed
  const ready = list => !speaks() || !cx || (book.size > 0 && list.every(t => !t || !book.has(t) || here.has(book.get(t).f)));

  function lend(t, pcm, rate) { if (!cx) return; const b = cx.createBuffer(1, pcm.length, rate); b.copyToChannel(pcm, 0); clips.delete(t); clips.set(t, b); book.set(t, { t, live: true, ms: Math.round(1000 * pcm.length / rate) }); lent.push(t); while (lent.length > 24) { const x = lent.shift(); if (!lent.includes(x)) { clips.delete(x); if ((book.get(x) || {}).live) book.delete(x); } } } // a sentence made just now (mouth.js), said like any other

  // ---------- speaking ----------
  // say(line or lines, {pri: 0 chat, 1 guidance, 2 correction, 3 danger; add: after what is being said, not instead of it; must: said even if something more urgent is on, right after it; then: called when all is said; wait: ms a line may be late})
  let now = null, last = '', stamp = 0, slow = 1; const guess = t => Math.max(900, 420 + t.length * 58), news = e => hear.forEach(f => f(e));
  function say(parts, o = {}) {
    parts = [].concat(parts).filter(Boolean); const key = parts.join('|'), pri = o.pri === undefined ? 1 : o.pri; if (!parts.length) return false; if (live() && via.talking()) { if (o.must) held.push([parts, o]); return false; } const queue = () => { now.parts.push(...parts); now.ranks.push(...parts.map(() => pri)); return true; }; if (now && now.pri > pri) return !!o.must && queue(); if (now && now.key === key) return true; if (o.add && now) return queue();
    cut(); now = { id: ++stamp, parts, ranks: parts.map(() => pri), key, pri, i: -1, o, src: null, timer: 0, at: performance.now(), len: 0 }; last = key; next(now); return true;
  }
  function cut() { const j = now; if (!j) return; now = null; clearTimeout(j.timer); clearTimeout(j.show); if (j.sent) via.stop(); if (j.src) { try { j.g.gain.setTargetAtTime(0, cx.currentTime, 0.025); j.src.stop(cx.currentTime + 0.12); } catch (e) { /* already over */ } } }
  function next(j) {
    if (now !== j) return; if (++j.i >= j.parts.length) { now = null; news({ on: false }); if (j.o.then) j.o.then(); return; } j.pri = j.ranks[j.i]; const t = j.parts[j.i], l = book.get(t), silent = ms => { j.at = performance.now(); j.len = ms; news({ on: true, text: t, ms, i: j.i, n: j.parts.length, mute: true }); j.timer = setTimeout(() => next(j), ms); };
    if (live() && !j.sent && told(j)) return; if (!speaks() || (index && book.size && !l)) return silent(ms(t)); let late = false; const patience = setTimeout(() => { late = true; if (now === j) silent(ms(t)); }, o2(j, t));
    clip(t).then(c => { clearTimeout(patience); if (late || now !== j) return; if (!c || !cx || cx.state !== 'running') return silent(ms(t)); const s = cx.createBufferSource(), g = cx.createGain(); s.buffer = c; s.connect(g).connect(vox); j.src = s; j.g = g; j.at = performance.now(); s.playbackRate.value = l && l.live ? 1 : slow; j.len = c.duration * 1000 / s.playbackRate.value; s.onended = () => { if (now === j) j.timer = setTimeout(() => next(j), 90); }; s.start(); news({ on: true, text: t, ms: j.len, i: j.i, n: j.parts.length }); }).catch(() => { clearTimeout(patience); if (!late && now === j) silent(ms(t)); });
  }
  // On the line he says it himself: all that is left of the sentence in one breath, or one line at a time where each goes with something on the screen. -> did he take it?
  const held = []; function told(j) {
    const n = j.o.each ? 1 : j.parts.length - j.i, l = j.parts.slice(j.i, j.i + n), all = l.reduce((s, t) => s + guess(t), 0); let k = j.i; const line = () => { if (now !== j || k >= j.i + n) return; const t = j.parts[k], d = guess(t); j.at = performance.now(); j.len = l.slice(k - j.i).reduce((s, x) => s + guess(x), 0); news({ on: true, text: t, ms: d, i: k, n: j.parts.length }); k++; if (k < j.i + n) j.show = setTimeout(line, d); };
    j.sent = n; if (!via.say(l, j.pri, { start: line, end: () => { if (now !== j) return; clearTimeout(j.show); j.sent = 0; j.i += n - 1; j.timer = setTimeout(() => next(j), 60); } })) { j.sent = 0; return false; } j.src = null; j.at = performance.now(); j.len = all + LAG; return true;
  }
  const LAG = 700, free = () => { while (held.length && live() && !via.talking()) { const [p, o] = held.shift(); if (say(p, o)) return; } }; // what had to be said waits until the two of them have finished talking
  const o2 = (j, t) => j.o.wait || (t.length > 85 ? 9000 : 900); // a long explanation may load first; a short order is useless late
  const ms = t => { if (live()) return guess(t); const l = book.get(t); return l ? (l.live ? l.ms : l.ms / slow) : guess(t); }; // how long a line takes to say
  function left() { const j = now; if (!j) return live() && via.talking() ? via.left() : 0; let t = Math.max(0, (j.len || (j.i < 0 ? 0 : ms(j.parts[j.i]))) - (performance.now() - j.at)); for (let i = j.i + (j.sent || 1); i < j.parts.length; i++) t += ms(j.parts[i]) + 90; return t; } // and how long until he is done
  function hush() { const was = !!now; cut(); if (was) news({ on: false }); }
  const rest = () => now ? now.parts.slice(Math.max(0, now.i)) : []; // what he has not finished saying
  function level() { if (live()) return Math.min(1, via.level() * 6); if (!eye || !now || !now.src) return 0; eye.getFloatTimeDomainData(wave); let s = 0; for (let i = 0; i < wave.length; i += 2) s += wave[i] * wave[i]; return Math.min(1, Math.sqrt(s / (wave.length / 2)) * 5.2); } // how open his mouth is

  // ---------- chimes ----------
  function beep(list, type = 'sine', gain = 0.16) { // [frequency, start, length]
    if (!heard() || !cx) return; try { const t0 = cx.currentTime + 0.01; for (const [f, t, d] of list) { const o = cx.createOscillator(), g = cx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + t); g.gain.linearRampToValueAtTime(gain, t0 + t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t0 + t + d); o.connect(g).connect(ui); o.start(t0 + t); o.stop(t0 + t + d + 0.03); } } catch (e) { /* no audio here */ }
  }
  const chime = { ok: () => beep([[880, 0, 0.14], [1318, 0.08, 0.24]], 'sine', 0.1), step: () => beep([[659, 0, 0.16], [880, 0.1, 0.16], [1318, 0.2, 0.4]], 'sine', 0.12), bad: () => beep([[196, 0, 0.26], [147, 0.1, 0.36]], 'triangle', 0.22), stop: () => beep([[988, 0, 0.09], [988, 0.14, 0.09]], 'triangle', 0.13), tick: () => beep([[1175, 0, 0.08]], 'sine', 0.09), horn: () => beep([[233, 0, 0.55], [294, 0, 0.55], [349, 0, 0.55]], 'sawtooth', 0.06) };

  // ---------- the truck: a real idle that rises with the pedal, air, the gear, the pedal, a knock ----------
  let run = null, rpm = 0, hiss = null, calm = false; const LOOP = 8; // seconds of engine that repeat, after a short lead-in
  const noise = () => { if (hiss) return hiss; const n = cx.sampleRate * 1.2, b = cx.createBuffer(1, n, cx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return hiss = b; };
  async function start() { if (run || !cx) return; run = { wait: true }; try { const b = await cx.decodeAudioData((await file('engine.mp3')).slice(0)), s = cx.createBufferSource(), f = cx.createBiquadFilter(), g = cx.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.25; s.loopEnd = 0.25 + LOOP; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0.5; s.connect(f).connect(g).connect(road); s.start(0, 0.25); run = { s, f, g }; } catch (e) { run = null; } }
  // o = {on: the cab is alive, gas, brake, v: feet per second, dir}; called from the drawing loop
  function truck(o) {
    if (!cx) return; const alive = o.on && heard() && st.truck, t = cx.currentTime; road.gain.setTargetAtTime(alive ? (now && now.src ? 0.24 : 0.48) * (calm ? 0.3 : 1) : 0, t, alive ? 0.18 : 0.12); if (!alive) return; if (!run) start();
    const want = Math.min(1, (o.gas ? 0.42 : 0) + Math.min(0.42, Math.abs(o.v) / 13)); rpm += (want - rpm) * Math.min(1, o.dt * (want > rpm ? 2.6 : 1.7)); if (!run || run.wait) return; run.s.playbackRate.setTargetAtTime(0.86 + 0.62 * rpm, t, 0.06); run.f.frequency.setTargetAtTime(620 + 2100 * rpm, t, 0.08); run.g.gain.setTargetAtTime(0.42 + 0.5 * rpm, t, 0.08);
  }
  function air(gain = 0.16, sec = 0.42, freq = 3400) { if (!cx || !heard() || !st.truck) return; const t = cx.currentTime, s = cx.createBufferSource(), f = cx.createBiquadFilter(), g = cx.createGain(); s.buffer = noise(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.55, t + sec); f.Q.value = 0.7; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + sec); s.connect(f).connect(g).connect(fx); s.start(t); s.stop(t + sec + 0.05); }
  function thud(f0 = 95, gain = 0.5, sec = 0.16) { if (!cx || !heard() || !st.truck) return; const t = cx.currentTime, o = cx.createOscillator(), g = cx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f0 * 2.4, t); o.frequency.exponentialRampToValueAtTime(f0, t + sec * 0.5); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + sec); o.connect(g).connect(fx); o.start(t); o.stop(t + sec + 0.02); }
  const sfx = {
    gear(g) { thud(120, 0.45, 0.1); air(0.1, 0.2, 2600); if (cx && heard() && st.truck) beep(g < 0 ? [[1046, 0.12, 0.13], [1046, 0.36, 0.13]] : [[784, 0.12, 0.16]], 'sine', 0.07); }, // two short notes for R, one for D
    stop() { air(0.2, 0.55, 3000); }, brake() { air(0.07, 0.16, 4200); }, bump() { thud(62, 1, 0.42); air(0.3, 0.3, 1500); thud(180, 0.35, 0.09); },
  };

  // ---------- switches ----------
  function set(k, v) { if (k === 'mute') { st.mute = v; if (!v) wake(); } else { st[k] = v; if (v) { st.mute = false; wake(); } } if (st.mute || !st.mentor) { const j = now; if (j && j.src) hush(); } if (man) man.gain.setTargetAtTime(st.mute ? 0 : 1.25, cx.currentTime, 0.04); keep(); tell.forEach(f => f()); if (!st.mute && v !== false && k !== 'mute' || k === 'mute' && !v) chime.ok(); }
  return { wake, through: v => { via = v; held.length = 0; }, free, plug: () => man, get lag() { return live() ? LAG / 1000 : 0; }, say, hush, rest, low: yes => { calm = yes; }, pace: k => { slow = k; }, level, lend, load, ready, ms, left, truck, sfx, chime, set, has: t => book.has(t), onLine: f => hear.add(f), onChange: f => tell.add(f), get on() { return !st.mute; }, get mentor() { return st.mentor || live(); }, get truckOn() { return st.truck; }, get busy() { return !!now || (live() && via.talking()); }, get live() { return !!cx && cx.state === 'running'; }, get pri() { return now ? now.pri : live() && via.talking() ? 3 : -1; }, get last() { return last; }, get text() { return now && now.i >= 0 ? now.parts[now.i] : ''; } };
})();
