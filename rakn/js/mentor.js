// mentor.js: كابتن حسن. His face, his captions, and when he speaks: before an exercise, at every step, and the moment something goes wrong.
// What he says is in talk.js, how it sounds is in voice.js; this file decides.
const Mentor = (() => {
  'use strict';
  const $ = id => document.getElementById(id), T = Talk, L = T.LIVE, D = Math.PI / 180, turnOf = {}, met = new Set();
  const pick = k => { const l = L[k]; turnOf[k] = ((turnOf[k] === undefined ? -1 : turnOf[k]) + 1) % l.length; return l[turnOf[k]]; }; // the same thing is not said twice in the same words
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, face = (cls = '') => `<svg class="mug ${cls}" viewBox="0 0 120 120" aria-hidden="true"><use href="#hassan"/></svg>`;

  // ---------- captions: one or two sentences at a time, wherever he is talking from ----------
  let spot = null, note = '', beat = 0, raf = 0; // spot = {el, text, box}: the strip that is speaking; without one, his bubble in the cab
  const cut = t => { const out = []; for (const s of t.match(/[^.؟!:]+[.؟!:]*\s*/g) || [t]) { const l = out[out.length - 1]; if (l && (l + s).length < 62) out[out.length - 1] = l + s; else out.push(s); } return out.map(s => s.trim()); };
  function bubble(t, live) { const e = $('sub'), s = e.firstElementChild; if (s.textContent !== t) s.textContent = t || ''; e.hidden = !t; e.classList.toggle('live', !!live); $('sim').classList.toggle('say', !!t); }
  function show(t) { if (spot && spot.el.isConnected) { spot.el.textContent = t || spot.text; spot.box.classList.toggle('on', !!t); } else if (!$('sim').hidden) bubble(t || note, !!t); }
  function captions(e) {
    clearTimeout(beat); if (!e.on) { beat = setTimeout(() => { show(''); mouth(false); if (spot) { spot.box.classList.remove('on'); spot = null; } }, 260); return mouth(false); }
    const bits = cut(e.text), all = e.text.length; let i = 0; const step = () => { if (i >= bits.length) return; show(bits[i]); const ms = e.ms * bits[i].length / all; i++; beat = setTimeout(step, ms); }; step(); mouth(!e.mute);
  }
  const onCall = () => typeof Call !== 'undefined' && Call.on;
  function mouth(on) { document.querySelectorAll('.mug.talks').forEach(f => { f.classList.remove('talks'); f.style.removeProperty('--talk'); }); cancelAnimationFrame(raf); if (!on) return; const f = onCall() ? $('call').querySelector('.mug') : !$('talk').hidden ? $('talk').querySelector('.mug') : spot && spot.el.isConnected ? spot.box.querySelector('.mug') : $('sim').hidden ? null : $('mate').querySelector('.mug'); if (!f) return; f.classList.add('talks'); if (calm) return; let v = 0; const go = () => { const l = Voice.level(); v += (l - v) * (l > v ? 0.6 : 0.3); f.style.setProperty('--talk', v.toFixed(2)); raf = requestAnimationFrame(go); }; go(); }
  Voice.onLine(captions);
  if (!calm) (function blink() { setTimeout(() => { const f = onCall() ? $('call').querySelector('.mug') : !$('talk').hidden ? $('talk').querySelector('.mug') : $('sim').hidden ? document.querySelector('#today .mug') : $('sheet').hidden ? $('mate').querySelector('.mug') : $('sheet').querySelector('.mug'); if (f && !document.hidden) { f.style.setProperty('--lid', 1); setTimeout(() => f.style.removeProperty('--lid'), 130); } blink(); }, 2600 + Math.random() * 3600); })(); // set by hand: a running animation inside the sheet makes some phones drop part of the 3D picture

  const say = (l, pri = 1, o = {}) => { if (!o.strip) spot = null; return Voice.say(l, { ...o, pri }); };
  const chat = (l, o) => say(l, 0, o); // only when he has nothing better to say

  // ---------- a strip: his face, a line of text, and a tap to hear it ----------
  const speech = new Map(); let ids = 0;
  const talkTo = () => `<button class="talkto" data-talk><svg class="ic"><use href="#i-mic"/></svg><b>كلّمني</b><span>بصوتك، زي أي مكالمة</span></button>`; // the way into a conversation with him
  function strip(text, lines, o = {}) { const id = 'say' + ++ids; speech.set(id, { lines: [].concat(lines).filter(Boolean), o }); const s = `<button class="who${o.cls ? ' ' + o.cls : ''}" id="${id}" aria-label="اسمع ${T.NAME}">${face()}<span class="line"><b>${o.name || T.NAME}</b><span>${text}</span></span><i class="play" aria-hidden="true"><svg class="ic"><use href="#i-sound"/></svg><svg class="ic"><use href="#i-stop2"/></svg></i></button>`; return o.talk ? `<div class="duo">${s}${talkTo()}</div>` : s; }
  function speak(id) { const box = $(id), sp = speech.get(id); if (!box || !sp) return false; const el = box.querySelector('.line>span'); Voice.hush(); clearTimeout(beat); if (spot) { spot.el.textContent = spot.text; spot.box.classList.remove('on'); } spot = { el, text: el.textContent, box }; box.classList.add('on'); const ok = say(sp.lines, 1, { ...sp.o.say, strip: true, wait: 9000 }); return ok; }
  document.addEventListener('click', e => { const b = e.target.closest('.who'); if (!b || !speech.has(b.id)) return; if (b.classList.contains('on')) { Voice.hush(); return; } if (!Voice.mentor && Call.touch(() => { if (b.isConnected) speak(b.id); })) return; if (!Voice.on || !Voice.mentor) Voice.set('mentor', true); speak(b.id); }); // his own voice first; the recordings are for those who asked for them
  // Speaks a sheet's strip by itself: only with the sound on, and once for the same words.
  function auto(root, key) { const b = root.querySelector('.who'); if (!b || !Voice.on || !Voice.mentor || !Voice.live || (key && met.has(key))) return; if (key) met.add(key); setTimeout(() => { if (b.isConnected && !Voice.busy) speak(b.id); }, 380); }

  // ---------- beside the driver ----------
  let S = null, m = null; // m = what he has noticed since this move began
  const fresh = () => ({ wheel: S ? S.wheel : 0, from: S ? S.wheel : 0, to: null, t: 0, since: 0, seat: false, at: -9, idle: 0, quiet: 0, wrong: 0, off: -9, low: -9, half: false, during: false, spot: 0, nudged: -9, told: {} });
  const begin = state => { S = state; m = fresh(); note = ''; }, once = (k, f) => { if (m.told[k]) return; m.told[k] = 1; f(); };
  function hint(t) { note = t || ''; if (!Voice.busy || Voice.pri < 0) show(''); if (!Voice.busy) bubble(note, false); } // a quiet caption: shown whenever he is not talking

  // ---------- one flowing drive: he explains while he drives, or tells the driver what to do in time for the move ----------
  const demo = () => S.mode === 'watch', part = k => { const l = T.show(S.L.id, S.blind); return l[l.length - S.L.steps.length + k] || {}; }, words = k => !demo() ? T.order(S.L, k) : S.L.fix ? { redo: Know.HELP.redo, again: Know.HELP.again }[S.L.steps[k].why] || T.order(S.L, k) : part(k).say, tail = () => Voice.left() / 1000;
  function lead(k) { // seconds before the mark at which he starts to speak, so that the word that counts falls on it
    if (!demo()) return 0.95 + Voice.lag; const l = words(k) || '', i = l.search(/[.،]/); return Voice.lag + Math.max(0.6, Math.min(3.2, Voice.ms(l) / 1000 * (i > 0 && i < l.length - 2 ? i / l.length : 0.45)));
  }
  const len = l => l ? Voice.ms(l) / 1000 + Voice.lag : 0, needs = k => { const st = S.L.steps[k]; return demo() ? len(part(k).on) + (k && S.L.steps[k - 1].dir === st.dir ? Math.max(0, len(words(k)) - lead(k)) : 2.6) + (S.L.steps[k + 1] ? lead(k + 1) : 0) + 1.3 : st.why === 'find' || S.L.live ? 0 : len(T.go(S.L, st)) + len(words(k)) + 1.3; }; // the time this move has to take for his words to fit into it
  function reset(good) { const w = m; m = fresh(); m.good = good; if (w && w.t - w.off < 3) m.off = -0.5; }
  function order(k) { reset(false); m.called = true; const l = words(k); if (S.mend && !S.mend.said && S.L.steps[k].why === S.mend.kind) { S.mend.said = true; m.good = true; } if (l) say(l, 1, { add: demo() }); } // on the roll
  function open(k, o = {}) { // from a standstill; -> seconds to wait before the truck moves. o = {first, after: he is still finishing a sentence, pre: lines before the order, word: lines instead of it}
    reset(false); const l = o.word ? '' : words(k), intro = (o.word || o.pre || (!o.first || demo() ? [] : S.L.fix ? [T.MODE.fix] : !met.has('one!') ? (met.add('one!'), [T.MODE.one]) : S.shown ? [T.MODE.yours] : [])).filter(Boolean), late = o.after ? tail() : 0, wait = intro.reduce((t, x) => t + Voice.ms(x) / 1000 + 0.1, 0);
    if (S.mend && !S.mend.said && S.L.steps[k].why === S.mend.kind) { S.mend.said = true; m.good = true; } say([...intro, l], 1, { add: o.after, must: true }); return late + wait + (demo() ? Math.max(0.4, Voice.ms(l || '') / 1000 - 2.6) : 0.5);
  }
  function arrive(last) { const l = !demo() ? T.arrive(S.L, S.k, last) : !S.L.fix ? part(S.k).end : last ? T.SHOW.a60[3].end : ''; if (l) say(l, 2, { must: true }); return l || ''; }
  // Every frame of the drive. o = {st, j: where the wheel is against where it should be, left: feet to the end of the move, want, moving, idle, called, live, demo, last, eta: seconds left}
  function ride(dt, o) {
    m.t += dt; m.since += dt; if (o.want !== m.to) { const far = m.to === null || Math.abs(o.want - m.to) > 60; m.to = o.want; if (far) { m.from = S.wheel; m.seat = Math.abs(S.wheel - o.want) < 30; m.since = 0; m.half = false; m.wrong = 0; if (m.seat) { m.at = m.t; m.sat = S.wheel; } } } const d = S.wheel - m.wheel, need = Math.abs(m.to - m.from), rest = Math.abs(m.to - S.wheel); m.wheel = S.wheel;
    if (!o.demo && !o.live) {
      if (!m.seat) {
        if (Math.abs(d) > 0.4) m.wrong = Math.sign(d) !== Math.sign(m.to - S.wheel) && o.j.is !== 'ok' ? m.wrong + Math.abs(d) : Math.max(0, m.wrong - Math.abs(d)); if (m.wrong > 45 && m.t - m.off > 3.2) { m.wrong = 0; m.off = m.t; say(pick(m.to > S.wheel ? 'otherR' : 'otherL'), 2); }
        if (o.j.is === 'ok') { m.seat = true; m.at = m.t; m.sat = S.wheel; if (need > 70) Voice.chime.ok(); if (need > 70 && (!Voice.busy || tail() < 0.5)) say(m.good ? T.GOOD : pick('ok'), 1, { add: true }); else if (m.good) m.owe = true; }
        else if (!m.half && need > 200 && S.grip && rest < need * 0.55 && rest > 80 && !Voice.busy) { m.half = true; chat(pick('more')); }
        else if (o.idle > 2.4 && m.since > 2.8 && !S.grip && !Voice.busy && m.t - m.nudged > 4.5) { m.nudged = m.t; m.calls = (m.calls || 0) + 1; say(m.calls > 2 ? pick('idle') : pick(o.j.is === 'over' ? 'over' : Math.abs(m.to) < 5 ? 'go0' : m.to > S.wheel ? 'goR' : 'goL'), 1); if (m.calls > 2) m.nudged = m.t + 14; }
      } else if (!o.called && o.j.is !== 'ok' && m.t - m.off > 3) { m.off = m.t; const lost = Math.abs(S.wheel - m.sat) > 60; if (lost) { m.seat = false; m.from = S.wheel; } say(pick(lost ? 'slip' : o.j.is === 'over' ? 'over' : 'more'), lost ? 2 : 1); } // his hand let go, or the truck has come to need a little more
    } else if (o.live && !o.demo && o.moving) { if (o.j.is === 'ok') { if (m.drift && m.t - m.off > 1.2) { m.drift = false; chat(pick('ok')); } } else if (m.t - m.off > 3.2) { m.off = m.t; m.drift = true; say(pick(o.j.turn > 0 ? 'driftR' : 'driftL'), 1); } }
    if (m.owe && !Voice.busy) { m.owe = false; chat(T.GOOD); }
    if (!m.during && !o.called && o.moving && (m.seat || o.demo) && m.t - m.at > 0.35 && m.since > 0.5 && !Voice.busy) { const l = o.demo ? (S.L.fix ? '' : part(S.k).on) : o.live || o.st.why === 'find' ? '' : T.go(S.L, o.st); if (!l) m.during = true; else if (o.eta - (o.last ? 0 : lead(S.k + 1)) > Voice.ms(l) / 1000 + 0.15) { m.during = true; chat(l); } else if (o.eta < 1.2) m.during = true; } // only what there is time for, so he never has to cut himself short
    if (o.last && o.st.dir < 0 && !o.demo && !Voice.busy) { const k = o.left < 5 ? 3 : o.left < 13 ? 2 : o.left < 27 ? 1 : 0; if (k > m.spot && (m.during || o.left < 13)) { m.spot = k; m.during = true; chat(k === 3 ? T.SPOT.slow : k === 2 ? T.SPOT.near : T.SPOT.far); } } // the way a man standing behind the truck waves it in
  }

  // ---------- the driver has the gear, the gas and the brake as well: he only names the move and watches the feet ----------
  function step(first) {
    const st = S.L.steps[S.k], mode = first && !met.has('two!') ? (met.add('two!'), [T.MODE.two]) : []; m = fresh(); m.need = S.gear !== st.dir; const o = { add: [...L.done, ...L.past].includes(Voice.text), must: true }; say(m.need ? [...mode, pick(st.dir < 0 ? 'needR' : 'needD')] : [...mode, T.order(S.L, S.k)], 1, o); // his last word on the step before is not cut short
  }
  const geared = () => { if (m.need) { m.need = false; say(T.order(S.L, S.k), 1, { must: true }); } };
  function steady(rolled) { const st = S.L.steps[S.k]; if (rolled || m.told.go) return; m.told.go = 1; const early = { add: m.t < 1.4, must: true }; if (st.why === 'find' && early.add) return; say([!early.add && pick('ok'), T.go(S.L, st)], 1, early); } // the wheel was already right: let him finish his sentence first
  function guide(dt, j, o) { // o = {can, left, len, moving, live}
    m.t += dt; const d = S.wheel - m.wheel; m.quiet = Math.abs(d) < 0.6 ? m.quiet + dt : 0; if (Math.abs(d) >= 0.6 || S.gas || S.brake) m.idle = 0; else m.idle += dt;
    if (!S.set) { // the wheel is on its way
      if (Math.abs(d) > 0.6) { const away = Math.sign(d) !== j.turn && (j.is === 'low' || j.is === 'other'); m.wrong = away ? m.wrong + Math.abs(d) : Math.max(0, m.wrong - Math.abs(d)); } if (m.wrong > 40 && m.t - m.off > 3.2) { m.wrong = 0; m.off = m.t; say(pick(j.turn > 0 ? 'otherR' : 'otherL'), 2); }
      if (S.gas && m.t > 1.2 && m.t - m.nudged > 5 && j.is !== 'ok') { m.nudged = m.t; say(pick('wait'), 2); } else if (m.quiet > 0.55 && j.is === 'over' && m.t - m.low > 4) { m.low = m.t; say(pick('over'), 2); } else if (m.quiet > 2.4 && !Voice.busy && (j.is === 'low' || j.is === 'other') && m.t > 3 && m.t - m.low > 6 && m.idle < 8) { m.low = m.t; if (j.is === 'low') chat(pick('more')); }
    } else if (o.moving) { if (o.live) { if (j.is !== 'ok' && m.t - m.off > 3.4) { m.off = m.t; say(pick(j.turn > 0 ? 'driftR' : 'driftL'), 1); } } if (o.left < 9 && o.left > 3.4 && Math.abs(S.v) > 2.8) once('slow', () => say(pick('slow'), 2)); }
    if (m.idle > 9 && !Voice.busy) { m.idle = -14; if (!m.told.idle && m.t > 20) once('idle', () => chat(pick('idle'))); else if (!S.set) chat(T.order(S.L, S.k)); else chat(pick('gas')); }
    m.wheel = S.wheel;
  }
  const slipped = () => { m.off = m.t; say(pick('slip'), 2); }, count = n => { if (!T.COUNT[n] || Voice.lag || (Voice.busy && Voice.pri > 0 && tail() > 0.4 && n < 4)) return; say(T.COUNT[n], 1, { wait: 350, add: tail() < 0.5 }); }; // in the middle of a sentence he lets the first ones pass: the numbers on the picture count without him

  // ---------- alone, but watched ----------
  function watch(dt, e) { // e = {near, bend, lined, out, over}: what he sees from outside
    m.t += dt; const every = (k, s) => { if (m.t - (m.told[k] || -99) < s) return false; m.told[k] = m.t; return true; };
    if (e.bend > 74 && S.gear < 0 && S.v) { if (every('close', 6)) say(T.SOLO.close, 3); } else if (e.bend > 61 && S.gear < 0 && S.v) { if (every('bend', 6)) say(e.turn > 0 ? T.SOLO.bendR : T.SOLO.bendL, 2); }
    else if (e.near && e.near.d < 1.9 && S.v && !e.lined) { if (every('near' + e.name, 8) && every('near', 3.5)) say(T.near(e.name), 2); } else if (e.lined && e.out > 9) { if (every('lined', 40)) say(T.SOLO.lined, 1); } else if (e.lined && e.out <= 2.4 && e.out > -5 && S.v) { if (every('here', 9)) say(T.SOLO.here, 3); } else if (e.lined && e.out < -5) { if (every('deep', 8)) say(T.SOLO.deep, 2); }
  }
  return { T, face, cut, mouth, strip, talkTo, speak, auto, say, chat, pick, hint, begin, lead, needs, order, open, arrive, tail, ride, step, geared, steady, guide, count, slipped, watch, met, once, get note() { return note; }, get at() { return !!(spot && spot.el.isConnected); }, get m() { return m; } };
})();
