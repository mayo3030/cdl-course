// teach.js: talking with the captain. The driver speaks or types, from anywhere; the truck waits. He answers in his own voice and shows it on the truck
// itself: he points, he tries it, or he drives the move from the very place where the driver stands and puts everything back. The questions of
// the road are answered here at once (know.js). An open question goes to Claude on the viewer's own account, who knows where the truck stands,
// chooses from the same recorded sentences and may add a written note. He also notices by himself when the driver is stuck.
const Teach = (() => {
  'use strict';
  const $ = id => document.getElementById(id), K = Know, H = K.HELP, SAY = K.TALK, T = Talk, ic = n => `<svg class="ic"><use href="#${n}"/></svg>`, one = l => l[Math.floor(Math.random() * l.length)];
  let Cab = null, S = null, on = false, sample = null, ctl = null, job = 0, last = null, turns = [], lines = [], pushed = false, reset = null, viewWas = '', state = '', met = {};
  const read = () => { try { return JSON.parse(localStorage.getItem('rakn.talk') || 'null') || {}; } catch (e) { return {}; } }, keep = () => { try { localStorage.setItem('rakn.talk', JSON.stringify(met)); } catch (e) { /* private mode */ } };
  (async () => { try { sample = window.claude && window.claude.use ? await window.claude.use('sample') : null; } catch (e) { sample = null; } })();

  // ---------- where the driver is, and what each question comes to there ----------
  const TIPS = ['hand', 'hold'], side = w => Math.abs(w) < 5 ? 'في النص' : `${T.side(w)} ${Math.round(Math.abs(w))} درجة`;
  function place() {
    const sim = S.on, L = sim ? S.L : null, rest = !sim || Cab.resting(), plans = sim && !S.drill && L && L.steps, drive = !rest && !S.over && !!(plans || TIPS.includes(S.base)) && S.view !== 'front';
    const c = { sim, L, mode: sim ? S.mode : 'home', brief: sim && rest, drive, solo: sim && S.mode === 'pro', drill: sim && !!S.drill && !rest, wheel: sim ? S.wheel : 0, tol: sim ? S.tol : 30, st: null, nx: null, tgt: null };
    if (plans && !rest && Cab.coached() && !S.over) { const k = S.next === null ? S.k : S.k + 1; c.k = k; c.st = L.steps[k]; c.nx = L.steps[k + 1]; c.tgt = S.next === null ? S.tgt : S.next; } // once he has called the next move, that is the one being asked about
    return Object.assign(c, { now: () => now(c), stuck: () => stuck(c), demo: k => demo(c, k), judge: () => judge(c), mistake: () => mistake(c), left: () => left(c), near: () => near(c), tail: () => tail(c), nextUp: () => nextUp(c), bugs: () => bugs(c), about: () => about(c), tour: () => tour(c), level: () => level() });
  }
  let spot = '', way = null; const plan = () => { const q = S.q, k = [S.id, S.L.id, q.x.toFixed(2), q.y.toFixed(2), q.a.toFixed(3), q.b.toFixed(3)].join(); if (k !== spot) { spot = k; way = Cab.plan(); } return way; };
  const astray = c => c.st && c.tgt !== null && Math.abs(c.wheel - c.tgt) > c.tol;
  function solo() { // alone: what this very place calls for. -> {say, show, do, bad: how wrong it is, 0 fine .. 3 no way out from here}
    const L = S.L, goal = Cab.goal(), p = Rig.park(S.q, goal), tol = L.tol || 2; if (S.over) return { say: [H.parked], bad: 0 };
    if (S.hist.length < 3) { const s0 = L.steps[0]; return { say: [T.order(L, 0), K.until({ L, st: s0, nx: L.steps[1] })], show: s0.why === 'find' ? 'step:find' : 'spot', do: 'one', bad: 0, fresh: true, next: ['showall', 'stand', 'whenbreak'] }; } // he has not moved yet
    if (L.full && !S.back1 && ['a45', 'a60'].includes(L.id)) { const e = Setup.stopError(L, S.q); return { say: [e < -3 ? T.HELP.more(e) : e > 3 ? T.HELP.back(e) : T.HELP.here], show: 'step:find', bad: Math.abs(e) <= 3 ? 0 : 1, next: ['stand', 'count', 'whenbreak'] }; }
    if (Math.abs(p.nose) < tol && Math.abs(p.tail) < tol && Math.abs(p.turn) < 4.5 && p.out > 3) return { say: [T.HELP.lined(p.out)], show: 'spot', bad: 0, next: ['deep', 'middle'] };
    const f = plan(); if (!f) return { say: [T.HELP.none], do: 'restart', bad: 3, next: ['mistake', 'whenpull'] }; if (f.pull) return { say: [T.HELP.pull(f.pull)], do: 'follow', bad: 2, next: ['showout', 'whypull', 'mistake'] }; const d = f.steps[0].wheel - S.wheel; return Math.abs(d) < 45 ? { say: [T.HELP.good], show: 'middle', bad: 0, next: ['until', 'keep'] } : { say: [T.HELP.lean(d)], show: 'middle', do: 'follow', bad: 1, next: ['showout', 'keep'] };
  }
  function now(c) {
    if (c.st) { const need = S.mode === 'two' && S.gear !== c.st.dir; if (S.mode === 'watch') return { say: [T.LIVE.mine[0], K.WHY[c.st.why]], next: ['until', 'slow', 'opposite'] }; return { say: need ? [T.LIVE[c.st.dir < 0 ? 'needR' : 'needD'][0], T.turn(c.tgt)] : astray(c) ? [T.turn(c.tgt), K.until(c)] : [H.fine, K.until(c)], show: 'sign', next: ['show', 'why', 'left'] }; }
    if (c.solo) return solo(); if (c.drill) return { say: [K.DRILL[S.base] || T.BRIEF[S.base]], next: ['about', 'opposite', 'slowhand'] }; if (c.mode === 'card' && S.audit) return mistake(c); if (c.brief && S.base !== 'level') return { say: [T.BRIEF[S.base]], do: 'start', next: ['three', 'stand', 'real'] }; return nextUp(c);
  }
  function stuck(c) {
    if (c.st) return S.mode === 'watch' ? now(c) : { say: [H.calm, H.mine], show: 'move', back: H.back, next: ['why', 'until', 'showall'] }; if (c.solo && !S.over) { const a = solo(); return a.bad > 0 && a.bad < 3 && a.do ? { ...a, say: [H.calm, ...a.say], show: 'out', back: H.back2 } : { ...a, say: [H.calm, ...a.say] }; }
    if (c.drill) return { say: [H.calm, K.DRILL[S.base] || T.BRIEF[S.base]], next: ['about', 'opposite'] }; return { say: [K.HEART.all, K.APP.ask], do: c.brief ? 'start' : 'next', next: ['three', 'stand', 'opposite', 'jack'] };
  }
  function demo(c, kind) {
    if (c.st && S.mode !== 'watch') return kind === 'way' ? { say: [H.way], show: 'way', back: H.back, next: ['stand', 'whenfollow', 'whenset'] } : { say: [H.mine], show: 'move', back: H.back, next: ['why', 'until', 'showall'] }; if (c.st) return { do: 'watch' };
    if (c.solo && !S.over) { const a = solo(); return a.fresh ? { do: 'watch' } : a.bad === 3 ? a : { say: [H.out], show: 'out', do: 'follow', back: H.back2, next: ['mistake', 'whenpull', 'keep'] }; } if (c.drill) return { say: [K.DRILL[S.base] || T.BRIEF[S.base]], show: S.base === 'hand' ? 'right' : '', next: ['about', 'opposite'] };
    if (c.brief && S.L && !S.L.pages && S.base !== 'level') return { do: S.drill ? 'start' : 'watch' }; return { do: 'open:a45' };
  }
  function judge(c) {
    if (c.st) return astray(c) ? { say: [SAY.no, T.turn(c.tgt)], show: 'sign', next: ['why', 'show', 'side'] } : { say: [SAY.yes, H.fine], show: 'sign', next: ['until', 'left', 'keep'] }; if (c.solo) { const a = solo(); return { ...a, say: [a.fresh ? '' : a.bad > 1 ? SAY.no : a.bad ? H.off : a.say[0] === T.HELP.good ? '' : SAY.yes, ...a.say], next: ['keep', 'near', 'stuck'] }; } return now(c);
  }
  function mistake(c) {
    const slip = c.sim && ((S.mend && S.mend.code) || (S.slip && S.slip.code) || (S.audit && S.audit.root && S.audit.root.code)), mine = Tutor.mine()[0], code = slip || (c.sim && !S.drill && !c.st ? '' : mine && mine.code); if (!code && c.st && S.stat.hits) return { say: [H.bumped], show: 'sign', next: ['show', 'side', 'why'] }; if (!code) return { say: [H.none], next: ['right', 'bugs', 'hitwhy'] };
    return { say: [slip ? H.last : H.worst, slip ? T.CAUSE[code] : T.bug(code), c.sim ? T.should(code, S.L.id) : T.SHOULD[code]], do: `lesson:${code}`, next: ['stand', 'whenfollow', 'bugs'] };
  }
  function left(c) { if (c.st) return { say: [K.left(Math.max(1, Cab.left())), K.until(c)], show: 'sign', next: ['until', 'show'] }; if (!c.solo || S.over) return now(c); const p = Rig.park(S.q, Cab.goal()); return { say: [Math.abs(p.turn) < 25 && p.out > 0 ? K.left(p.out) : K.off(Cab.tail())], show: 'middle', next: ['now', 'keep'] }; }
  function near(c) { if (!c.sim || c.brief) return { say: [K.STAND.gap, K.STAND.gap2], next: ['mnose', 'stand'] }; const n = Cab.near(); if (n.d > 90) return { say: [K.TRY.fine], next: ['now'] }; return { say: [K.gap(Math.max(1, n.d)), n.d < 4 ? T.near(Cab.where(n).name) : ''], show: 'near', next: ['keep', 'now'] }; }
  function tail(c) { if (!c.drive || !Cab.goal()) return { say: [K.WORD.tail], show: c.drive ? 'tail' : '', next: ['look', 'opposite'] }; const d = Math.abs(Cab.tail()); return { say: [d > 1 ? K.off(d) : K.TRY.mid, c.st && c.st.dir < 0 && Math.abs(S.wheel) > 40 ? (S.wheel > 0 ? K.TRY.goL : K.TRY.goR) : ''], show: 'middle', next: ['side', 'whenfollow', 'keep'] }; }
  function nextUp(c) { const m = Tutor.mine()[0], id = m && Course.item(m.go) && !(c.sim && S.base === m.go) ? m.go : Object.keys(Cab.stars).length ? Course.ORDER.find(x => !Cab.stars[x] && !(c.sim && S.base === x)) || 'a60' : c.sim && S.base === 'a45' ? 'a60' : 'a45'; return { say: [H.nextup, T.TITLE[id]], do: `open:${id}`, next: ['bugs', 'start', 'often'] }; }
  function bugs() { const m = Tutor.mine()[0]; return m ? { say: [H.worst, T.bug(m.code), T.SHOULD[m.code]], do: `lesson:${m.code}`, next: ['nextup', 'often'] } : { say: [H.clean], do: Tutor.level ? 'next' : 'open:level', next: ['nextup', 'hardest'] }; }
  const about = c => c.sim && T.BRIEF[S.base] ? { say: [T.BRIEF[S.base]], do: c.brief && S.base !== 'level' ? 'start' : '', next: ['now', 'three', 'stand'] } : { say: [K.APP.start, K.APP.open], do: 'next', next: ['wheelhow', 'colors'] };

  function level() { const l = Tutor.level, m = Tutor.mine(), R = T.RESULT; return l ? { say: [R.level[l.rank], ...(m.length ? [R.bugs[Math.min(m.length, 6)], R.first, T.bug(m[0].code)] : [R.none])], do: m.length ? `lesson:${m[0].code}` : 'open:level', next: ['nextup', 'often'] } : { say: [T.BRIEF.level], do: 'open:level', next: ['bugs', 'nextup'] }; }
  function tour(c) { // the program explained on the program itself: one part after another, each lit while he speaks of it
    const A = K.APP, me = p => [A.me, p], sheet = $('sheet'); let l = null;
    if (!c.sim) l = [[A.plan, 'plan'], [A.board, 'bar'], [A.card, 'card'], ...(Tutor.level ? [] : [[A.test, 'test']]), me('strip')];
    else if (c.brief) l = sheet.querySelector('.audit') ? [[A.sheet, 'audit'], me('ask')] : sheet.querySelector('.start') && !S.L.pages && S.base !== 'level' ? [[A.film, ''], [A.start, 'start'], me('ask')] : null;
    else l = [...(Cab.goal() && !c.drill ? [[A.road, 'spot']] : []), [c.st ? A.needle : A.meter, 'gauge'], [c.solo ? A.lcd2 : A.lcd, 'lcd'], [A.wheel, 'wheel'], ...(c.drill ? [] : [[c.st && S.mode !== 'two' ? A.easy : A.gear, 'gear'], ...(S.mode === 'watch' ? [] : [[c.solo ? A.tape : A.first, 'undo']])]), [A.view, 'view'], me('me')];
    return l ? { say: l.map(x => x[0]), parts: [[A.tour, ''], ...l], do: !c.sim ? 'next' : c.brief ? 'start' : '', next: c.sim ? ['lines', 'colors', 'three'] : ['start', 'three', 'stand'] } : about(c);
  }

  // ---------- the buttons that go on from an answer ----------
  const DO = { go: () => 'فهمت، نكمّل', home: () => 'كل التمارين', tour: () => 'اشرحلي الشاشة', undo: () => S.mode === 'pro' ? 'رجّعني شوية لورا' : 'رجّعني لأول الحركة', restart: () => 'من الأول', follow: () => 'نخرج منها سوا', one: () => 'أسوق وانت جنبي', pro: () => 'أسوق لوحدي', watch: () => 'وريني الركنة', start: () => 'يلا نبدأ', next: () => 'يلا نبدأ', pull: () => 'وريني تطلع إزاي' };
  function label(d) { const [k, v] = d.split(':'); if (k === 'open') { const x = v.split('-')[0]; return x === 'level' ? 'حدّد مستواك' : `افتح «${(Course.item(x) || {}).title}»${v.endsWith('-b') ? '، الناحية العميا' : ''}`; } return k === 'lesson' ? 'شوف الغلطة والصح بالعرض' : (DO[k] || DO.go)(); }
  function run(d) { // what a button, or the driver's own words, ask for
    const [k, v] = d.split(':'), sim = S.on, quiet = f => { if (!shut(false, true)) return f(); let went = false; const go = () => { if (went) return; went = true; removeEventListener('popstate', go); f(); }; addEventListener('popstate', go); setTimeout(go, 700); }; // the step back in the history comes first, or it would undo what follows
    if (k === 'go') return void shut(); if (k === 'tour') return answer('tour'); if (k === 'repeat') return last ? perform(last) : hello(); if (k === 'simpler') return simpler(); if (k === 'slow' || k === 'fast') { Cab.tempo(k === 'slow' ? 0.8 : 1.25); return perform({ say: [H[k]], next: ['now', 'show'] }); } if (k === 'mute') { shut(); return Voice.set('mentor', false); }
    if (k === 'open') return quiet(() => { if (v === 'level' || !known(v)) Cab.open('level'); else Cab.open(v); }); if (k === 'lesson') return quiet(() => { if (!sim) Cab.open('level'); Cab.lesson(v); }); if (k === 'home') return sim ? quiet(Cab.home) : shut(); if (k === 'next') { const a = nextUp({ sim }); return quiet(() => Cab.begins(a.do.slice(5))); }
    if (!sim) return quiet(() => Cab.begins('a45')); if (k === 'start') return quiet(() => { if (!Cab.sheet(S.drill ? 'drill' : 'watch')) Cab.restart(); }); if (Cab.resting() && ['undo', 'restart', 'follow'].includes(k)) return quiet(() => { if (!Cab.sheet('pro')) Cab.sheet('drill'); }); if (S.over && k !== 'restart') return shut();
    if (k === 'undo') return quiet(Cab.undo); if (k === 'restart') return quiet(Cab.restart); if (k === 'pull') return perform({ say: [K.CURE.pull2], show: 'pull', next: ['crooked', 'jack'] }); if (k === 'follow') { const f = plan(); return quiet(() => { if (!f) return Cab.restart(); Cab.helped(); Cab.follow(f); }); }
    if (['one', 'two', 'pro', 'watch'].includes(k)) return quiet(() => { if (S.drill) { if (Cab.resting()) Cab.sheet('drill'); } else { const e = $('sheet'); e.hidden = true; Cab.play(k); } });
  }
  const known = id => !!Course.item(String(id).split('-')[0]);

  // ---------- the panel ----------
  const mark = s => { state = s; $('talk').dataset.s = s; const m = $('tkM'), typed = !!$('tkI').value.trim(); m.querySelector('use').setAttribute('href', s === 'think' || s === 'hear' ? '#i-stop2' : typed ? '#i-up' : '#i-mic'); m.setAttribute('aria-label', s === 'think' ? 'وقّف' : s === 'hear' ? 'خلصت كلامي' : typed ? 'ابعت' : 'اتكلم'); };
  function write(list, note = '') { lines = list; const e = $('tkA'); e.textContent = ''; list.forEach(t => { const s = document.createElement('span'); s.textContent = t; e.append(s, ' '); }); const n = $('tkN'); n.textContent = note; n.hidden = $('tkBy').hidden = !note; $('talk').classList.toggle('noted', !!note); $('tkBox').scrollTop = 0; }
  const asked = t => { const q = $('tkQ'); q.hidden = !t; q.lastElementChild.textContent = t || ''; };
  Voice.onLine(e => { if (!on) return; if (e.on && guide && guide.has(e.text)) { const p = guide.get(e.text); Cab.point(p === 'spot' ? p : ''); hint(p); } if (!e.on && after) { const f = after; setTimeout(() => { if (after === f && !Voice.busy) skip(); }, 400); } const i = e.on ? lines.indexOf(e.text) : -1; [...$('tkA').children].forEach((s, j) => s.classList.toggle('now', j === i)); if (i >= 0) $('tkA').children[i].scrollIntoView?.({ block: 'nearest' }); });
  const chip = x => `<button data-t="${x}">${K.title(x) || EXTRA[x] || ''}</button>`, EXTRA = { showout: 'وريني أخرج منها إزاي', whypull: 'ليه لازم أطلع لقدام؟', slowhand: 'صعبة عليّا' };
  const chips = list => { $('tkC').innerHTML = [...new Set(list)].filter(x => K.title(x) || EXTRA[x]).slice(0, 4).map(chip).join(''); };
  const starters = () => { const l = moment(); return met.tour || S.over || l.includes('tour') ? l : S.on && !Cab.resting() ? [...l.slice(0, 3), 'tour', ...l.slice(3)] : ['tour', ...l]; };
  function moment() { // the questions of this very moment
    if (!S.on) return ['nextup', 'opposite', 'stand', 'fear']; if (S.mode === 'watch') return ['why', 'until', 'slow', 'opposite']; if (S.mode === 'pro' && !S.over) return ['stuck', 'keep', 'right', S.slip || S.stat.hits ? 'mistake' : 'tail']; if (Cab.coached() && !S.over) return ['stuck', 'why', 'until', 'side']; if (Cab.resting()) return S.audit || S.slip ? ['mistake', 'nextup', 'whenfollow', 'stand'] : S.L && S.L.pages ? ['stand', 'five', 'short', 'long'] : S.drill ? ['about', 'opposite', 'real'] : ['three', 'whenbreak', 'mbend', 'fear']; return S.drill ? ['stuck', 'about', 'opposite'] : ['nextup', 'stand'];
  }
  const goes = d => { const b = $('tkGo'), k = d || 'go'; b.dataset.do = k; b.classList.toggle('calm', k === 'go' && (!last || !S.on || Cab.resting())); b.textContent = k === 'go' ? (S.on && !Cab.resting() && !S.over ? (last ? 'فهمت، نكمّل' : 'نكمّل السواقة') : last ? 'تمام' : 'رجوع') : label(k); $('tkBack').hidden = k === 'go' || !S.on || Cab.resting() || S.over; };
  function hello() { last = null; asked(''); write([one([SAY.hear, SAY.hear2, SAY.hear3])]); chips(starters()); goes(); mark(''); Voice.say(lines, { pri: 3 }); }
  function open(go) { // go = a question to answer at once
    if (on || Call.on || (S.on && (S.exam || S.rewind || S.taping || S.show))) return; on = true; offer(); Voice.wake(); Voice.hush(); viewWas = S.on ? S.view : ''; if (S.on) Cab.hold(); $('talk').hidden = false; document.body.classList.toggle('asking', !S.on); $('tkI').value = ''; tip(); if (!pushed) try { history.pushState({ talk: 1 }, '', location.hash || location.pathname + location.search); pushed = true; } catch (e) { /* framed */ }
    Voice.load([SAY.hear, H.calm, K.WHY.set, K.WHEN.set, K.WAY.rule]); if (go) answer(go); else hello(); $('tkGo').focus({ preventScroll: true });
  }
  function shut(popped, quiet) { // back to where he was. -> is the browser on its way back?
    let back = false; if (!on) return back; gone(); Voice.hush(); if (S.on) { if (S.view !== viewWas && viewWas) Cab.look(viewWas); if (quiet) { S.talk = false; $('sim').classList.remove('talking'); Cab.point(''); S.cue = null; } else Cab.release(); } if (pushed && popped !== true) { pushed = false; try { if (history.state && history.state.talk) { history.back(); back = true; } } catch (e) { /* framed */ } } pushed = false; return back;
  }
  function gone() { if (!on) return; on = false; after = null; if (guide) { guide = null; mini(false); } job++; if (ctl) ctl.abort(); ctl = null; Ear.cancel(); $('talk').hidden = true; document.body.classList.remove('asking'); $('talk').classList.remove('typing', 'arm'); hint(''); if (reset) reset(); if (document.activeElement && $('talk').contains(document.activeElement)) document.activeElement.blur(); }
  addEventListener('popstate', e => { if (!on) return; pushed = false; e.stopImmediatePropagation(); shut(true); }, true); // the phone's back button closes the conversation, not the exercise
  const tip = () => { const t = $('tkT'); t.hidden = Ear.can || !!met.spoke; $('tkI').placeholder = Ear.can ? 'أو اكتب سؤالك' : 'اتكلم من مايك الكيبورد، أو اكتب'; }; Ear.onChange(() => { if (on) { tip(); mark(state); } });

  // ---------- an answer: heard, written, and shown on the truck ----------
  let after = null; const skip = () => { const f = after; after = null; if (f) f(); };
  const TESTS = ['right', 'left', 'keep', 'pull'], DEMOS = ['move', 'way', 'out'], PARTS = { wheel: '#wheel', gauge: '#meter', gear: '#gR,#gD,#brake', lcd: '.lcd', undo: '#undo', view: '#view', sound: '#sound', me: '#askme', ask: '#sheet [data-talk]', start: '#sheet .start', audit: '#sheet .audit', plan: '#today ol', bar: '#exits', card: '.ex', test: '#today [data-go=level]', strip: '#today [data-talk]' }; let guide = null; // the tour: which part goes with which sentence
  const parts = k => PARTS[k] ? (k === 'card' ? [...document.querySelectorAll(PARTS[k])].slice(0, 1) : [...document.querySelectorAll(PARTS[k])]).filter(e => e.getClientRects().length) : [], hint = k => { document.querySelectorAll('.seen').forEach(e => e.classList.remove('seen')); const l = parts(k); l.forEach(e => e.classList.add('seen')); if (l[0] && (!S.on || Cab.resting())) l[0].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  const mini = yes => { $('talk').classList.toggle('mini', yes); document.body.classList.toggle('asking', on && !yes && !S.on); if (S.on) $('sim').classList.toggle('talking', on && !yes); }; // only his face and his words, over the page itself
  const aside = yes => { $('talk').hidden = yes; $('sim').classList.toggle('talking', !yes); }; // while the truck itself is moving, the panel makes room for the cab
  const TITLE = { right: 'لو لفّينا يمين', left: 'لو لفّينا شمال', keep: 'لو كمّلنا كده', pull: 'نطلع لقدام' };
  function test(k, more, back) { // -> what the cab needs for a trial
    const d = k === 'keep' ? S.gear || -1 : k === 'pull' ? 1 : -1, w = k === 'right' ? 330 : k === 'left' ? -330 : k === 'keep' ? S.wheel : 0, R = K.TRY;
    return { w, dir: d, ft: k === 'keep' ? 44 : k === 'pull' ? 34 : 24, title: TITLE[k], say: k === 'keep' ? [R.keep] : [R[k], ...more], back, more: k === 'keep' ? more : [], end: r => k !== 'keep' ? '' : r.stop === 'jack' ? R.jack : r.stop === 'hit' ? (r.nose ? R.nose : R.tail) : verdict(r, d) };
  }
  function verdict(r, dir) { const g = Cab.goal(), R = K.TRY; if (!g || dir > 0) return R.fine; const a = Rig.park(r.from, g), b = Rig.park(S.q, g), L = S.L.base || S.L; if (Math.abs(b.turn) < 6 && Math.abs(b.tail) < (L.tol || 2) + 0.4) return R.home; return Math.abs(b.turn) > Math.abs(a.turn) + 4 && Math.abs(b.tail) > Math.abs(a.tail) + 2 ? R.wide : R.fine; }
  function perform(a, o = {}) { // a = {say, show, do, next, note, back}
    const me = ++job; last = a; const say = (a.say || []).filter(Boolean), show = S.on ? a.show || '' : '', done = () => { if (me === job && on) { if (guide) { guide = null; mini(false); Cab.point(''); write([SAY.clear]); Voice.say(lines, { pri: 3 }); } hint(''); aside(false); mark(''); if (o.then) o.then(); } }; Cab.point(''); S.cue = null; if (guide) { guide = null; mini(false); } hint(''); aside(false); mark('tell'); chips(a.next && a.next.length ? a.next : starters()); goes(a.do); Ear.cancel(); if (S.on && viewWas && S.view !== viewWas) Cab.look(viewWas);
    const tell = (l, then) => { after = then; if (!l.length) return skip(); Voice.say(l, { pri: 3, wait: 7000, then: skip }); }, free = place().drive;
    if (a.parts) { const cab = S.on && !Cab.resting(); if (cab) aside(true); else mini(true); const l = a.parts.filter(([, p]) => !PARTS[p] || parts(p).length); guide = new Map(l); met.tour = 1; keep(); Mentor.hint(''); write(l.map(x => x[0])); return tell(lines, done); }
    if (free && TESTS.includes(show)) { const t = test(show, say, a.back || ''); write([...t.say, ...t.more], a.note); aside(true); return Cab.trial(t, said => { if (me !== job) return; write([...t.say, ...(said || [])], a.note); done(); }); }
    write(say, a.note); if (free && DEMOS.includes(show)) return tell(say, () => { if (me !== job || !on) return; aside(true); if (!Cab.demo(show, () => { if (me === job) { if (show === 'out') Cab.helped(); done(); } }, a.back)) done(); });
    if (S.on && show) { if (show === 'mirrors') { if (free && !S.drill) Cab.look('cab'); } else if (PARTS[show]) { if (free) { aside(true); hint(show); Mentor.hint(''); } } else Cab.point(show); } tell(say, done);
  }
  function answer(id, o = {}) { // one of the questions he knows
    if (id === 'showout') id = 'show'; if (id === 'whypull') return perform({ say: [K.CURE.pull3, K.CURE.pull], show: 'pull', next: ['pull', 'crooked'] }); if (id === 'slowhand') id = 'hard'; if (/^(open|lesson):/.test(id)) return run(id); const t = K.topic(id); if (!t) return unclear([]);
    const a = t.a(place()), cmd = a.do && !(a.say || []).length; if (cmd && !a.show) return run(a.do); perform({ ...a, id, say: [...(o.first || []), ...(a.say || [])] }); note1(o.asked || t.t, a.say);
  }
  const note1 = (q, a) => { turns.push({ role: 'user', content: q }, { role: 'assistant', content: (a || []).filter(Boolean).join(' ') || '(عرض على التراك)' }); turns = turns.slice(-6); };
  function unclear(list) { perform({ say: [list.length ? SAY.unclear : SAY.closed], next: [...list.map(x => x.id), ...starters()] }); }
  function simpler() { const id = last && last.id, ALT = { opposite: 'ruler', side: 'ruler', ruler: 'ifright', stand: 'count', whenbreak: 'count', count: 'five', whenfollow: 'mfollow', whenset: 'line', three: 'mbreak', mbend: 'jack', drift: 'line', look: 'line' }; if (S.on && Cab.coached() && S.mode !== 'watch' && !S.over) return perform({ say: [SAY.simpler, H.mine], show: 'move', back: H.back, next: ['why', 'side', 'until'] }); if (!last) return answer(S.on ? 'about' : 'tour'); if (id && ALT[id]) return answer(ALT[id], { first: [SAY.simpler] }); if (sample && last && last.q) return think(`مش فاهم الإجابة دي. قولهالي أبسط، ومن زاوية تانية. سؤالي كان: ${last.q}`); return answer('three', { first: [SAY.simpler] }); }
  function ask(text) { // his own words
    text = String(text || '').trim().slice(0, 240); if (!text) return; $('tkI').value = ''; if (reset) reset(); $('tkI').blur(); $('talk').classList.remove('typing'); asked(text); Voice.hush(); if (ctl) { job++; ctl.abort(); ctl = null; } const go = K.wants(text); if (go) return run(`open:${go}`);
    const r = K.find(text), a = r[0], b = r[1], sure = a && a.v >= 0.74 && (a.v > 0.97 || !b || a.v - b.v > 0.03); if (sure) return answer(a.id, { asked: text }); if (sample) return think(text); if (a && a.v >= 0.5) return answer(a.id, { asked: text }); unclear(r.filter(x => x.v > 0.4));
  }

  // ---------- an open question: Claude knows where the truck stands, and answers with his recorded sentences ----------
  const SHOWS = { tail: 'حلقة على الديل', nose: 'حلقة على وش الجرار', bend: 'يرسم الكسرة ودرجتها', middle: 'خط نص المكان وبُعد الديل عنه', spot: 'يحدد المكان', near: 'أقرب حاجة والمسافة', mirrors: 'المرايات', sign: 'المكان اللي الحركة دي بتخلص عنده', wheel: 'الطارة', gauge: 'العداد', gear: 'الغيار', right: 'يجرّب قدامه: لف يمين وانت راجع', left: 'يجرّب قدامه: لف شمال وانت راجع', keep: 'يجرّب قدامه: يحصل إيه لو كمّل والطارة زي ما هي', pull: 'يطلع لقدام قدامه', move: 'يعمل الحركة دي قدامه', way: 'يسوق الركنة كلها قدامه', out: 'يوريه يخرج منها إزاي', 'step:find': 'مكان الوقفة قبل اللفة', 'step:break': 'مكان أول لفة', 'step:follow': 'مكان اللفة التانية', 'step:set': 'مكان عدل الطارة' };
  function allowed(c) { if (!c.sim) return []; const base = ['step:find', 'step:break', 'step:follow', 'step:set']; if (c.brief) return base; const l = ['tail', 'nose', 'bend', 'near', 'wheel', 'gauge', 'gear']; if (c.drive) l.push('right', 'left', 'keep', 'pull'); if (Cab.goal() && !S.drill) l.push('middle', 'spot', 'mirrors', ...base); if (c.st && S.mode !== 'watch') l.push('sign', 'move', 'way'); if (c.solo) l.push('out'); return l; }
  const ORDER = { undo: 'ترجّعه لأول الحركة', restart: 'التمرين من الأول', follow: 'تخرّجه من المكان الغلط خطوة خطوة', watch: 'تركن انت قدامه', one: 'يسوق وانت جنبه', pro: 'يسوق لوحده', start: 'يبدأ التمرين المفتوح', next: 'تفتحله التمرين اللي عليه الدور', home: 'صفحة كل التمارين', tour: 'تشرحله الشاشة زرار زرار' };
  const orders = c => [...(c.sim && !c.brief ? c.drill ? ['restart'] : ['undo', 'restart', ...(c.solo ? ['follow'] : []), 'watch', 'one', 'pro'] : c.brief ? ['start'] : []), 'next', ...(c.sim ? ['home'] : []), 'tour'].map(k => [k, ORDER[k]]).concat(Course.ORDER.map(x => [`open:${x}`, Course.item(x).title])); // what the program can do for him right now, in a live talk
  function shelf(c) { // the sentences he can say now, numbered
    const out = [], add = l => l.forEach(t => { if (t && !out.includes(t)) out.push(t); }), pick = (o, ...no) => Object.keys(o).filter(k => !no.includes(k)).map(k => o[k]); add((now(c).say || []).filter(Boolean)); if (c.st) add([K.WHY[c.st.why], K.until(c)]);
    add([SAY.yes, SAY.no, SAY.nice, SAY.key, SAY.look, SAY.but, SAY.varies, SAY.unsure, SAY.off]); for (const o of [K.WAY, K.WORD, K.STAND, K.CURE, K.LOOK, K.REAL, K.KIND, K.APP, K.HEART]) add(pick(o)); add(pick(K.WHY, 'lead', 'again', 'redo', 'near', 'line', 'back')); add([K.WHEN.breakQ, K.WHEN.followQ, K.WHEN.setQ]); add(Object.values(T.SHOULD)); add(Object.values(T.CAUSE)); return out;
  }
  function facts(c) {
    const bugs = Tutor.mine().slice(0, 4).map(b => `${b.t} (${b.note})`), a = S.audit, out = []; if (!c.sim) out.push('هو على صفحة التمارين، ولسه ما فتحش تمرين.'); else {
      out.push(`التمرين: ${S.L.title}${S.blind ? '، الناحية العميا' : ''}. ${{ watch: 'انت اللي سايق قدامه', one: 'بيسوق وانت جنبه، وعليه الطارة بس', two: 'بيسوق وكل حاجة عليه، وانت بتقوله', pro: 'بيسوق لوحده', drill: 'تمرين قصير' }[S.mode] || 'لسه ما بدأش السواقة'}.`); if (S.L.steps) out.push(`الخطوات: ${S.L.steps.map((s, i) => `${i + 1}) ${Words.short[s.why]}: ${Words.turn(s.wheel)}، ${s.dir < 0 ? 'ارجع' : 'اطلع'} ${Words.until(S.L, s) || ''}`).join('. ')}`);
      if (!c.brief) { const g = Cab.goal(), n = Cab.near(); out.push(`الطارة دلوقتي ${side(S.wheel)}. الغيار ${S.gear < 0 ? 'R' : 'D'}. الكسرة ${Math.round(Math.abs(Rig.bend(S.q) / Cab.D))} درجة.${g ? ` الديل بعيد عن خط نص المكان ${Math.abs(Cab.tail()).toFixed(0)} قدم.` : ''}${n.d < 90 ? ` أقرب حاجة ليه: ${Cab.where(n).name}، ${n.d.toFixed(1)} قدم.` : ''}`); if (c.st) out.push(`هو في الخطوة ${c.k + 1}. الطارة المطلوبة ${side(c.tgt)}.`); if (S.stat && S.stat.hits) out.push(`لمس ${S.stat.hits} مرة في الركنة دي.`); const w = now(c).say.filter(Boolean).join(' '); if (w) out.push(`اللي المفروض يعمله دلوقتي بحساب السيميوليتر: ${w}`); } if (a && a.rows.length) out.push(`كشف آخر ركنة: ${a.rows.map(r => `${r.name}: ${r.said}`).join('، ')}`); }
    if (bugs.length) out.push(`أخطاؤه المتسجلة: ${bugs.join('، ')}`); if (Tutor.level) out.push(`مستواه: ${Tutor.level.name}`); return out.join('\n');
  }
  const ROLE = `انت كابتن حسن، مدرّب مصري قاعد جنب سواق بيتعلم يركن التريلا جوه كورس فيه سيميوليتر. هو بيكلمك بصوته، فممكن كلمة تكون متكتوبة غلط، افهم قصده.
صوتك متسجل: ما تقدرش تقول غير الجمل اللي في القايمة. اختار منهم اللي يجاوب سؤاله هو بالظبط، من جملة لأربع جمل، بالترتيب اللي يخليهم كلام واحد ماشي مع بعضه. ما تختارش جملة مالهاش علاقة بالسؤال.
لو الجمل ما غطّتش حاجة مهمة في سؤاله، اكتبها في NOTE: عامية مصرية بسيطة، جملتين بالكتير، من غير ماركداون. ولو الجمل كفاية، سيب NOTE فاضية.
لو سؤاله بره الركن والرجوع والتراك والكورس، اختار جملة «دي بره شغلتي» بس. لو مش متأكد من معلومة، قول كده في NOTE وما تألفش أرقام ولا قوانين. في الحقيقة، لو السواق مش شايف، يقف وينزل يبص بعينه.
كلام الكورس: «اكسر» يعني لف عكس ناحية المكان وانت راجع، «اتبع» يعني لف ناحيته، «اعدل» يعني الطارة في النص. الأزرق وش الجرار، والبرتقاني الديل. المقطورة 53 قدم، والتاندم على 36 قدم من الـ kingpin، والطارة لفة ونص لكل ناحية.
رد بالشكل ده بالظبط، أربع سطور ومفيش غيرهم:
SAY: أرقام الجمل، بينهم مسافة
SHOW: اسم عرض واحد من القايمة لو هيوضّح الإجابة، أو none
BUTTON: undo أو restart أو follow أو watch أو one أو pro أو tour (تلف بيه على الشاشة زرار زرار) أو open:اسم_التمرين لو دي الخطوة المنطقية بعد الإجابة، أو none
NOTE: الكلام المكتوب، أو فاضي`;
  const FIX = { rate_limited: SAY.flood }, DEAD = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
  function parse(t, list, can) { // -> {say, show, do, note, ready: the spoken part is complete}
    const get = k => { const m = t.match(new RegExp(`(?:^|\\n)[\\s*]*${k}[\\s*]*:[ \\t]*([^\\n]*)(\\n)?`, 'i')); return m ? { v: m[1].trim(), end: !!m[2] } : null; }, s = get('SAY'), w = get('SHOW'), b = get('BUTTON'), m = t.match(/(?:^|\n)[\s*]*NOTE[\s*]*:([\s\S]*)$/i), ids = s ? (s.v.match(/\d+/g) || []).map(Number) : [], say = [...new Set(ids)].map(i => list[i - 1]).filter(Boolean).slice(0, 5), show = w && can.includes(w.v.toLowerCase()) ? w.v.toLowerCase() : '', d = b ? b.v.toLowerCase().replace(/[.،]+$/, '') : '';
    const ok = /^(undo|restart|follow|watch|one|pro)$/.test(d) && S.on || d === 'tour' || /^open:[a-z0-9]+(-b)?$/.test(d) && known(d.slice(5)) ? d : ''; let note = m ? m[1].trim() : s || w || b ? '' : t.trim(); if (/^(none|فاضي|لا يوجد|-)\.?$/i.test(note)) note = ''; return { say, show, do: ok, note: note.replace(/[*_#`]/g, '').slice(0, 420), ready: !!(s && s.end && w && w.end) };
  }
  async function think(text) {
    const me = ++job, c = place(), list = shelf(c), can = allowed(c); ctl = new AbortController(); const mine = ctl; mark('think'); write([one([SAY.think, SAY.think2, SAY.think3])]); chips([]); goes(); Voice.say(lines, { pri: 3 }); let ans = null;
    const input = [{ role: 'user', content: `${ROLE}\n\nالتمارين اللي تقدر تفتحها: ${Course.ORDER.map(x => `${x} (${Course.item(x).title})`).join('، ')}\n\nالعروض المتاحة دلوقتي:\n${can.map(k => `${k}: ${SHOWS[k]}`).join('\n') || 'none'}\n\nالجمل اللي تقدر تقولها:\n${list.map((t, i) => `${i + 1} ${t}`).join('\n')}` }, ...turns, { role: 'user', content: `حالته دلوقتي:\n${facts(c)}\n\nسؤاله: ${text}` }];
    const begin = a => { ans = { ...a, say: a.say.length ? a.say : [SAY.paper], q: text, next: K.find(text).filter(x => x.v > 0.45).map(x => x.id).concat(starters()) }; perform(ans, { then: more }); }, more = () => { if (!ans || ans.told || !ans.note || last !== ans || !on || state || ans.say[0] === SAY.paper) return; ans.told = true; Voice.say([SAY.more], { pri: 3 }); }, add = a => { if (last !== ans || !on) return; ans.note = a.note; const n = $('tkN'); n.textContent = a.note; n.hidden = $('tkBy').hidden = !a.note; $('talk').classList.toggle('noted', !!a.note); };
    try {
      const r = await sample(input, { cache: false, signal: mine.signal, onText: ({ text: t }) => { if (!ans && me !== job) return; const a = parse(t, list, can); if (ans) add(a); else if (a.ready && a.say.length) begin(a); } });
      const a = parse(r.text, list, can); if (!ans) { if (me !== job) return; begin(a); } else { add(a); more(); if (a.do && last === ans && on) goes(ans.do = a.do); } note1(text, [...a.say, a.note]);
    } catch (e) {
      const k = e && e.code; if (ctl === mine) ctl = null; if (ans || me !== job) return; if (k === 'cancelled') return void (on && hello()); if (DEAD.includes(k)) sample = null; const r = K.find(text), a = r[0]; if (a && a.v >= 0.5) return answer(a.id, { asked: text }); if (DEAD.includes(k)) return unclear([]); perform({ say: [FIX[k] || (k === 'refused' ? SAY.off : SAY.lost)], next: starters() });
    }
    if (ctl === mine) ctl = null;
  }

  // ---------- he notices when the driver is stuck ----------
  let eye = { key: '' }, offered = 0, bumps = null, hits = 1;
  function offer(line, go) { const b = $('offer'); if (line && Call.on) { Call.propose(line, go); return; } clearTimeout(offered); if (!line) { b.hidden = true; return; } b.hidden = false; b.dataset.go = go; Mentor.say(line, 1, { must: true }); offered = setTimeout(() => { b.hidden = true; }, 16000); }
  function watch(dt) { // every frame of a drive
    if (on || S.exam || S.over || S.wait || S.show || S.chat || !$('sheet').hidden || (Call.on && Call.phase !== 'open')) return; const key = `${S.id}|${S.mode}|${S.L.fix ? 'f' : ''}${S.drill ? S.r : S.mode === 'pro' ? '' : S.k}`; if (key !== eye.key) { eye = { key, t: 0, turn: 0, wheel: S.wheel, told: false, tries: S.resets || 0 }; if (!$('offer').hidden) offer(); }
    const moved = Math.abs(S.wheel - eye.wheel); eye.wheel = S.wheel; if (Voice.busy) return; eye.t = S.v ? Math.max(0, eye.t - dt * 3) : moved > 0.4 || S.gas ? Math.max(0, eye.t - dt) : eye.t + dt; if (!$('offer').hidden && S.grip && (eye.turn += moved) > 60) offer(); if (eye.told) return;
    if (S.mode === 'one' || S.mode === 'two') { if (S.bumps !== bumps) { bumps = S.bumps; hits = 1; } const n = Math.max(0, ...Object.values(bumps)), again = (S.resets || 0) - eye.tries; if (n > hits || again > 1) { hits = Math.max(hits, n); eye.told = true; offer(H.hit, 'show'); } else if (eye.t > (S.mode === 'one' ? 6.5 : 10)) { eye.told = true; offer(one([H.offer, H.offer2]), 'show'); } }
    else if (S.mode === 'pro') { if (S.hist.length < 3) { if (eye.t > 13) { eye.told = true; Mentor.say(K.APP.gear); } } else if (eye.t > 11) { eye.told = true; offer(H.solo, 'stuck'); } } else if (S.mode === 'drill' && eye.t > 20 && K.DRILL[S.base]) { eye.told = true; Mentor.say(H.drill); }
  }
  function accept(go) { offer(); if (go === 'show' && S.on && !on && Cab.coached() && S.mode !== 'watch' && !S.over && !S.show && !S.rewind) { Voice.hush(); if (Cab.demo('move', () => { S.pause = 0.4; eye.key = ''; if (S.mode === 'one' && Math.abs(S.wheel - S.tgt) > S.tol) Mentor.say(T.turn(S.tgt), 1, { add: true }); }, H.back, [H.mine])) return; } open(go === 'stuck' ? 'stuck' : 'show'); }

  // ---------- touches ----------
  function mic() { // the round button: send, stop, or listen
    if (state === 'think') { if (ctl) ctl.abort(); return; } if (Ear.live) return void Ear.stop(); if ($('tkI').value.trim()) return ask($('tkI').value); job++; Voice.hush(); Cab.point(''); hint(''); aside(false);
    if (!Ear.can) { met.asked = 1; $('tkI').focus(); tip(); return; } write(['سامعك، قول.']); asked(''); chips([]); mark('hear'); // written only: he must not talk into the microphone
    const ok = Ear.start({ text: t => { $('tkI').value = t; }, state: s => { if (s === 'listening') mark('hear'); }, done: (t, why) => { if (!on) return; mark(''); if (t) { met.spoke = 1; keep(); return ask(t); } $('tkI').value = ''; if (['not_granted', 'unavailable'].includes(why)) { write(['المايك مقفول هنا. اكتب سؤالك، أو اتكلم من مايك الكيبورد.']); $('tkI').focus(); } else write(['ما سمعتش حاجة. دوس على المايك وجرّب تاني.']); tip(); chips(starters()); } }); if (!ok) $('tkI').focus();
  }
  let cut = 0; const enough = e => { // while he points at things, one touch anywhere brings the panel back, and does nothing else
    if (e.type === 'click' && performance.now() - cut < 450) { e.preventDefault(); e.stopPropagation(); return; } if (!on || S.show || state !== 'tell' || !(guide || $('talk').hidden)) return; e.preventDefault(); e.stopPropagation(); cut = performance.now(); Voice.hush(); skip();
  };
  function start(cab) {
    document.addEventListener('pointerdown', enough, true); document.addEventListener('click', enough, true);
    Cab = cab; S = cab.S; met = read(); const f = $('tkI'); reset = Ear.keyboard(f, yes => { $('talk').classList.toggle('arm', yes); if (yes && !met.spoke) { met.spoke = 1; keep(); } }, () => ask(f.value));
    $('tkM').addEventListener('click', mic); $('tkF').addEventListener('submit', e => { e.preventDefault(); if (f.value.trim()) ask(f.value); }); f.addEventListener('input', () => mark(state)); f.addEventListener('focus', () => { if (Ear.live) return; job++; Voice.hush(); Cab.point(''); $('talk').classList.add('typing'); if (state === 'tell') mark(''); }); f.addEventListener('blur', () => { setTimeout(() => { if (document.activeElement !== f) $('talk').classList.remove('typing'); }, 160); });
    $('tkBack').onclick = () => shut(); $('tkGo').onclick = () => run($('tkGo').dataset.do || 'go'); $('tkC').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; asked(b.textContent); Voice.hush(); answer(b.dataset.t); });
    $('offer').addEventListener('click', e => { const b = e.target.closest('button'); if (b) b.dataset.o ? accept($('offer').dataset.go) : offer(); }); document.addEventListener('click', e => { if (e.target.closest('[data-talk]') && !Call.touch()) open(); }); // a live talk where that is possible, the panel where it is not
    addEventListener('keydown', e => { if (e.key === 'Escape' && on && !$('talk').hidden) { e.preventDefault(); e.stopImmediatePropagation(); shut(); } }, true);
    $('tkBox').addEventListener('click', () => { if (state === 'tell') { Voice.hush(); skip(); } }); // heard enough: on to what comes next
  }
  return { start, open, shut, gone, watch, ask, answer, run, place, parse, shelf, facts, allowed, orders, known, starters, test, parts, hint, SHOWS, TESTS, DEMOS, PARTS, find: t => K.find(t), get on() { return on; }, get state() { return state; }, get last() { return last; }, get draft() { return $('tkI').value; }, set draft(v) { $('tkI').value = String(v || '').slice(0, 240); }, get sample() { return sample; }, set sample(f) { sample = f; } };
})();
