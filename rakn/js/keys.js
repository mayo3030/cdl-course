// keys.js: what the live captain needs from the driver, once: a key of his own from Google. It stays in this browser, and goes nowhere but to Google.
// Also which of Google's Egyptian voices he speaks with.
const Keys = (() => {
  'use strict';
  const $ = id => document.getElementById(id), KEY = 'rakn.key', VOICE = 'rakn.voice', LIST = 'rakn.voices', FIRST = 'ar-eg-commercial-11', STUDIO = 'Algenib', read = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, save = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) { /* private mode */ } };
  let key = read(KEY), voice = read(VOICE) || FIRST, go = null, tried = new Set([voice]);
  const say = t => { $('keyErr').textContent = t || ''; $('keyErr').hidden = !t; };
  function ask(err, then) { go = then; $('key').hidden = false; document.body.classList.add('keyed'); $('keyIn').value = ''; say(err); $('keyOk').disabled = true; $('key').scrollTop = 0; $('keyLink').focus({ preventScroll: true }); }
  function shut() { $('key').hidden = true; document.body.classList.remove('keyed'); go = null; }
  const clean = v => String(v || '').replace(/[\s"'`\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ''), fits = v => /^[\w.\-]{20,400}$/.test(v); // only its shape: Google says whether it is good
  function set(v) { key = clean(v); save(KEY, key); } const clear = () => { key = ''; save(KEY, ''); };

  // ---------- his voice ----------
  const GOOD = /mature|older|elder|deep|low|warm|gravel|rasp|husky|rich|calm|friend|conversation|coach|mentor|experienced|casual|relax|down.to.earth|grounded/gi, BAD = /young|youth|teen|child|high|bright|squeak|news|announc|formal|corporate|robot|whisper|breathy/gi, DEEP = /deep|low|gravel|rasp|husky|bass|mature|older/gi, LIGHT = /medium|bright|young|light|clear|friend|casual|warm/gi, n = (r, t) => (t.match(r) || []).length;
  const voices = () => { try { return JSON.parse(read(LIST) || '[]'); } catch (e) { return []; } };
  async function learn() { if (voices().length) return; try { const l = await Line.voices(key); if (l.length) save(LIST, JSON.stringify(l.slice(0, 120))); } catch (e) { /* the first voice is good enough */ } } // the list is asked for once, in the background
  function other(how) { // -> the next voice worth trying
    const mark = v => how === 'deeper' ? 3 * n(DEEP, v.about) + n(GOOD, v.about) - n(BAD, v.about) : how === 'lighter' ? 2 * n(LIGHT, v.about) - n(DEEP, v.about) : 2 * n(GOOD, v.about) - 2 * n(BAD, v.about), l = voices().filter(v => !tried.has(v.id)).sort((a, b) => mark(b) - mark(a)), spare = ['Algenib', 'Umbriel', 'Achird', 'Charon', 'Orus', 'Zubenelgenubi'].filter(v => !tried.has(v)); const id = l.length ? l[0].id : spare[0] || FIRST; if (!l.length && !spare.length) tried.clear(); tried.add(id); voice = id; save(VOICE, id); return id;
  }

  function begin() {
    const f = $('keyIn'), ok = () => { $('keyOk').disabled = !fits(clean(f.value)); if (!$('keyOk').disabled) say(''); }; f.addEventListener('input', ok); $('keyNo').onclick = shut;
    $('keyPaste').onclick = async () => { try { f.value = (await navigator.clipboard.readText()).trim(); ok(); if ($('keyOk').disabled) say('اللي منسوخ مش شكل مفتاح. انسخه تاني من Google.'); } catch (e) { f.focus(); say('دوس دوسة طويلة في الخانة، واختار لصق.'); } };
    $('keyF').addEventListener('submit', e => { e.preventDefault(); const v = clean(f.value); if (!fits(v)) return say('المفتاح ناقص. انسخه كله من Google.'); set(v); const then = go; f.value = ''; shut(); if (then) then(); }); // still the same touch: the microphone may be asked for
    addEventListener('keydown', e => { if (e.key === 'Escape' && !$('key').hidden) { e.preventDefault(); e.stopImmediatePropagation(); shut(); } }, true); document.addEventListener('click', e => { if (e.target.closest('[data-key]')) { ask('', null); } });
  }
  return { ask, clear, learn, other, begin, STUDIO, get key() { return key; }, get voice() { return voice; }, set voice(v) { voice = v; save(VOICE, v); }, get open() { return !$('key').hidden; } };
})();
