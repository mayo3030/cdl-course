// drills.js: seven short games, one skill each. C is the cab: its state S plus what a drill may ask it to do.
// Every drill ends with C.finish({stars, score 0-10, found: {mistake: what happened}, tested: [mistakes it could show]}).
// quiet = the placement test is running: no teaching between rounds.
const Drills = (() => {
  const D = Math.PI / 180, at = (x, y, a, b) => ({ x, y, a: a * D, b: b * D }), mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1), cap = v => Math.max(0, Math.min(10, v)), side = s => s > 0 ? 'يمين' : 'شمال', PAD = Sites.list.pad, list = [];

  // ---------- the wheel: degrees with the gauge, then by feel ----------
  list.push({
    id: 'turn', title: 'هات الطارة', site: PAD, start: at(0, 8, -90, -90), feet: false,
    brief: 'ربع لفة 90 درجة، نص لفة 180، ولفة كاملة 360. لف والعداد قدامك، وفي الآخر العداد هيتغطى وتلف بإحساس إيدك.', rule: 'الإبرة دخلت الأخضر؟ سيب إيدك.',
    rounds: [180, -180, 360, 0, -270, 450, -360, 90], blind: 5,
    enter(C) { C.S.r = 0; C.S.miss = []; C.frame({ x: 0, y: -5, s: 7 }); C.view('front'); this.round(C); },
    round(C) { const S = C.S; S.tgt = this.rounds[S.r]; S.hold = S.idle = 0; S.w0 = S.wheel; S.hidden = S.r >= this.blind; C.count(S.r + 1, this.rounds.length); const first = S.hidden && S.r === this.blind && !this.quiet; C.speak(first ? [C.talk.DRILL.blind, C.talk.turn(S.tgt)] : C.talk.turn(S.tgt)); if (first) C.sub('العداد متغطي. لف بإحساسك وسيب إيدك لما توصل.'); },
    tick(dt, C) {
      const S = C.S, t = S.tgt, j = Words.judge(S.wheel, t, 20), cmd = Words.turn(t);
      if (!S.hidden) { C.meter({ zone: { at: t, tol: 20 }, state: j.is }); C.show(cmd, j.is, Words.verdict(j), 0, j); S.hold = j.is === 'ok' ? S.hold + dt : 0; S.stuck = j.is === 'over' && !S.grip ? (S.stuck || 0) + dt : 0; if (S.stuck > 0.6) { S.stuck = -5; C.tell(Mentor.pick('over'), 2); } if (S.hold > 0.5) { C.chime('ok'); C.tell(Mentor.pick('done')); C.after(0.9, () => this.next(C)); } return; }
      C.meter({ hide: true }); if (Math.abs(S.wheel - S.w0) > 12) S.idle = S.grip ? 0 : S.idle + dt; C.show(cmd, 'go', S.idle ? 'ثبّتها كده؟' : 'لف بإحساسك', Math.min(1, S.idle), null);
      if (S.idle > 1) { const e = Math.abs(S.wheel - t), good = e <= 20; S.miss.push([t, S.wheel]); if (this.quiet) { C.show('اتسجلت', 'idle', 'اللي بعدها', 0, null, 'i-ok'); return C.after(0.5, () => this.next(C)); } C.meter({ zone: { at: t, tol: 20 }, state: good ? 'ok' : j.is }); C.show(good ? 'إيدك حافظة' : `إيدك وقفت على ${Math.abs(Math.round(S.wheel))}`, good ? 'ok' : j.is, `فرق ${Math.round(e)} درجة`, 0, good ? null : j); C.chime(good ? 'ok' : 'bad'); C.tell(good ? C.talk.DRILL.knows : (Math.abs(S.wheel) > Math.abs(t) ? C.talk.DRILL.over : C.talk.DRILL.under)(e)); C.after(good ? 1.7 : 2.5, () => this.next(C)); }
    },
    next(C) {
      const S = C.S; C.sub(''); if (++S.r < this.rounds.length) return this.round(C);
      const off = S.miss.map(([t, w]) => Math.abs(w - t)), e = Math.round(mean(off)), n = e <= 18 ? 3 : e <= 40 ? 2 : 1, bad = S.miss[off.indexOf(Math.max(...off))], under = mean(S.miss.map(([t, w]) => (w - t) * Math.sign(t || 1))) < 0, found = e > 18 ? { [under ? 'short' : 'long']: `المطلوب ${Math.abs(bad[0])}، وإيدك وقفت على ${Math.abs(Math.round(bad[1]))}` } : {};
      C.finish({ stars: n, score: cap(10 - (e - 12) / 6), found, tested: ['short', 'long'], track: { blind: e }, title: n === 3 ? 'إيدك بقت عداد' : 'خلصت التمرين', nums: [['فرق إيدك من غير عداد', `${e}°`]], text: n === 3 ? 'فرق أقل من 20 درجة من غير ما تبص. ده اللي هتحتاجه وعينك على المرايات.' : 'خد علامة على الطارة: اللون البرتقاني تحت. كل ما يرجع تحت تبقى لفيت لفة كاملة.' });
    },
  });

  // ---------- which way does the tail go ----------
  list.push({
    id: 'hand', title: 'الديل يروح فين', site: PAD, start: at(0, -14, -90, -90),
    brief: 'وانت راجع، ديل المقطورة بيروح عكس لفة الطارة. عشان متفكرش بالعكس، بص على البرتقاني اللي تحت الطارة: هو الديل.', rule: 'البرتقاني من تحت راح فين، الديل بيروح فين.',
    rounds: [[1, -90], [-1, -90], [-1, -90], [1, 90], [-1, 90], [1, 0]],
    enter(C) { C.S.r = 0; C.S.first = 0; C.S.wrongs = []; this.round(C, true); },
    round(C, fresh) {
      const S = C.S, [s, hd] = this.rounds[S.r], h = hd * D; S.fresh = fresh; S.roll = S.nag = 0; C.begin({ x: 13.6 * Math.cos(h), y: 13.6 * Math.sin(h), a: h, b: h }); S.gear = -1; S.tail0 = Rig.tail(S.q); S.sweep = !this.quiet; const z = Rig.copy(S.q); for (let i = 0; i < 80; i++) Rig.step(z, -Rig.DS, -440 * s); S.flag = Rig.tail(z);
      C.count(S.r + 1, this.rounds.length); C.speak(hd === 90 && fresh && !this.quiet ? [C.talk.DRILL.way[s], C.talk.DRILL.down] : C.talk.DRILL.way[s]); if (hd === 90 && fresh) C.sub('التراك وشه لتحت. اتخيل نفسك قاعد في الكابينة.');
    },
    tick(dt, C) {
      const S = C.S, [s, hd] = this.rounds[S.r], w = side(s), left = 20 - S.roll, stuck = Math.abs(S.wheel) <= 30 && !C.away(); if (stuck && S.gas) { if ((S.nag += dt) > 0.7) { S.nag = -7; C.tell(C.talk.LIVE.wait[0], 2); } } C.show(`ودّي الديل ${w} السواق`, stuck && S.gas ? 'low' : 'go', stuck || (Math.abs(S.wheel) < 60 && !S.gas) ? 'لف الطارة الأول' : S.gas ? `فاضل ${Words.feet(Math.max(1, Math.round(left)))}` : 'دوس بنزين وارجع', S.roll / 20, null); C.call(C.away() ? 'R' : Math.abs(S.wheel) < 60 ? '' : 'gas'); C.drive(dt, left, Math.abs(S.wheel) > 30); S.roll += C.gone();
      if (S.roll < 19.9) return; const e = Rig.tail(S.q), h = hd * D, lat = ((e.x - S.tail0.x) * -Math.sin(h) + (e.y - S.tail0.y) * Math.cos(h)) * s, good = lat > 3; C.sub(''); if (good && S.fresh) S.first++; if (lat < -2 && S.fresh) S.wrongs.push(hd);
      if (this.quiet) { C.show('اتسجلت', 'idle', 'اللي بعدها', 0, null, 'i-ok'); return C.after(0.5, () => this.next(C)); }
      C.chime(good ? 'ok' : 'bad'); C.tell(good ? C.talk.DRILL.wayOk[s] : lat < -2 ? C.talk.DRILL.wayNo[s] : C.talk.DRILL.wayMore, 2); C.show(good ? `صح، البرتقاني راح ${w} والديل معاه` : lat < -2 ? `راح العكس. عايزه ${w}؟ ودّي البرتقاني ${w}` : 'الاتجاه صح، بس لف أكتر', good ? 'ok' : 'over', good ? 'مظبوط' : 'جرّب تاني', 0, null); C.after(good ? 2.4 : 4, () => good ? this.next(C) : this.round(C, false));
    },
    next(C) { const S = C.S, N = this.rounds.length; if (++S.r < N) return this.round(C, true); S.flag = null; const n = S.first, bad = S.wrongs.length; C.finish({ stars: n === N ? 3 : n >= N * 0.66 ? 2 : 1, score: 10 * n / N, found: bad ? { flip: `الديل راح العكس ${bad} من ${N}${bad && S.wrongs.every(x => x !== -90) ? '، لما وش التراك مش لفوق' : ''}` } : {}, tested: ['flip'], title: `${n} من ${N} من أول مرة`, text: n === N ? 'إيدك فهمت القاعدة.' : 'اللي بيلخبط غالبًا لما التراك وشه لتحت على الشاشة: ساعتها يمين السواق هو شمال الشاشة.' }); },
  });

  // ---------- stopping short of the dock ----------
  const DOCK = Sites.list.d90, WALL = DOCK.docks.x;
  list.push({
    id: 'stop', title: 'اقف على الشعرة', site: DOCK, goal: DOCK.goal, start: at(DOCK.goal.x + 12, 30, 0, 0), locked: true,
    brief: 'الطارة متثبتة في النص، والشغل كله على رجلك. ارجع وسيب البنزين بدري، التراك بيكمّل سنة بعد ما تسيب.', rule: 'هدّي وانت لسه بعيد.',
    rounds: [[24, true], [36, true], [28, false], [42, false]],
    enter(C) { C.S.r = 0; C.S.pts = []; C.S.gaps = []; C.S.slams = 0; C.frame({ x: WALL + 27, y: 30, s: 5.6 }); this.round(C); },
    round(C) { const S = C.S, [n, bar] = this.rounds[S.r]; C.begin(at(DOCK.goal.x + n - Rig.TRACTOR.x1, 30, 0, 0)); S.gear = -1; S.roll = 0; S.rest = 0; S.beeped = false; C.count(S.r + 1, this.rounds.length); C.speak(bar || this.quiet ? C.talk.DRILL.dock : C.talk.DRILL.eyes); if (!bar) C.sub('من غير مسافة. بص على الديل والرصيف.'); },
    tick(dt, C) {
      const S = C.S, [n, bar] = this.rounds[S.r], gap = () => Rig.tail(S.q).x - WALL, fast = Math.abs(S.v); C.drive(dt, gap() + 0.02, true); S.roll += C.gone(); const g = gap(); if (S.roll > 6) C.sub(''); if (g < 0.1) return this.done(C, 0, fast > 1);
      const near = g < 5; if (near && !S.beeped) { S.beeped = true; if (bar) C.chime('stop'); if (fast > 1.6) C.tell(Mentor.pick('slow'), 3); }
      C.show('ارجع، واقف والديل قبل الرصيف بقدم', bar && near ? 'low' : 'go', !S.gas && !S.v && S.roll < 1 ? 'دوس بنزين' : bar ? (near ? `هدّي، فاضل ${g.toFixed(1)}` : `فاضل ${Math.round(g)} قدم`) : 'بص على الديل', bar ? 1 - g / n : 0, null); C.call(C.away() ? 'R' : S.roll < 1 && !S.gas ? 'gas' : near && S.v && bar ? 'brake' : '');
      S.rest = !S.v && !S.gas && S.roll > 6 && !C.away() ? S.rest + dt : 0; if (S.rest > 0.7) this.done(C, g, false);
    },
    done(C, g, slam) {
      const S = C.S, p = slam ? 0 : g <= 1.7 ? 1 : g <= 3.2 ? 0.7 : g <= 6 ? 0.4 : 0.15, N = this.rounds.length; S.pts.push(p); S.gaps.push(g); S.slams += slam; S.v = 0; const go = () => { if (++S.r < N) return this.round(C); const m = mean(S.pts), far = S.gaps.filter(v => v > 4), found = {}; if (S.slams) found.late = `خبطت الرصيف ${S.slams} من ${N}`; if (far.length) found.early = `وقفت قبل الرصيف بـ ${Math.round(Math.max(...far))} قدم`; C.finish({ stars: m > 0.85 ? 3 : m > 0.55 ? 2 : 1, score: 10 * m, found, tested: ['late', 'early'], track: { foot: mean(S.gaps) }, title: m > 0.85 ? 'رجلك مضبوطة' : 'خلصت التمرين', nums: S.gaps.map((v, i) => [`المرة ${i + 1}`, v.toFixed(1)]), text: 'الأرقام هي المسافة بالقدم بين الديل والرصيف. في الحقيقة انزل بُص مرة على الأقل قبل آخر 10 أقدام.' }); };
      if (this.quiet && !slam) { C.show('اتسجلت', 'idle', 'اللي بعدها', 0, null, 'i-ok'); return C.after(0.5, go); }
      C.chime(p >= 0.7 ? 'ok' : 'bad'); const K = C.talk.DRILL; C.tell(slam ? K.slam : g < 0.15 ? K.kiss : p === 1 ? K.hair : p >= 0.7 ? K.closer : K.far(Math.min(20, g)), 2); C.show(slam ? 'خبطت الرصيف جامد' : g < 0.15 ? 'لمسة خفيفة للكاوتش' : p === 1 ? 'على الشعرة' : p >= 0.7 ? 'كويس، قرّب سنة كمان' : 'وقفت بدري', slam ? 'over' : p >= 0.7 ? 'ok' : 'low', slam ? 'هدّي أبدر' : `باقي ${g.toFixed(1)} قدم`, 0, null); C.after(2.6, go);
    },
  });

  // ---------- holding a bend while backing ----------
  list.push({
    id: 'hold', title: 'ثبّت الكسرة', site: PAD, start: at(0, -10, -90, -120), noGoal: true,
    brief: 'وانت راجع، الكسرة بتكبر لوحدها لحد ما تقفل. هنا العداد بيقيس الكسرة مش الطارة: خلي الإبرة في الأخضر 80 قدم.', rule: 'الكسرة بتكبر؟ لف ناحية الديل. بتصغر؟ رجّع الطارة شوية.',
    rounds: [30, -30, 45], len: 80,
    enter(C) { Object.assign(C.S, { r: 0, pct: [], big: 0, small: 0, jacks: 0 }); this.round(C); },
    round(C) { const S = C.S, b = this.rounds[S.r], s = Math.sign(b); C.begin(at(-26 * s, -18, -90, -90 - (S.r ? b : b - 1.5 * s)), S.r ? 0 : 178 * s); S.gear = -1; S.roll = S.good = S.top = 0; S.hush = 4; S.sweep = true; C.count(S.r + 1, this.rounds.length); C.speak([C.talk.DRILL.hold[b], !this.quiet && C.talk.DRILL.holdHow[S.r]]); C.sub(this.quiet ? 'العداد دلوقتي بيقيس الكسرة. خلي الإبرة في الأخضر.' : ['بدأنالك بنص لفة يمين، ودي بتثبّت 30 درجة تقريبًا.', 'الطارة في النص المرة دي. هات نص لفة شمال قبل ما تدوس.', 'لـ 45 درجة محتاج أكتر: حوالي 250 يمين.'][S.r]); },
    tick(dt, C) {
      const S = C.S, b = this.rounds[S.r], s = Math.sign(b), k = Rig.bend(S.q) / D, d = (k - b) * s, ok = Math.abs(d) <= 7; C.meter({ kind: 'bend', value: k, zone: { at: b, tol: 7 }, state: ok ? 'ok' : d > 0 ? 'over' : 'low', word: 'الكسرة' });
      const stop = C.drive(dt, this.len - S.roll, true); S.roll += C.gone(); const m = Math.max(0, S.roll - S.top); S.top = Math.max(S.top, S.roll); if (S.v && !C.away() && (S.hush -= dt) < 0) { if (Math.abs(d) > 9) { S.hush = 3.4; C.tell(d > 0 ? C.talk.DRILL.grows[s] : C.talk.DRILL.shrinks[-s], 2); } else if (ok && S.roll > 24 && !S.cheer) { S.cheer = true; C.chat(C.talk.DRILL.steady); } } if (ok) S.good += m; else if (d > 0) S.big += m; else S.small += m; if (S.roll > 10) C.sub('');
      if (stop === 'jack') { S.jacks++; C.chime('bad'); C.tell(C.talk.DRILL.shut, 3); C.show('قفلت. لف ناحية الديل أبدر', 'over', 'من الأول', 0, null); if (this.quiet || S.jacks > 3) { S.pct.push(Math.round(100 * S.good / this.len)); return C.after(1.4, () => this.next(C)); } return C.after(3, () => this.round(C)); }
      C.show(`ثبّت الكسرة على ${Math.abs(b)} ${side(s)}`, ok ? 'ok' : d > 0 ? 'over' : 'low', !S.roll && !S.gas ? 'دوس بنزين وارجع' : ok ? `ثابتة، فاضل ${Math.round(this.len - S.roll)}` : d > 0 ? `بتكبر: لف ${side(s)}` : `بتصغر: لف ${side(-s)}`, 0, ok ? null : { is: '', turn: d > 0 ? s : -s }); C.call(C.away() ? 'R' : !S.gas ? 'gas' : '');
      if (S.roll >= this.len - 0.1) { const p = Math.round(100 * S.good / this.len); S.pct.push(p); S.cheer = false; C.chime(p > 60 ? 'step' : 'bad'); C.tell(C.talk.DRILL.round); C.show('خلصت الجولة', p > 60 ? 'ok' : 'low', `${p}% جوه الأخضر`, 0, null); C.after(this.quiet ? 0.8 : 1.6, () => this.next(C)); }
    },
    next(C) {
      const S = C.S, N = this.rounds.length; if (++S.r < N) return this.round(C); const m = Math.round(mean(S.pct)), all = this.len * N, found = {}; if (S.jacks || S.big > all * 0.3) found.grow = S.jacks ? `قفلت ${S.jacks > 1 ? S.jacks + ' مرات' : 'مرة'}` : `الكسرة كانت أكبر من المطلوب ${Math.round(100 * S.big / all)}% من المسافة`; if (S.small > all * 0.3) found.over = `الكسرة كانت أقل من المطلوب ${Math.round(100 * S.small / all)}% من المسافة`;
      C.finish({ stars: m >= 80 ? 3 : m >= 50 ? 2 : 1, score: cap(m / 8.5), found, tested: ['grow', 'over'], track: { hold: m }, title: `${m}% جوه الأخضر`, nums: S.pct.map((v, i) => [`${Math.abs(this.rounds[i])} ${side(this.rounds[i])}`, `${v}%`]), text: m >= 80 ? 'ده الفرق بين اللي بيركن بالحظ واللي بيركن بإيده.' : 'لفات صغيرة وبدري. لو استنيت الكسرة تكبر هتحتاج ضعف اللفة عشان ترجّعها.' });
    },
  });

  // ---------- reading the mirrors ----------
  list.push({
    id: 'mirror', title: 'اقرا المراية', site: Sites.list.lane, goal: Sites.list.lane.goal, start: at(0, -34, -90, -81), cab: true,
    brief: 'هتشوف المرايات بس. الناحية اللي بتشوف فيها جنب المقطورة أكتر هي الناحية اللي الديل سارح لها.', rule: 'شايفها أكتر في مراية؟ لف الطارة ناحية المراية دي.',
    rounds: [10, -10, 0, -6, 6, 0, -14, 4],
    enter(C) { Object.assign(C.S, { r: 0, right: 0, flips: 0, missed: [] }); this.round(C); },
    round(C) {
      const S = C.S, b = this.rounds[S.r], N = this.rounds.length; C.begin(at(b * 0.12, -30 + (S.r % 3) * 4, -90, -90 - b)); S.gear = -1; S.sweep = false; C.view('cab'); C.count(S.r + 1, N); if (!S.r || this.quiet) C.speak(C.talk.DRILL.drift); C.show(C.flat() ? 'الديل سارح فين؟' : 'بص في المرايات: الديل سارح فين؟', 'idle', 'اختار من تحت', 0, null);
      C.ask([['شمال', 'i-ccw', -1], ['مستقيم', 'i-ok', 0], ['يمين', 'i-cw', 1]], v => {
        const yes = v === Math.sign(b), w = side(b); if (yes) S.right++; else if (b && v === -Math.sign(b)) S.flips++; else if (b) S.missed.push(Math.abs(b)); if (this.quiet) { C.show('اتسجلت', 'idle', 'اللي بعدها', 0, null, 'i-ok'); C.after(0.45, () => this.next(C)); return null; }
        C.chime(yes ? 'ok' : 'bad'); C.tell((yes ? C.talk.DRILL.drifted : C.talk.DRILL.driftNo)[Math.sign(b)], 2); C.view('top'); S.sweep = true; C.show(b ? `الديل ${w}. لف ${w} سنة` : 'مستقيمة. الطارة في النص', yes ? 'ok' : 'over', yes ? 'صح' : 'بص تاني من فوق', 0, null); C.after(yes ? 2.6 : 5, () => this.next(C)); return Math.sign(b); }, 3);
    },
    next(C) { const S = C.S, N = this.rounds.length; if (++S.r < N) return this.round(C); const found = {}; if (S.flips) found.invert = `عكستها ${S.flips} من ${N}`; if (S.missed.length) found.small = `سرحان ${Math.min(...S.missed)} درجات عدّى عليك`; C.finish({ stars: S.right === N ? 3 : S.right >= N * 0.75 ? 2 : 1, score: 10 * S.right / N, found, tested: ['invert', 'small'], track: { eyes: Math.round(100 * S.right / N) }, title: `${S.right} من ${N}`, text: S.right >= N * 0.75 ? 'عينك بتلقطها بدري، ودي أهم حاجة في الرجوع المستقيم.' : 'قارن المرايتين الكبار ببعض: لو جنب المقطورة عريض في واحدة ومختفي في التانية، يبقى الديل راح للعريضة.' }); },
    tick() { /* waits for an answer */ },
  });

  // ---------- the right moment: break, follow, straighten ----------
  const WHEN = { break: ['اكسر', 'i-break', 'دوس لما ييجي وقت الكسرة', 'kearly', 'klate'], follow: ['اتبع', 'i-follow', 'دوس لما ييجي وقت الاتباع', 'fearly', 'flate'], set: ['اعدل', 'i-down', 'دوس لما ييجي وقت العدل', 'searly', 'slate'] };
  list.push({
    id: 'when', title: 'امتى تلف؟', site: Sites.list.a45, goal: Sites.list.a45.goal, start: at(-2.75, -46.6, -90, -90), noFeet: true,
    brief: 'التراك بيرجع لوحده، وانت عليك اللحظة بس: دوس اكسر، أو اتبع، أو اعدل لما ييجي وقتها. وبعدها هتشوف نتيجة توقيتك.', rule: 'اكسر وركن الديل على خط نص جارك، اتبع عند 47 درجة، واعدل أول ما يبقوا خط واحد.',
    rounds: [['break', 1], ['follow', 1], ['set', 1], ['break', -1], ['follow', -1], ['set', -1]],
    enter(C) { Object.assign(C.S, { r: 0, pts: [], offs: [] }); this.round(C); },
    round(C) {
      const S = C.S, [what, sd] = this.rounds[S.r], p = S.p = Plans.make('a45', sd < 0), k = { break: 0, follow: 1, set: 2 }[what], q = k ? Rig.copy(p.path.pts[p.path.ends[k - 1] - (k === 1 ? 82 : 100)]) : { ...p.start, y: p.start.y - 21 }; S.play = null; C.lot(p.site, p.goal); C.begin(q, k ? p.steps[k - 1].wheel : 0); Object.assign(S, { gear: -1, what, k, roll: 0, need: k === 0 ? 21 : k === 1 ? 20.5 : 25, tapped: null, sweep: true });
      C.count(S.r + 1, this.rounds.length); C.show(WHEN[what][2], 'idle', 'استنى...', 0, null); C.speak(C.talk.DRILL.when[what]); C.ask([[WHEN[what][0], WHEN[what][1], 1, 'دوس في اللحظة الصح']], () => { S.tapped = S.roll; return null; }, 1);
    },
    tick(dt, C) {
      const S = C.S, [a, , , early, late] = WHEN[S.what]; if (S.play) return C.finishPlay(dt, () => this.judge(C));
      const over = C.roll(-Math.min(4.8 * dt, 0.6)); S.roll += Math.min(4.8 * dt, 0.6); C.dirty(); if (S.roll > 3) C.show(WHEN[S.what][2], 'idle', S.what === 'follow' ? `الكسرة ${Math.round(Math.abs(Rig.bend(S.q)) / D)} درجة` : 'استنى...', 0, null);
      if (S.tapped === null && (over || S.roll > S.need + 14)) S.tapped = S.roll; if (S.tapped === null) return;
      const e = S.tapped - S.need, near = Math.abs(e) <= 2.4, p = near ? 1 : Math.abs(e) <= 4 ? 0.6 : 0.1; S.pts.push(p); S.offs.push([e, near ? null : e < 0 ? early : late]); C.unask(); if (this.quiet) { C.show('اتسجلت', 'idle', 'اللي بعدها', 0, null, 'i-ok'); return C.after(0.5, () => this.next(C)); }
      C.chime(near ? 'ok' : 'bad'); C.tell(near ? C.talk.DRILL.time : (e < 0 ? C.talk.DRILL.soon : C.talk.DRILL.late)(Math.min(10, Math.abs(e))), 2); S.said = near ? [`${a} في وقتها`, 'ok', 'مظبوط'] : [`${e < 0 ? 'بدري' : 'متأخر'} ${Words.feet(Math.round(Math.abs(e)))}`, p > 0.5 ? 'low' : 'over', 'شوف النتيجة']; C.show(...S.said, 0, null); S.play = { steps: S.p.steps.slice(S.k), i: 0, left: S.p.steps[S.k].len, stop: '' };
    },
    judge(C) { const S = C.S, o = S.play.stop; C.tell(o ? C.talk.DRILL.hit : C.talk.DRILL.in, 1); C.show(o ? `${S.said[0]}: خبطت` : `${S.said[0]}: دخلت`, o ? 'over' : 'ok', o ? 'بسبب التوقيت' : 'ركنة سليمة', 0, null); C.after(o ? 2 : 1.3, () => this.next(C)); },
    next(C) { const S = C.S, N = this.rounds.length; if (++S.r < N) return this.round(C); const m = mean(S.pts), found = {}; S.offs.forEach(([e, c]) => { if (c) found[c] = `${e < 0 ? 'بدري' : 'متأخر'} ${Words.feet(Math.round(Math.abs(e)))}`; }); C.finish({ stars: m > 0.9 ? 3 : m > 0.55 ? 2 : 1, score: 10 * m, found, tested: ['kearly', 'klate', 'fearly', 'flate', 'searly', 'slate'], title: `${S.pts.filter(v => v === 1).length} من ${N} في وقتها`, nums: S.offs.map(([e], i) => [WHEN[this.rounds[i][0]][0], `${e > 0 ? '+' : ''}${e.toFixed(1)}`]), text: 'الأرقام هي الفرق بالقدم: ناقص يعني بدري، وزائد يعني متأخر. من قدمين ونص وانت طالع الركنة بتبدأ تخبط.' }); },
  });

  // ---------- choosing the next move ----------
  const MOVE = { break: 0, more: 0, follow: 1, tuck: 1, cross: 1, set: 2 }, NAME = ['اكسر', 'اتبع', 'اعدل وارجع', 'اسحب لقدام'], MIX = { '0>1': 'flip', '1>0': 'flate', '1>2': 'searly', '2>1': 'slate', '2>0': 'slate', '3>0': 'nopull', '3>1': 'nopull', '3>2': 'nopull' };
  function questions(order) {
    const pool = [[], [], [], []]; for (const l of Plans.list) for (const b of l.both ? [false, true] : [false]) l.steps.forEach((s, k) => { const m = s[0] > 0 ? (k === 0 && l.mid ? 3 : undefined) : MOVE[s[4]]; if (m !== undefined && l.id !== 'straight') pool[m].push({ id: l.id, blind: b, k, m }); });
    const out = [], used = new Set(); for (const m of order || [0, 1, 3, 2, 1, 0, 3, 1].sort(() => Math.random() - 0.5)) { const p = pool[m].filter(q => !used.has(q.id + q.k)), q = p[Math.floor(Math.random() * p.length)]; if (q) { used.add(q.id + q.k); out.push(q); } } return out;
  }
  list.push({
    id: 'choose', title: 'اختار الحركة', site: Sites.list.a45, goal: Sites.list.a45.goal, start: at(-2.75, -26.6, -90, -90), order: null,
    brief: 'هتشوف تراك في نص ركنة، وتقول الحركة اللي بعدها. بعد ما تختار، التراك هيعملها قدامك.', rule: 'بص على ديل المقطورة الأول، وبعدين وش الجرار.',
    enter(C) { Object.assign(C.S, { qs: questions(this.order), r: 0, right: 0, mixed: {} }); this.round(C); },
    round(C) {
      const S = C.S, o = S.qs[S.r], p = S.p = Plans.make(o.id, o.blind), st = p.steps[o.k]; S.play = null; C.lot(p.site, p.goal); C.begin(o.k ? p.path.pts[p.path.ends[o.k - 1]] : p.start, o.k ? p.steps[o.k - 1].wheel : 0); S.gear = st.dir; S.sweep = false; C.count(S.r + 1, S.qs.length); if (!S.r || this.quiet) C.speak(C.talk.DRILL.next); C.show('الخطوة الجاية إيه؟', 'idle', 'اختار من تحت', 0, null);
      C.ask([['اكسر', 'i-break', 0, 'لف عكس ناحيتها'], ['اتبع', 'i-follow', 1, 'لف ناحيتها'], ['اعدل وارجع', 'i-down', 2, 'الطارة في النص'], ['اسحب لقدام', 'i-up', 3, 'فك الكسرة']], v => {
        const yes = v === o.m, c = MIX[`${o.m}>${v}`]; if (yes) S.right++; else if (c) S.mixed[c] = `اخترت «${NAME[v]}» والصح «${NAME[o.m]}»`; if (this.quiet) { C.show('اتسجلت', 'idle', 'اللي بعدها', 0, null, 'i-ok'); C.after(0.45, () => this.next(C)); return null; }
        C.chime(yes ? 'ok' : 'bad'); C.tell([yes ? C.talk.DRILL.yes : C.talk.DRILL.no[o.m], C.talk.go(p, st)], 2); C.show(Words.turn(st.wheel), yes ? 'ok' : 'over', yes ? 'صح' : `الصح: ${NAME[o.m]}`, 0, null); C.sub(Words.why(p, st)); S.play = { p, k: o.k, t: 0 }; S.sweep = true; return o.m; }, 2);
    },
    next(C) { const S = C.S, N = S.qs.length; C.sub(''); if (++S.r < N) return this.round(C); const n = S.right; C.finish({ stars: n === N ? 3 : n >= N * 0.7 ? 2 : 1, score: 10 * n / N, found: S.mixed, tested: ['nopull'], title: `${n} من ${N}`, text: n === N ? 'بتقرا الركنة قبل ما تتحرك. ده اللي بيفرق المحترف.' : 'الديل بعيد عن الباكية؟ اكسر. الديل داخلها والجرار بره؟ اتبع. الاتنين خط واحد؟ اعدل. الكسرة قربت تقفل أو داخل على جارك؟ لقدام.' }); },
    tick(dt, C) {
      const S = C.S; if (!S.play) return; const { p, k } = S.play, st = p.steps[k], from = k ? p.path.ends[k - 1] : 0, to = p.path.ends[k]; S.play.t += dt; S.play.i = S.play.i || from; const w = Rig.advise(p.path, Math.min(to - 1, S.play.i), S.q);
      if (Math.abs(S.wheel - w) > 3) { S.wheel += Math.max(-700 * dt, Math.min(700 * dt, w - S.wheel)); C.dirty(); } else { const n = Math.min(to - S.play.i, Math.max(1, Math.round(dt * 11 / Rig.DS))); for (let i = 0; i < n; i++) Rig.step(S.q, st.dir * Rig.DS, S.wheel = Rig.advise(p.path, Math.min(to - 1, S.play.i + i), S.q)); S.play.i += n; C.dirty(); }
      if (S.play.i >= to || S.play.t > 7) { S.play = null; C.after(1.3, () => this.next(C)); }
    },
  });
  return { list };
})();
