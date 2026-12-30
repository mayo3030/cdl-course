// call.js: a live talk with the captain. One touch opens the line and then the two of them just talk, on any page and while the truck is in the
// driver's hands: he hears the voice itself, answers at once, and falls silent when he is spoken over. The course goes on underneath: what it
// has to say about the drive is slipped to him as a note and he says it in his own words (Voice hands it over), what he wants to show he does with the program's own
// hands (tools), and the truck waits while they talk. line.js is the line itself, persona.js is who he is.
const Call = (() => {
  'use strict';
  const $ = id => document.getElementById(id), T = Talk, KEY = 'rakn.me', now = () => performance.now(), P = Persona;
  let Cab = null, S = null, on = false, phase = 'off', me = {}, run = 0, clock = 0, greeted = false, cutting = '', again = null; // phase: ring, open, hear, think, tell, cut
  let turn = null, job = null, said = '', heardAt = -1e9, cutAt = 0, talk = [], since = 0, moved = 0, wheel = 0, mute = -1e9, last = '', lastAt = 0, seen = '', ending = 0, marked = '', view = '', shown = 0, thinks = 0, phantom = 0, once = {}, hold = 1900; // hold = how long the truck waits for his answer
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } }, keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (e) { /* private mode */ } };

  // ---------- on the screen ----------
  const NOW = { ring: 'بيرن', open: 'سامعك', hear: 'سامعك', think: 'بيفكّر' }, label = () => { const e = $('cNow'), t = Line.muted && phase !== 'tell' && phase !== 'cut' ? 'المايك مقفول' : NOW[phase] || ''; e.textContent = t; e.hidden = !t || !!$('cHis').textContent || (!$('cYou').hidden && phase !== 'think' && !Line.muted); };
  function set(p) { if (phase === p) return; phase = p; $('call').dataset.s = p; if (p === 'think') thinks = now(); if (p !== 'open') $('cChips').hidden = true; if (p === 'hear') text(''); label(); }
  const text = t => { const e = $('cHis'); if (e.textContent !== (t || '')) e.textContent = t || ''; label(); };
  function you(t) { const e = $('cYou'), w = String(t || '').trim().split(/\s+/).filter(Boolean), most = innerWidth < 360 ? 5 : 9; e.lastElementChild.textContent = (w.length > most ? '… ' : '') + w.slice(-most).join(' '); e.hidden = !w.length; label(); }
  let high = 0; const size = () => { const h = on ? $('call').offsetHeight : 0; if (h === high) return; high = h; document.body.style.setProperty('--call', h + 'px'); dispatchEvent(new Event('callsize')); };
  function subtitle() { // his words, two lines at a time, as they are heard and not as they arrive
    if (!turn || !turn.text) return; const l = Mentor.cut(turn.text), at = turn.text.length * Math.min(1, Line.share() + 0.02); let n = 0, i = 0; while (i < l.length - 1 && n + l[i].length + 1 < at) n += l[i++].length + 1; text(l[i]);
  }
  function chips() { // a few things worth asking right here, when it is quiet and the truck is not moving
    const e = $('cChips'), yes = phase === 'open' && !Line.talking && !job && (!S.on || (S.chat && !Cab.resting() && $('sheet').hidden)) && now() - since > 1200; if (!yes) { e.hidden = true; return; } if (!e.hidden) return; const l = Teach.starters().filter(id => Know.topic(id)).slice(0, 4); e.textContent = ''; for (const id of l) { const b = document.createElement('button'); b.dataset.t = id; b.textContent = Know.title(id); e.append(b); } const v = document.createElement('button'); v.dataset.t = '_voice'; v.textContent = 'غيّر صوتك'; e.append(v); e.hidden = false;
  }

  // ---------- opening and closing the line ----------
  function touch(then) { // from a tap on his face or on «كلّمني»; then = what to do once he is there, instead of a greeting. -> false where a talk is not possible
    if (on) { if (phase === 'cut' && again) again(); else if (then) then(); return true; } if (S.on && S.exam) return false; if (!Keys.key) { Keys.ask('', () => touch(then)); return true; } start(then); return true;
  }
  function start(then) { // straight from the touch: nothing may be awaited before the microphone is asked for
    const cx = Voice.wake(), my = ++run, ears = Line.ask(); on = true; greeted = false; cutting = ''; again = null; me = read(); turn = job = null; said = ''; talk = []; seen = last = marked = view = ''; once = {}; ending = phantom = 0; since = moved = now(); heardAt = -1e9; hold = 1900; wheel = S.wheel;
    Voice.hush(); Voice.low(true); Voice.through(via); document.body.classList.add('calling'); $('call').hidden = false; $('cGo').hidden = $('cChips').hidden = true; text(''); you(''); phase = ''; set('ring'); mic(); Cab.ease(true); clearInterval(clock); clock = setInterval(tick, 100); size(); awake(true);
    const line = Line.open({ key: Keys.key, setup, heard, start: begins, end: ends, none, tool, cancel() { /* what he asked for has been done already */ }, state, voice() { Keys.voice = Keys.STUDIO; } }); ears.catch(() => { /* told below */ }); line.catch(() => { /* told below */ });
    Promise.all([ears.then(s => { if (run !== my || !on) { s.getTracks().forEach(t => t.stop()); throw { kind: 'shut' }; } return Line.listen(s, cx, Voice.plug()); }), line]).then(() => { if (run === my && on) greet(then); }).catch(e => { if (run === my && on) fail(e, then); });
  }
  const WHY = { NotAllowedError: 'المايك مقفول للكورس. اسمح بيه من العلامة اللي جنب عنوان الصفحة فوق، ودوس تاني.', NotFoundError: 'مش لاقي مايك على الجهاز ده.', NotReadableError: 'المايك مشغول مع تطبيق تاني. اقفله ودوس تاني.', NotSupportedError: 'المتصفح ده ما بيفتحش المايك. افتح الكورس من Chrome.', quota: 'خلص الاستخدام المتاح للمفتاح دلوقتي. استنى شوية، أو فعّل الدفع في Google AI Studio.', place: 'Google مش بتقدّم الخدمة دي من المكان اللي انت فيه.', model: 'المفتاح ده مش مسموحله بالصوت المباشر. اعمل مفتاح جديد من Google AI Studio.', setup: 'Google رفضت تفتح الخط. صوّر الشاشة دي وابعتها.', net: 'النت قطع. دوس ونكمّل.' };
  function fail(e, then) { // it did not open, and why
    const k = e && (e.kind || e.name); if (k === 'shut') return; if (k === 'key') { end(); Keys.clear(); return Keys.ask('Google مش قابلة المفتاح ده. اتأكد إنك نسخته كله، أو اعمل واحد جديد.', () => touch(then)); } broken(WHY[k] || WHY.net, () => { end(); touch(then); }, e && e.reason !== 'timeout' ? e.reason : '');
  }
  function broken(t, go, small) { Voice.hush(); Line.close(); turn = job = null; set('cut'); text(t); you(''); $('cWhy').textContent = small || ''; $('cWhy').hidden = !small; $('cGo').hidden = false; again = go; Cab.ease(false); }
  function state(s, d = {}) { // what the line says about itself after it has opened
    if (!on) return; if (s === 'back') { job = null; if (!turn) { set('think'); } return; } if (s === 'cut') return d.kind === 'key' ? fail(d) : broken(WHY[d.kind] || WHY.net, () => { end(); touch(); }, d.reason); if (s === 'up') { if (d.fresh && talk.length) Line.note(`[للعلم] الخط قطع ورجع. ${Teach.facts(Teach.place())}`); if (phase === 'think' && !Line.asked) { set('open'); since = now(); } }
  }
  let lock = null; const awake = async yes => { try { if (yes) { lock = navigator.wakeLock ? await navigator.wakeLock.request('screen') : null; if (!on && lock) lock.release(); } else if (lock) { lock.release(); lock = null; } } catch (e) { /* not allowed here: the phone may dim as usual */ } }; // nobody touches the screen while they talk
  function end() { if (!on) return; on = false; run++; const j = job; turn = job = null; awake(false); clearInterval(clock); if (j) Voice.hush(); Voice.through(null); Line.close(); unmark(); Mentor.mouth(false); Cab.ease(false); Voice.low(false); if (greeted) { me.at = Date.now(); keep(); } $('call').hidden = true; document.body.classList.remove('calling'); phase = 'off'; $('call').dataset.s = 'off'; size(); }
  function setup({ model, plain, handle }) { // what Google is told about him. plain = how much has to be left out for it to be accepted
    const c = Teach.place(), before = talk.slice(-10).map(x => `${x.me ? 'انت' : 'هو'}: ${x.t}`).join('\n'); return { model: `models/${model}`, generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: plain > 2 ? Keys.STUDIO : Keys.voice } }, ...(plain > 1 ? {} : { languageCode: 'ar-EG' }) } }, systemInstruction: { parts: [{ text: P.system(me, Cab.stars, Teach.facts(c), handle ? '' : before) }] }, tools: P.tools(plain),
      inputAudioTranscription: plain ? {} : { languageCodes: ['ar-EG'], customVocabulary: ['الديل', 'الطارة', 'الكسرة', 'التريلا', 'المقطورة', 'الجرار', 'التاندم', 'الرصيف', 'كابتن حسن'] }, outputAudioTranscription: {}, ...(plain ? {} : { realtimeInputConfig: { automaticActivityDetection: { silenceDurationMs: 600 } } }), contextWindowCompression: { slidingWindow: {} }, sessionResumption: handle ? { handle } : {} };
  }
  function greet(then) { // he picks up, and speaks first
    greeted = true; Keys.learn(); since = now(); const c = Teach.place(), busy = S.on && !Cab.resting() && !S.over, a = c.nextUp(), t = P.hello(me, { driving: busy, title: S.on ? S.L.title : '', next: (Course.item((a.do || '').slice(5)) || Course.item('a45')).title, hour: new Date().getHours() }); me.n = (me.n || 0) + 1; me.at = Date.now(); keep(); if (then) { set('open'); return then(); } set('think'); Line.say(t);
  }
  const mic = () => { const b = $('cMic'); b.setAttribute('aria-pressed', Line.muted); b.setAttribute('aria-label', Line.muted ? 'افتح المايك' : 'اقفل المايك'); b.querySelector('use').setAttribute('href', Line.muted ? '#i-micoff' : '#i-mic'); label(); };

  // ---------- who is speaking ----------
  const via = { // the hands of voice.js: the course's own sentences, said by him
    on: () => on && greeted && phase !== 'cut', talking: () => phase === 'hear' || phase === 'think' || (!!turn && turn.by === 'talk'), left: () => Line.left, level: () => Line.loud, stop() { job = null; Line.stop(); if (phase === 'tell') set('open'); },
    say(l, rank, cb) { const t = l.join(' '); if (!Line.up || (rank < 1 && t.length < 34) || (rank < 2 && now() < mute)) return false; job = { cb, at: now(), t, on: false }; Line.say(P.line(t, rank)); return true; } // small words are left to him
  };
  function begins(t) { turn = t; phantom = 0; if (job && !job.on) { job.on = true; t.by = 'job'; job.cb.start(); } else { t.by = 'talk'; if (S.show && !S.show.asked) S.show.asked = 1; Cab.ease(true); } shown = 0; set('tell'); Mentor.mouth(true); }
  function ends(t, how) { // how: done, cut = the driver spoke over him, stop = the page stopped him
    turn = null; if (t.by !== 'job') since = now(); if (t.text) { talk.push({ me: true, t: t.text.trim() }); if (talk.length > 40) talk.shift(); } if (how !== 'done' || !Line.talking) Mentor.mouth(false);
    if (t.by === 'job') { const j = job; if (how === 'done') { job = null; set('open'); if (j) j.cb.end(); } else if (how === 'cut') { job = null; Voice.hush(); } } else if (how === 'done') { unmark(); set('open'); if (ending) return end(); Voice.free(); }
    if (how === 'cut') { cutAt = phantom = since = now(); set('hear'); you(''); said = ''; Cab.ease(true); } else if (how === 'stop' && phase === 'tell') set('open');
  }
  function heard(x) { // the driver's words, as Google writes them down. They may come a moment after he has begun to answer
    const t = now(); phantom = 0; if (t - heardAt > 2600 || seen === 'told') { if (!(turn && turn.by === 'talk' && t - turn.at < 1500)) { said = ''; } seen = ''; } heardAt = t; hold = 1900; said += x; you(said); if (talk.length && !talk[talk.length - 1].me && talk[talk.length - 1].open) talk[talk.length - 1].t = said.trim(); else talk.push({ me: false, t: said.trim(), open: true });
    if (S.show && said.trim().length > 7 && !S.show.asked) { Cab.enough(); } if (turn) return; if (job) Voice.hush(); if (phase !== 'hear') set('hear'); Cab.ease(true);
  }
  function none() { if (phase === 'hear' || phase === 'think') { set('open'); since = now(); } if (talk.length) talk[talk.length - 1].open = false; } // he thought it was not meant for him

  // ---------- his hands on the program ----------
  const quiet = (id, name, out) => Line.kept.v ? { id, name, response: { output: out } } : { id, name, response: { output: out, scheduling: 'SILENT' }, scheduling: 'SILENT' }, tells = (id, name, out) => ({ id, name, response: { output: out } }), NO = 'مش ممكن من هنا دلوقتي.';
  function tool(list) { if (!on) return; if (!turn) set('think'); Line.result(() => list.map(f => { try { return use(f); } catch (e) { return tells(f.id, f.name, { error: 'ما نفعش' }); } })); }
  const advice = a => a && a.say ? a.say.filter(Boolean).join(' ') : '';
  function use({ id, name, args = {} }) {
    const c = Teach.place();
    if (name === 'look') { const slip = c.sim && (S.mend || S.slip || (S.audit && S.audit.root)) ? advice(c.mistake()) : ''; return tells(id, name, { situation: Teach.facts(c), what_he_should_do_now: advice(c.sim ? (c.solo || c.st ? c.judge() : c.now()) : c.nextUp()), ...(slip ? { last_mistake: slip } : {}) }); }
    if (name === 'show') { const r = show(P.SHOW[args.what], c); return r.quiet ? quiet(id, name, r.say) : tells(id, name, r.say); }
    if (name === 'open_exercise') { const x = String(args.id || ''), item = x === 'level' ? { title: 'تحديد مستوى' } : Course.item(x); if (!item) return tells(id, name, 'التمرين ده مش موجود.'); mute = now() + 4000; const b = args.blind_side && item.both ? '-b' : ''; go(() => Cab.open(x + b)); return tells(id, name, { opened: item.title, what_it_is: T.BRIEF[x] || '', tell_him: x === 'level' ? 'اشرحله التحديد ده في جملة.' : 'قوله التمرين ده عن إيه في جملة، واسأله: يتفرج عليك الأول، ولا يسوق وانت معاه؟' }); }
    if (name === 'control') { const d = P.DO[args.action]; if (!d) return tells(id, name, NO); return tells(id, name, press(d, c)); }
    if (name === 'remember') { const n = String(args.name || '').replace(/[^\u0621-\u064a ]/g, '').trim().slice(0, 24), x = String(args.note || '').trim().slice(0, 90); if (n) me.name = n; if (x) me.notes = [...(me.notes || []).filter(y => y !== x), x].slice(-10); keep(); return quiet(id, name, 'اتحفظ. كمّل كلامك عادي.'); }
    if (name === 'change_voice') { voice(args.how); return quiet(id, name, 'صوتك هيتغير حالا.'); }
    if (name === 'hang_up') { ending = now(); return quiet(id, name, 'المكالمة هتقفل بعد ما تخلص كلامك.'); }
    return tells(id, name, NO);
  }
  const go = f => { Cab.ease(false, true); f(); since = now(); last = ''; };
  function press(d, c) { // a button of the program
    if (d === 'slow' || d === 'fast') { Cab.tempo(d === 'slow' ? 0.8 : 1.25); return 'السرعة اتغيرت.'; } if (!c.sim && ['watch', 'one', 'two', 'pro', 'start', 'undo', 'restart', 'follow'].includes(d)) { mute = now() + 4000; go(() => Cab.begins('a45')); return 'مفيش تمرين كان مفتوح، ففتحتله ركنة 45.'; }
    if (['undo', 'restart', 'follow'].includes(d) && (c.brief || S.over && d !== 'restart')) return NO; if (d === 'follow' && !c.solo) return 'دي بس وهو سايق لوحده. وهو معاك، رجّعه لأول الحركة.'; mute = now() + (d === 'home' || d === 'next' ? 4000 : 600); go(() => Teach.run(d)); return { done: true, now: Teach.facts(Teach.place()) };
  }
  function show(k, c) { // on the truck itself, from the place where he stands, and everything back as it was
    const can = Teach.allowed(c), over = () => { if (!on) return; since = now(); if (!turn && !job && phase !== 'hear') { hold = 5500; set('think'); Line.say('[اسأل] العرض خلص والتراك رجع مكانه. اسأله بكلمتين وصلتله ولا يشوفها تاني.'); } Cab.ease(true); }; if (!turn && (Teach.TESTS.includes(k) || Teach.DEMOS.includes(k))) set('open'); // from here on the course speaks through him
    if (Teach.TESTS.includes(k)) { if (!can.includes(k)) return { say: c.sim ? NO : 'مفيش تمرين مفتوح. افتح واحد الأول.' }; Cab.ease(false, true); Cab.trial(Teach.test(k, [], ''), over); return { quiet: true, say: 'العرض شغال، والكلام هيوصلك.' }; }
    if (Teach.DEMOS.includes(k)) { if (!c.sim) { mute = now() + 4000; go(() => Cab.open('a45')); setTimeout(() => { if (on && S.on && Cab.resting()) go(() => Teach.run('watch')); }, 900); return { quiet: true, say: 'اتفتحت ركنة 45 والتراك هيمشي لوحده. الكلام هيوصلك.' }; } if (c.brief) { go(() => Teach.run(S.drill ? 'start' : 'watch')); return { quiet: true, say: 'التراك ماشي لوحده قدامه. الكلام هيوصلك.' }; } Cab.ease(false, true); if (!Cab.demo(k, () => { if (k === 'out') Cab.helped(); over(); }, '')) { Cab.ease(true); return { say: k === 'out' ? 'من هنا مفيش خروج نضيف. يبدأ من الأول أحسن.' : NO }; } return { quiet: true, say: 'التراك بيتحرك قدامه، والكلام هيوصلك.' }; }
    if (Teach.PARTS[k]) { Teach.hint(k); marked = k; return { say: 'اتعلّم عليها على الشاشة. قوله دي إيه في جملة.' }; } if (!c.sim || !can.includes(k)) return { say: NO }; if (k === 'mirrors') { view = S.view; Cab.look('cab'); return { say: 'هو دلوقتي شايف المرايات. اشرحله يبص على إيه.' }; } if (!Cab.point(k)) return { say: NO }; marked = k; return { say: 'اتعلّم عليها على الساحة قدامه. اشرحهاله في جملة.' };
  }
  function unmark() { if (!Cab || (!marked && !view)) return; if (marked) { if (S.point && !S.show) Cab.point(''); Teach.hint(''); } if (view && S.on && !S.show && S.view !== view) Cab.look(view); marked = view = ''; }
  async function voice(how) { Keys.other(how); await wait(() => !Line.talking, 4000); if (!on) return; set('think'); const ok = await Line.again(); if (!on) return; if (ok) Line.say('[قول] كده صوتي اتغيّر. إيه رأيك فيه؟'); else { set('open'); since = now(); } }
  const wait = async (f, ms) => { const t = now(); while (!f() && now() - t < ms) await new Promise(r => setTimeout(r, 80)); };

  // ---------- ten times a second ----------
  function tick() {
    const t = now(); if (!on) return; if (S.on && S.exam) return end(); size(); if (Math.abs(S.wheel - wheel) > 1 && !S.show && S.mode !== 'watch' || (S.on && (S.v || S.gas))) moved = t; wheel = S.wheel; if (turn) subtitle(); if (phase === 'ring' && t - since > 2500 && !$('cHis').textContent) text('لو ظهرلك سؤال عن المايك، وافق عليه.'); if (phase === 'ring' || phase === 'cut') return;
    if (job && !job.on && t - job.at > 4200) { const j = job; job = null; j.cb.end(); } if (phantom && t - phantom > 2800 && !turn) { phantom = 0; Line.echo(); if (phase === 'hear' && !said) { set('think'); Line.say('[كمّل]'); } } // he was cut short and nobody had spoken
    if (phase === 'hear' && !turn && t - Math.max(heardAt, cutAt) > 9000) { set('open'); since = t; } if (phase === 'think' && !turn && t - thinks > 14000) { set('open'); since = t; } if (ending && !turn && t - ending > 3500) return end();
    if (S.chat && (phase === 'open' || (turn && turn.by === 'job')) && (moved > Math.max(since, heardAt) + 60 || t - Math.max(since, heardAt) > hold)) { Cab.ease(false); hold = 1900; } if (phase !== 'open') return; chips(); // the truck goes on as soon as the two of them are done, even while he says what the course has to say if (t - since > 2600) text(''); if (t - Math.max(since, heardAt) > 5000) you('');
    notes(t); const idle = t - Math.max(since, heardAt, moved); if (idle > (S.on ? 48e4 : 21e4) && !once.idle) { once.idle = 1; ending = t + 9000; set('think'); Line.say('[قول] شكلك مشغول. هقفل دلوقتي، ولما تحتاجني دوس كلّمني.'); }
  }
  function notes(t) { // what he should know without being told to speak: another exercise, another move, a mistake
    if (t - lastAt < 1500 || turn || job || Voice.busy) return; const k = !S.on ? 'home' : [S.id, S.mode, Cab.resting() ? 'r' : Cab.coached() ? S.k : '', S.over ? 'o' : '', S.stat && S.stat.hits || 0].join('|'); if (k === last) return; lastAt = t; const was = last; last = k; if (was || k !== 'home') Line.note(`[للعلم] ${Teach.facts(Teach.place())}`);
  }
  function propose(l, to) { // the course saw that the driver is stuck. -> could he say so now?
    if (!via.on() || phase !== 'open' || job || Line.talking) return false; Cab.ease(true); hold = 5500; set('think'); Line.say(`[اسأل] ${l} (لو وافق، اندَه show ${to === 'stuck' ? 'way_out' : 'this_move'}.)`); return true;
  }

  function begin(cab) {
    Cab = cab; S = cab.S; me = read(); Keys.begin(); $('cEnd').onclick = end; $('cGo').onclick = () => { const f = again; again = null; if (f) f(); }; $('cMic').onclick = () => { Line.mute(!Line.muted); mic(); }; $('cFace').onclick = () => { if (Line.talking) { if (job) Voice.hush(); else Line.stop(); set('open'); since = now(); } }; // a tap on his face, and he stops to listen
    $('cChips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('cChips').hidden = true; if (b.dataset.t === '_voice') return void voice('another'); you(b.textContent); talk.push({ me: false, t: b.textContent }); Cab.ease(true); set('think'); Line.say(`السواق بيسألك: ${b.textContent}`); }); for (const id of ['deck', 'ask']) $(id).addEventListener('pointerdown', () => { if (on && phase === 'open') Cab.ease(false); }, true); // his hands are back on the wheel
    addEventListener('keydown', e => { if (e.key === 'Escape' && on && $('talk').hidden) { e.preventDefault(); end(); } }); addEventListener('pagehide', () => { if (on) end(); }); document.addEventListener('visibilitychange', () => { if (on && !document.hidden) awake(true); });
  }
  return { begin, touch, start, end, propose, get on() { return on; }, get kb() { return false; }, get phase() { return phase; }, get me() { return me; }, get talk() { return talk; }, get job() { return job; }, get able() { return !!Keys.key; } };
})();
