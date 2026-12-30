// ear.js: how the driver's words get in. Where the page may listen (Chrome and Edge) one touch opens the microphone: for
// one question, or for a whole talk. Inside the phone app a page may not open the microphone, so there he speaks into the one on his keyboard: what
// arrives faster than anyone types is taken as spoken and sent by itself, and in a talk the words simply keep coming.
const Ear = (() => {
  'use strict';
  const LANGS = ['ar-EG', 'ar', undefined], told = new Set(), KEY = 'rakn.ear'; let mic = null, lang = 0, live = false, said = '', guess = '', quiet = 0, job = null; try { lang = Math.min(2, Math.max(0, +localStorage.getItem(KEY) || 0)); } catch (e) { /* private mode */ }
  const other = () => { if (lang >= LANGS.length - 1) return false; lang++; try { localStorage.setItem(KEY, lang); } catch (e) { /* private mode */ } return true; }, deaf = () => { mic = null; told.forEach(f => f()); }; // the service does not know this language: the next one, and then none
  (async () => { try { mic = window.claude && window.claude.use ? await window.claude.use('dictation') : null; } catch (e) { mic = null; } if (!mic) return;
    mic.onPartial(({ text }) => { if (!job) return; if (job.line) return job.heard(text, false); guess = text; heard(); }); mic.onFinal(({ text }) => { if (!job) return; if (job.line) return job.heard(text, true); said += text; guess = ''; heard(); });
    mic.onState(({ state, reason }) => { live = state !== 'idle'; if (job && job.line) return state === 'idle' ? job.off(reason) : job.state(state); if (job) job.state(state, reason); if (state === 'idle' && job && reason !== 'stopped') finish(reason); }); told.forEach(f => f()); })();
  function heard() { const t = (said + guess).trim(); clearTimeout(quiet); if (t) quiet = setTimeout(stop, 1500); job.text(t); } // a second and a half of silence and he has finished
  async function stop() { clearTimeout(quiet); if (!mic || !job || job.line) return; try { await mic.stop(); } catch (e) { /* it had stopped already */ } finish('stopped'); }
  function finish(reason) { const j = job, t = (said + guess).trim(); clearTimeout(quiet); if (!j) return; job = null; live = false; j.done(t, reason); }
  // Called straight from the touch: nothing may be awaited before it. o = {text: what is heard so far, state, done(text, why)}
  function start(o) { if (!mic || job) return false; job = o; said = guess = ''; clearTimeout(quiet); quiet = setTimeout(stop, 9000);
    mic.start(LANGS[lang] ? { language: LANGS[lang] } : {}).catch(e => { const c = e && e.code; if (c === 'unavailable' && other()) { /* the next touch tries it */ } else if (['not_granted', 'unavailable'].includes(c)) deaf(); finish(c || 'upstream_error'); }); return true; }
  // A line for a talk: one touch opens it, and it stays open while the two of them speak, up to an hour. o = {heard(text, final), state(state, reason)}. Straight from the touch, like start().
  function line(o) {
    if (!mic || job) return false; const j = job = { ...o, line: true, off(c = 'upstream_error') { if (job !== j) return; job = null; live = false; if (c === 'unavailable') { if (other()) c = 'again'; else deaf(); } else if (c === 'not_granted') deaf(); o.state('idle', c); } };
    mic.start(LANGS[lang] ? { language: LANGS[lang] } : {}).catch(e => { const c = e && e.code; if (c === 'stopped') setTimeout(() => j.off(c), 60); else j.off(c); }); return true; // who stopped it comes with the state, a moment later
  }
  function hang() { const j = job; if (!j || !j.line) return; job = null; live = false; if (mic) mic.stop().catch(() => { /* it had ended */ }); }
  function cancel() { if (!job || job.line) return; job = null; clearTimeout(quiet); if (mic) mic.stop().catch(() => { /* nothing was running */ }); }

  // The keyboard's own microphone, for one question. arm(true) = it will be sent in a moment, arm(false) = he is typing by hand after all.
  function keyboard(field, arm, send) {
    let was = 0, len = 0, times = [], timer = 0, spoken = false; const count = v => v.trim() ? v.trim().split(/\s+/).length : 0, off = () => { clearTimeout(timer); if (spoken) arm(false); spoken = false; times = []; };
    field.addEventListener('input', e => { const v = field.value, n = count(v), more = n - was, t = performance.now(), back = v.length < len - 3; was = n; len = v.length; if (!v.trim() || back || e.inputType === 'insertFromPaste' || (e.inputType || '').startsWith('delete')) return off(); times = times.filter(x => t - x.t < 1500); times.push({ t, n: Math.max(0, more) }); if (more > 1 || times.reduce((s, x) => s + x.n, 0) > 2) spoken = true; if (!spoken) return; clearTimeout(timer); arm(true); timer = setTimeout(() => { const go = spoken && field.value.trim(); spoken = false; times = []; if (go) send(); }, 1600); });
    field.addEventListener('pointerdown', off); field.addEventListener('keydown', e => { if (e.key && e.key.length === 1 && e.key !== ' ' && e.keyCode !== 229) off(); }); return () => { off(); was = len = 0; };
  }

  // The same microphone in a talk. It writes into one field, sentence after sentence. Taking its words away while it writes would stop it, or bring them back again, so they stay
  // where they are, unseen; what has been answered is remembered, and only what comes after it is new. heard(words, typed: by hand, letter by letter)
  const plain = w => w.toLowerCase().replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^\u0621-\u064Aa-z0-9٠-٩]/g, ''), list = v => String(v || '').trim().split(/\s+/).filter(Boolean);
  function near(a, b) { // the same word, or one that was heard a little wrong
    if (a === b) return true; const m = a.length, n = b.length, most = Math.max(m, n) > 6 ? 2 : 1; if (Math.min(m, n) < 3 || Math.abs(m - n) > most) return false; let r = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(q[j - 1] + 1, r[j] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); r = q; } return r[n] <= most;
  }
  // How many of the words w, from the first on, are the words `old` heard once more, perhaps corrected since, or joined and split another way.
  function past(old, w) {
    const m = Math.min(old.length, w.length); let same = 0; for (let i = 0; i < m; i++) if (near(w[i], old[i])) same++; if (!m || same < m * 0.5) return 0; if (w.length > m) for (const d of [0, 1, -1]) if (w[m - 1 + d] && near(w[m - 1 + d], old[old.length - 1])) return m + d; return m;
  }
  // His own voice may come back through the microphone, and a recogniser writes it down as it pleases. How many of the words h, from the first on, are his, when r is what he has
  // just been saying? Letter by letter: the cheapest place in r for the first of them, against half a point for every letter that is left to the driver. A question word that he did not say is the driver's, and so is all that follows it. sure = an echo is known to be there
  const ASK = new Set('ليه ازاي ايه امتي فين كام هل ينفع انهي يعني مين'.split(' '));
  function split(h, r, sure) {
    const lim = h.findIndex(w => ASK.has(w) && !r.some(x => near(x, w))), H = ` ${h.join(' ')} `, R = ` ${r.join(' ')} `, n = R.length; if (!h.length || n < 3) return 0; let row = new Float32Array(n + 1), q = new Float32Array(n + 1), k = 0, best = 0, rate = 1, size = 0, cost = 0.5 * (H.length - 1);
    for (let i = 1; i <= H.length; i++) { const c = H[i - 1]; let m = q[0] = i; for (let j = 1; j <= n; j++) { const v = Math.min(row[j] + 1, q[j - 1] + 1, row[j - 1] + (c === R[j - 1] ? 0 : 1)); q[j] = v; if (v < m) m = v; } [row, q] = [q, row]; if (c !== ' ' || i < 2) continue; k++; if (lim >= 0 && k > lim) break; if (m + 0.5 * (H.length - i) <= cost) { cost = m + 0.5 * (H.length - i); best = k; rate = m / (i - 1); size = i - 1 - k; } }
    return (!sure ? (best === h.length ? rate <= (size < 9 ? 0.25 : 0.42) : size >= 10 && rate <= 0.4) : best === h.length ? rate <= (size < 6 ? 0.25 : size < 10 ? 0.4 : 0.5) : size >= 8 && rate <= 0.45) ? best : 0;
  }
  function talk(field, heard) {
    let old = [], base = '', was = '', typed = false, at = 0, quick = -1e9; const fresh = () => { if (base && field.value.startsWith(base)) return field.value.slice(base.length).trim(); const w = list(field.value); return w.slice(past(old, w.map(plain))).join(' '); };
    field.addEventListener('input', e => { const v = field.value, more = v.length - was.length; at = performance.now(); if (more > 2) quick = at; else if ((more === 1 || (e.inputType || '').startsWith('delete')) && at - quick > 1500) typed = true; was = v; if (!v.trim()) { old = []; base = ''; typed = false; } heard(fresh(), typed); }); // letter by letter is a hand; once a hand has typed, nothing is sent until he says so
    return { fresh, take(more = 0) { const w = list(field.value); base = more ? '' : field.value; old = (more ? w.slice(0, -more) : w).map(plain); typed = false; if (!more && ((old.length > 60 && performance.now() - at > 1500) || document.activeElement !== field)) this.clear(); }, clear() { field.value = was = base = ''; old = []; typed = false; }, get typed() { return typed; } };
  }
  return { start, stop, cancel, line, hang, keyboard, talk, near, plain, past, split, onChange: f => told.add(f), get can() { return !!mic; }, get live() { return live || !!job; }, get touch() { return matchMedia('(pointer: coarse)').matches; } };
})();
