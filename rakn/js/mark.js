// mark.js: where the tail stands before the first turn. One lesson in eight short films, and three drills: place it, count to it, read it in the mirror.
if (typeof require !== 'undefined' && typeof Reel === 'undefined') { globalThis.Plans = require('./plans.js'); globalThis.Reel = require('./reel.js'); globalThis.Words = require('./words.js'); }
const Mark = (() => {
  const { film, put, hold, run, done, stepsOf } = Reel.kit, F = 1, R = -1, mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1), num = n => Words.feet(Math.max(1, Math.round(Math.abs(n))));
  // The rig parked straight in the lane with its tail e feet past the mark, and `gap` feet further from the row than planned.
  function pose(L, e = 0, gap = 0) { const k = Setup.geo(L), s = L.mark, o = k.out(Rig.tail(s)), d = Setup.want(L, o + gap) - Setup.want(L, o) + e; return { x: s.x + k.v.x * gap + k.u.x * d, y: s.y + k.v.y * gap + k.u.y * d, a: s.a, b: s.b }; }
  const lens = (L, q) => { const k = Setup.geo(L), t = Rig.tail(q); return { side: -k.side, x: t.x - k.v.x * 4.25, y: t.y - k.v.y * 4.25 }; }; // the row side mirror, brought close to the tail

  // ---------- the films ----------
  const kept = {}, once = (k, f) => kept[k] || (kept[k] = f()), of = (id, blind) => Plans.make(id, !!blind), LINE = { count: false }, ALL = { box: true }, BARE = { line: false, count: false };
  function scene(m, L, q, o, sec, first) { put(m, q, 0, { sign: L, dir: R, ...o, cut: !first && !!m.f.length }); hold(m, q, 0, sec, { sign: L, dir: R, ...o }); }
  function play(m, L, q, say, v = 24) { // the three moves from here, to the end or to the first contact
    m.end = 'ok'; m.spot = null; const w = run(m, q, 0, stepsOf(L), { solids: L.solids, v, tag: { say: say[0], signs: BARE, sign: L } }), hit = m.end !== 'ok'; hold(m, q, w, 1.7, { say: hit ? say[1] : say[2] || 'دخلت في النص', boom: hit ? m.spot : null, dir: R }); m.end = 'ok'; m.spot = null;
  }
  const FILM = {
    why() { const L = of('a45'), m = film(L.site, L.goal); for (const e of [-7, 0, 7]) { const q = pose(L, e), t = e ? `${e < 0 ? 'وقف ناقص' : 'وقف زيادة'} 7 أقدام` : 'وقف على العلامة'; scene(m, L, q, { say: t, signs: BARE }, 0.9); play(m, L, q, [t, e < 0 ? 'خبط التراك اللي قبل الباكية' : 'خبط جاره اللي بعد الباكية']); } return m; },
    line() { const L = of('a45'), m = film(L.site, L.goal); scene(m, L, pose(L), { say: 'خط نص جارك على ركن الديل', signs: { ...LINE, box: true } }, 2.4); scene(m, L, pose(L, 0, 6), { say: 'أبعد من الصف؟ نفس الخط بالظبط', signs: { ...LINE, box: true } }, 2.4); const q = pose(L, 0, 0); scene(m, L, q, { say: 'ومن هنا تكسر', signs: LINE }, 0.9); play(m, L, q, ['ومن هنا تكسر', '']); return m; },
    count() { const L = of('a45'), m = film(L.site, L.goal), q = pose(L, -100), k = { sign: L, signs: {}, dir: F }; hold(m, q, 0, 0.6, { ...k, say: 'عدّي باكيتك، وابدأ عد' }); run(m, q, 0, [{ dir: F, wheel: 0, len: 100 }], { v: 17, tag: { ...k, say: 'عدّ من شباكك' } }); hold(m, q, 0, 2.2, { ...k, signs: ALL, say: 'بعد الخامسة بسنة: اقف' }); return m; },
    mirror() { const L = of('a45'), m = film(L.site, L.goal); for (const [e, t] of [[0, 'ورا الخط: تراك واحد وباكيتك. مظبوط'], [-17, 'ورا الخط: باكيتك على طول. ناقص'], [18, 'ورا الخط: تراكين وباكيتك. زيادة']]) { const q = pose(L, e), o = { say: t, signs: LINE }; scene(m, L, q, { ...o, view: 'cab', lens: true, bar: true, shot: Math.sign(e) }, 3.4); scene(m, L, q, o, 1.7); } return m; },
    gap() { const L = of('a45'), m = film(L.site, L.goal); for (const g of [-4, 0]) { const q = pose(L, 0, g), t = g ? 'ماشي على 4 أقدام من الصف' : 'ماشي على 8 أقدام'; scene(m, L, q, { say: t, signs: BARE }, 0.9); play(m, L, q, [t, 'وش الجرار طوّح وخبط'], g ? 12 : 24); } return m; },
    six() { const L = of('a60'), m = film(L.site, L.goal), q = pose(L), o = { say: 'الـ 60: الديل قدام تاني جار', signs: { ...LINE, box: true } }; scene(m, L, q, o, 2.4); play(m, L, q, ['نفس التلات حركات', '']); return m; },
    five() { const L = of('a45'), m = film(L.site, L.goal); scene(m, L, pose(L), { say: 'الـ 45: الديل بعد أول جار', signs: { ...LINE, box: true } }, 2.6); return m; },
    ninety() { const L = Plans.make('dock', false, true), m = film(L.site, L.goal), q = Rig.copy(L.start), s = stepsOf(L), k = { sign: L, signs: {}, say: 'الـ 90: وش الجرار يعدّي بابين ونص' }; hold(m, q, 0, 0.5, { ...k, dir: F }); let w = run(m, q, 0, [{ ...s[0], fast: false }], { v: 15, tag: k }); hold(m, q, w, 1, { ...k, dir: F }); w = run(m, q, w, s.slice(1, 3), { v: 15, tag: { say: 'يمين على الآخر، وبعدين شمال' } }); hold(m, q, w, 1.8, { dir: F, say: 'الديل قدام أول جار: ابدأ الرجوع' }); w = run(m, q, w, s.slice(3), { v: 22, tag: { say: 'والرجوع بيكمّل اللفة' } }); hold(m, q, w, 1.4, { say: 'على الباب' }); return m; },
    fix() { const L = of('a45'), m = film(L.site, L.goal); let q = pose(L, 16); scene(m, L, q, { say: 'زيادة 16 قدم', signs: ALL }, 1.3); run(m, q, 0, [{ dir: R, wheel: 0, len: 16 }], { v: 9, tag: { sign: L, signs: { ...LINE, box: true }, say: 'ارجع مستقيم لحد العلامة' } }); play(m, L, q, ['ودلوقتي اكسر', '']); q = pose(L, -12); scene(m, L, q, { say: 'ناقص 12 قدم', signs: ALL }, 1.3); run(m, q, 0, [{ dir: F, wheel: 0, len: 12 }], { v: 9, tag: { sign: L, signs: { ...LINE, box: true }, say: 'مفيش غير تطلع لقدام' } }); play(m, L, q, ['ودلوقتي اكسر', '']); return m; },
    own() { const L = of('a45'), m = film(L.site, L.goal), q = Rig.copy(L.path.pts[L.path.pts.length - 1]), s = stepsOf(L); hold(m, q, 0, 1, { dir: F, say: 'اركن صح مرة، واطلع بنفس اللفات بالعكس' }); const w = run(m, q, 0, [2, 1, 0].map(i => ({ dir: F, wheel: s[i].wheel, len: s[i].len })), { v: 15, tag: { say: 'مستقيم، شمال، يمين' } }); run(m, q, w, [{ dir: F, wheel: 0, len: 0.5 }]); hold(m, q, 0, 2.6, { dir: F, sign: L, signs: ALL, say: 'هنا علامتك: عدّ من شباكك' }); return m; },
  };
  const show = name => once(name, FILM[name]);
  function demo(id) { // the short film on the card and behind the sheet of each drill
    const L = of('a45'); return once('demo-' + id, () => { if (id === 'where') return FILM.line(); if (id === 'look') return FILM.mirror(); if (id === 'count') return FILM.count();
      const m = film(L.site, L.goal), q = pose(L, -24), o = { sign: L, signs: ALL }; hold(m, q, 0, 0.6, { ...o, dir: F }); run(m, q, 0, [{ dir: F, wheel: 0, len: 34 }], { v: 15, tag: o }); run(m, q, 0, [{ dir: R, wheel: 0, len: 10 }], { v: 8, tag: o }); hold(m, q, 0, 0.9, { ...o, dir: R }); play(m, L, q, ['', '']); return m; });
  }

  function wrong(e, gap = 0) { const L = of('a45'), m = film(L.site, L.goal), q = pose(L, e, gap); hold(m, q, 0, 1.5, { dir: R, k: 0, sign: L, signs: gap ? BARE : ALL }); const w = run(m, q, 0, stepsOf(L), { solids: L.solids, v: gap ? 11 : 16 }); return done(m, q, w, 1.9); }

  // ---------- the lesson ----------
  const PAGES = [
    { t: 'الوقفة نص الركنة', films: ['why'], html: '<p>قبل ما تلف الطارة، الديل لازم يكون واقف على علامة معينة. نفس اللفات بالظبط، بس من مكان ناقص 7 أقدام، بتخبط. ومن مكان زيادة 7 أقدام، بتخبط الناحية التانية.</p><p class="rule">المسموح في الـ 45 حوالي 3 أقدام قدام أو ورا، يعني سُدس باكية.</p>' },
    { t: 'العلامة: خط نص جارك', films: ['line'], html: '<p><b>جارك</b> هو أول تراك بعد باكيتك وانت داخل الساحة. مد خط من نص كبوته لقدام، على نفس ميله، لحد ما يوصل للحارة بتاعتك.</p><p class="rule">في الـ 45: ركن الديل اللي ناحية الصف يقف على الخط ده، ومن هنا تبدأ تكسر.</p><p>الخط أحسن من العد، عشان لو بعدت عن الصف أو قربت، هو بيقولك المكان الجديد لوحده.</p>' },
    { t: 'العد بيوصّلك قريب', films: ['count'], html: '<p>وانت طالع لقدام مش شايف ديلك: هو وراك بـ 63 قدم. فبتعد من شباكك. أول ما شباكك يعدّي نص باكيتك ابدأ: 1، 2، 3، 4، 5.</p><p class="rule">في الـ 45: بعد الخامسة بسنة، ديلك وقف بين أول جار وتاني جار.</p><p>عد الباكيات بالخطوط، مش التراكات. الباكية الفاضية بتتعد.</p>' },
    { t: 'المراية بتأكدلك', films: ['mirror'], html: '<p>وقفت؟ بص في مراية ناحية الصف. عد الكبابيت اللي <b>ورا</b> آخر كاوتش في المقطورة لحد باكيتك. اللي جنب الكاوتش ما بيتعدّش. الخط البرتقاني هنا بيوريك آخر الديل فين.</p><p class="rule">كبوت واحد وبعده باكيتك الفاضية: انت على العلامة.</p><p>باكيتك على طول: ناقص، اطلع. كبوتين وبعدهم باكيتك: زيادة، ارجع مستقيم.</p>' },
    { t: 'بعيد عن الصف قد إيه؟', films: ['gap'], html: '<p class="rule">8 أقدام من وشوش التراكات في الـ 45، و10 في الـ 60.</p><p>أول ما تكسر، وش الجرار بيطوّح ناحية الصف. لو ماشي على 5 أقدام أو أقل هيخبطهم.</p><p>أبعد من كده بيديك مساحة أكتر، بس خط جارك مايل: كل قدم بُعد في الـ 45 محتاج قدم زيادة لقدام.</p>' },
    { t: 'الزاوية بتغيّر العدد', films: ['five', 'six', 'ninety'], html: '<p>كل ما الباكية تبقى أعدل، المقطورة محتاجة تلف أكتر، فالديل لازم يعدّي أكتر. في الـ 60 الخط اللي بتمده هو اللي بين أول جار وتاني جار.</p><table class="plan sum"><tr><th>الباكية</th><th>تقف لما</th><th>الديل يبقى</th></tr><tr><td>45</td><td>شباكك يعدّي 5</td><td>بعد أول جار</td></tr><tr><td>60</td><td>شباكك يعدّي 6</td><td>قدام تاني جار</td></tr><tr><td>90</td><td>وش الجرار يعدّي 2 ونص، وتعمل تحضير</td><td>قدام أول جار بعد التحضير</td></tr></table><p>التحضير في الـ 90: يمين على الآخر لحد ما الجرار يبص لبره، وبعدين شمال لحد ما المقطورة تميل. ساعتها امشي على 3 أقدام بس من الصف.</p>' },
    { t: 'وقفت غلط؟ صلّحها', films: ['fix'], html: '<p><b>زيادة:</b> ارجع والطارة في النص لحد العلامة، وبعدين اكسر. <b>ناقص:</b> مفيش حل غير تطلع لقدام.</p><p class="rule">مش متأكد؟ عدّي زيادة. الزيادة بتترجع، والناقص بيخبط.</p><p>المقطورة معووجة وانت واقف؟ اطلع مستقيم لحد ما تتفرد، وابدأ من هناك.</p>' },
    { t: 'طلّع رقمك على تراكك انت', films: ['own'], html: '<p>الأرقام دي لمقطورة 53 والـ tandems على 36 قدم من الـ kingpin. كل قدم بترجّع الـ tandems لورا، الديل محتاج يعدّي حوالي قدم وربع زيادة.</p><p class="rule">اركن صح مرة في ساحة فاضية، واطلع بنفس اللفات بالعكس. المكان اللي التراك يتفرد فيه هو علامتك: عدّ من شباكك واحفظ الرقم.</p><p>وفي الحقيقة: ارمي جوانتي على الأرض عند العلامة، وانزل بُص قبل ما ترجع.</p>' },
  ];
  Drills.list.push({ id: 'where', title: 'الديل يقف فين؟', site: Sites.list.a45, goal: Sites.list.a45.goal, start: Plans.make('a45').mark, pages: PAGES.map(p => ({ ...p, reels: () => p.films.map(show) })), brief: '', rule: 'الوقفة نص الركنة.' });

  // ---------- place the tail: drag the truck along the lane ----------
  const say = e => e < 0 ? `ناقص ${num(e)}` : `زيادة ${num(e)}`, cure = e => e < 0 ? `اطلع لقدام ${num(e)}` : `ارجع مستقيم ${num(e)}`, FINE = Setup.FINE;
  function track(L, q0) { // where the trailer's back end would travel from here, and how it ends
    const q = Rig.copy(q0), a = [], b = []; let n = 0; for (const s of L.steps) for (let d = 0; d < s.len; d += 0.5) { Rig.step(q, s.dir * 0.5, s.wheel); if (n++ % 5 === 0) { const c = Rig.corners(Rig.trailerBox(q)); a.push(c[2]); b.unshift(c[3]); if (n > 30 && Rig.hits(q, L.solids)) return { poly: a.concat(b), ok: false }; } } return { poly: a.concat(b), ok: true };
  }
  Drills.list.push({
    id: 'mark', title: 'علامة الديل', site: Sites.list.a45, goal: Sites.list.a45.goal, start: Plans.make('a45').mark, locked: true, feet: false, drags: true,
    brief: 'اسحب التراك بصباعك لقدام أو ورا، وثبّته في المكان اللي لو كسرت منه هتدخل. وبعدها هتشوف بعينك لو طلعت صح ولا لأ.', rule: 'ركن الديل على خط نص جارك.',
    up: true, // his words go above the truck: the tail and its path are at the bottom of the picture
    rounds: [['a45', false, 0, -22, true], ['a45', false, 0, 26], ['a45', false, 8, -26], ['a45', true, 3, 30], ['a60', false, 0, -28]],
    enter(C) { Object.assign(C.S, { r: 0, errs: [] }); this.round(C); },
    round(C) {
      const S = C.S, [id, blind, gap, e0, live] = this.rounds[S.r], L = S.l = of(id, blind); S.play = null; S.fixing = false; S.live = !!live && !this.quiet; C.lot(L.site, L.goal); C.begin(pose(L, e0, gap)); S.gear = 1; S.sweep = false; S.sign = L; S.signs = S.live ? { count: false } : BARE; const k = Setup.geo(L), q = pose(L, 0, gap); C.frame({ x: L.goal.x + k.v.x * (k.lane - 12), y: q.y + 33, s: 2.1 });
      C.count(S.r + 1, this.rounds.length); C.show(`حط الديل على علامته${id === 'a60' ? '، الـ 60' : ''}`, 'idle', 'اسحبه بصباعك', 0, null, 'i-hand'); C.speak(C.talk.DRILL.mark[S.r]); C.sub(this.quiet ? '' : [`الطريق الملون هو اللي الديل هيمشي فيه. خليه أخضر.`, 'من غير مساعدة: مد خط نص جارك بعينك.', 'المرة دي انت أبعد من الصف 8 أقدام.', 'الناحية العميا. نفس القاعدة، بس على اليمين.', 'باكية 60: العلامة على الخط اللي بين أول جار وتاني جار.'][S.r]); this.keys(C); this.moved(C);
    },
    keys(C) { C.keys([['قدام', 'i-up', 1], ['ثبّت هنا', 'i-ok', 0], ['ورا', 'i-down', -1]], v => v ? this.drag(-v * 1.5, C) : this.set(C), 3); },
    drag(dy, C) { const S = C.S, L = S.l, k = Setup.geo(L); if (S.play || !L) return; const q = S.q, e = Setup.error(L, { ...q, y: q.y + dy }); if (e < -75 || e > 48) return; q.y += dy; S.gear = dy < 0 ? 1 : -1; if (k.pitch) C.dirty(); this.moved(C); },
    moved(C) { const S = C.S, L = S.l, e = Setup.error(L, S.q), ok = Math.abs(e) <= FINE - 0.5; if (S.live) S.lane = track(L, S.q); C.meter(S.live ? { kind: 'tail', value: e, zone: { at: 0, tol: FINE }, state: ok ? 'ok' : e < 0 ? 'low' : 'over', word: 'الديل' } : { kind: 'tail', value: 0, hide: true, state: 'idle', word: 'الديل' }); if (S.fixing) { C.show(ok ? 'اتصلّحت، ثبّت' : cure(e), ok ? 'ok' : 'low', ok ? 'مظبوط' : say(e), 0, null, ok ? '' : e < 0 ? 'i-up' : 'i-down'); } },
    set(C) {
      const S = C.S, L = S.l, e = Setup.error(L, S.q), ok = Math.abs(e) <= FINE; S.lane = null; if (S.fixing) { if (Math.abs(e) > FINE) return C.chime('bad'); C.unask(); C.chime('ok'); C.tell(C.talk.DRILL.fixed); S.fixing = false; return C.after(1.1, () => this.next(C)); }
      S.errs.push(e); C.unask(); C.sub(''); if (this.quiet) { C.show('اتسجلت', 'idle', 'اللي بعدها', 0, null, 'i-ok'); return C.after(0.5, () => this.next(C)); } C.chime(ok ? 'ok' : 'bad'); C.tell(ok ? C.talk.DRILL.onmark : (e < 0 ? C.talk.DRILL.short : C.talk.DRILL.long)(Math.min(30, Math.abs(e))), 2); S.keep = Rig.copy(S.q); S.signs = BARE; C.show(ok ? 'الديل على العلامة' : say(e), ok ? 'ok' : 'over', ok ? 'شوفه وهو داخل' : 'شوف هيحصل إيه', 0, null); S.play = { steps: L.steps, i: 0, left: L.steps[0].len, stop: '', v: 27 };
    },
    tick(dt, C) { const S = C.S; if (S.push) this.drag(-S.push * 15 * dt, C); if (S.play) C.finishPlay(dt, () => this.after(C)); },
    after(C) {
      const S = C.S, L = S.l, e = S.errs[S.errs.length - 1], hit = S.play && S.play.stop; S.play = null; if (Math.abs(e) <= FINE) { C.show(hit ? 'قريب جدًا، بس لمس' : 'دخل في النص', hit ? 'low' : 'ok', hit ? say(e) : 'مظبوط', 0, null); return C.after(1.1, () => this.next(C)); }
      C.show(`${say(e)}: ${hit ? 'خبط' : 'دخل على جنب'}`, 'over', cure(e), 0, null); C.after(1.6, () => { C.begin(S.keep); S.fixing = S.live = true; S.sign = L; S.signs = { count: false, box: true }; C.speak(e < 0 ? C.talk.DRILL.pullUp : C.talk.DRILL.pushBack, 2); C.sub(e < 0 ? 'الديل لسه قبل العلامة. اسحبه لقدام لحد الخط.' : 'عدّيت العلامة. اسحبه لورا لحد الخط.'); this.keys(C); this.moved(C); });
    },
    next(C) {
      const S = C.S, N = this.rounds.length; C.sub(''); if (++S.r < N) return this.round(C); S.sign = null; const a = S.errs, p = a.map(e => Math.abs(e) <= FINE ? 1 : Math.abs(e) <= 6 ? 0.55 : 0.1), m = mean(p), off = mean(a.map(Math.abs));
      C.finish({ stars: m > 0.88 ? 3 : m > 0.5 ? 2 : 1, score: 10 * m, found: wrongs(a), tested: ['startshort', 'startlong'], title: `${p.filter(v => v === 1).length} من ${N} على العلامة`, nums: a.map((e, i) => [`المرة ${i + 1}`, `${e > 0 ? '+' : ''}${e.toFixed(1)}`]), track: { start: off }, text: 'الأرقام هي المسافة بالقدم بين ديلك والعلامة: ناقص يعني لسه موصلش، وزائد يعني عدّى.' });
    },
  });
  const wrongs = a => { const lo = Math.min(...a), hi = Math.max(...a), o = {}; if (lo < -4.5) o.startshort = `الديل وقف قبل علامته بـ ${num(lo)}`; if (hi > 4.5) o.startlong = `الديل عدّى علامته بـ ${num(hi)}`; return o; };

  // ---------- drive in, count, stop ----------
  Drills.list.push({
    id: 'count', title: 'عدّ ووقّف', site: Sites.list.a45, goal: Sites.list.a45.goal, start: Plans.make('a45').mark, locked: true, way: 1,
    brief: 'سوق لقدام، عدّي باكيتك، وعدّ من شباكك لحد ما تحس إن الديل وصل علامته، واقف. وقفت غلط؟ العداد هيقولك بكام قدم، وانت تصلّحها في ساعتها.', rule: 'الـ 45 بعد الخامسة بسنة. الـ 60 بعد السادسة بسنة.',
    rounds: [['a45', false, 0, 'help'], ['a45', false, 0, 'top'], ['a45', false, 7, 'top'], ['a60', false, 0, 'top'], ['a45', true, 0, 'cab']],
    enter(C) { Object.assign(C.S, { r: 0, errs: [] }); this.round(C); },
    round(C) {
      const S = C.S, [id, blind, gap, how] = this.rounds[S.r], L = S.l = of(id, blind), far = Setup.info(id).run; C.lot(L.site, L.goal); C.begin(pose(L, -far - 3 + 6 * Math.random(), gap)); Object.assign(S, { gear: 1, fast: true, sweep: false, roll: 0, rest: 0, saw: 0, fixing: false, sign: L, signs: how === 'help' ? ALL : { line: false, count: how !== 'cab' } }); if (how === 'cab') C.view('cab'); else C.view('top');
      C.count(S.r + 1, this.rounds.length); C.speak(this.quiet ? C.talk.PARTS[6] : C.talk.DRILL.count[S.r]); C.sub(this.quiet ? '' : ['الخط الأخضر هو نص جارك، والمربع هو مكان الديل.', 'من غير خط ولا مربع. عدّ واقف.', 'انت أبعد من الصف 7 أقدام: كمّل 7 أقدام زيادة.', 'باكية 60: العدد بيزيد واحدة.', 'من الكابينة والباكية على يمينك. عدّ وهي بتعدّي.'][S.r]);
    },
    tick(dt, C) {
      const S = C.S, L = S.l, e = Setup.error(L, S.q), n = Math.max(0, Math.floor(Setup.passed(L, S.q))), help = this.rounds[S.r][3] === 'help', ok = Math.abs(e) <= FINE;
      if (S.fixing) {
        C.meter({ kind: 'tail', value: e, zone: { at: 0, tol: FINE }, state: ok ? 'ok' : e < 0 ? 'low' : 'over', word: 'الديل' }); const need = ok ? 0 : e < 0 ? 1 : -1; S.fast = false; C.show(ok ? (S.v ? 'اقف هنا' : 'اتصلّحت') : cure(e), ok ? 'ok' : 'low', ok ? 'على العلامة' : say(e), 0, null, ok ? '' : e < 0 ? 'i-up' : 'i-down'); C.call(ok ? (S.v ? 'brake' : '') : S.gear !== need ? (need > 0 ? 'D' : 'R') : S.gas ? '' : 'gas'); S.roll = 60; C.drive(dt, 40, true); S.rest = ok && !S.v ? S.rest + dt : 0; if (S.rest > 0.6) { C.chime('ok'); C.tell(C.talk.DRILL.fixed); S.fixing = false; return C.after(1, () => this.next(C)); } return;
      }
      C.meter(help ? { kind: 'tail', value: e, zone: { at: 0, tol: FINE }, state: ok ? 'ok' : e < 0 ? 'idle' : 'over', word: 'الديل' } : { kind: 'tail', value: 0, hide: true, state: 'idle', word: 'الديل' }); if (n > S.saw) { S.saw = n; if (!this.quiet) { C.chime('tick'); Mentor.count(n); } }
      const now = Setup.passed(L, S.q); C.show('عدّي باكيتك، وعدّ واقف', S.v || S.roll < 2 ? 'go' : 'idle', !S.gas && !S.v ? (S.roll > 20 ? 'ثبت هنا؟' : 'دوس بنزين') : this.quiet || this.rounds[S.r][3] === 'cab' ? 'عدّ من شباكك' : now < 0 ? 'لسه قبل مكانك' : n ? `شباكك عدّى ${n}` : 'مكانك أهو، ابدأ عد', Math.min(1, S.roll / 125), null, S.gas || S.v ? 'i-up' : ''); C.call(S.roll < 1 && !S.gas ? 'gas' : '');
      const stop = C.drive(dt, 160 - S.roll, true); S.roll += C.gone(); if (S.roll > 30) C.sub(''); S.rest = !S.v && !S.gas && S.roll > 25 ? S.rest + dt : 0; if (S.rest > 1 || S.roll >= 159 || stop) this.stopped(C, e);
    },
    stopped(C, e) {
      const S = C.S, ok = Math.abs(e) <= FINE; S.errs.push(e); S.v = 0; if (this.quiet) { C.show('اتسجلت', 'idle', 'اللي بعدها', 0, null, 'i-ok'); return C.after(0.5, () => this.next(C)); }
      C.view('top'); S.sign = S.l; S.signs = ALL; C.chime(ok ? 'ok' : 'bad'); C.tell(ok ? C.talk.DRILL.landed : (e < 0 ? C.talk.DRILL.less : C.talk.DRILL.extra)(Math.min(e < 0 ? 80 : 30, Math.abs(e))), 2); C.meter({ kind: 'tail', value: e, zone: { at: 0, tol: FINE }, state: ok ? 'ok' : e < 0 ? 'low' : 'over', word: 'الديل' }); C.show(ok ? 'الديل على العلامة' : say(e), ok ? 'ok' : 'over', ok ? `فرق ${Math.abs(e).toFixed(1)} قدم` : cure(e), 0, null); C.sub(ok ? '' : e < 0 ? 'لو كسرت من هنا هتخبط التراك اللي قبل باكيتك.' : 'لو كسرت من هنا هتخبط جارك اللي بعد باكيتك.'); C.after(ok ? 1.5 : 2.4, () => { if (ok) return this.next(C); S.fixing = true; S.rest = 0; S.order = (e < 0 ? C.talk.DRILL.less : C.talk.DRILL.extra)(Math.min(e < 0 ? 80 : 30, Math.abs(e))); C.sub(e < 0 ? 'اطلع لحد ما الإبرة تدخل الأخضر.' : 'ارجع مستقيم لحد ما الإبرة تدخل الأخضر.'); });
    },
    next(C) {
      const S = C.S, N = this.rounds.length; C.sub(''); C.meter(null); if (++S.r < N) return this.round(C); S.sign = null; C.view('top'); const a = S.errs, p = a.map(e => Math.abs(e) <= FINE ? 1 : Math.abs(e) <= 6 ? 0.6 : Math.abs(e) <= 10 ? 0.3 : 0.05), m = mean(p);
      C.finish({ stars: m > 0.85 ? 3 : m > 0.45 ? 2 : 1, score: 10 * m, found: wrongs(a), tested: ['startshort', 'startlong'], title: `${p.filter(v => v === 1).length} من ${N} من أول وقفة`, nums: a.map((e, i) => [`المرة ${i + 1}`, `${e > 0 ? '+' : ''}${e.toFixed(1)}`]), track: { start: mean(a.map(Math.abs)) }, text: 'الأرقام هي المسافة بالقدم بين ديلك والعلامة أول ما وقفت. ناقص يعني بدري، وزائد يعني عدّيت.' });
    },
  });

  // ---------- the same question, from the mirror ----------
  Drills.list.push({
    id: 'look', title: 'شوفها من المراية', site: Sites.list.a45, goal: Sites.list.a45.goal, start: Plans.make('a45').mark, cab: true,
    brief: 'المراية متقرّبة على الديل. عد الكبابيت اللي ورا آخر المقطورة لحد الباكية الزرقا، وقول: تطلع، ولا واقف صح، ولا ترجع. في الأول خط برتقاني بيوريك آخر الديل، وبعدين بيختفي.', rule: 'ورا الديل: كبوت واحد، وبعده باكيتك.',
    rounds: [[-17, false], [0, false], [18, false], [0, true], [-13, true], [14, false], [-10, false], [15, true]],
    enter(C) { Object.assign(C.S, { r: 0, right: 0, flips: [] }); this.round(C); },
    round(C) {
      const S = C.S, [e, blind] = this.rounds[S.r], L = S.l = of('a45', blind); C.lot(L.site, L.goal); C.begin(pose(L, e, blind ? 1 : 0)); S.gear = -1; S.sweep = false; S.sign = null; S.bar = S.r < 3 && !this.quiet ? L : null; C.view('cab', lens(L, S.q)); C.count(S.r + 1, this.rounds.length); if (!S.r) C.speak(C.talk.DRILL.behind); C.show(C.flat() ? 'الديل واقف صح؟' : 'ورا الديل في إيه؟', 'idle', 'اختار من تحت', 0, null);
      C.ask([['ناقص', 'i-up', -1, 'اطلع لقدام'], ['مظبوط', 'i-ok', 0, 'اكسر من هنا'], ['زيادة', 'i-down', 1, 'ارجع مستقيم']], v => {
        const t = Math.abs(e) <= FINE ? 0 : Math.sign(e), yes = v === t; if (yes) S.right++; else S.flips.push([e, v]); if (this.quiet) { C.show('اتسجلت', 'idle', 'اللي بعدها', 0, null, 'i-ok'); C.after(0.45, () => this.next(C)); return null; }
        C.chime(yes ? 'ok' : 'bad'); C.tell((yes ? C.talk.DRILL.right : C.talk.DRILL.wrong)[t + 1], 2); C.after(yes ? 3.4 : 5.2, () => this.next(C)); S.wait = 0.9; C.show(t ? `${say(e)}، ${cure(e)}` : 'على العلامة. اكسر من هنا', yes ? 'ok' : 'over', yes ? 'صح' : ['ناقص', 'مظبوط', 'زيادة'][t + 1], 0, null); C.sub(t < 0 ? 'باكيتك الزرقا على طول ورا الديل، مفيش جار بينكم.' : t ? 'بين ديلك وباكيتك جارين، مش واحد.' : 'جار واحد، وبعده الباكية الزرقا.'); S.sign = L; S.signs = ALL; C.view('top'); return t; }, 3);
    },
    next(C) {
      const S = C.S, N = this.rounds.length; C.sub(''); if (++S.r < N) return this.round(C); S.sign = null; C.view('top'); const n = S.right, lo = S.flips.filter(([e, v]) => v > Math.sign(Math.abs(e) <= FINE ? 0 : e)), hi = S.flips.length - lo.length;
      C.finish({ stars: n === N ? 3 : n >= N * 0.7 ? 2 : 1, score: 10 * n / N, found: S.flips.length > 1 ? { blindset: `غلطت في ${S.flips.length} من ${N}${lo.length > hi ? '، وغالبًا كنت ناقص وفاكر إنك وصلت' : ''}` } : {}, tested: ['blindset'], title: `${n} من ${N}`, text: n >= N * 0.7 ? 'عينك بقت بتعد ورا الديل. دي اللي هتعوزها لما محدش يقولك اقف.' : 'متبصش على الديل نفسه، بص على اللي وراه: كام تراك بينه وبين المكان الفاضي؟' });
    },
    tick() { /* waits for an answer */ },
  });
  return { pose, lens, show, demo, wrong, track, PAGES };
})();
if (typeof module !== 'undefined') module.exports = Mark;
