// app.js: the cab. An exercise can be watched, driven step by step, driven with only the gauge, or driven alone; the placement test and the
// mistake lessons run in the same cab. The board of exercises is in home.js, and the man beside you in mentor.js.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FWD = 6.4, RUN = 11, REV = 5.4, EASY = 4.8, IDLE = 2.8, THREE_JS = ['js/three.min.js'], MODEL_BYTES = 1460313;
  const { STAGES, ORDER, EXAM } = Course, drillOf = id => Drills.list.find(d => d.id === id), split = id => { const [base, side] = String(id).split('-'); return { base, blind: side === 'b' && !!(Course.item(base) || {}).both }; }, known = id => id === 'level' || !!Course.item(split(id).base);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, T = Talk;

  // ---------- saved stars (this browser only) ----------
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  const got = read('rakn.stars'), stars = got && typeof got === 'object' ? got : {};
  function award(id, n) { if (S.exam) return; Daily.done(id); if (!((stars[id] || 0) >= n)) { stars[id] = n; write('rakn.stars', stars); } }
  const starRow = (n, cls = '') => `<span class="stars ${cls}" role="img" aria-label="${n} من 3 نجوم">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24"${i <= n ? ' class="on"' : ''}><use href="#i-star"/></svg>`).join('')}</span>`, ic = n => `<svg class="ic"><use href="#${n}"/></svg>`;
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* not allowed */ } };

  // ---------- the 3D engine loads once, in the background ----------
  let V = World, engine = null, ready = false;
  const script = src => new Promise((yes, no) => { const s = document.createElement('script'); s.src = src; s.onload = yes; s.onerror = () => no(new Error('three.js did not load')); document.head.append(s); });
  const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
  function goFlat() { V = Flat; const c = document.createElement('canvas'); $('gl').replaceWith(c); c.id = 'gl'; $('view').hidden = true; S.view = 'top'; Flat.start(c); lotKey = ''; }
  function boot3D() {
    return engine || (engine = (async () => {
      const bar = p => $('load').style.setProperty('--p', `${Math.round(clamp(p, 0.04, 1) * 100)}%`);
      try { for (const src of THREE_JS) if (!window.THREE) try { await script(src); } catch (e) { /* try the next address */ } bar(0.15); await World.start($('gl'), n => bar(0.15 + 0.8 * n / MODEL_BYTES)); $('gl').addEventListener('webglcontextlost', e => { e.preventDefault(); goFlat(); if (S.on) { place(); fit(); } }); } catch (e) { goFlat(); }
      try { await wait(document.fonts.load('800 20px Alexandria', 'P'), 1500); } catch (e) { /* fallback font */ }
      ready = true; bar(1);
    })());
  }

  // ---------- state ----------
  const S = { on: false, id: '', mode: 'brief', q: null, wheel: 0, v: 0, ds: 0, gear: -1, shift: 0, gas: false, brake: false, next: null, grip: false, view: 'top', cam: null, flag: null, sweep: false, films: null, exam: null, cure: '', tapes: {}, full: read('rakn.full') !== false, own: false, away: 0, rewind: null, mend: null };
  let dirty = true, last = 0, lotKey = '', site = null, goal = null, solids = [], meter = null, timer = null, frame = null, asking = null;
  const key = { left: 0, right: 0 }, feet = new Map();
  const easy = () => S.mode === 'one' || S.mode === 'watch', coached = () => S.mode === 'one' || S.mode === 'two' || S.mode === 'watch', resting = () => S.mode === 'brief' || S.mode === 'lesson' || S.mode === 'card';

  // ---------- the LCD, the chip and the little icons ----------
  let lcd = '', calls = '';
  function show(cmd, state, text, fill = 0, turn = null, icon = '') {
    const name = icon || (turn && turn.turn ? (turn.turn > 0 ? 'i-cw' : 'i-ccw') : state === 'ok' ? 'i-ok' : state === 'stop' ? 'i-stop' : state === 'over' ? 'i-warn' : state === 'go' ? (S.gear > 0 ? 'i-up' : 'i-down') : state === 'low' ? 'i-foot' : 'i-eye'), f = Math.round(fill * 100), k = `${cmd}|${state}|${text}|${f}|${name}`; if (k === lcd) return; lcd = k;
    if ($('cmd').textContent !== cmd) $('cmd').textContent = cmd; const c = $('chip'); c.dataset.s = state; c.firstElementChild.style.width = state === 'go' ? `${f}%` : 0; c.querySelector('use').setAttribute('href', '#' + name); c.lastElementChild.textContent = text;
  }
  const sub = t => Mentor.hint(t); // a quiet line in the mentor's bubble, shown whenever he is not talking
  const count = (i, n, name = '') => { $('count').textContent = `${name ? name + ' ' : ''}${i} من ${n}`; };
  function icons(at) { const names = S.mode === 'two' ? ['gear', 'wheel', 'foot', 'stop'] : ['wheel', 'foot', 'ok'], i = names.indexOf(at); $('icons').innerHTML = names.map((n, j) => `<li><svg class="ic ${j < i ? 'was' : j === i ? 'now' : ''}"><use href="#i-${n}"/></svg></li>`).join(''); }
  function call(what, turn = 0) { const k = what + turn; if (k === calls) return; calls = k; for (const [id, n] of [['gas', 'gas'], ['brake', 'brake'], ['gR', 'R'], ['gD', 'D']]) $(id).classList.toggle('call', n === what); $('wheel').classList.toggle('goR', turn > 0); $('wheel').classList.toggle('goL', turn < 0); }

  // ---------- opening and closing ----------
  const LEVEL = () => ({ id: 'level', title: 'تحديد مستوى', site: Sites.list.a45, goal: Sites.list.a45.goal, start: Plans.make('a45').start });
  function load(base, blind, set) { const drill = drillOf(base); S.base = base; S.blind = blind; S.drill = base === 'level' ? LEVEL() : drill ? (set ? Object.assign(Object.create(drill), set, { quiet: true }) : drill) : null; S.L = S.drill || Plans.make(base, blind, S.full && !S.exam); lot(S.drill ? S.drill.site : S.L.site, S.L.goal); }
  function open(id, then) {
    quit(); const was = S.on, { base, blind } = split(id); id = base + (blind ? '-b' : ''); if (!was) S.place = scrollY; S.id = id; S.on = true; S.exam = null; S.cure = ''; look('top'); S.page = 0; $('home').hidden = true; $('sim').hidden = false; document.body.style.overflow = 'hidden';
    if (location.hash.slice(1) !== id) try { history[was ? 'replaceState' : 'pushState'](was ? history.state : { rakn: 1 }, '', '#' + id); } catch (e) { /* framed */ }
    load(base, blind); name(); play('brief'); if (then) then(); fit(); last = 0; if (!was) requestAnimationFrame(loop); Voice.load([T.MODE.one, T.BRIEF[base]]);
    $('load').hidden = ready; if (!ready) boot3D().then(() => { $('load').hidden = true; if (S.on) { place(); fit(); } }); else place();
  }
  const name = t => { $('simTitle').textContent = t || S.L.title + (S.blind ? '، الناحية العميا' : ''); };
  function close(popped, to) { quit(); S.on = false; S.films = null; S.exam = null; Voice.hush(); Voice.truck({ on: false }); $('home').hidden = false; $('sim').hidden = true; document.body.style.overflow = ''; if (popped !== true) try { if (history.state && history.state.rakn) history.back(); else history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* framed */ } Home.paint(); if (typeof to === 'number') setTimeout(() => Home.go(to), 60); else Home.back(S.place, S.base); } // the phone's back button and ours do the same
  function lot(s, g) { const same = s === site && (g || null) === goal; site = s; goal = g || null; if (!same || !solids.length) solids = S.L && S.L.site === s && S.L.solids ? S.L.solids : Sites.solids(s); if (ready) place(); }
  const keys = new Map(), keyOf = o => { if (!keys.has(o)) keys.set(o, keys.size); return keys.get(o); };
  function place() { const k = `${keyOf(site)}|${goal ? [goal.x, goal.y] : ''}`; if (k !== lotKey) { lotKey = k; V.load(site, goal); shown = null; } dirty = true; }

  function dress() { // the buttons and labels that belong to the mode he is in
const mode = S.mode, watch = mode === 'watch', alone = mode === 'pro', quiet = !!S.exam; $('sim').classList.toggle('auto', watch); $('sim').classList.toggle('rest', mode === 'brief'); $('ask').hidden = true; $('deck').hidden = false; $('undo').hidden = !!S.drill || mode === 'brief'; $('tidy').hidden = !(alone && !quiet); $('mate').hidden = mode === 'brief'; $('askme').hidden = quiet; $('sim').classList.toggle('solo', alone);
    $('undo').textContent = S.show ? 'خلاص، فهمت' : watch ? 'دوري على طول' : alone ? (quiet ? 'خلصت' : 'رجّع الشريط') : 'أول الحركة'; $('kink').hidden = (!!S.drill && S.base !== 'choose' && S.base !== 'when') || mode === 'brief' || mode === 'one' || watch; $('sim').classList.toggle('low', !!S.drill && $('kink').hidden); $('sim').classList.toggle('up', (!S.drill || !!S.drill.up) && mode !== 'brief'); $('view').hidden = V.flat || mode === 'brief' || (!!S.drill && S.base !== 'stop');
    for (const id of ['gas', 'brake', 'gR', 'gD']) $(id).classList.toggle('off', S.L.feet === false && mode === 'drill'); $('wheel').classList.toggle('off', !!S.L.locked && mode === 'drill'); $('icons').hidden = mode !== 'two'; $('meter').classList.remove('nudge');
  }

  function begin(q, wheel = 0) { S.q = Rig.copy(q); S.wheel = wheel; S.v = S.ds = 0; S.near = null; S.hit = null; S.stop = ''; shown = undefined; dirty = true; }
  function play(mode, opt = {}) { // start one mode of the open situation or drill
    if (S.L.base && !opt.keep) S.L = S.L.base; // a rescue, or a plan that was changed on the way, ends here
    Object.assign(S, { mode, k: 0, prog: 0, set: false, phase: '', clock: 0, over: false, held: 0, tgt: null, hist: [], trail: [], jack: false, still: 0, wrong: 0, resets: 0, marks: [], stat: { t: 0, hits: 0, back: 0, pulls: 0, jack: false }, found: {}, tr: { mb: 0, wheel: 0, pulled: false }, log: [], lastDir: S.L.mid ? -1 : 0, flag: null, sweep: !resting() || mode !== 'brief', shift: 0, hidden: false, stopWatch: false, play: null, films: null, boom: null, next: null, pause: 0.5, idle: 0, hand: 0, peek: null, was: opt.wheel || 0, fresh: true, bumps: {}, stay: true, wait: null }); later = null; if (mode !== 'one') S.shown = false;
    S.fast = S.back1 = S.fixing = false; S.low = S.stopErr = S.audit = S.trace = S.ghost = S.paused = null; S.helped = 0; S.sign = S.signs = S.lane = S.bar = null; S.push = 0; S.said = 0; S.own = false; S.away = 0; S.rewind = S.slip = null; S.mend = opt.mend || null; S.order = null; S.tol = mode === 'two' ? 25 : 35; S.gear = S.drill ? S.L.way || -1 : S.L.steps[0].dir; if (mode === 'two') S.gear = -S.gear; meter = null; timer = null; frame = null; asking = null; S.cam = null; lcd = calls = ''; feet.clear(); feel(); if (!S.drill) lot(S.L.site, S.L.goal);
    let q = opt.q || S.L.start; if (opt.other) q = elsewhere(q); begin(q, opt.wheel || 0); if (S.view !== 'top' && (S.drill || mode === 'brief')) look('top');
    dress(); $('sheet').hidden = mode !== 'brief'; Mentor.begin(S); if (mode !== 'brief') Voice.load([T.MODE.one, T.END.one, ...(mode === 'pro' || S.drill ? [T.CAUSE.kearly] : []), mode === 'pro' && T.SOLO.lined, S.drill && T.DRILL.time, coached() && T.BRIEF[S.base]]); sub(''); call('');
    if (mode === 'brief') { show(S.L.title, 'idle', '', 0); $('count').textContent = ''; if (S.base === 'level') { if (Tutor.level || Tutor.mine().length) report(); else examIntro(); } else brief(); } else if (S.drill) S.drill.enter(C); else if (mode === 'pro') { $('count').textContent = 'لوحدك'; if (!S.exam && !Mentor.met.has('pro!')) { Mentor.met.add('pro!'); Mentor.say(T.MODE.pro); } } else {
      const first = () => stepIn(opt.at ? opt.at.k : 0, opt.at || (opt.word ? { pre: opt.word } : {})), need = [mode === 'watch' ? (T.show(S.base, S.blind)[opt.at ? opt.at.k : 0] || {}).say : T.MODE.one]; S.wait = null; if (!easy() || Voice.ready(need)) first(); // his first sentence has to be here before the truck moves
      else { const me = S.wait = {}; count(1, S.L.steps.length, 'حركة'); show('كابتن حسن بيركب', 'idle', 'ثواني', 0, null, 'i-sound'); wait(Voice.load(need), 4000).then(() => { me.go = first; }); }
    }
    dirty = true;
  }
  function elsewhere(q) { const w = S.L.full ? 0.25 : 1; for (let i = 0; i < 80; i++) { const r = k => (Math.random() - 0.5) * k, n = { x: q.x + r(6), y: q.y + r(9), a: q.a + r(10 * w) * D, b: q.b + r(8 * w) * D }; if (Rig.nearest(n, solids).d > 1.4) return n; } return q; } // a different, still clear, starting spot

  // ---------- the film behind a sheet: the exercise, or a mistake and its cure ----------
  function reel(list) { S.films = list; S.fi = 0; S.ft = 0; S.loops = 0; S.fk = -1; const r = list[0].film; lot(r.site, r.goal); S.cam = null; frame = list[0].frame || null; markFilm(); }
  const title = t => { const e = $('title'); if (e.firstElementChild.textContent !== t) e.firstElementChild.textContent = t; if (e.hidden !== !t) { e.hidden = !t; $('sim').classList.toggle('capped', !!t); } }; // what the film is showing
  function markFilm() { document.querySelectorAll('#sheet [data-film]').forEach(b => { const on = +b.dataset.film === S.fi; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
  function cutTo(i) { if (!S.films || !S.films[i]) return; S.fi = i; S.ft = 0; S.loops = 0; const m = S.films[i].film; lot(m.site, m.goal); S.cam = null; frame = S.films[i].frame || null; markFilm(); }
  Voice.onLine(e => { if (e.on && S.on && S.films && S.films.length === 2 && resting() && !$('sheet').hidden && document.querySelector('#sheet [data-film]')) { const i = e.text === T.LESSON.right || T.meant.has(e.text) ? 1 : e.text === T.LESSON.wrong || Object.values(T.CAUSE).includes(e.text) ? 0 : S.fi; if (i !== S.fi) cutTo(i); } }); // the picture follows his words
  function screen(dt) {
    const o = S.films[S.fi], r = o.film, c = S.cue; if (S.loops < 4) S.ft += calm ? 0 : dt; else S.ft = r.T; if (calm) S.ft = r.T * 0.62; if (c) S.ft = calm ? c.at : S.ft > c.to || S.ft < c.from ? c.from : S.ft; // c = the stretch he is talking about, over and over
    if (S.ft > r.T && S.loops < 4) { const n = (S.fi + 1) % S.films.length; if (!n) S.loops++; S.ft = 0; if (n !== S.fi || r.f[0].cut) { S.fi = n; const m = S.films[n].film; lot(m.site, m.goal); S.cam = null; frame = S.films[n].frame || null; markFilm(); } }
    const m = Reel.look(S.films[S.fi].film, S.ft), v = m.view && !V.flat ? m.view : 'top'; S.q = { x: m.x, y: m.y, a: m.a, b: m.b }; S.wheel = m.w; S.gear = m.dir || -1; S.flag = m.spot || null; const f = S.films[S.fi].film; if (v !== S.view || (m.lens && S.shot !== m.sign.id + Math.round(m.y))) { S.shot = m.lens ? m.sign.id + Math.round(m.y) : ''; look(v, m.lens ? Mark.lens(m.sign, S.q) : null); } S.boom = m.boom || (m.last && f.spot && (f.end === 'hit' || f.end === 'jack') ? f.spot : null); if (m.k !== undefined && m.k !== S.fk) { S.fk = m.k; document.querySelectorAll('.recipe li').forEach((e, i) => e.classList.toggle('on', i === m.k)); }
    S.sign = f.L && f.L.full && !m.k ? f.L : m.sign || null; S.signs = m.signs || null; S.bar = m.bar ? m.sign : null; S.ghost = m.ghost || null; const word = S.films[S.fi].say; title(c ? c.say : m.say || (word ? (m.last ? word[1] : word[0]) : '')); dirty = true;
  }

  // ---------- sheets ----------
  const pick = (go, t, s, o = {}) => `<button class="pick${o.main ? ' main' : ''}" data-go="${go}">${t}<span>${s}</span>${o.stars === undefined ? '' : starRow(o.stars)}</button>`;
  function sheet(html, cls = '') { const e = $('sheet'); e.innerHTML = html; e.className = 'sheet ' + cls; e.hidden = false; e.scrollTop = 0; feet.clear(); feel(); Voice.hush(); Mentor.auto(e, S.talkKey); S.talkKey = ''; }
  const table = () => `<details><summary>ورقة الخطوات بالكلام</summary><table class="plan">${S.L.steps.map((s, i) => `<tr><td>${i + 1}</td><td><b>${s.wheel ? `${Words.side(s.wheel)} ${Math.abs(s.wheel)}` : 'النص'}</b></td><td>${s.dir < 0 ? 'ارجع' : 'اطلع'} ${Words.until(S.L, s)}</td></tr>`).join('')}</table></details>`;
  const recipe = () => `<ol class="recipe${S.L.steps.length > 5 ? ' many' : ''}" aria-label="الخطوات">${S.L.steps.map(s => `<li><span>${s.why === 'find' ? `${ic('i-eye')}<b>عدّ</b>` : `${ic(s.wheel > 0 ? 'i-cw' : s.wheel < 0 ? 'i-ccw' : 'i-wheel')}<b>${S.L.live ? 'تابع' : Math.abs(s.wheel)}</b>`}</span><i>${s.dir < 0 ? 'ارجع' : 'اطلع'}</i></li>`).join('')}</ol>`;
  const soundRow = () => `<div class="sounds" role="group" aria-label="الصوت">${[['mentor', 'صوت المنتور', Voice.on && Voice.mentor], ['truck', 'صوت التراك', Voice.on && Voice.truckOn]].map(([k, t, on]) => `<button class="switch" data-sound="${k}" aria-pressed="${on}"><b>${t}</b><i></i></button>`).join('')}</div>`;
  const way = (go, icon, t, s, o = {}) => `<button class="way${o.main ? ' main' : ''}" data-go="${go}">${ic(icon)}<b>${t}</b><span>${s}</span>${o.stars ? starRow(o.stars) : ''}</button>`;
  function page(i) { // a lesson: he tells it over a film of it, and goes on to the next page by himself
    const L = S.L.pages, p = L[i], last = i === L.length - 1; S.page = i; S.talkKey = 'page' + i; name(); if (last) award(S.base, 3); const quiet = !Voice.on || !Voice.mentor || !Voice.live; Voice.load([T.PAGE[i], T.PAGE[i + 1]]);
    const on = () => { if (S.on && S.base === 'where' && S.page === i && !last && !S.talk && !$('sheet').hidden) setTimeout(() => { if (S.on && S.page === i && !S.talk && !Voice.busy && !$('sheet').hidden && !$('readIt')?.open) page(i + 1); }, 900); };
    sheet(`<ol class="track" aria-label="صفحة ${i + 1} من ${L.length}">${L.map((x, j) => `<li class="${j < i ? 'was' : j === i ? 'now' : ''}"></li>`).join('')}</ol><h3>${p.t}</h3>${Mentor.strip('دوس واسمعها مني', T.PAGE[i], { cls: 'tale', say: { then: on }, talk: true })}<details id="readIt" class="more"${quiet ? ' open' : ''}><summary>اقراها بدل ما تسمعها</summary><div class="read">${p.html}</div></details><div class="turn">${i ? `<button class="pick" data-go="page:${i - 1}">اللي قبله</button>` : ''}${last ? `<button class="pick main" data-go="open:mark">يلا نجرّب بإيدنا</button>` : `<button class="pick main" data-go="page:${i + 1}">اللي بعده</button>`}</div>`); reel(p.reels().map(f => ({ film: f })));
  }
  const saw = new Set(); // the exercises he has already shown since the page was opened
  function brief() { // one exercise: what it teaches, one button that starts it, and the way from watching to driving alone, over a film of it
    if (S.L.pages) return page(S.page || 0); const L = S.L, id = S.base, n = stars[S.id] || 0, st = Course.stageOf(id), seen = saw.has(S.id); S.talkKey = 'ex-' + S.id;
    const what = `<p class="where">مرحلة ${st + 1}<i></i>تمرين ${Course.number(id)}<i></i>${Course.HARD[Course.hard(id)]}${starRow(n)}</p><h3>${L.title}</h3>${Mentor.strip(`بيعلمك ${Course.teach(id)}`, [T.BRIEF[id], S.blind && T.BLIND], { talk: true })}`, end = `${soundRow()}<div class="picks">${pick('home', 'رجوع لكل التمارين', '')}</div>`;
    const more = html => `<details class="more" id="more"${S.more ? ' open' : ''}><summary>خيارات وتفاصيل</summary><div>${html}</div></details>`, idea = `<p class="rule">${L.rule}</p><p>${L.brief}</p>`, start = (go, t, s) => `<button class="start" data-go="${go}">${ic(S.drill || go !== 'watch' ? 'i-wheel' : 'i-play')}<span><b>${t}</b>${s}</span></button>`;
    if (S.drill) sheet(`${what}${start('drill', n ? 'التمرين تاني' : 'يلا نبدأ', n ? 'وحسّن نجومك' : 'أول مرة بتاخد دقيقة تقريبًا')}${more(idea)}${end}`);
    else {
      const seg = (cap, key, list) => `<div class="seg" role="group" aria-label="${cap}"><small>${cap}</small><div class="sides">${list.map(([v, w, on]) => `<button data-${key}="${v}" class="${on ? 'on' : ''}" aria-pressed="${!!on}">${w}</button>`).join('')}</div></div>`;
      const from = Setup.has(id) ? seg('تبدأ منين', 'full', [['1', 'أول الساحة', S.full], ['', 'العلامة', !S.full]]) : '', side = L.both ? seg('الباكية ناحية', 'side', [['', 'شباكك', !S.blind], ['-b', 'العميا', S.blind]]) : '';
      const at = n ? 2 : seen ? 1 : 0, main = n > 2 ? start('other', 'اركنها تاني', 'من بداية مختلفة، عشان تتعلم الحركة نفسها') : n ? start('pro', 'اركنها لوحدك', n > 1 ? 'وهات النجمة التالتة' : 'وأنا ساكت. ولو غلطت، نصلّحها سوا') : seen ? start('one', 'يلا، سوق معايا', 'انت على الطارة، وأنا بقولك') : start('watch', 'يلا نبدأ', 'أوريك الأول، وبعدها تسوق وأنا جنبك');
      const road = [['watch', 'شوفني', 'أنا سايق', n || seen], ['one', 'معايا', 'انت على الطارة', n], ['pro', 'لوحدك', 'من غير كلام', n > 1]].map(([go, t, s, was], i) => `<li class="${i === at ? 'now' : was ? 'was' : ''}"><button data-go="${go}"><i>${was && i !== at ? ic('i-ok') : i + 1}</i><b>${t}</b><small>${s}</small></button></li>`).join('');
      sheet(`${what}${main}<ol class="path3">${road}</ol>${S.blind ? '<p class="warn">مش هتشوف الديل من الشباك. اعتمد على مراية اليمين المحدبة، وفي الحقيقة انزل بُص قبل ما ترجع.</p>' : ''}${more(`${from || side ? `<div class="opts">${from}${side}</div>` : ''}<div class="picks">${pick('two', 'امسك كل حاجة بإيدك', 'الغيار والبنزين والفرامل عليك، وأنا بقولك', { stars: n > 1 ? 2 : 0 })}${Setup.has(id) ? pick('open:where', 'الديل يقف على أساس إيه؟', 'الشرح كله بالعرض') : ''}</div>${recipe()}${idea}${table()}`)}${end}`);
    }
    if (!L.film) L.film = { film: Reel.of(id, S.blind, L.full) }; reel([{ ...L.film, frame: id === 'stop' ? { x: Sites.list.d90.docks.x + 27, y: 30, s: 5 } : null }]);
  }
  function pause() { // the menu while driving
    const e = S.exam; sheet(e ? `<h3>وقفة في الاختبار</h3><p>الجزء ${e.i + 1} من ${EXAM.length}: ${EXAM[e.i].name}</p><div class="picks">${pick('resume', 'كمّل', 'من مكان ما وقفت', { main: true })}${pick('skip', 'عدّي الجزء ده', 'مش عارف أعمله')}${pick('home', 'اخرج من الاختبار', 'النتيجة مش هتتحفظ')}</div>`
      : `<div class="picks">${pick('resume', 'كمّل', 'من مكان ما وقفت', { main: true })}${coached() && S.mode !== 'watch' ? pick('undo', 'أول الحركة دي', 'رجّع التراك وحاول تاني') : ''}${pick('brief', 'شاشة التمرين', 'شوفني، أو سوق معايا، أو لوحدك')}${pick('home', 'رجوع لكل التمارين', 'النجوم محفوظة')}</div><p class="rule">${S.L.rule}</p>${S.drill ? '' : table()}${Mentor.talkTo()}${soundRow()}`);
  }
  $('sheet').addEventListener('toggle', e => { if (e.target.id === 'more') S.more = e.target.open; else if (e.target.id === 'readIt' && e.target.open && !S.talk) Voice.hush(); }, true);
  $('sheet').addEventListener('click', e => {
    const side = e.target.closest('[data-side]'), film = e.target.closest('[data-film]'); if (side) return open(S.base + side.dataset.side); if (film) return cutTo(+film.dataset.film); const full = e.target.closest('[data-full]'); if (full) { S.full = !!full.dataset.full; write('rakn.full', S.full); return open(S.id); } const snd = e.target.closest('[data-sound]'); if (snd) return Voice.set(snd.dataset.sound, snd.getAttribute('aria-pressed') !== 'true');
    const b = e.target.closest('[data-go]'); if (!b) return; const [go, arg] = b.dataset.go.split(':'); Voice.hush(); $('sheet').hidden = true; last = 0; dirty = true;
    if (go === 'back') takeBack(); else if (go === 'rescue') { alone(); rescue(); } else if (go === 'alone') alone(); else if (go === 'follow') follow(); else if (go === 'resume') lcd = ''; else if (go === 'home') close(); else if (go === 'stage') close(false, +arg); else if (go === 'undo') again(); else if (go === 'other') play('pro', { other: true }); else if (go === 'next') { const n = after(); if (n) open(n); else close(); } else if (go === 'open') open(arg); else if (go === 'page') page(+arg); else if (go === 'level') open('level');
    else if (go === 'lesson') lesson(arg); else if (go === 'train') train(arg); else if (go === 'exam') examStart(); else if (go === 'part') examPart(); else if (go === 'skip') examNext(2, {}); else play(go);
  });
  const sounds = () => { document.querySelectorAll('[data-sound]').forEach(b => b.setAttribute('aria-pressed', Voice.on && (b.dataset.sound === 'mentor' ? Voice.mentor : Voice.truckOn))); $('sound').setAttribute('aria-pressed', Voice.on); $('sound').querySelector('use').setAttribute('href', Voice.on ? '#i-sound' : '#i-mute'); };
  Voice.onChange(sounds); sounds(); $('sound').onclick = () => { Voice.set('mute', Voice.on); lcd = ''; };
  $('menu').onclick = () => { if (S.paused) alone(); else if (resting() || (S.over && !$('sheet').hidden)) close(); else if ($('sheet').hidden) pause(); else $('sheet').hidden = true; };
  const after = () => S.L.both && !S.blind && (stars[S.id] || 0) > 1 && !stars[S.id + '-b'] ? S.id + '-b' : ORDER[ORDER.indexOf(S.base) + 1] || '';
  function onward(main) {
    if (S.cure) return pick('level', 'ارجع لأخطاءك', Tutor.mine().length ? `باقي ${Tutor.mine().length}` : 'خلصتهم كلهم', { main }); const n = after(); if (!n) return pick('home', 'رجوع لكل التمارين', 'ده آخر تمرين', { main });
    const { base } = split(n), a = Course.stageOf(S.base), b = Course.stageOf(base); return base === S.base ? pick('next', 'نفس الركنة، الناحية العميا', 'blind side، بالمرايات', { main }) : a === b ? pick('next', `اللي بعده: ${Course.item(base).title}`, `بيعلمك ${Course.teach(base)}`, { main }) : pick('next', `مرحلة ${b + 1}: ${STAGES[b].name}`, `أول تمرين: ${Course.item(base).title}`, { main });
  }

  // ---------- mistakes: what just showed up, what is cured, and a lesson for each ----------
  function learned(found, tested, shown) { // files the result and returns the lines for the result sheet; `shown` is already on it
    const r = Tutor.log(found, tested); r.fresh = shown ? [] : r.fresh; return r.fixed.map(c => `<p class="bug ok">${ic('i-ok')}<span>اتصلّحت: ${Tutor.M[c].t}</span></p>`).join('') + r.fresh.slice(0, 2).map(c => `<div class="bug">${ic('i-warn')}<span><b>${Tutor.M[c].t}</b>${found[c]}</span><button data-go="lesson:${c}">علّمني</button></div>`).join('');
  }
  const ENDS = { hit: 'خبطت هنا', jack: 'قفلت', short: 'وقفت بعيد', away: 'الديل بعد عن الباكية', off: 'لازق في جارك' };
  function lesson(code) { // the mistake and the right way, side by side, then practice
    const m = Tutor.M[code], mine = S.tapes[code], note = (Tutor.mine().find(x => x.code === code) || {}).note, bad = mine ? mine.film : Reel.wrong(code), good = mine ? mine.right : Reel.right(code); if (S.id !== 'level') { S.id = 'level'; try { history.replaceState(history.state, '', '#level'); } catch (e) { /* framed */ } }
    S.exam = null; load('level', false); play('brief'); S.mode = 'lesson'; name('درس غلطة'); const go = m.go, plan = !drillOf(go), n = stars[go] || 0;
    S.talkKey = 'bug-' + code; sheet(`<p class="where">${Tutor.SKILLS[m.skill]}</p><h3>${m.t}</h3>${Mentor.strip('بص على الغلط، وبعده الصح.', [T.LESSON.wrong, T.CAUSE[code], T.LESSON.right, T.SHOULD[code], T.LESSON.go], { talk: true })}${note ? `<p class="note">${note}</p>` : ''}<div class="sides two" role="group" aria-label="العرض"><button data-film="0" class="no">${ic('i-warn')}${mine ? 'غلطتك انت' : 'الغلط'}</button><button data-film="1" class="yes">${ic('i-ok')}الصح</button></div><dl class="why"><dt>بيحصل إيه</dt><dd>${m.why}</dd><dt>الصح</dt><dd>${m.fix}</dd></dl><div class="picks">${pick(`train:${code}`, 'اتدرّب عليها', `${Course.item(go).title}${plan ? (n < 1 ? '، وأنا معاك' : '، وكل حاجة بإيدك') : ''}`, { main: true })}${pick('level', 'كل أخطاءك', '')}</div>`);
    const dock = m.go === 'stop' ? { x: Sites.list.d90.docks.x + 27, y: 30, s: 5 } : null; reel([{ film: bad, frame: dock, say: [mine ? 'ده اللي عملته' : 'الغلط', ENDS[bad.end] || 'الغلط'] }, { film: good, frame: dock, say: ['الصح', 'الصح'] }]);
  }
  function train(code) { const go = Tutor.M[code].go; open(go); S.cure = code; $('sheet').hidden = true; play(drillOf(go) ? 'drill' : (stars[go] || 0) < 1 ? 'one' : 'two'); }

  // ---------- the placement test ----------
  function examIntro() {
    name(); S.talkKey = 'level'; sheet(`<h3>حدّد مستواك</h3>${Mentor.strip(`${EXAM.length} أجزاء قصيرة، حوالي 6 دقايق، ومن غير مساعدة.`, T.BRIEF.level)}<p>في الآخر تعرف أخطاءك بالاسم، ولكل غلطة درس يوريك الغلط والصح ويدرّبك عليها.</p><ol class="parts">${EXAM.map(p => `<li>${ic(p.park ? 'i-park' : Course.icon(p.id))}${p.name}</li>`).join('')}</ol><div class="picks">${pick('exam', 'ابدأ الاختبار', 'لو جزء صعب عليك، عدّيه', { main: true })}${pick('home', 'اختار تمرين بنفسي', 'كل التمارين مفتوحة')}</div>`); reel([{ film: Reel.of('a45') }]);
  }
  function examStart() { S.exam = { i: 0, got: {}, found: {}, tested: new Set() }; examCard(); }
  function examCard() { // what the next part wants, over a film of it
    const e = S.exam, p = EXAM[e.i]; load(p.id, false, p.park ? null : p.set); play('brief'); S.mode = 'card'; name(`الاختبار: ${e.i + 1} من ${EXAM.length}`); S.talkKey = 'part' + e.i;
    sheet(`<ol class="track" aria-hidden="true">${EXAM.map((x, i) => `<li class="${i < e.i ? 'was' : i === e.i ? 'now' : ''}"></li>`).join('')}</ol><h3>${p.name}</h3>${Mentor.strip(p.how, T.PARTS[e.i])}<div class="picks">${pick('part', 'يلا', p.park ? 'أول ما تركن الاختبار يخلص' : '', { main: true })}${pick('skip', 'عدّي الجزء ده', 'مش عارف أعمله')}</div>`); if (p.id === 'turn' || p.id === 'mirror') reel([{ film: Reel.of(p.id) }]); else { S.films = null; if (p.id === 'stop') frame = { x: Sites.list.d90.docks.x + 27, y: 30, s: 5 }; }
  }
  function examPart() { const p = EXAM[S.exam.i]; play(p.park ? 'pro' : 'drill'); name(`الاختبار: ${S.exam.i + 1} من ${EXAM.length}`); }
  function examNext(score, found, tested = []) {
    const e = S.exam, p = EXAM[e.i]; (e.got[p.skill] = e.got[p.skill] || []).push(score); Object.assign(e.found, found); tested.forEach(c => e.tested.add(c)); S.v = 0; $('ask').hidden = true; $('deck').hidden = false; if (++e.i < EXAM.length) return examCard();
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length; Tutor.place(Object.fromEntries(Object.entries(e.got).map(([k, v]) => [k, Math.round(mean(v) * 10) / 10]))); Tutor.log(e.found, [...e.tested]); Daily.done('level'); S.exam = null; Voice.chime.step(); load('level', false); play('brief');
  }
  function report() { // level, mistakes and skills
    const l = Tutor.level, f = Tutor.mine(), s = l && STAGES[l.stage - 1]; name('مستواك وأخطاءك');
    const bugs = f.length ? `<h4>أخطاءك: ${f.length}</h4>${f.slice(0, 6).map(x => `<div class="bug">${ic('i-warn')}<span><b>${x.t}</b>${x.note}</span><button data-go="lesson:${x.code}">علّمني</button></div>`).join('')}` : `<p class="bug ok">${ic('i-ok')}<span>مفيش أخطاء متسجلة عليك دلوقتي.</span></p>`;
    const bars = l ? `<h4>مهاراتك من 10</h4><ul class="bars">${Object.entries(Tutor.SKILLS).filter(([k]) => l.scores[k] !== undefined).map(([k, t]) => { const v = l.scores[k]; return `<li><span>${t}</span><i class="${v >= 7 ? 'g' : v >= 4 ? 'm' : 'b'}" style="--w:${Math.max(6, v * 10)}%"></i><b>${Math.round(v)}</b></li>`; }).join('')}</ul>` : '';
    const prog = Daily.progress();
    const words = l ? [T.RESULT.level[l.rank], f.length ? T.RESULT.bugs[Math.min(f.length, 6)] : T.RESULT.none, ...(f.length ? [T.RESULT.first, T.bug(f[0].code)] : [])] : f.length ? [T.HI.bug, T.bug(f[0].code)] : []; S.talkKey = l ? 'report' + l.at + f.length : 'bugs' + f.length;
    sheet(`${l ? `<p class="where">مستواك</p><h3>${l.name}</h3>` : ''}${words.length ? Mentor.strip(f.length ? `نبدأ بأول واحدة: ${f[0].t}` : 'مفيش أخطاء متسجلة عليك.', words) : ''}${bugs}${prog ? `<h4>تقدمك من أول مرة</h4><ul class="prog">${prog}</ul>` : ''}${bars}<div class="picks">${l ? pick(`stage:${l.stage}`, `${l.rank > 1 && f.length ? 'راجع' : 'ابدأ من'} مرحلة ${l.stage}`, `${s.name}: ${s.when}`, { main: !f.length }) + pick('exam', 'أعد الاختبار', 'وشوف اتحسنت قد إيه') : pick('exam', 'حدّد مستواك', `${EXAM.length} أجزاء قصيرة، حوالي 6 دقايق`)}${pick('home', 'رجوع لكل التمارين', '')}</div>`);
    if (f.length) reel([{ film: Reel.wrong(f[0].code), say: [f[0].t, ENDS[Reel.wrong(f[0].code).end] || f[0].t] }, { film: Reel.right(f[0].code), say: ['الصح', 'الصح'] }]); else reel([{ film: Reel.of('a45') }]);
  }

  // ---------- motion ----------
  const guestDock = () => S.L.dock || S.base === 'stop' || (S.play && S.play.p && S.play.p.dock);
  function roll(ds, w = S.wheel) { // signed feet; returns what stopped it
    const n = Math.max(1, Math.ceil(Math.abs(ds) / Rig.DS)), h = ds / n;
    for (let i = 0; i < n; i++) {
      const was = Rig.copy(S.q); Rig.step(S.q, h, w); const b = Math.abs(Rig.bend(S.q)); if (b > Rig.JACK && b > Math.abs(Rig.bend(was))) { S.q = was; return 'jack'; }
      const hit = Rig.hits(S.q, solids); if (hit) { S.q = was; S.hit = hit; const p = goal && Rig.park(S.q, goal); return hit.solid.kind === 'wall' && hit.part === 'trailer' && guestDock() && p && Math.abs(p.turn) < 8 && Math.abs(p.tail) < 3 && p.out < 3 ? 'dock' : 'hit'; }
    }
    return '';
  }
  function drive(dt, room = 1e9, free = true) { // gas, brake and gear become feet; room = where the coach steps on the brake
    S.ds = 0; const was = S.v; if (S.shift) { if (S.v) { S.v -= clamp(S.v, -20 * dt, 20 * dt); if (Math.abs(S.v) < 0.1) S.v = 0; } if (!S.v) { geared(S.shift); dirty = true; } } // a gear asked for while rolling: stop, then go in
    const idle = S.mode === 'pro' && !S.stay && !S.gas && !S.chat, want = (S.gas || idle) && !S.brake && free && !S.shift ? S.gear : 0, top = want * Math.min(idle ? IDLE : want > 0 ? (S.fast && Math.abs(S.wheel) < 45 ? RUN : FWD) : S.fast && S.drill ? RUN * 0.8 : REV, Math.sqrt(9 * Math.max(room, 0)) + 0.35);
    const stop = go(dt, top, S.brake || !free ? 20 : idle ? 5 : 8, room); if (S.brake && !S.v) S.stay = true; return stop; // alone, the truck rolls at idle whenever it is in gear, as a real one does, until the brake holds it
  }
  function go(dt, top, slow, room = 1e9, w = S.wheel) { // the truck gathers speed gently and never lurches; -> what stopped it
    S.ds = 0; const was = S.v, more = Math.abs(top) >= Math.abs(S.v) && top * S.v >= 0; S.v += more ? (top - S.v) * (1 - Math.exp(-dt / 0.38)) : clamp(top - S.v, -slow * dt, slow * dt); if (!top && Math.abs(S.v) < 0.06) S.v = 0; if (Math.abs(was) > 0.3 && !S.v) Voice.sfx.stop();
    if (!S.v) return ''; let ds = S.v * dt; if (Math.abs(ds) > room) ds = Math.sign(ds) * Math.max(room, 0); const stop = roll(ds, w); dirty = true; if (stop) S.v = 0; else S.ds = ds; return stop;
  }
  const spin = (w, rate) => { const d = w - S.wheel; S.wheel += clamp(d, -rate, rate); if (Math.abs(d) > 0.01) dirty = true; };

  // ---------- the coach: gear, wheel to the degree, roll to the cue, stop, tick ----------
  const endOf = k => S.L.path.ends[k] * Rig.DS, startOf = k => k ? endOf(k - 1) : 0, round10 = v => Math.round(v / 10) * 10;
  function aim(st) { // the angle on the gauge: the planned one, unless the rig has drifted enough to need another
    const lo = S.k ? S.L.path.ends[S.k - 1] : 0, i = clamp(lo + Math.floor((S.prog - startOf(S.k)) / Rig.DS), lo, S.L.path.ends[S.k] - 1), w = S.adv = Rig.advise(S.L.path, i, S.q), slack = S.L.fix ? (easy() ? 55 : 28) : S.L.live ? 9 : 24; if (S.mode === 'watch' && !S.L.live) return S.tgt = st.wheel; if (easy() && !S.L.live) { const far = Math.abs(w - st.wheel), now = S.tgt === null ? st.wheel : S.tgt; return S.tgt = far < (now === st.wheel ? (S.mend ? 80 : 170 + 60 * S.stat.hits) : 55) ? st.wheel : Math.abs(w - now) > 55 || now === st.wheel ? clamp(round10(w), -540, 540) : now; } // with him beside you a move is one angle, and it stays put, unless the truck stands so far off the line that it needs another
    if (S.tgt === null || Math.abs(w - S.tgt) > slack) S.tgt = !S.L.live && Math.abs(w - st.wheel) < 24 ? st.wheel : clamp(round10(w), -540, 540); return S.tgt;
  }
  const greenText = st => S.L.fix ? (st.dir < 0 ? 'ارجع وتابع الأخضر' : 'اطلع وتابع الأخضر') : 'ارجع والإبرة في الأخضر', goText = st => Words.aim(S.L, st), counted = () => { const n = Setup.passed(S.L, S.q), r = Setup.info(S.L.id); return r && Setup.geo(S.L).pitch && r.n ? { at: Math.max(0, Math.floor(n + (r.by === 'nose' ? 0 : 0.02))), of: Math.floor(r.n), now: n } : null; };
  function tell(left) { // the running count, said once per spot
    const c = counted(); if (!c) return `فاضل ${Words.feet(Math.max(1, Math.round(left)))}`; if (c.now >= 0 && c.at > S.said && c.at <= c.of) { S.said = c.at; Voice.chime.tick(); Mentor.count(c.at); buzz(10); } return c.now < 0 ? 'لسه قبل مكانك' : c.at < 1 ? 'مكانك أهو، ابدأ عد' : c.at >= c.of ? `عدّيت ${c.of}، فاضل ${Words.feet(Math.max(1, Math.round(left)))}` : `عدّيت ${c.at} من ${c.of}`;
  }
  function stepIn(k, o = {}) { // o = {prog: feet into the plan, pre: said before the order, word: said instead of it, flow: the truck is rolling out of the step before, after: he is still finishing a sentence}
    const st = S.L.steps[k], one = easy(); Object.assign(S, { k, prog: o.prog === undefined ? startOf(k) : o.prog, set: false, held: 0, tgt: null, next: null, clock: 0, phase: 'wheel', off: 0, lean: 0, far: 0, stopWatch: false, slip: false, fast: !!st.fast, said: -1, own: false, away: 0, idle: 0, flow: !!o.flow, sat: false }); if (one) S.gear = st.dir; if (!S.marks[k]) S.marks[k] = { q: Rig.copy(S.q), w: S.wheel }; S.sign = st.why === 'find' ? S.L : null; S.signs = null; aim(st); count(k + 1, S.L.steps.length, 'حركة'); sub(''); if (one) { const need = Mentor.needs(k), top = Math.max(st.fast ? RUN : st.dir > 0 ? FWD : EASY, S.show ? Math.min(13, st.len / 12) : 0); S.pace = need ? clamp(Math.max(4, endOf(k) - S.prog) / need, 2.3, top) : top; }
    if (!one) { if (o.word || o.pre) Mentor.say(o.word || [...o.pre, T.order(S.L, k)]); else Mentor.step(!k); } else if (!o.flow) S.pause = Math.max(S.pause, Mentor.open(k, { first: S.fresh, after: o.after, pre: o.pre, word: o.word })); S.fresh = false; dirty = true;
  }
  function stepDone(left) { const st = S.L.steps[S.k]; S.log[S.k] = { wheel: S.far ? S.off / S.far : 0, lean: S.far ? S.lean / S.far : 0, stop: Math.abs(left), past: left < 0, why: st.why, name: Words.short[st.why] }; S.phase = 'done'; S.clock = 0; S.v = 0; Voice.chime.step(); buzz([18, 40, 18]); sub(''); if (S.k + 1 < S.L.steps.length) Mentor.say(Mentor.pick(left < -2.4 ? 'past' : 'done')); }
  function rejoin() { // back in the step's own gear after driving the other way: carry on with the plan from where the rig stands
    S.own = false; const far = S.away; S.away = 0; if (far < 0.8) { S.set = false; S.held = 0; if (easy()) S.pause = Mentor.open(S.k); else Mentor.say(T.order(S.L, S.k)); return; } const r = Fix.rejoin(S.L, S.k, S.q); S.resets++; if (!r) return again(false, 'lost');
    if (r.L) { S.L = r.L; S.marks = []; S.log = []; S.trail = []; return stepIn(0, { pre: [Mentor.pick(r.L.fix ? 'newplan' : 'onplan')] }); } stepIn(r.k, { prog: r.prog, pre: [Mentor.pick('onplan')] });
  }
  function astray(dt, st) { // the driver took the other gear: the truck goes where he sends it, and he is told how to come back
    const back = st.dir < 0, prompt = back ? 'R' : 'D'; icons('gear'); if (!S.own && S.gas && !S.shift) { S.own = true; S.away = 0; Mentor.say(Mentor.pick(back ? 'needR' : 'needD'), 2); } const stop = drive(dt, S.own ? Math.max(0, 60 - S.away) : 0, S.own); S.away += Math.abs(S.ds);
    if (stop === 'hit' || stop === 'jack') { if (S.stop !== stop) { S.stop = stop; S.stat.hits++; Voice.chime.bad(); Voice.sfx.bump(); buzz(90); } } else if (S.ds) S.stop = '';
    if (!S.own) { call(prompt); return show(`حط الغيار على ${prompt}`, 'low', back ? 'هترجع ورا' : 'هتطلع لقدام', 0, null, 'i-gear'); }
    call(S.gas || S.v ? '' : prompt); show(S.stop ? `لمست ${what()}` : S.v ? (S.gear > 0 ? 'بتطلع لقدام' : 'بترجع لورا') : `الغيار على ${S.gear > 0 ? 'D' : 'R'}`, S.stop ? 'over' : 'idle', S.stop ? `حط ${prompt}` : `نكمّل؟ حط ${prompt}`, 0, null, S.gear > 0 ? 'i-up' : 'i-down');
  }
  function coach(dt) { // the driver has everything in his hands: gear, wheel to the degree, gas to the cue, brake
    if (S.over) { S.v = 0; return; } const st = S.L.steps[S.k], n = S.L.steps.length, live = S.L.live;
    if (S.phase === 'done') { S.clock += dt; icons('ok'); call(''); const e = S.log[S.k]; show(S.k + 1 < n ? 'الحركة دي تمام' : 'وصلت', 'ok', e.stop <= 1 ? 'مظبوط' : `فرق الوقفة ${e.stop.toFixed(1)} قدم`, 0); drive(dt, 0, false); if (S.clock > 0.85 && !S.gas) { if (S.k + 1 < n) stepIn(S.k + 1); else { S.over = true; finish(); } } return; }
    if (S.gear !== st.dir || S.shift) return astray(dt, st); if (S.own) return rejoin();
    const want = aim(st), j = Words.judge(S.wheel, want, S.tol), left = endOf(S.k) - S.prog, rolled = S.prog - startOf(S.k); let can = false;
    if (!S.set) {
      icons('wheel'); call('', j.turn); S.held = j.is === 'ok' ? S.held + dt : 0; show(S.slip ? 'الطارة هربت منك' : Words.turn(want), j.is, Words.verdict(j), 0, j); if (S.held > 0.25 || (j.is === 'ok' && S.gas && S.held > 0.05)) { S.set = true; S.slip = false; Voice.chime.ok(); buzz(14); Mentor.steady(rolled > 0.5); }
    } else {
      can = true; const loose = Math.abs(S.wheel - want) > 110; if (loose) { S.set = false; S.slip = rolled > 0; S.held = 0; can = false; if (S.slip) Mentor.slipped(); }
      const pct = 1 - left / st.len, slack = 2.6, soon = left < (st.fast ? 12 : 7); icons(left <= slack ? 'stop' : 'foot');
      if (left <= slack) { call(S.v ? 'brake' : ''); if (!S.stopWatch) { S.stopWatch = true; Voice.chime.stop(); Mentor.say(Mentor.pick('stop'), 3); } show(left < -slack ? 'عدّيت العلامة' : 'اقف هنا', left < -slack ? 'over' : 'stop', left < -slack ? `زيادة ${Words.feet(Math.round(-left))}` : S.gas ? 'سيب البنزين' : 'فرامل', 0, null, 'i-stop'); }
      else if (j.is !== 'ok' && S.v) { call('', j.turn); show(S.L.fix ? 'تابع الأخضر' : live ? 'الديل سارح، الحقه' : 'ظبّط الطارة وانت ماشي', j.is, Words.verdict(j), 0, j); }
      else { call(S.gas ? '' : 'gas'); show(live ? greenText(st) : goText(st), soon && S.v ? 'low' : 'go', !S.gas && !S.v ? 'دوس بنزين' : soon ? `هدّي، فاضل ${Math.round(left)}` : st.fast ? tell(left) : `فاضل ${Words.feet(Math.max(1, Math.round(left)))}`, pct); }
    }
    if (!S.chat) Mentor.guide(dt, j, { can, left, len: st.len, moving: !!S.v, live: live && !S.L.fix });
    $('meter').classList.toggle('nudge', S.gas && !can); const stop = drive(dt, can ? left + 5 : 0, can), d = Math.abs(S.ds); S.prog += d; if (d) { S.off += Math.abs(S.wheel - want) * d; S.lean += (S.wheel - want) * (Math.sign(want) || 0) * d; S.far += d; }
    if (stop === 'hit' || stop === 'jack') { S.set = false; S.slip = false; return bumped(); }
    if (stop === 'dock') return stepDone(Math.min(0.9, Math.abs(endOf(S.k) - S.prog))); const now = endOf(S.k) - S.prog;
    if (S.set && !S.v && !S.gas && now <= 2.6 && S.prog > startOf(S.k) + 2) stepDone(now); else if (now <= -4.98) stepDone(now);
  }
  function bumped() { const n = S.bumps[S.k] = (S.bumps[S.k] || 0) + 1; S.stat.hits++; for (let i = 1; i < n; i++) if (S.k && S.marks[S.k - 1]) S.k--; else if (n > 2) return play(S.mode, { word: [Mentor.pick('lost')] }); // the same place again: one move further back each time, or all of it from the start
     Voice.chime.bad(); Voice.sfx.bump(); buzz(90); const what1 = `لمست ${what()}`; again(true, 'bump'); sub(`${what1}. رجعنا لأول الحركة.`); }
  function again(hit, word) { if (S.mode !== 'one' && S.mode !== 'two') return; if (!hit && !word) S.resets++; const k = S.k; later = null; S.over = false; S.pause = 0; begin(S.marks[k].q, S.marks[k].w); stepIn(k, { pre: [Mentor.pick(word || 'again')] }); }

  // ---------- with the mentor: one flowing drive. The truck rolls by itself at walking pace and slows down before every move, his words arrive in
  // time for the move, and the driver only turns the wheel. The mentor's own demonstration is the same drive with his hand on the wheel ----------
  let tempo = clamp(+read('rakn.pace') || 1, 0.6, 1.5), later = null; const afterwards = (t, f) => { later = { t, f }; }; // done once his words are over
  const rolls = k => !!S.L.steps[k + 1] && S.L.steps[k + 1].dir === S.L.steps[k].dir; // the next move comes without a stop
  const easing = (left, on, top) => Math.min(top, on ? Math.sqrt(1.9 * Math.max(0, left)) + 1.5 : Math.sqrt(4.6 * Math.max(0, left)) + 0.3), flow = err => err <= 30 ? 1 : Math.pow(clamp(1 - (err - 30) / 230, 0, 1), 1.5);
  const secs = (left, on, top) => { let t = 0; for (let i = 0; i < 10; i++) t += left / 10 / easing(left * (i + 0.5) / 10, on, top); return t; }; // until the end of this move, at that pace
  function remains(st, final) { // feet to the end of this move; the last one ends where the truck stands right in its place, however it came there
    const by = endOf(S.k) - S.prog; if (!final || !goal || S.L.live || !S.L.path) return by; const p = Rig.park(S.q, goal), e = Rig.park(S.L.path.pts[S.L.path.pts.length - 1], goal); return Math.abs(p.turn) < 14 && Math.abs(e.turn) < 5 ? clamp((p.out - e.out) * -st.dir, 0, by + 14) : by;
  }
  const LEND = 150, lent = early => { const n = early || S.mode === 'watch' ? 260 : LEND + 60 * S.stat.hits; return S.L.live && !S.L.fix ? S.wheel : S.wheel + clamp(S.adv - S.wheel, -n, n); }; // in the guided drive the truck forgives a hand that is about right, or that starts the next turn a moment early: it finds the line by itself, up to this many degrees
  function hand(dt, to) { const d = to - S.wheel; S.hand += (clamp(d * 5, -400, 400) - S.hand) * (1 - Math.exp(-dt / 0.09)); S.wheel = Math.abs(d) < 0.4 && Math.abs(S.hand) < 8 ? to : clamp(S.wheel + S.hand * dt, -Rig.LOCK, Rig.LOCK); dirty = true; } // his hand: starts softly, ends softly
  function ride(dt) {
    if (S.over || S.wait) { S.v = 0; return; } const demo = S.mode === 'watch', st = S.L.steps[S.k], nx = S.L.steps[S.k + 1], on = rolls(S.k);
    if (demo) S.gear = st.dir; else { if (!S.own && !S.shift && S.gear !== st.dir && !S.v) S.gear = st.dir; if (S.gear !== st.dir || S.shift) return astray(dt, st); if (S.own) return rejoin(); }
    if (S.pause > 0) S.pause -= dt; if (S.peek && !V.flat) { S.peek.t += dt; if (S.view === 'top' && S.peek.t > S.peek.from) look('cab', Mark.lens(S.L, S.q)); if (S.peek.t > S.peek.to) { S.peek = null; look('top'); } }
    const want = aim(st), left = remains(st, !nx), away = S.wheel - want, turns = S.next !== null && Math.abs(away) > 10 && Math.sign(away) === Math.sign(S.next - want), base = S.pace * tempo * (S.gas && !demo ? 1.4 : 1);
    if (S.show && S.k > S.show.until && S.prog > startOf(S.k) + 9 && Mentor.tail() < 0.2) { S.over = true; return afterwards(0.5, putBack); } // the move that was asked for, and the start of the next one
    if (demo && S.pause < 0.5) hand(dt, S.next !== null && left < 1.9 ? S.next : S.L.live ? S.adv : want); const busy = demo || (S.grip && Math.abs(S.wheel - S.was) > 0.8 && Math.sign(S.wheel - S.was) === Math.sign((S.next === null ? want : S.next) - S.wheel)); S.was = S.wheel;
    if (Math.abs(away) < 50 || demo) S.sat = true; const reach = S.sat ? 1e9 : startOf(S.k) + Math.min(4, st.len * 0.25) - S.prog; // until the wheel has come round, the truck only creeps, and then it waits
    const top = S.pause > 0 || (S.chat && !S.gas) || (S.brake && !demo) || reach <= 0 ? 0 : easing(left, on, base) * (turns ? 1 : Math.max(busy && (S.v || S.flow) && (demo || Math.abs(away) < 330) ? 0.17 : 0, flow(Math.abs(away)))), stop = go(dt, st.dir * top, S.brake ? 18 : 9, left + (on ? 0.6 : 0), lent(turns)); S.prog += Math.abs(S.ds); S.idle = S.v ? 0 : S.idle + dt; if (demo) tape();
    if (stop === 'hit' || stop === 'jack') return demo ? moved(true) : bumped(); const eta = secs(left, on, base);
    if (nx && on && S.sat && !S.chat && S.next === null && eta <= Mentor.lead(S.k + 1)) { S.next = nx.wheel; Mentor.order(S.k + 1); }
    const turn = S.next === null ? want : S.next, j = Words.judge(S.wheel, turn, S.tol), right = j.is === 'ok'; if (!S.chat) Mentor.ride(dt, { st, j, left, want: turn, moving: !!S.v, idle: S.idle, called: S.next !== null, live: S.L.live && !S.L.fix, demo, last: !nx, eta });
    if (stop === 'dock' || left <= 0.05 || (turns && (left < 1.6 || (left < 3 && Math.abs(S.wheel - S.next) < 90)))) return moved(stop === 'dock');
    call('', right || demo ? 0 : j.turn); const c = st.fast && !on ? tell(left) : '', pct = clamp(1 - left / st.len, 0, 1);
    if (!right && !demo) show(Words.order(turn), 'low', Words.more(j), 0, j); else show(Words.doing(S.L, st), 'go', c || (nx && on ? Words.next(nx.wheel) : left < 14 && st.dir < 0 ? `فاضل ${Words.feet(Math.max(1, Math.round(left)))}` : Words.pace(st)), pct, null, !c && nx && on ? (Math.abs(nx.wheel) < 5 ? 'i-wheel' : nx.wheel > 0 ? 'i-cw' : 'i-ccw') : '');
  }
  function moved(docked) { // this move is done; the next one takes over without a break, or after a change of gear
    const n = S.k + 1, demo = S.mode === 'watch'; if (n >= S.L.steps.length || docked) { S.v = 0; S.over = true; S.next = null; call(''); show(S.L.fix || ['offset', 'straight', 'three'].includes(S.L.id) ? 'تمام كده' : 'ركنت', 'ok', 'مظبوط', 1); Voice.chime.step(); buzz([18, 40, 18]); Voice.sfx.stop(); Mentor.arrive(true); return afterwards(Math.max(1.3, Mentor.tail() + 0.45), S.show ? putBack : demo ? yours : finish); }
    if (rolls(S.k)) return stepIn(n, { flow: true }); if (S.show && S.k >= S.show.until) { S.v = 0; S.over = true; Mentor.arrive(false); return afterwards(Mentor.tail() + 0.5, putBack); } S.v = 0; buzz(14); Voice.chime.tick(); Voice.sfx.gear(S.L.steps[n].dir); const said = Mentor.arrive(false); if (demo && said && /المراية/.test(said)) { const ms = Voice.ms(said) / 1000; S.peek = { t: 0, from: ms * said.indexOf('المراية') / said.length - 0.5, to: ms + 0.1 }; } stepIn(n, { after: true });
  }
  function yours() { S.shown = true; saw.add(S.id); const go = () => play('one', { keep: true }); if (S.hist.length > 20) runBack(0, 'لأول الركنة', go); else go(); } // he has shown it: the truck runs back to the start, and the wheel is the driver's
  function runBack(to, say, then) { S.rewind = { to, say, then }; look('top'); }

  const grade = (v, a, b, t) => `<span class="mark ${v <= a ? 'g' : v <= b ? 'm' : 'b'}">${t}</span>`;
  function mended() { // parked on the second try, with him beside the driver
    const c = S.mend.code; award(S.id, 1); sheet(`<h3>صلّحتها وركنتها</h3>${starRow(Math.max(1, stars[S.id] || 0), 'big')}${Mentor.strip('غلطت، ورجعت، وعملتها صح. دلوقتي لوحدك.', T.END.mended)}${c ? `<dl class="why"><dt>الغلطة كانت</dt><dd>${bare(T.CAUSE[c])}</dd><dt>والصح</dt><dd>${bare(T.should(c, S.base))}</dd></dl>` : ''}<div class="picks">${pick('pro', 'اعملها لوحدك', 'من أول البداية', { main: true })}${c ? pick(`lesson:${c}`, 'درس الغلطة دي', 'الغلط والصح بالعرض') : ''}${onward()}</div>`);
  }
  function finish() {
    if (S.mend) return mended();
    if (S.L.fix && !S.L.back) return sheet(`<h3>خرجت منها</h3>${Mentor.strip('من مكان غلط لنص الباكية. ده اللي بيعمله السواق الشاطر.', T.END.fix)}<div class="picks">${pick('pro', 'جرّبها تاني لوحدك', 'من أول البداية', { main: true })}${pick('home', 'رجوع لكل التمارين', '')}</div>`);
    if (S.mode === 'one') { award(S.id, 1); return sheet(`<h3>ركنتها!</h3>${starRow(Math.max(1, stars[S.id] || 0), 'big')}${Mentor.strip('برافو عليك. جاهز تجرّبها لوحدك؟', T.END.one)}<div class="picks">${pick('pro', 'اركنها لوحدك', 'ولو غلطت، نصلّحها سوا', { main: true })}${pick('one', 'تاني معايا', 'لحد ما إيدك تحفظ')}${pick('two', 'امسك كل حاجة بإيدك', 'الغيار والبنزين والفرامل عليك، وأنا بقولك')}${onward()}</div>`); }
    const part = (v, free, span) => clamp(1 - Math.max(0, v - free) / span, 0, 1), w = S.log.map(e => part(e.wheel, 9, 40)), s = S.log.map(e => part(e.stop, 0.8, 4)), avg = a => a.reduce((x, y) => x + y, 0) / a.length, score = Math.round(clamp(100 * (avg(w) + avg(s)) / 2 - 15 * S.stat.hits - 6 * S.resets, 0, 100)), pass = score >= 70; award(S.id, pass ? 2 : 1); Tutor.track({ hand: avg(S.log.map(e => e.wheel)), foot: avg(S.log.map(e => e.stop)) });
    const found = {}, lean = avg(S.log.map(e => e.lean)), worst = S.log.reduce((a, b) => b.wheel > a.wheel ? b : a), past = S.log.filter(e => e.past && e.stop > 2.4).sort((a, b) => b.stop - a.stop)[0]; // what the numbers say about the hand and the foot
    if (avg(S.log.map(e => e.wheel)) > 18 || worst.wheel > 34) found[lean < -9 ? 'short' : lean > 9 ? 'long' : 'loose'] = `في خطوة «${worst.name}» إيدك كانت بعيدة ${Math.round(worst.wheel)} درجة في المتوسط`; if (past) found[past.why === 'break' ? 'flate' : past.why === 'follow' ? 'slate' : 'late'] = `عدّيت علامة «${past.name}» بـ ${past.stop.toFixed(1)} قدم`;
    const weak = avg(w) < avg(s) ? T.END.hand : T.END.foot, words = score >= 90 ? [T.END.twoA] : [pass ? T.END.twoB : T.END.twoC, weak];
    sheet(`<h3>${score} من 100</h3>${starRow(Math.max(pass ? 2 : 1, stars[S.id] || 0), 'big')}${Mentor.strip(words.slice(-1)[0], words)}<ol class="card2">${S.log.map((e, i) => `<li><b>${i + 1}</b><span>${e.name}</span>${grade(e.wheel, 12, 25, `الطارة ${Math.round(e.wheel)}°`)}${grade(e.stop, 1, 2.6, `الوقفة ${e.stop.toFixed(1)}`)}</li>`).join('')}</ol>${learned(found, ['short', 'long', 'loose', 'late'])}<p>${S.stat.hits ? `لمست ${S.stat.hits} مرة. ` : ''}الأرقام هي متوسط فرق الطارة بالدرجات، وفرق الوقفة بالقدم.</p><div class="picks">${pass ? pick('pro', 'اركنها لوحدك', 'من غير كلام خالص', { main: true }) : pick('two', 'تاني', '70 تكفي للنجمة التانية', { main: true })}${pass ? pick('two', 'تاني', 'حسّن الأرقام') : ''}${onward()}</div>`);
  }

  // ---------- driving alone ----------
  function where(n) { const o = n.part === 'trailer' ? S.q.b : S.q.a, x = (n.ax - S.q.x) * Math.cos(o) + (n.ay - S.q.y) * Math.sin(o), y = -(n.ax - S.q.x) * Math.sin(o) + (n.ay - S.q.y) * Math.cos(o), side = y > 0 ? 'اليمين' : 'الشمال'; return { x, y, name: n.part === 'trailer' ? (x < -42 ? `ركن الديل ${side}` : `جنب المقطورة ${side}`) : (x > 14 ? `وش الجرار ${side}` : `جنب الجرار ${side}`) }; }
  const KIND = { truck: 'التراك اللي جنبك', trailer: 'المقطورة اللي جنبك', car: 'عربية راكنة', cone: 'قمع', wall: 'الحيطة', curb: 'الرصيف' }, what = () => S.hit ? KIND[S.hit.solid.kind] : 'المقطورة بالجرار';
  const back = (hist, i, ft) => { let d = 0; while (i > 0 && d < ft) { d += Math.hypot(hist[i].q.x - hist[i - 1].q.x, hist[i].q.y - hist[i - 1].q.y); i--; } return i; }; // the place on the tape that many feet earlier
  function blame(stop) { // the cause of this contact, and the driver's own tape of it
    const n = stop === 'hit' && Rig.nearest(S.q, solids), c = Tutor.diagnose(S.L, S.q, stop === 'hit' ? S.hit : null, S.gear, { ...S.tr, now: S.wheel, front: !!n && n.part === 'tractor' && where(n).x > 14 }); if (!c) return; if (!S.found[c]) S.found[c] = n ? `في ${S.L.title}: ${where(n).name} لمس ${what()}` : `في ${S.L.title}: الكسرة قفلت`; if (S.hist.length > 8) S.tapes[c] = { film: Reel.tape(site, goal, S.hist.slice(-260), stop, n ? { x: (n.ax + n.bx) / 2, y: (n.ay + n.by) / 2 } : { x: S.q.x, y: S.q.y }), right: Reel.of(S.base, S.blind) }; return c;
  }
  const bare = t => t.replace(/^(لأ، |كان المفروض )/, '');
  const TIMING = ['kearly', 'klate', 'fearly', 'flate', 'searly', 'slate']; // named only when the check itself shows it
  function stumble(stop, c) { // contact, or the bend shut, while driving alone: he stops you, says what happened and why, and can take you back to just before it
    const n = stop === 'hit' ? Rig.nearest(S.q, solids) : null, who = n ? where(n).name : '', H = S.hist, seen = S.gear < 0 ? Audit.slip(S.L, H, { stop: S.stopErr }) : null, use = seen, code = use ? use.code : c && !(TIMING.includes(c) && Audit.KIND.includes(S.L.id) && S.gear < 0) ? c : stop === 'jack' ? 'grow' : '', i = use ? use.i : back(H, H.length - 1, 28), spotAt = n ? { x: (n.ax + n.bx) / 2, y: (n.ay + n.by) / 2 } : { x: S.q.x, y: S.q.y };
    S.v = 0; feet.clear(); feel(); S.paused = { q: Rig.copy(S.q), w: S.wheel, gear: S.gear, view: S.view }; S.slip = { code, kind: use ? use.kind : '', i }; look('top'); const from = Math.max(0, back(H, i, 16)), was = H[i] ? H[i].q : S.q, f = S.gear < 0 ? Fix.plan(S.L.base || S.L, was) : null; S.slip.note = `في ${S.L.title}: ${n ? `${who} لمس ${what()}` : 'الكسرة قفلت'}`; if (code && c && S.tapes[c] && !S.tapes[code]) S.tapes[code] = S.tapes[c];
    const words = [stop === 'jack' ? T.SOLO.jack : n ? T.bumped(who, S.hit.solid.kind) : '', T.CAUSE[code], T.should(code, S.L.id)].filter(Boolean);
    sheet(`<p class="where">استنى، نصلّحها سوا</p><h3>${stop === 'jack' ? 'الجرار دخل في المقطورة' : `${who} لمس ${what()}`}</h3>${Mentor.strip(T.CAUSE[code] || 'خبطنا. تعالى نشوف ليه.', words, { talk: true })}${f ? `<div class="sides two" role="group" aria-label="العرض"><button data-film="0" class="no">${ic('i-warn')}اللي حصل</button><button data-film="1" class="yes">${ic('i-ok')}الصح</button></div>` : ''}<dl class="why">${code ? `<dt>الغلطة</dt><dd>${bare(T.CAUSE[code])}</dd>` : ''}<dt>كان المفروض</dt><dd>${bare(T.should(code, S.L.id))}</dd></dl><div class="picks">${pick('back', 'رجّعني لقبل الغلطة', 'وجرّبها تاني، وأنا معاك', { main: true })}${pick('rescue', 'صلّحها من هنا', 'وريني أخرج منها إزاي')}${pick('alone', 'كمّل لوحدي', 'من نفس مكاني')}</div>`, 'stopped');
    S.mode = 'card'; $('sim').classList.add('rest'); const ends = [{ film: Reel.slip(S.L, H.slice(from), use ? Audit.ghost(S.L, H, use.moments).slice(from) : [], stop, spotAt), say: ['اللي حصل', stop === 'jack' ? 'قفلت' : 'خبطت هنا'] }]; if (f) ends.push({ film: Reel.path(S.L, was, f.pts), say: ['الصح', 'الصح'] }); reel(ends);
  }
  function takeBack() { // the tape runs back to just before the mistake, and from there he drives it with you, step by step, to the end
    const p = S.slip, H = S.hist; if (!p) return alone(); let i = 1, way = null; for (const ft of [0, 18, 40, 70, 110, 400]) { i = Math.max(1, back(H, p.i, ft)); way = H[i] && Fix.resume(S.L, H[i].q, ft ? '' : p.kind); if (way || i === 1) break; } // not every place on the tape can still be finished from
    if (p.code) Tutor.log({ [p.code]: p.note }, []); alone(); S.mend = { code: p.code, kind: p.kind, way }; runBack(Math.min(i, H.length - 1), 'لقبل الغلطة', landed);
  }
  function landed() { // the tape has stopped just before the mistake: what to do differently this time, and off again
    const m = S.mend, r = m.way, q = Rig.copy(S.q); if (r && r.L) S.L = r.L; const k = r && !r.L ? r.k : 0, st = S.L.steps[k];
    play('one', { keep: true, wheel: S.wheel, q: r ? q : null, mend: m, at: { k, prog: r && !r.L ? r.prog : 0, word: [T.MEND[m.code] || T.MEND.none, r && (Math.abs(S.wheel - st.wheel) > 30 || S.L.fix) ? T.turn(st.wheel) : ''].filter(Boolean) } });
  }
  function pro(dt) {
    if (S.over) { S.v = 0; return; } S.stat.t += dt; if (S.taping) return; const ex = S.exam && EXAM[S.exam.i]; if (ex) { const r = Math.max(0, ex.time - S.stat.t); $('count').textContent = `فاضل ${Math.floor(r / 60)}:${String(Math.floor(r % 60)).padStart(2, '0')}`; if (!r) return giveUp(); }
    if (S.rewind !== null) return; S.fast = !!S.L.full && !S.back1 && S.gear > 0; const p0 = Rig.park(S.q, goal), t0 = S.L.tol || 2, ahead = p0.out * -S.gear, home = !S.gas && Math.abs(p0.nose) < t0 && Math.abs(p0.tail) < t0 && Math.abs(p0.turn) < 4.5 && (S.gear < 0 ? ahead > -1 : ahead > -2.4), stop = drive(dt, home ? Math.max(0, ahead) : 1e9); if (home && !stop && ahead <= 0.06 + Math.abs(S.ds)) { S.v = 0; S.stay = true; } /* rolling at idle, it comes to rest in its place */ const d = Math.sign(S.v) || Math.sign(S.ds); if (S.ds < 0 && !S.back1) { S.back1 = true; S.stopErr = S.L.full ? Setup.stopError(S.L, S.q) : null; }
    if (S.ds) { if (d !== S.lastDir) { if (S.lastDir < 0 && d > 0) S.stat.pulls++; S.lastDir = d; } S.stop = ''; S.jack = false; S.hit = null; tape(); const r = Math.sign(Rig.wrap(goal.h - S.L.start.b)) || 1; if (d > 0) { S.tr.mb = 0; S.tr.pulled = true; } else S.tr.mb = Math.max(S.tr.mb, -Rig.bend(S.q) / D * r); S.tr.wheel = Math.max(S.tr.wheel, Math.abs(S.wheel)); }
    if (stop === 'hit' || stop === 'jack') { if (S.stop !== stop + S.gear) { S.stop = stop + S.gear; Voice.chime.bad(); Voice.sfx.bump(); buzz(90); if (stop === 'hit') S.stat.hits++; else S.stat.jack = true; const c = blame(stop); if (!ex) return stumble(stop, c); } }
    const p = Rig.park(S.q, goal), tol = S.L.tol || 2, bend = Math.abs(Rig.bend(S.q) / D), nr = S.near, lined = Math.abs(p.nose) < tol && Math.abs(p.tail) < tol && Math.abs(p.turn) < 4.5 && bend < 11, idle = S.hist.length < 2;
    call(''); if (S.stop.startsWith('hit') && S.hit) show(`لمست ب${where(Rig.nearest(S.q, solids)).name}`, 'over', 'امشي العكس'); else if (S.stop.startsWith('jack')) show('الجرار دخل في المقطورة', 'over', 'اطلع لقدام');
    else if (lined && p.out > 2.5) show('في نص الباكية بالظبط', 'go', `كمّل ورا ${Words.feet(Math.round(p.out))}`, 1 - p.out / 60); else if (lined && p.out < -5) show('دخلت زيادة', 'low', `اطلع ${Words.feet(Math.round(-p.out))}`); else if (lined) show('في مكانك', S.v || S.gas ? 'stop' : 'ok', S.v || S.gas ? 'اقف' : 'مظبوط');
    else if (nr && nr.d < 2.6) show(`خلي بالك: ${where(nr).name}`, nr.d < 1.3 ? 'over' : 'low', `${nr.d.toFixed(1)} قدم بس`, 0, null, 'i-warn'); else if (bend > 63 && S.gear < 0 && !ex) show(`الكسرة كبيرة: ${Math.round(bend)} درجة`, bend > 74 ? 'over' : 'low', `اتبع ${Rig.bend(S.q) > 0 ? 'يمين' : 'شمال'}`, 0, { is: '', turn: Math.sign(Rig.bend(S.q)) });
    else { if (S.stay && !S.gas && idle) call(S.gear < 0 ? 'R' : 'D'); show('اركن في الباكية الزرقا', 'idle', S.stay && !S.gas ? (idle ? `حط ${S.gear < 0 ? 'R' : 'D'} وابدأ` : 'واقف على الفرامل') : `المقطورة ناقصها ${Math.round(Math.abs(p.turn))}`, 0, null, S.stay ? 'i-gear' : 'i-eye'); }
    if (!ex) Mentor.watch(dt, { near: nr, name: nr && nr.d < 1.9 ? where(nr).name : '', bend, turn: Rig.bend(S.q), lined, out: p.out });
    S.still = lined && p.out <= 2.5 && p.out >= -5 && !S.v && !S.gas ? S.still + dt : 0; if (S.still > 0.5) { S.over = true; parked(p); }
  }
  function tape() { const h = S.hist[S.hist.length - 1]; if (h && Math.hypot(h.q.x - S.q.x, h.q.y - S.q.y) < 0.4 && Math.abs(h.w - S.wheel) < 14) return; S.hist.push({ q: Rig.copy(S.q), w: S.wheel }); S.trail.push(Rig.tandem(S.q)); if (S.hist.length > 4000) { S.hist.shift(); S.trail.shift(); } }
  const COULD = () => ({ pull: ['nopull'], shift: ['nopull', 'cut', 'off'], jack: ['grow'], straight: ['over', 'small'], three: ['nose'], offset: ['nose', 'off'], parallel: ['nose', 'off'] }[S.base] || ['kearly', 'klate', 'fearly', 'flate', 'searly', 'slate', 'nose', 'cut', 'off']);
  function parked(p) {
    const s = S.stat, off = Math.max(Math.abs(p.nose), Math.abs(p.tail)), extra = s.pulls - S.L.steps.filter((x, i, a) => x.dir > 0 && (i ? a[i - 1].dir < 0 : S.L.mid)).length, n = s.hits === 0 && s.back === 0 && !s.jack && !S.helped && off < 1.5 ? 3 : 2; if (off >= 1.5) S.found.off = `وقفت على بعد ${off.toFixed(1)} قدم من النص`; Voice.chime.step();
    if (S.exam) return examNext(clamp(10 - 3 * s.hits - 3 * !!s.jack - 1.5 * Math.max(0, extra - 1) - (off >= 1.5 ? 1 : 0), 1, 10), S.found, COULD()); award(S.id, n);
    const a = S.audit = Audit.run(S.L, S.hist, { hits: s.hits, near: S.low, end: { off }, stop: S.stopErr }), found = { ...S.found }, tested = new Set(COULD()); for (const r of a.rows) if (r.code && r.id !== 'end') { if (r.mark === 'b' && !found[r.code]) found[r.code] = `في ${S.L.title}: ${r.name} ${r.said}`; if (r.mark !== 'g') tested.delete(r.code); }
    if (S.stopErr !== null) ['startshort', 'startlong'].forEach(c => tested.add(c)); const v = id => { const r = a.rows.find(x => x.id === id); return r && Math.abs(r.v) < 90 ? Math.abs(r.v) : undefined; }; Tutor.track({ start: S.stopErr !== null ? Math.abs(S.stopErr) : undefined, break: v('break'), follow: v('follow'), set: v('set'), near: S.low ? Math.min(6, S.low.d) : undefined, off });
    const news = Daily.since(['start', 'break', 'follow', 'set', 'off']).map(x => `<li class="${x.up ? 'g' : 'm'}">${ic(x.up ? 'i-ok' : 'i-warn')}<span>${x.t}</span></li>`).join('');
    const root = a.root, r = learned(found, [...tested], root && root.code), clean = !s.hits && !s.jack && (!root || root.mark === 'm');
    const list = a.rows.length > 1 ? `<h4>كشف التدقيق</h4><ol class="audit">${a.rows.map((x, k) => `<li class="${x.mark}${x === root ? ' root' : ''}"><i>${k + 1}</i><b>${x.name}</b><span>${x.said}${x.want && x.mark !== 'g' ? `<small>المظبوط ${x.want}</small>` : ''}</span></li>`).join('')}</ol>` : '';
    const cause = root ? `<div class="bug"><span class="ic">${ic('i-fix')}</span><span><b>المرة الجاية</b>${root.tip}</span>${root.code ? `<button data-go="lesson:${root.code}">علّمني</button>` : ''}</div>` : '';
    const words = [s.hits ? T.END.touched : S.helped ? T.END.helped : n === 3 ? T.END.pro3 : T.END.pro2, ...(root ? [root.mark === 'b' ? T.END.root : T.END.first, ...T.row(root), T.should(root.code, S.L.id)] : [T.END.all])].filter(Boolean);
    sheet(`<h3>${s.hits ? 'ركنتها، بس لمست' : n === 3 ? 'ركنة نضيفة' : 'ركنتها'}</h3>${starRow(n, 'big')}${Mentor.strip(root ? `${root.mark === 'b' ? 'المشكلة بدأت من' : 'أول حاجة نظبطها'} ${root.name}: ${root.said}` : 'كل خطوة في وقتها ومكانها.', words, { talk: true })}<dl class="nums"><div><dt>الوقت</dt><dd dir="ltr">${Math.floor(s.t / 60)}:${String(Math.floor(s.t % 60)).padStart(2, '0')}</dd></div><div><dt>لمسات</dt><dd>${s.hits}</dd></div><div><dt>سحبات</dt><dd>${s.pulls}</dd></div><div><dt>قدم عن النص</dt><dd>${off.toFixed(1)}</dd></div></dl>${cause}${list}${news ? `<h4>من آخر مرة</h4><ul class="news">${news}</ul>` : ''}${r}${S.helped ? '<p>كابتن حسن وراك الطريق، فآخرها نجمتين. جرّبها لوحدك من الأول.</p>' : clean && extra <= 1 && n === 3 ? '<p>جرّبها من بداية مختلفة عشان تتعلم الحركة مش تحفظها.</p>' : ''}<div class="picks">${pick('other', 'تاني من بداية مختلفة', 'عشان تتعلم الحركة نفسها', { main: n === 3 })}${pick('pro', 'تاني من نفس البداية', root ? 'وركّز على ' + root.name : 'وحسّن النجوم', { main: n < 3 })}${onward()}</div>`);
    replay(a);
  }
  function replay(a) { // the drive again behind the sheet: his track, the right track, and a stop at every moment that was checked
    const L = S.L, hist = S.hist.slice(); if (hist.length < 6) return; const ends = L.path.ends, r0 = L.steps.findIndex(x => x.dir < 0), line = q => Rig.tail(q);
    S.trace = { mine: hist.filter((_, i) => i % 3 === 0).map(h => line(h.q)), right: L.path.pts.slice(L.full || !r0 ? 0 : ends[r0 - 1]).filter((_, i) => i % 10 === 0).map(line), dots: a.rows.map((r, k) => ({ ...r, n: k + 1 })).filter(r => r.i !== undefined && hist[r.i]).map(r => ({ ...line(hist[r.i].q), mark: r.mark, n: r.n })) };
    const m = Reel.check(L, hist, a), c = a.root && a.root.code; if (c && !S.found[c]) S.tapes[c] = { film: m, right: Reel.of(S.base, S.blind) }; S.mode = 'card'; $('sim').classList.add('rest'); reel([{ film: m }]);
  }
  function giveUp() { S.over = true; S.v = 0; const p = Rig.park(S.q, goal), near = Math.abs(p.turn) < 12 && p.out < 45; if (!Object.keys(S.found).length && S.hist.length > 20 && !near) S.found.nopull = 'الوقت خلص والمقطورة لسه بره الباكية'; examNext(clamp((near ? 4 : 2) - S.stat.hits, 1, 4), S.found); } // not finished, so nothing counts as cured

  // ---------- «صلّحلي»: stop anywhere and be shown the way out ----------
  function rescue() {
    if (S.mode !== 'pro' || S.over || S.exam || S.taping || S.rewind !== null) return; const q = Rig.copy(S.q), L = S.L, f = Fix.plan(L, q), touched = S.stop.startsWith('hit'); S.v = 0; feet.clear(); feel(); S.helped++; S.paused = { q, w: S.wheel, gear: S.gear, view: S.view }; S.plan = f; look('top');
    const feetOut = f && Math.round(f.pull / 5) * 5, head = !f ? 'من هنا صعب تتصلّح' : f.pull ? `اطلع ${Words.feet(Math.max(5, feetOut))}، وارجع تاني` : 'كمّل رجوع، بس صلّح الطارة';
    const text = !f ? 'أسهل وأسرع تبدأ من العلامة تاني.' : f.pull ? `${touched ? 'لمست، ولو' : 'لو'} كملت رجوع من هنا مش هتدخل سليم. اطلع على الخط الأخضر، ده الخط اللي كان المفروض ترجع عليه، ومنه ترجع تاني.` : 'مش محتاج تطلع لقدام. امشي على الخط الأخضر: صلّح الطارة بالراحة وانت راجع.';
    const words = !f ? T.HELP.none : f.pull ? T.HELP.pull(f.pull) : Math.abs(f.steps[0].wheel - S.wheel) < 45 ? T.HELP.good : T.HELP.lean(f.steps[0].wheel - S.wheel);
    sheet(`<p class="where">صلّحلي</p><h3>${head}</h3>${Mentor.strip(text, words)}<div class="picks">${f ? pick('follow', 'امشي معايا واحدة واحدة', 'الأخضر على العداد بيتحرك، وانت تابعه', { main: true }) : pick('pro', 'ابدأ من الأول', 'من نفس البداية', { main: true })}${pick('alone', 'هصلّحها لوحدي', 'من نفس مكاني')}</div>`);
    S.mode = 'card'; $('sim').classList.add('rest'); if (f) { S.trace = { mine: [], right: [q, ...f.pts.filter((_, i) => i % 8 === 0)].map(p => Rig.tail(p)), dots: [] }; reel([{ film: Reel.path(L, q, f.pts) }]); }
  }
  function alone() { const p = S.paused; if (!p) return; S.paused = S.trace = S.ghost = S.films = null; S.mode = 'pro'; $('sim').classList.remove('rest'); $('sheet').hidden = true; sub(''); const w = p.w; S.q = p.q; S.wheel = w; S.gear = p.gear; S.v = 0; S.stay = true; lcd = ''; lot(S.L.site, S.L.goal); look(p.view); last = 0; dirty = true; }
  function follow() { const p = S.paused, f = S.plan, base = S.L.base || S.L; S.L = { ...base, base, steps: f.steps, path: f.path, start: p.q, live: true, fix: true, full: false, mid: false }; play('one', { wheel: p.w, keep: true }); }
  function help() { // «أعمل إيه دلوقتي؟»: whatever the driver is in the middle of, an answer for this very moment
    if (resting() || S.over || !$('sheet').hidden) return; if (!Voice.on || !Voice.mentor) Voice.set('mentor', true); if (S.mode === 'watch') return Mentor.say(Mentor.pick('mine'), 2);
    if (coached()) { const st = S.L.steps[S.k]; if (S.gear !== st.dir) return Mentor.say(Mentor.pick(st.dir < 0 ? 'needR' : 'needD'), 2); return Mentor.say(Math.abs(S.wheel - S.tgt) <= S.tol ? (st.why === 'find' ? T.FIND[S.L.id] : T.go(S.L, st)) : S.prog - startOf(S.k) < 1 ? T.order(S.L, S.k) : T.turn(S.tgt), 2); }
    if (S.mode === 'drill') return Mentor.say(S.order || T.BRIEF[S.base], 2); if (S.exam || S.rewind !== null) return;
    if (S.L.full && !S.back1 && ['a45', 'a60'].includes(S.L.id)) { const e = Setup.stopError(S.L, S.q); return Mentor.say(e < -3 ? T.HELP.more(e) : e > 3 ? T.HELP.back(e) : T.HELP.here, 2); }
    const p = Rig.park(S.q, goal), tol = S.L.tol || 2; if (Math.abs(p.nose) < tol && Math.abs(p.tail) < tol && Math.abs(p.turn) < 4.5 && p.out > 3) return Mentor.say(T.HELP.lined(p.out), 2); rescue();
  }
  $('askme').onclick = () => { if (!S.show && Call.touch()) return; // while he is showing something: he stops, gives the truck back, and listens
    const b = S.show; if (!b) return Teach.open(); if (!S.talk) { const then = b.then; b.then = said => { then(said); if (S.on && !S.exam) Teach.open(); }; } if (!S.rewind) { Voice.hush(); later = null; putBack(true); }
  };

  // ---------- he shows it on the truck itself: from the very place where the driver stands, and then everything is given back as it was ----------
  function borrow(then, o) { const kept = { ...S, q: Rig.copy(S.q), show: null, point: null, boom: null }, was = later; later = null; S.show = { kept, later: was, then, ...o }; S.point = S.boom = null; }
  function giveBack() { const b = S.show, cam = S.cam; for (const k of Object.keys(S)) if (!(k in b.kept)) delete S[k]; Object.assign(S, b.kept, { cam, v: 0, ds: 0 }); later = b.later; lcd = calls = ''; shown = undefined; lot(S.L.site, S.L.goal); dress(); Mentor.begin(S); look(S.view, S.lens); dirty = true; b.then(b.said); }
  function putBack(quick) { S.over = true; S.next = S.boom = S.point = null; S.v = 0; if (!quick && S.show.back) Mentor.say(S.show.back, 3, { add: true, must: true }); if (S.hist.length > 4) runBack(0, 'زي ما كانت بالظبط', giveBack); else giveBack(); }
  function demo(kind, then, back, pre) { // 'move' = this move and the start of the next one, 'way' = all the way in, 'out' = the way out of a bad spot. -> false when there is nothing to show
    const q = Rig.copy(S.q), w = S.wheel, k = S.k, prog = S.prog, f = kind === 'out' ? Fix.plan(S.L.base || S.L, q) : null; if (kind === 'out' ? !f : !coached() || S.over) return false;
    borrow(then, { until: kind !== 'move' ? 99 : endOf(k) - prog < 4 && k + 1 < S.L.steps.length ? k + 1 : k, back }); if (f) S.L = planned(f, q); look('top'); play('watch', { keep: true, q, wheel: w, at: f ? { k: 0, prog: 0, pre } : { k, prog, pre } }); return true;
  }
  const planned = (f, q) => { const base = S.L.base || S.L; return { ...base, base, steps: f.steps, path: f.path, start: q, live: true, fix: true, full: false, mid: false }; };
  function trial(o, then) { // what would happen if: o = {w: the wheel, dir, ft, title, say: his words while it rolls, end: result -> what he says about it, more: what he adds while the truck stands there}
    borrow(then, { until: 99, test: { ...o, t: 0, step: 'turn', left: o.ft, rest: 0 }, back: o.back }); look('top'); Object.assign(S, { mode: 'watch', tgt: null, next: null, hist: [], trail: [], over: false, pause: 0, peek: null, sign: null, sweep: true, fast: false, gear: o.dir, hand: 0, own: false, shift: 0 }); dress(); lcd = calls = ''; call(''); $('count').textContent = 'تجربة'; Mentor.begin(S); Mentor.say(o.say, 3, { must: true });
  }
  function trying(dt) {
    const t = S.show.test; t.t += dt; show(t.title, 'go', t.step === 'end' ? 'وهيرجع مكانه' : 'بص على الديل', t.step === 'turn' ? 0 : 1 - t.left / t.ft, null, t.dir > 0 ? 'i-up' : 'i-down');
    if (t.step === 'turn') { if (t.t > 0.4) hand(dt, t.w); tape(); if (Math.abs(S.wheel - t.w) < 3 && t.t > 0.9) t.step = 'roll'; return; }
    if (t.step === 'roll') {
      const stop = go(dt, t.dir * 5.4, 9, t.left); t.left -= Math.abs(S.ds); tape(); if (!stop && t.left > 0.05) return; S.v = 0; t.step = 'end'; const n = stop === 'hit' ? Rig.nearest(S.q, solids) : null; if (stop === 'hit' || stop === 'jack') { S.boom = n ? { x: (n.ax + n.bx) / 2, y: (n.ay + n.by) / 2 } : { x: S.q.x, y: S.q.y }; Voice.sfx.bump(); buzz(60); dirty = true; }
      const l = [].concat(t.end ? t.end({ stop, nose: !!n && n.part === 'tractor', from: S.show.kept.q }) : [], t.more || []).filter(Boolean); S.show.said = l; if (l.length) Mentor.say(l, 3, { add: true, must: true }); return;
    }
    if (!Voice.busy && (t.rest += dt) > 0.6) putBack();
  }

  // ---------- what he points at ----------
  const HERE = { break: 'هنا نكسر', follow: 'هنا نتبع', set: 'هنا نعدل', find: 'هنا نقف' };
  function point(kind) { // 'tail', 'nose', 'tandem', 'spot', 'middle', 'bend', 'near', 'sign' (where this move ends), 'step:follow' (where that move starts); nothing = stop pointing. -> did it make sense here?
    S.point = null; dirty = true; if (!kind) return true; const L = S.L, P = L && L.path, [k, why] = kind.split(':'); let pose = null, say = '', as = k; if (resting()) return k === 'step' && filmAt(why); if (['spot', 'middle'].includes(k) && !goal) return false;
    if (k === 'sign') { if (!coached() || !P || S.over) return false; const nx = L.steps[S.k + 1]; pose = P.pts[P.ends[S.k]]; say = !nx || !rolls(S.k) ? 'هنا نقف' : Math.abs(nx.wheel) < 5 ? 'هنا نعدّل' : 'هنا نلف'; if (L.steps[S.k].why === 'find' && Setup.info(L.id) && Setup.geo(L).pitch) as = 'stand'; }
    if (k === 'step') { const B = L.base || L; if (!B.path) return false; if (why === 'find') { if (!Setup.has(B.id) || !Setup.geo(B).pitch) return false; as = 'stand'; const i = B.steps.findIndex(s => s.dir < 0); pose = B.path.pts[i > 0 ? B.path.ends[i - 1] : 0]; } else { const i = B.steps.findIndex(s => s.dir < 0 && s.why === why); if (i < 0) return false; pose = B.path.pts[i ? B.path.ends[i - 1] : 0]; } say = HERE[why]; }
    if (S.view !== 'top') look('top'); S.point = { kind: as, pose, say }; return true;
  }
  function filmAt(why) { // the film stays on one move while he talks about it
    const f = S.films && S.films[S.fi], m = f && f.film, L = m && m.L; if (!L || !L.steps) return false; const i = why === 'find' ? L.steps.findIndex(s => s.why === 'find') : L.steps.findIndex(s => s.why === why && s.dir < 0), a = m.f.find(x => x.k === i), b = m.f.find(x => x.k === i + 1) || m.f[m.f.length - 1]; if (i < 0 || !a) return false; S.cue = { from: Math.max(0, a.t - 1.2), to: Math.max(a.t + 1.6, b.t + 0.2), at: b.t, say: HERE[why] }; S.ft = S.cue.from; S.loops = 0; return true;
  }
  function pointer(tag) {
    const P = S.point, u = calm ? 0.3 : performance.now() / 1100 % 1, at = (p, z = 0) => V.project(p.x, p.y, z), ORANGE = '#ff8a52', BLUE = '#6fa8ff', GREEN = '#7ef0b0';
    const ring = (p, col) => { g.strokeStyle = 'rgba(8,11,13,.6)'; g.lineWidth = 7; g.beginPath(); g.arc(p.x, p.y, 15, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.arc(p.x, p.y, 15, 0, 7); g.stroke(); g.globalAlpha = 1 - u; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 16 + 24 * u, 0, 7); g.stroke(); g.globalAlpha = 1; }, name = (p, t, col, dy = -36) => tag({ x: p.x, y: p.y + dy }, t, col, 16);
    const line = (a, b, col, dash) => { for (const [w, c] of [[8, 'rgba(8,11,13,.6)'], [4.5, col]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash && w < 6 ? [10, 8] : []); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } g.setLineDash([]); }, off = (q, a, d) => ({ x: q.x + d * Math.cos(a), y: q.y + d * Math.sin(a) });
    const spot = () => { const c = Rig.corners(Rig.box(goal.x, goal.y, goal.h, -74, 0, 6)).map(v => at(v)); g.strokeStyle = GREEN; g.lineWidth = 4 + 2 * Math.sin(u * 6.28); g.beginPath(); c.forEach((v, i) => i ? g.lineTo(v.x, v.y) : g.moveTo(v.x, v.y)); g.closePath(); g.stroke(); };
    if (P.kind === 'tail' || P.kind === 'nose' || P.kind === 'tandem') { const p = at(P.kind === 'tail' ? Rig.tail(S.q) : P.kind === 'nose' ? Rig.nose(S.q) : Rig.tandem(S.q), 4); ring(p, P.kind === 'nose' ? BLUE : ORANGE); name(p, { tail: 'الديل', nose: 'وش الجرار', tandem: 'التاندم' }[P.kind], '#fff'); }
    else if (P.kind === 'spot') { spot(); name(at(off(goal, goal.h, -12)), 'مكانك', GREEN, 0); }
    else if (P.kind === 'middle') { const t = Rig.tail(S.q), c = Math.cos(goal.h), n = Math.sin(goal.h), d = Math.abs(-(t.x - goal.x) * n + (t.y - goal.y) * c), l = (t.x - goal.x) * c + (t.y - goal.y) * n; line(at(off(goal, goal.h, -20)), at(off(goal, goal.h, Math.max(l + 16, 30))), GREEN, true); const p = at(t, 2); line(p, at(off(goal, goal.h, l)), ORANGE); ring(p, ORANGE); name(p, d < 1.2 ? 'في النص' : `بعيد ${Words.feet(Math.round(d))}`, '#fff'); }
    else if (P.kind === 'bend') { const c = at(S.q, 6), a = at(off(S.q, S.q.a, -46), 6), b = at(off(S.q, S.q.b, -46), 6); line(c, a, BLUE, true); line(c, b, ORANGE); const A = Math.atan2(a.y - c.y, a.x - c.x), B = Math.atan2(b.y - c.y, b.x - c.x), d = Rig.wrap(B - A); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(c.x, c.y, 46, A, B, d < 0); g.stroke(); name({ x: c.x + 74 * Math.cos(A + d / 2), y: c.y + 74 * Math.sin(A + d / 2) }, `الكسرة ${Math.round(Math.abs(Rig.bend(S.q) / D))}°`, '#fff', 0); }
    else if (P.kind === 'near') { const n = Rig.nearest(S.q, solids); if (n.d < 90) { const a = at({ x: n.ax, y: n.ay }, 4), b = at({ x: n.bx, y: n.by }, 4); line(a, b, '#ffd23c'); ring(a, '#ffd23c'); name(a, `${n.d.toFixed(1)} قدم`, '#ffd23c'); } }
    else if (P.kind === 'stand') { const a = S.sign, b = S.signs; S.sign = S.L.base || S.L; S.signs = { box: true }; signs(); S.sign = a; S.signs = b; const p = at(Rig.tail(P.pose)); name({ x: p.x + 52 * Setup.geo(S.L.base || S.L).side, y: p.y }, 'الديل هنا', GREEN, 0); }
    else if (P.pose) { if (goal && P.say === HERE.follow || P.say === 'هنا نلف') { const h = goal && goal.h; if (h !== undefined && goal) line(at(goal), at(off(goal, h, 40)), GREEN, true); } const p = at(Rig.tail(P.pose), 2); ring(p, GREEN); name(p, P.say, GREEN); }
  }

  // ---------- while he is being talked to ----------
  function hold() { if (S.talk) return; Object.assign(S, { talk: true, had: S.v, v: 0, taping: false }); feet.clear(); key.left = key.right = 0; feel(); $('sim').classList.add('talking'); dirty = true; }
  function release() { // on with the drive, from the same place
    if (!S.talk) return; point(''); Object.assign(S, { talk: false, cue: null, v: S.mode === 'pro' || S.mode === 'drill' ? S.had || 0 : 0 }); $('sim').classList.remove('talking'); lcd = calls = ''; last = 0; dirty = true;
    if (S.over || S.wait || resting()) return; if (S.mode === 'one') { S.pause = Math.max(S.pause, 0.5); const w = S.next === null ? S.tgt : S.next; if (w !== null && Math.abs(S.wheel - w) > S.tol) Mentor.say(T.turn(w)); } else if (S.mode === 'watch') S.pause = Math.max(S.pause, 0.3); else if (S.mode === 'two' && !S.set) Mentor.say(T.order(S.L, S.k));
  }
  function quit() { S.talk = false; S.show = S.point = S.cue = null; $('sim').classList.remove('talking'); Teach.gone(); }
  // while the two of them talk the truck waits by itself, and the wheel stays in his hands; a drill, where time counts, stops altogether
  function ease(yes, said = []) { // said = his last words: the order they held is not given twice (true: say nothing, something else begins now)
    if (!S.on || (S.show && yes)) return; if (S.drill && !resting()) { if (yes) { hold(); $('sim').classList.remove('talking'); } else if (S.talk) release(); return; } if (!!S.chat === yes) return; S.chat = yes; dirty = true; if (yes || S.show) return; S.idle = 0; if (S.pause < 0.3) S.pause = 0.3; if (said === true || S.over || S.wait || resting()) return;
    const l = S.mode === 'one' && S.tgt !== null && Math.abs(S.wheel - (S.next === null ? S.tgt : S.next)) > S.tol ? T.turn(S.next === null ? S.tgt : S.next) : S.mode === 'two' && !S.set ? T.order(S.L, S.k) : ''; if (l && !said.includes(l)) Mentor.say(l);
  }
  const enough = () => { if (!S.show || S.rewind) return false; Voice.hush(); later = null; putBack(true); return true; }; // the show is cut short and the truck goes back to where it was
  const Cab = { S, T, D, ease, enough, goal: () => goal, solids: () => solids, where, what, near: () => Rig.nearest(S.q, solids), coached, resting, hold, release, demo, trial, point, filmAt, look, play, open, close, lesson, stars, known, ready: () => ready,
    left: () => S.L.path && !S.L.live ? Math.max(0, remains(S.L.steps[S.k], !S.L.steps[S.k + 1])) : S.L.path ? Math.max(0, endOf(S.k) - S.prog) : 0, tempo(k) { tempo = clamp(Math.round(tempo * k * 100) / 100, 0.6, 1.5); write('rakn.pace', tempo); return tempo; }, after, begins: id => begins(id),
    undo() { if (S.mode === 'pro') { if (S.hist.length > 3) { S.stat.back++; S.stay = true; runBack(back(S.hist, S.hist.length - 1, 32), 'رجعنا شوية', () => { S.stop = ''; S.lastDir = 0; dirty = true; }); } } else if (S.mode === 'watch') play('watch'); else again(false, 'again'); }, restart() { if (S.drill) play('drill'); else play(S.mode === 'watch' || S.mode === 'two' || S.mode === 'pro' ? S.mode : 'one'); },
    plan: () => Fix.plan(S.L.base || S.L, S.q), follow(f) { S.paused = { q: Rig.copy(S.q), w: S.wheel, gear: S.gear, view: S.view }; S.plan = f; follow(); }, helped() { S.helped = (S.helped || 0) + 1; }, home: () => close(), sheet: go => { const b = document.querySelector(`#sheet [data-go="${go}"]`); if (b) b.click(); return !!b; }, last: () => S.slip, tape: code => S.tapes[code], tail: () => Audit.off(S.L.base || S.L, S.q) };
  Teach.start(Cab); Call.begin(Cab);

  // ---------- what a drill may ask for ----------
  const C = {
    S, begin, show, call, sub, roll, flat: () => !!V.flat, count: (i, n) => count(i, n, 'جولة'), dirty: () => { dirty = true; }, meter: o => { meter = o; }, chime: n => Voice.chime[n](),
    drive(dt, room, free) { const way = S.L.way || -1; return S.gear === way && !S.shift ? drive(dt, room, free) : drive(dt, Math.max(0, (S.roll || 0) + 14), true); }, // the other gear takes the truck back the way it came, and a little beyond
    gone: () => S.ds * (S.L.way || -1), away: () => S.gear !== (S.L.way || -1), // feet made good since the last frame; is he going the other way?
    speak(l, pri = 1) { S.order = l; Mentor.say(l, pri); }, tell(l, pri = 1) { if (!S.exam) Mentor.say(l, pri); }, chat(l) { if (!S.exam) Mentor.chat(l); }, talk: T, after: (t, fn) => { timer = { t, fn }; call(''); }, frame: f => { frame = f; }, lot: (s, g) => lot(s, g), view: (v, lens) => look(v, lens),
    ask(list, answer, cols) { const a = $('ask'); a.classList.remove('hold'); a.style.gridTemplateColumns = `repeat(${cols},1fr)`; a.style.direction = cols === 3 ? 'ltr' : 'rtl'; a.innerHTML = list.map(([t, i, v, more]) => `<button data-v="${v}">${ic(i)}${t}${more ? `<small>${more}</small>` : ''}</button>`).join(''); a.hidden = false; $('deck').hidden = true; asking = v => { asking = null; const right = answer(v); a.querySelectorAll('button').forEach(b => { if (right !== null && +b.dataset.v === right) b.classList.add('right'); else if (right !== null && +b.dataset.v === v) b.classList.add('wrong'); else b.classList.add('off'); }); }; },
    keys(list, press, cols) { this.ask(list, () => null, cols); const f = v => { press(v); if (asking === null && !timer && !S.play) asking = f; }; asking = f; $('ask').classList.add('hold'); },
    unask() { asking = null; S.push = 0; $('ask').querySelectorAll('button').forEach(b => b.classList.add('off')); },
    finishPlay(dt, then) { // carry on from here with the remaining steps, whatever comes of it
      const o = S.play, st = o.steps[o.i]; if (!st || o.stop) { S.play = null; S.play = { stop: o.stop }; timer = { t: 0.2, fn: then }; return; } if (Math.abs(S.wheel - st.wheel) > 4) return spin(st.wheel, (o.v ? 1700 : 760) * dt); S.wheel = st.wheel; S.gear = st.dir; const d = Math.min(o.left, (o.v || 12) * dt), hit = roll(st.dir * d); dirty = true; o.left -= d; if (hit && hit !== 'dock') { o.stop = hit; const n = Rig.nearest(S.q, solids); S.boom = hit === 'hit' ? { x: (n.ax + n.bx) / 2, y: (n.ay + n.by) / 2 } : { x: S.q.x, y: S.q.y }; } else if (o.left <= 0.01) { o.i++; if (o.steps[o.i]) o.left = o.steps[o.i].len; }
    },
    finish({ stars: n, score, title, text, nums, found = {}, tested = [], track = {} }) {
      Tutor.track(track);
      S.over = true; meter = null; look('top'); if (S.exam) return examNext(score, found, tested); award(S.base, n); Voice.chime.step(); $('ask').hidden = true; $('deck').hidden = false; const c = Object.keys(found)[0];
      sheet(`<h3>${title}</h3>${starRow(n, 'big')}${Mentor.strip(text, [T.END[`d${n}`], n < 3 && c && T.SHOULD[c]])}${nums ? `<dl class="nums">${nums.map(([k, v]) => `<div><dt>${k}</dt><dd dir="ltr">${v}</dd></div>`).join('')}</dl>` : ''}${learned(found, tested)}<div class="picks">${n > 1 ? onward(true) + pick('drill', 'التمرين تاني', 'وحسّن النجوم') : pick('drill', 'التمرين تاني', 'وحسّن النجوم', { main: true }) + onward()}</div>`);
    },
  };
  $('ask').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && asking && S.base === 'when') { e.preventDefault(); asking(+b.dataset.v); } else if (b && asking && S.L.drags && +b.dataset.v) { try { b.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } S.push = +b.dataset.v; } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('ask').addEventListener(n, () => { S.push = 0; });
  const road = $('road'); let pull = null; // the truck itself can be dragged where a drill allows it
  road.addEventListener('pointerdown', e => { if (!S.drill || !S.L.drags || S.mode !== 'drill' || S.over || timer || S.play || e.target.closest('button')) return; pull = { id: e.pointerId, y: e.clientY }; try { road.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } });
  road.addEventListener('pointermove', e => { if (!pull || pull.id !== e.pointerId || !S.cam) return; const d = e.clientY - pull.y; pull.y = e.clientY; if (!timer && !S.play) S.drill.drag(d / S.cam.s, C); });
  for (const n of ['pointerup', 'pointercancel']) road.addEventListener(n, () => { pull = null; }); // timing counts from the touch, not the release
  $('ask').addEventListener('click', e => { const b = e.target.closest('button'); if (b && asking) asking(+b.dataset.v); });
  function drill(dt) { if (S.over) { S.v = 0; return; } if (timer) { drive(dt, 0, false); if ((timer.t -= dt) <= 0) { const f = timer.fn; timer = null; S.boom = null; f(); } return; } S.drill.tick(dt, C); }

  // ---------- hands and feet ----------
  function feel(read = true) { if (read) { const v = S.talk ? [] : [...feet.values()]; S.gas = v.includes('gas'); S.brake = v.includes('brake'); if (S.gas) S.stay = false; } $('gas').classList.toggle('on', S.gas); $('brake').classList.toggle('on', S.brake); }
  for (const id of ['gas', 'brake']) { const b = $(id), up = i => { feet.delete(i); feel(); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } feet.set(e.pointerId, id); if (id === 'brake') Voice.sfx.brake(); feel(); if (S.mode === 'drill' && S.L.feet === false && !S.over) Mentor.say(Mentor.pick('still'), 2); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => up(e.pointerId)); b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); feet.set(id, id); feel(); } }); b.addEventListener('keyup', () => up(id)); b.addEventListener('blur', () => up(id)); }
  function shift(g) { // R or D. It answers on the first touch, with the other thumb on the gas, and in every exercise that drives
    if (resting() || S.over || S.talk || !$('sheet').hidden || S.rewind !== null) return; if (S.mode === 'watch') return void Mentor.say(Mentor.pick('mine'), 2); if (S.mode === 'drill' && S.L.feet === false) return void Mentor.say(Mentor.pick('still'), 2);
    S.stay = false; if (g === S.gear) { S.shift = 0; return; } buzz(12); Voice.sfx.gear(g); if (S.v) S.shift = g; else geared(g); dirty = true;
  }
  function geared(g) { // the gear is in
    S.gear = g; S.shift = 0; dirty = true; if ((S.mode !== 'one' && S.mode !== 'two') || S.phase === 'done') return; if (g === S.L.steps[S.k].dir) return S.mode === 'two' && Mentor.geared(); if (!S.own) { S.own = true; S.away = 0; Mentor.say(Mentor.pick(g > 0 ? 'wayD' : 'wayR')); }
  }
  for (const [id, g] of [['gR', -1], ['gD', 1]]) { let at = -1e9; $(id).addEventListener('pointerdown', e => { e.preventDefault(); at = e.timeStamp; shift(g); }); $(id).addEventListener('click', e => { if (!e.detail || e.timeStamp - at > 1500) shift(g); }); } // a click alone comes from a keyboard or a screen reader; a second finger never makes one
  const wh = $('wheel'), spot = e => { const r = wh.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, e.timeStamp, r.width / 2]; };
  const canSteer = () => S.mode !== 'watch' && !S.talk && !resting() && !S.over && !(S.drill && (S.L.locked || timer));
  function steer(w) { if (!canSteer()) return; S.wheel = clamp(w, -Rig.LOCK, Rig.LOCK); dirty = true; }
  wh.addEventListener('pointerdown', e => { e.preventDefault(); wh.focus({ preventScroll: true }); try { wh.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } if (canSteer()) Helm.down(e.pointerId, ...spot(e)); });
  wh.addEventListener('pointermove', e => { if (!canSteer()) return; for (const c of e.getCoalescedEvents ? e.getCoalescedEvents().slice(-6) : [e]) { const [x, y, t] = spot(c); Helm.move(e.pointerId, x, y, t); } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) wh.addEventListener(n, e => { const r = Helm.up(e.pointerId, e.timeStamp); if (r && r.tap && r.hub && n === 'pointerup') { Voice.chime.horn(); buzz(40); } });
  Helm.seated(m => { if (m.at || coached()) buzz(9); });
  const mark = () => { // the angle the wheel would like to settle on: what the mentor asked for, or just the middle
    if (!canSteer() || S.hidden) return null; if (S.mode === 'one' && S.tgt !== null) return { at: S.next === null ? S.tgt : S.next, hold: 22, reach: 0.2 }; if (S.mode === 'two' && S.tgt !== null) return { at: S.tgt, hold: 18, reach: 0.5 };
    if (S.drill && S.base === 'turn' && !S.exam && S.tgt !== null) return S.hidden ? null : { at: S.tgt, hold: 10, reach: 0.6 }; return { at: 0, hold: 7, reach: 9 };
  };
  $('tidy').onclick = () => Helm.glide(0);
  const un = $('undo'); un.addEventListener('pointerdown', e => { e.preventDefault(); if (S.exam) return S.over || giveUp(); if (S.show) { if (!S.rewind) { Voice.hush(); later = null; putBack(true); } } else if (S.mode === 'watch') { if (!S.rewind) { Voice.hush(); later = null; yours(); } } else if (S.mode === 'pro') { S.taping = true; if (S.hist.length) S.stat.back++; } else again(); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) un.addEventListener(n, () => { S.taping = false; });
  un.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (S.mode === 'pro' && !S.exam) { if (!S.taping && S.hist.length) S.stat.back++; S.taping = true; } else if (!e.repeat) un.dispatchEvent(new PointerEvent('pointerdown')); }); un.addEventListener('keyup', () => { S.taping = false; });
  addEventListener('keydown', e => { if (!S.on || S.talk || e.target.closest?.('input')) return; const k = e.key; if (k === 'Escape' && !$('sheet').hidden && !resting() && !S.over) { e.preventDefault(); $('sheet').hidden = true; return; } if (!$('sheet').hidden) return;
    if (k === 'ArrowLeft') key.left = 1; else if (k === 'ArrowRight') key.right = 1; else if (k === 'ArrowUp' || k === 'ArrowDown') { shift(k === 'ArrowUp' ? 1 : -1); feet.set('k', 'gas'); feel(); } else if (k === ' ' && e.target === document.body) { feet.set('b', 'brake'); feel(); } else if (k === 'c' || k === 'C') Helm.glide(0); else return; e.preventDefault(); });
  addEventListener('keyup', e => { const k = e.key; if (k === 'ArrowLeft') key.left = 0; if (k === 'ArrowRight') key.right = 0; if (k === 'ArrowUp' || k === 'ArrowDown') { feet.delete('k'); feel(); } if (k === ' ') { feet.delete('b'); feel(); } });
  addEventListener('blur', () => { feet.clear(); key.left = key.right = 0; S.taping = false; if (S.mode !== 'watch') feel(); }); $('sim').addEventListener('contextmenu', e => e.preventDefault());

  // ---------- camera and drawing ----------
  let W = 0, H = 0, dpr = 1, shown = null, slow = 0; const ink = $('over'), g = ink.getContext('2d');
  function look(v, lens) { if (v !== 'top' && V.flat) v = 'top'; S.lens = v === 'cab' && lens || null; S.view = v; const cab = v === 'cab'; $('panes').hidden = !cab; $('sim').classList.toggle('cab', cab); ink.style.visibility = v === 'top' ? '' : 'hidden'; $('view').querySelector('span').textContent = cab ? 'من فوق' : 'المرايات'; $('view').querySelector('use').setAttribute('href', cab ? '#i-drone' : '#i-eye'); if (cab) panes(); dirty = true; }
  $('view').onclick = () => look(S.view === 'top' ? 'cab' : 'top');
  function fit() { const r = $('road').getBoundingClientRect(); if (!r.width || !r.height) return; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, [2.5, 1.75, 1.25, 1][slow]); if (ready) V.size(W, H, dpr); ink.width = Math.round(W * 2); ink.height = Math.round(H * 2); if (S.view === 'cab') panes(); dirty = true; }
  let paneDir = 0, paneH = 0; function panes() { paneDir = S.gear; paneH = resting() ? H - cover().b + 14 : H; $('panes').classList.toggle('fwd', S.gear > 0); $('panes').classList.toggle('lens', !!S.lens); V.split(S.gear, paneH, S.lens).forEach((r, i) => { const e = $('panes').children[i]; e.hidden = !r; if (r) e.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; }); }
  const stopAt = () => !(S.show && S.show.test) && coached() && !S.over && S.phase !== 'done' && S.L.path && (!S.L.live || S.L.fix) ? S.L.path.pts[S.L.path.ends[S.k]] : null; // where this step ends
  function cover() { const a = { t: 46, b: 8 }, k = $('talk'), e = !k.hidden ? k : $('sheet'), c = $('call'); if (Call.on && !c.hidden) { const r = c.getBoundingClientRect(), b = $('road').getBoundingClientRect(); if (r.right > b.left + 9 && r.left < b.right - 9) a.t = clamp(r.top - b.top + (Call.kb ? 124 : 70), 46, b.height * 0.5); } if (!e.hidden) { const r = e.getBoundingClientRect(), b = $('road').getBoundingClientRect(); a.b = r.right <= b.left + 9 ? 0 : clamp(b.bottom - r.top, 0, b.height - 90); } else if (!Call.on && !$('mate').hidden && S.view === 'top') { if ($('sim').classList.contains('up')) { a.t = H < 320 ? 78 : 112; a.b = S.mode === 'pro' ? 54 : S.drill || H < 320 ? 8 : 14; } else a.b = $('sim').classList.contains('low') ? 44 : 62; } if (Call.on && a.t + a.b > H - 90) a.t = Math.max(8, H - 90 - a.b); return a; } // room for the buttons and his face; his words come and go over the picture
  function onScreen(c, x, y, z) { if (V.flat) return [(x - c.x) * c.s + W / 2, (y - c.y) * c.s + H / 2]; const T = (site.tilt || 17) * D, d = H / 2 / (Math.tan(10 * D) * c.s), k = d * c.s / (d - z * Math.cos(T) - (y - c.y) * Math.sin(T)); return [W / 2 + (x - c.x) * k, H / 2 - (z * Math.sin(T) - (y - c.y) * Math.cos(T)) * k]; }
  function frameBox() { // the closest view that still shows the whole rig, the target and the end of this step
    const o = cover(), h = H - o.t - o.b, dy = (o.b - o.t) / 2; if (frame) { const s = frame.s * Math.min(1, W / 330) * Math.min(1.5, h / 230); return { x: frame.x, y: frame.y + dy / s, s }; }
    const p = [...Rig.corners(Rig.tractorBox(S.q)), ...Rig.corners(Rig.trailerBox(S.q))].flatMap(v => [[v.x, v.y, 0], [v.x, v.y, 13]]), e = S.point && S.point.pose || (S.fast && coached() && endOf(S.k) - S.prog > 40 ? null : stopAt()), g0 = goal && !(S.L.noGoal && !S.films) && !(S.drill && S.base === 'mirror') ? goal : null, add = v => p.push([v.x, v.y, 0]);
    if (S.L.live && !S.L.fix && !resting()) add({ x: S.q.x, y: S.q.y + 76 }); else if (g0) { add(g0); add({ x: g0.x - 20 * Math.cos(g0.h), y: g0.y - 20 * Math.sin(g0.h) }); } if (e) { add(Rig.nose(e)); add(Rig.tail(e)); } if (S.flag) for (const i of [-7, 7]) add({ x: S.flag.x + i, y: S.flag.y + i });
    const c = { x: S.q.x, y: S.q.y, s: 2 }, m = resting() ? 8 : 12; for (let i = 0; i < 5; i++) { let l = 1e9, t = 1e9, r = -1e9, b = -1e9; for (const v of p) { const [x, y] = onScreen(c, ...v); l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x); b = Math.max(b, y); } const f = Math.min((W - 2 * m) / (r - l), (h - 2 * m) / (b - t)), s = clamp(c.s * f, 1, W > 700 ? 7 : 4.6); c.x += (l + r - W) / 2 / c.s; c.y += ((t + b) / 2 - (o.t + H - o.b) / 2) / c.s; c.s = s; }
    return c;
  }
  function paint() {
    if (!ready) return; const nx = S.ghost || (S.point && S.point.pose) || stopAt(); V.pose(S.q, S.wheel); V.guide({ next: nx === shown ? undefined : nx, sweep: S.sweep && !S.over && !resting() ? { q: S.q, wheel: S.wheel, dir: S.gear || -1 } : null, spot: S.flag, bar: S.bar && S.view === 'cab' ? { q: S.q, side: Setup.geo(S.bar).side } : null }); shown = nx;
    if (S.view === 'cab') { if (paneDir !== S.gear) panes(); V.inside(S.q, S.lens); } else if (S.view === 'front') V.front(S.q, resting() ? cover().b : 0); else { V.above(S.cam); marks(); }
  }
  function signs() { // while the mark is being looked for: spots counted off the window, the neighbour's middle carried out over the lane, and where the tail belongs
    const L = S.sign, o = S.signs || {}; if (!L) return; const r = Setup.info(L.id), k = Setup.geo(L), h = L.goal.h, now = Setup.passed(L, S.q), px = (x, y, z = 0) => V.project(x, y, z);
    if (r.line && o.line !== false) { const [a, b] = Setup.line(L, r.line), p = px(a.x, a.y), e = px(b.x, b.y); g.strokeStyle = 'rgba(8,11,13,.55)'; g.lineWidth = 6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(e.x, e.y); g.stroke(); g.strokeStyle = '#7ef0b0'; g.lineWidth = 3; g.setLineDash([9, 6]); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(e.x, e.y); g.stroke(); g.setLineDash([]); }
    if (o.box) { const c = Rig.corners(Setup.tailBox(L, S.q)).map(v => px(v.x, v.y)); g.strokeStyle = '#7ef0b0'; g.lineWidth = 3; g.setLineDash([6, 4]); g.beginPath(); c.forEach((v, i) => i ? g.lineTo(v.x, v.y) : g.moveTo(v.x, v.y)); g.closePath(); g.stroke(); g.setLineDash([]); }
    const s1 = k.pitch && Setup.spot(L, 1), s2 = k.pitch && Setup.spot(L, 2), R = k.pitch ? clamp(Math.hypot(px(s1.x, s1.y).x - px(s2.x, s2.y).x, px(s1.x, s1.y).y - px(s2.x, s2.y).y) * 0.46, 8, 12) : 12;
    if (k.pitch && o.count !== false) for (let n = 1; n <= Math.floor(r.n) + 1; n++) { const s = Setup.spot(L, n), p = px(s.x - 5 * Math.cos(h), s.y - 5 * Math.sin(h), V.flat ? 0 : 7), on = now >= n; g.fillStyle = on ? '#3ddc78' : 'rgba(10,13,15,.8)'; g.strokeStyle = on ? '#00250f' : 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; g.beginPath(); g.arc(p.x, p.y, R, 0, 7); g.fill(); g.stroke(); g.fillStyle = on ? '#00250f' : '#fff'; g.font = `800 ${Math.round(R * 1.17)}px Alexandria, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), p.x, p.y + 1); }
  }
  function middle() { // the sign for the second turn: the tail comes in front of the middle of the spot
    const st = S.L.steps && S.L.steps[S.k], nx = S.L.steps && S.L.steps[S.k + 1]; if (!goal || !coached() || S.over || !st || !nx || nx.why !== 'follow' || st.dir > 0 || S.L.fix) return; const c = Math.cos(goal.h), n = Math.sin(goal.h), t = Rig.tail(S.q), off = -(t.x - goal.x) * n + (t.y - goal.y) * c, along = (t.x - goal.x) * c + (t.y - goal.y) * n, now = Math.abs(off) < 2.5, at = (d, z = 0) => V.project(goal.x + d * c, goal.y + d * n, z), a = at(0), b = at(Math.max(along + 14, 30));
    for (const [w, col] of [[now ? 8 : 6, 'rgba(8,11,13,.55)'], [now ? 5 : 3, now ? '#fff' : '#7ef0b0']]) { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(w > 5 ? [] : [10, 7]); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } g.setLineDash([]); const p = V.project(t.x, t.y, 0); g.fillStyle = now ? '#fff' : '#ff7a3f'; g.strokeStyle = '#0b0f11'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 7, 0, 7); g.fill(); g.stroke();
  }
  function marks() { // drawn over the picture: the tightest gap, a contact, the path at the end, and which end is the tail
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H); if (S.mode === 'pro' && S.over && !S.trace && S.trail.length > 1) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.5; g.setLineDash([7, 5]); g.beginPath(); S.trail.forEach((t, i) => { const p = V.project(t.x, t.y, 0); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }); g.stroke(); g.setLineDash([]); }
    if (S.trace && resting()) { const T = S.trace, path = (l, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); l.forEach((v, i) => { const p = V.project(v.x, v.y, 0); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }); g.stroke(); }; g.lineJoin = g.lineCap = 'round'; path(T.right, 'rgba(6,30,16,.7)', 6); path(T.right, '#3ddc78', 3); path(T.mine, 'rgba(40,10,0,.7)', 6); path(T.mine, '#ff7a3f', 3);
      for (const d of T.dots) { const p = V.project(d.x, d.y, 0); g.fillStyle = d.mark === 'g' ? '#3ddc78' : d.mark === 'm' ? '#ffc53d' : '#ff6b57'; g.strokeStyle = '#0b0f11'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 10, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#0b0f11'; g.font = '800 12px Alexandria, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(d.n), p.x, p.y + 0.8); } }
    if (S.lane) { const c = S.lane.ok ? '61,220,120' : '255,90,60'; g.beginPath(); S.lane.poly.forEach((v, i) => { const p = V.project(v.x, v.y, 0); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }); g.closePath(); g.fillStyle = `rgba(${c},.36)`; g.fill(); g.strokeStyle = `rgba(${c},.95)`; g.lineWidth = 2; g.stroke(); }
    if (!S.point) { middle(); signs(); } const tag = (p, t, col, big = 13) => { g.font = `700 ${big}px Alexandria, sans-serif`; const w = g.measureText(t).width + 14, h = big + 11, x = clamp(p.x - w / 2, 4, W - w - 4), y = clamp(p.y - h / 2, 50, H - h - 6); g.fillStyle = 'rgba(10,13,15,.86)'; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 7) : g.rect(x, y, w, h); g.fill(); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + h / 2 + 0.5); };
    if (S.base === 'hand' && S.mode === 'drill' && S.flag) { const f = V.project(S.flag.x, S.flag.y, 0), t = V.project(S.tail0.x, S.tail0.y, 0); tag({ x: f.x + (f.x < t.x ? -1 : 1) * 62, y: f.y }, 'الديل هنا', '#fff'); }
    if (S.sign && coached() && S.mode !== 'two' && !S.over && !S.point) { const e = stopAt(); if (e) { const w = V.project(Rig.tail(e).x, Rig.tail(e).y, 0); tag({ x: w.x + 58 * Setup.geo(S.sign).side, y: w.y }, 'الديل هنا', '#7ef0b0'); } }
    if (S.point) pointer(tag); if (S.boom) { const p = V.project(S.boom.x, S.boom.y, 4); g.lineWidth = 4; for (const [r, a] of [[11, 1], [19, 0.55], [28, 0.25]]) { g.strokeStyle = `rgba(255,70,50,${a})`; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.stroke(); } g.fillStyle = '#ff4632'; g.beginPath(); g.arc(p.x, p.y, 5, 0, 7); g.fill(); return; }
    const n = S.near; if (n && !S.point && n.d < (easy() ? 1 : 4) && !S.drill && !resting()) { const col = n.d < 1.3 ? '#ff6b57' : '#ffd23c', a = V.project(n.ax, n.ay, 4), b = V.project(n.bx, n.by, 4); g.strokeStyle = col; g.lineWidth = 3.5; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.fillStyle = col; for (const p of [a, b]) { g.beginPath(); g.arc(p.x, p.y, 4, 0, 7); g.fill(); } tag({ x: b.x + 6, y: b.y - 24 }, `${n.d.toFixed(1)} قدم`, col); }
  }
  function near() { const quiet = guestDock() && goal && Math.abs(Rig.park(S.q, goal).turn) < 10, n = Rig.nearest(S.q, quiet ? solids.filter(o => o.kind !== 'wall') : solids); S.near = n.d < 12 ? n : null; if (S.mode === 'pro' && S.hist.length > 1 && n.d < 12 && (!S.low || n.d < S.low.d)) S.low = { d: n.d, i: S.hist.length - 1, name: where(n).name }; }

  let dialKey = '';
  function hud() {
    const w = S.wheel, k = Rig.bend(S.q) / D, b = Math.abs(k), want = coached() && !S.over && S.tgt !== null ? { at: S.next === null ? S.tgt : S.next, tol: S.mode === 'watch' ? 12 : S.tol } : null, m = { kind: 'wheel', value: w, zone: want, state: want ? Words.judge(w, want.at, want.tol).is : 'idle', word: Math.abs(w) < 3 ? 'النص' : Words.side(w), needle: S.gear > 0 ? '#4b93ff' : '#ff6a2b', ...(meter || {}) }, size = $('dial').clientWidth;
    const id = `${m.kind}|${m.value.toFixed(0)}|${m.zone ? m.zone.at + ',' + m.zone.tol : ''}|${m.state}|${m.word}|${m.hide}|${S.gear}|${size}|${w.toFixed(1)}|${b.toFixed(0)}|${fonts}`; if (id === dialKey) return; dialKey = id;
    Gauge.draw($('dial'), size, Math.min(3, devicePixelRatio || 1), m); $('dial').setAttribute('aria-label', m.kind === 'bend' ? 'عداد الكسرة' : 'عداد الطارة'); $('rim').style.transform = `rotate(${w}deg)`; if (S.mode === 'watch') hands(w); if (!resting()) { wh.setAttribute('aria-valuenow', Math.round(w)); wh.setAttribute('aria-valuetext', `${m.word} ${Math.abs(Math.round(w))} درجة`); }
    $('gR').classList.toggle('on', S.gear < 0); $('gD').classList.toggle('on', S.gear > 0); $('bend').textContent = Math.round(b); $('kink').className = 'tool' + (b > 72 ? ' hot' : b > 58 ? ' warm' : ''); $('kinkTail').setAttribute('transform', `rotate(${(-k).toFixed(0)} 12 12)`);
  }
  const arms = [...$('hands').querySelectorAll('svg>use')];
  function hands(w) { // his gloves on the rim: one brings the wheel round a quarter turn while the other slides back for the next
    const u = w / 90 + 0.5, k = Math.floor(u), f = u - k, grip = Math.abs(k % 2); arms.forEach((e, i) => { const a = ((i ? 90 : 270) + (i === grip ? 90 * f - 45 : 45 - 90 * f)) * D, x = 86 * Math.sin(a), y = -86 * Math.cos(a); e.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.atan2(170 - y, (i ? 96 : -96) - x) / D - 90).toFixed(1)})`); });
  }
  let tock = 0, fonts = 0, heavy = 0;
  function tick(dt) {
    if (!ready) return; if (S.point) dirty = true; if (!$('sheet').hidden) { if (resting() && S.films) screen(dt); return; } if (S.talk && !S.show) { S.v = 0; return; } // he is listening: the truck waits
    if (S.wait && S.wait.go) { const f = S.wait.go; S.wait = null; f(); } if (canSteer()) { const turn = key.right - key.left, was = S.wheel; if (turn) Helm.push(turn * 430 * dt); Helm.aim(mark()); S.wheel = Helm.tick(dt, S.wheel); S.grip = Helm.held; if (S.wheel !== was) dirty = true; }
    if (later && (later.t -= dt) <= 0) { const f = later.f; later = null; return f(); }
    if (S.rewind) { const r = S.rewind; S.v = 0; for (let i = Math.max(1, Math.ceil((S.hist.length - r.to) / 22)); i > 0 && S.hist.length > r.to; i--) { const h = S.hist.pop(); S.trail.pop(); S.q = h.q; S.wheel = h.w; } dirty = true; call(''); show('بنرجّع الشريط', 'idle', r.say); if (S.hist.length <= r.to) { S.rewind = null; r.then(); } }
    else if (S.taping && S.mode === 'pro') { S.v = 0; S.stay = true; for (let i = 0; i < 2; i++) { const h = S.hist.pop(); S.trail.pop(); if (h) { S.q = h.q; S.wheel = h.w; } } S.stop = ''; S.lastDir = 0; dirty = true; show('بنرجّع الشريط', 'idle', 'سيب الزرار مكان ما تحب'); }
    else if (S.show && S.show.test) trying(dt); else if (easy()) ride(dt); else if (S.mode === 'two') coach(dt); else if (S.mode === 'pro') pro(dt); else if (S.mode === 'drill') drill(dt); if (!S.show) Teach.watch(dt); if (S.v && ++tock % 3 === 0) near();
  }
  function loop(t) {
    if (!S.on) return; requestAnimationFrame(loop); if (!W) { fit(); if (!W) return; } const raw = last ? (t - last) / 1000 : 0.016, dt = Math.min(raw, 0.05); last = t; tick(dt); if (!S.on) return; Voice.truck({ on: ready && !resting() && $('sheet').hidden && (!S.talk || !!S.show), gas: S.gas && !S.brake, v: S.v, dt });
    const c = frameBox(); if (!S.cam) { S.cam = c; near(); dirty = true; } else { const k = 1 - Math.exp(-dt / 0.45); for (const i of ['x', 'y', 's']) { const d = c[i] - S.cam[i]; if (Math.abs(d) > (i === 's' ? 0.003 : 0.03)) { S.cam[i] += d * k; if (S.view === 'top') dirty = true; } } }
    hud(); if (dirty) { dirty = false; paint(); if (ready && (S.v || S.films)) { heavy = raw > 0.036 ? heavy + 1 : Math.max(0, heavy - 1); if (heavy > 40 && slow < 3) { slow++; heavy = 0; fit(); } } } // a slow phone gets fewer pixels, not fewer frames
  }

  // ---------- start ----------
  new ResizeObserver(() => { if (S.on) fit(); }).observe($('road')); const word = () => { fonts++; if (!S.on) Home.paint(); dirty = true; };
  const begins = id => { open(id); if (S.base === 'level' || S.L.pages) return; const go = () => { if (S.on && S.id === id && S.mode === 'brief') { $('sheet').hidden = true; last = 0; play(S.drill ? 'drill' : 'watch'); } }; if (ready) go(); else boot3D().then(go); }; // straight into the cab
  Home.start({ open, start: begins, stars, starRow, ic, lucky() { const all = Plans.list.filter(p => p.id !== 'straight'), p = all[Math.floor(Math.random() * all.length)]; open(p.id + (p.both && Math.random() < 0.5 ? '-b' : '')); play('pro', { other: true }); }, lesson(code) { open('level'); lesson(code); } });
  document.fonts.ready.then(word); if (document.fonts.load) Promise.all(['800 20px Alexandria', '700 20px Alexandria', '600 20px Alexandria'].map(f => document.fonts.load(f, 'P1ا'))).then(word).catch(() => { /* fallback font */ });
  try { history.scrollRestoration = 'manual'; } catch (e) { /* framed */ } // the board goes back to its place by itself
  const route = () => { const id = location.hash.slice(1); if (known(id)) { if (!S.on || S.id !== id) open(id); } else if (S.on) close(true); }; addEventListener('hashchange', route); addEventListener('popstate', route);
  const OLD = { coach: 'one', solo: 'pro' }, boot = d => { Home.paint(); if (d && d.q) Teach.draft = d.q; if (d && d.id && known(d.id)) { open(d.id); const m = OLD[d.mode] || d.mode; if (['watch', 'one', 'two', 'pro'].includes(m) ? !S.drill : m === 'drill' && S.drill && S.base !== 'level') play(m); } else route(); };
  window.claude?.hot?.snapshot?.(() => S.on ? { id: S.id, mode: S.mode, q: Teach.draft } : {}); if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
  const idle = window.requestIdleCallback || (f => setTimeout(f, 900)); addEventListener('load', () => setTimeout(() => idle(() => boot3D()), 900));
  self.__sim = { help, demo, trial, point, giveBack, putBack, Cab, stumble, takeBack, landed, geared, kick: () => { const go = !S.on; S.on = true; dirty = true; S.cam = null; last = 0; if (go) requestAnimationFrame(loop); }, S, play, open, close, tick, steer, feet, feel, shift, near, lesson, rescue, alone, follow, examStart, examPart, get target() { return S.tgt; }, get ready() { return ready; }, get asking() { return asking; }, get later() { return later; } }; // handle for testing
})();
