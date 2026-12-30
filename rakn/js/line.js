// line.js: the live line to Google's Gemini. The driver's voice goes out as it is and the captain's comes back as he makes it, with no writing in
// between: that is why he answers at once, sounds like a man, and falls silent when he is spoken over. This file knows nothing about trucks: it
// opens the line and keeps it open, sends what is said and what is written, plays what comes, and tells the page who is speaking.
const Line = (() => {
  'use strict';
  const HOST = 'generativelanguage.googleapis.com', PATH = '/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent', MODELS = ['gemini-live-1', 'gemini-4-live'], KEPT = 'rakn.line', now = () => performance.now(), sleep = ms => new Promise(f => setTimeout(f, ms));
  const mine = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), address = () => (mine && window.__line) || `wss://${HOST}${PATH}`, rest = () => (mine && window.__rest) || `https://${HOST}`; // the first model needs a key with billing; the second answers a free one as well
  const kept = (() => { try { return JSON.parse(localStorage.getItem(KEPT) || 'null') || {}; } catch (e) { return {}; } })(), keep = () => { try { localStorage.setItem(KEPT, JSON.stringify(kept)); } catch (e) { /* private mode */ } };
  let o = null, key = '', ws = null, shut = true, handle = '', busy = false, model = ''; // o = what the page wants to hear: {setup, heard, start, end, none, tool, cancel, state}
  let cx = null, stream = null, nodes = [], ear = null, mouth = null, gain = null, muted = false, idle = 0;

  // ---------- opening the line, and keeping it open ----------
  function why(code, reason) { // what Google means when it hangs up
    const r = String(reason || ''); if (/api[ _]?key|credential|unauthenticated/i.test(r)) return 'key'; if (/quota|exhaust|rate.?limit|too many/i.test(r)) return 'quota'; if (/voice/i.test(r)) return 'voice'; if (/location/i.test(r)) return 'place'; if (/billing|paid|tier|not found|bidigeneratecontent|permission|denied|precondition|disabled|not been used/i.test(r)) return 'model'; if (code === 1007 || code === 1003 || /invalid|unknown|unsupported|not supported|argument/i.test(r)) return 'setup'; return code === 1008 ? 'model' : 'net';
  }
  function connect(setup) {
    return new Promise((yes, no) => {
      let w, done = false; const fail = (kind, code, reason) => { if (done) return; done = true; clearTimeout(t); if (w) { w.onclose = w.onmessage = w.onerror = null; try { w.close(); } catch (e) { /* it never opened */ } } no({ kind, code, reason }); }, t = setTimeout(() => fail('net', 0, 'timeout'), 12000);
      try { w = new WebSocket(`${address()}?key=${encodeURIComponent(key)}`); } catch (e) { return fail('net', 0, e.message); } w.binaryType = 'arraybuffer'; w.onopen = () => w.send(JSON.stringify({ setup })); w.onclose = e => fail(why(e.code, e.reason), e.code, e.reason);
      w.onmessage = e => { const m = parse(e.data); if (!m || !m.setupComplete || done) return; done = true; clearTimeout(t); const old = ws; ws = w; w.onmessage = x => { const y = parse(x.data); if (y && ws === w) receive(y); }; w.onclose = x => lost(w, x); if (old) { old.onclose = old.onmessage = null; try { old.close(1000); } catch (x) { /* gone already */ } } if (!spoken) wait.length = 0; yes(); };
    });
  }
  const parse = d => { try { return JSON.parse(typeof d === 'string' ? d : new TextDecoder().decode(d)); } catch (e) { return null; } };
  async function dial(again) { // the best model this key may use, with everything it understands; what is refused is left out and remembered
    let m = Math.min(kept.m || 0, MODELS.length - 1), v = kept.v || 0, net = 0, dumb = false; for (;;) {
      if (shut) throw { kind: 'shut' }; try { await connect(o.setup({ model: MODELS[m], plain: v, handle: again ? handle : '' })); model = MODELS[m]; if (kept.m !== m || kept.v !== v) { kept.m = m; kept.v = v; kept.at = Date.now(); keep(); } return { model, fresh: !again }; } catch (e) {
        if (e.kind === 'key' || e.kind === 'place') throw e; if (e.kind === 'voice') { if (dumb) throw e; dumb = true; o.voice(); continue; } if (again && e.kind !== 'net') { again = false; handle = ''; continue; } if (e.kind === 'setup' && v < 3) { v++; continue; } if (e.kind !== 'net' && m < MODELS.length - 1) { m++; v = 0; continue; } if (e.kind === 'model' && v < 3) { v++; continue; } if (e.kind === 'net' && net++ < 1) { await sleep(600); continue; } throw e.kind === 'net' && !spoken ? await probe(e) : e;
      }
    }
  }
  async function probe(e) { // the line will not open and nobody says why: is it the connection, or the key?
    try { const r = await fetch(`${rest()}/v1beta/models?pageSize=1`, { headers: { 'x-goog-api-key': key } }); if (r.ok) return { kind: 'setup', code: e.code, reason: `WebSocket ${e.code} ${e.reason || ''}`.trim() }; const t = ((await r.json().catch(() => ({}))).error || {}).message || `HTTP ${r.status}`, k = why(0, t); return { kind: ['quota', 'place', 'model'].includes(k) ? k : 'key', code: r.status, reason: t }; } catch (x) { return e; }
  }
  function open(opt) { o = opt; key = opt.key; shut = false; handle = ''; turn = null; drop = ending = false; spoken = deaf = 0; early = asked = null; if (Date.now() - (kept.at || 0) > 6048e5) { delete kept.m; delete kept.v; } return dial(false); } // once a week the better model is tried again
  function lost(w, e) { if (ws !== w || shut) return; ws = null; const kind = why(e.code, e.reason); drop = ending = false; if (turn) { turn.over = true; } if (!spoken && ['quota', 'model'].includes(kind) && (kept.m || 0) < MODELS.length - 1) { kept.m = (kept.m || 0) + 1; kept.v = 0; handle = ''; keep(); return redial(); } if (['key', 'quota', 'place'].includes(kind)) return o.state('cut', { kind, reason: e.reason }); redial(); } // this key may open the better model, and not use it
  async function redial() { // the line drops now and then; what was said before is kept for him by Google
    if (busy || shut) return; busy = true; o.state('back'); for (const ms of [150, 1200, 3500]) { await sleep(ms); if (shut) break; try { const r = await dial(!!handle); busy = false; if (asked) write(0); return o.state('up', r); } catch (e) { if (e.kind !== 'net') { busy = false; return shut ? undefined : o.state('cut', e); } } } busy = false; if (!shut) o.state('cut', { kind: 'net' });
  }
  async function away() { // ten minutes are over: Google asks for a new line. It is opened before the old one goes
    if (busy || shut) return; busy = true; for (let i = 0; i < 40 && turn && !turn.over; i++) await sleep(100); try { const r = await dial(!!handle); if (r.fresh) o.state('up', r); } catch (e) { /* when the old one drops it is tried again */ } busy = false;
  }
  async function again() { if (busy || shut) return false; busy = true; try { await dial(!!handle); } catch (e) { /* the old line is still there */ } busy = false; return !!ws; } // the same talk, set up anew: with another voice
  function close() { shut = true; answered(); const w = ws; ws = null; if (w) { w.onclose = w.onmessage = null; try { w.close(1000); } catch (e) { /* gone already */ } } clearInterval(idle); for (const n of [ear, mouth]) if (n) { n.port.onmessage = null; n.port.postMessage({ bye: 1 }); } turn = null; nodes.forEach(n => { try { n.disconnect(); } catch (e) { /* not connected */ } }); nodes = []; ear = mouth = null; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; muted = false; session('playback'); }
  const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) { /* not on this phone */ } }, send = m => { if (!ws || ws.readyState !== 1) return false; ws.send(JSON.stringify(m)); return true; };

  // ---------- what comes from him ----------
  let turn = null, ids = 0, drop = false, ending = false, early = null, deaf = 0, put = 0, at = 0, left = 0, loud = 0, louds = [], spoke = -1e9; // turn = {id, from, n: samples, text, over}; drop = he was stopped here, and what still comes of that sentence is not wanted
  function receive(m) {
    if (m.sessionResumptionUpdate) { const u = m.sessionResumptionUpdate; if (u.resumable && u.newHandle) handle = u.newHandle; } if (m.goAway) away(); const s = m.serverContent;
    if (s) {
      const i = s.inputTranscription, w = s.outputTranscription; if (i && i.text) { if (i.text.trim()) answered(); o.heard(i.text); } if (s.interrupted) { ending = true; if (drop) drop = false; else cut('cut'); }
      for (const p of (s.modelTurn && s.modelTurn.parts) || []) if (p.inlineData && p.inlineData.data && !p.thought) { if (!drop) sound(p.inlineData.data); } if (w && w.text && !drop && !ending) { if (turn) turn.text += w.text; else early = { text: (early && now() - early.at < 1500 ? early.text : '') + w.text, at: now() }; } // the writing comes on its own time, a little before his voice or after it
      if (s.generationComplete) { if (drop) { drop = false; ending = true; } else if (turn) turn.all = true; } if (s.turnComplete) { if (ending || drop) { ending = drop = false; } else if (turn && !turn.over) turn.over = true; else if (!turn) o.none(); }
    }
    if (m.toolCall) { if (!drop) answered(true); if (turn) { turn.tools = true; turn.all = false; } o.tool(m.toolCall.functionCalls || []); } if (m.toolCallCancellation) o.cancel(m.toolCallCancellation.ids || []);
  }
  function begin() { ending = false; deaf = 0; answered(true); spoken++; if (turn && turn.over) finish('done'); const said = early && now() - early.at < 1500 ? early.text : ''; early = null; turn = { id: ++ids, from: put, n: 0, text: said, over: false, all: false, at: now() }; o.start(turn); }
  function sound(b64) { const s = atob(b64), n = s.length >> 1; if (n < 3) return; const pcm = new Int16Array(n); for (let i = 0; i < n; i++) pcm[i] = s.charCodeAt(2 * i) | (s.charCodeAt(2 * i + 1) << 8); if (!turn || turn.over) begin(); turn.n += n; put += n; left = put - at; if (mouth) mouth.port.postMessage({ pcm }, [pcm.buffer]); }
  function finish(how) { const t = turn; if (!t) return; turn = null; o.end(t, how); }
  function cut(how) { if (mouth) mouth.port.postMessage({ flush: 1 }); at = put; left = 0; volume(1); finish(how); }
  const leave = () => { if (turn && !turn.over) { if (turn.all) ending = true; else drop = true; } }; // is there more of this sentence still to come from Google?
  function stop() { leave(); cut('stop'); } // from the page: he breaks off
  function report(d) { // thirty times a second, from the sound thread
    at = d.at; left = put - d.at; loud = d.rms; const t = now(); if (d.rms > 0.004) spoke = t; louds.push([t, d.rms]); while (louds.length && t - louds[0][0] > 420 + lag) louds.shift(); if (turn && left < 1) { if (turn.over) finish('done'); else if (turn.n && t - spoke > (turn.tools ? 9000 : turn.all ? 900 : 5000)) { leave(); finish('done'); } }
  }
  const share = () => !turn ? 1 : turn.n ? Math.min(1, Math.max(0, (at - turn.from) / turn.n)) : 0; // how much of what has come of this turn has been heard

  // ---------- what goes to him: the driver's voice ----------
  // The phone takes the captain's own voice out of what the microphone hears, some phones better than others. What is left of it must not stop him in the middle of a word, and neither must a short
  // «آه»: while he speaks, only what is clearly louder than his echo, and lasts longer than a nod, goes through, with the moment before it, so that the driver's first word is whole. He lowers his voice at the
  // first sign of it, and is silent as soon as it is a word: nobody has to ask Google first. c = how much of him comes back here; it is learned as he speaks. A phone that says it takes his voice out leaves
  // little of it (cap). lag = how long his voice takes to the loudspeaker, which is a good while over Bluetooth.
  let c = 0.05, cap = 3, lag = 0, seen = [], taught = 0, need = 45, gate = 0, hot = 0, peak = 0, puffs = 0, puff = 0, dip = 0, some = 0, before = [], pack = [], room = 0.004, low = [1, 1], beat = 0, duck = 0, level = 0; const NONE = new Int16Array(320), NOD = 24, calm = () => { peak = puffs = puff = dip = some = 0; }; // one sound of less than half a second is a nod; two of them, or a longer one, are words
  function frame(pcm, rms) {
    const t = now(); level = rms; if (muted) return; if (deaf) { if (t < deaf) return out(NONE); deaf = 0; } if (++beat % 50 === 0) { low = [low[1], rms]; } else low[1] = Math.min(low[1], rms); room = Math.max(0.0015, Math.min(low[0], low[1])); const his = louds.reduce((m, x) => Math.max(m, x[1]), 0), on = left > 0 || t - spoke < 300 + lag;
    if (!on) { if (hot >= 4 && !gate) before.forEach(x => out(x)); gate = hot = 0; calm(); before.length = 0; if (duck) volume(1); return out(pcm); } const still = his < 0.004, r = still ? 0 : rms / his; if (!still && !hot && taught < need) { // still: he is between two sentences, and a nod must not end his turn there either
       taught++; c = Math.max(c * 0.98, Math.min(cap, r)); before.length = 0; return out(NONE); // his first half second teaches how much of him comes back
    }
    const loudly = rms > Math.max(room * 3, 0.007) && rms > c * his * 2.1; if (loudly) { hot = Math.min(12, hot + 1); peak = Math.max(peak * 0.985, rms); if (rms > peak * 0.32) { if (!puffs || dip > 2) { puffs++; puff = 0; } dip = 0; puff++; some++; } else dip++; } else { hot = Math.max(0, hot - 1); dip++; if (!hot && dip > 22) calm(); if (!gate && !hot && !still) { c += (Math.min(cap, r) - c) * (r > c ? 0.12 : 0.004); seen.push(r); if (seen.length > 32) { seen.shift(); const m = Math.max(0.01, ...seen) * 1.25; if (c > m) c += (m - c) * 0.2; } } }
    if (hot >= 4 && !duck) volume(0.4); else if (!hot && duck && !gate) volume(1); if (!gate && ((puffs > 1 && some > 6 && puff > 1) || puff >= NOD)) { before.forEach(x => out(x)); before.length = 0; gate = t + 520; leave(); cut('cut'); } else if (gate && hot >= 4) gate = t + 520;
    if (gate && t < gate) return out(pcm); if (gate) { gate = 0; calm(); volume(1); } before.push(pcm); if (before.length > 40) before.shift(); out(NONE);
  }
  function out(pcm) { pack.push(pcm); if (pack.length < 2) return; const a = new Uint8Array(1280); a.set(new Uint8Array(pack[0].buffer, pack[0].byteOffset, 640)); a.set(new Uint8Array(pack[1].buffer, pack[1].byteOffset, 640), 640); pack.length = 0; if (ws) audio(a); else { wait.push(a); if (wait.length > 60) wait.shift(); } }
  const wait = []; function audio(a) { if (!ws || ws.readyState !== 1 || ws.bufferedAmount > 4e5) return; while (wait.length) one(wait.shift()); one(a); } function one(a) { let s = ''; for (let i = 0; i < a.length; i += 640) s += String.fromCharCode.apply(null, a.subarray(i, i + 640)); send({ realtimeInput: { audio: { data: btoa(s), mimeType: 'audio/pcm;rate=16000' } } }); }
  function volume(v) { duck = v < 1; if (gain) gain.gain.setTargetAtTime(v, cx.currentTime, v < 1 ? 0.05 : 0.12); } // he lowers his voice the moment the driver begins
  const echo = () => { c = Math.min(3, c * 1.7 + 0.02); cap = Math.min(3, Math.max(cap, c * 1.5)); seen = []; }; // he was stopped, and nobody had spoken: it was his own voice

  const ask = () => { session('play-and-record'); return navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }) : Promise.reject(Object.assign(new Error('no microphone here'), { name: 'NotSupportedError' })); }; // straight from the touch
  async function listen(s, context, bus) { // both ends of the line, on the context that already plays the truck
    stream = s; cx = context; if (!cx.__pipe) cx.__pipe = cx.audioWorklet.addModule('js/pipe.js'); await cx.__pipe; if (shut) { s.getTracks().forEach(t => t.stop()); return; }
    const src = cx.createMediaStreamSource(s), hole = cx.createGain(); hole.gain.value = 0; ear = new AudioWorkletNode(cx, 'mic', { numberOfInputs: 1, numberOfOutputs: 1 }); mouth = new AudioWorkletNode(cx, 'mouth', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [1] }); gain = cx.createGain(); src.connect(ear).connect(hole).connect(cx.destination); mouth.connect(gain).connect(bus); nodes = [src, ear, hole, mouth, gain];
    const about = s.getAudioTracks()[0], how = about && about.getSettings ? about.getSettings() : {}; cap = how.echoCancellation ? 0.35 : 3; late(); put = at = left = loud = 0; spoke = -1e9; louds = []; seen = []; c = 0.05; taught = 0; need = 24 + Math.round(lag / 20); gate = 0; pack.length = wait.length = before.length = 0; ear.port.onmessage = ({ data }) => frame(data.pcm, data.rms); mouth.port.onmessage = ({ data }) => report(data); clearInterval(idle); idle = setInterval(() => { if (muted) one(new Uint8Array(1280)); late(); }, 45000); // two minutes without a word from this side, and Google hangs up
  }
  const late = () => { lag = Math.min(600, 1000 * ((cx && cx.outputLatency) || 0)); };
  function mute(yes) { muted = yes; if (yes) send({ realtimeInput: { audioStreamEnd: true } }); }

  // ---------- what goes to him in writing ----------
  // Something he has to speak about now goes to him the way a voice does; some of these models want it as a finished turn instead. If nothing comes of the one way the other is tried, and what worked is remembered.
  const content = (text, answer) => send({ clientContent: { turns: [{ role: 'user', parts: [{ text }] }], turnComplete: answer } }), live = text => send({ realtimeInput: { text } });
  let asked = null, spoken = 0; function write(way) { const w = ((kept.w || 0) + way) % 2; asked.w = w; clearTimeout(asked.t); if (!way) asked.t = setTimeout(() => { if (asked && ws) write(1); }, 5000); return w ? content(asked.text, true) && live(' ') : live(asked.text); }
  function answered(yes) { if (!asked) return; clearTimeout(asked.t); if (yes && asked.w !== (kept.w || 0)) { kept.w = asked.w; keep(); } asked = null; }
  function say(text) { if (turn) stop(); answered(); if (!spoken) deaf = now() + 6000; // until his first word nothing else goes out: a noise in the room must not cut his greeting
    asked = { text }; return hands || write(0); } // note = something he should only know
  const note = text => content(text, false); let hands = false; function result(work) { hands = true; const list = work(); hands = false; const sent = send({ toolResponse: { functionResponses: list } }); if (asked && !asked.t) write(0); return sent; } // work = what his hands do; whatever the program has to say about it goes after the answer he waits for
  // The voices of the library that speak as Cairo does. -> [{id, name, about}]
  async function voices(k) { const r = await fetch(`${rest()}/v1beta/voices?type=prebuilt&language_code=ar-EG&gender=male&page_size=200`, { headers: { 'x-goog-api-key': k } }); if (!r.ok) throw new Error(`voices ${r.status}`); return ((await r.json()).voices || []).map(v => ({ id: v.id || String(v.name || '').replace(/^voices\//, ''), name: v.display_name || v.displayName || v.id, about: [v.description, v.persona, v.context, v.pitch].filter(Boolean).join(' ') })).filter(v => v.id); }

  return { open, close, again, ask, listen, say, note, result, stop, mute, echo, voices, why, share, get up() { return !!ws; }, get turn() { return turn; }, get talking() { return !!turn || left > 0; }, get left() { return left / 24; }, get loud() { return left > 0 ? loud : 0; }, get level() { return level; }, get on() { return !shut; }, get muted() { return muted; }, get asked() { return !!asked; }, get model() { return model; }, get c() { return c; }, get lag() { return lag; }, get cap() { return cap; }, get ducked() { return duck; }, get gate() { return gate; }, kept };
})();
