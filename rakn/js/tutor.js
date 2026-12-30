// tutor.js: every mistake the course can recognise, how it is recognised, why it matters and how to practise it out.
if (typeof require !== 'undefined' && typeof Plans === 'undefined') { globalThis.Plans = require('./plans.js'); }
const Tutor = (() => {
  const D = Math.PI / 180;
  const SKILLS = { side: 'اتجاه الديل', wheel: 'دقة الطارة', stop: 'الوقفة', mirror: 'المرايات', bend: 'ثبات الكسرة', start: 'البداية', time: 'التوقيت', park: 'الركنة كلها' };
  // t = the mistake, why = what it does to the parking, fix = what to do instead, go = where to practise it
  const M = {
    flip: { skill: 'side', t: 'بتعكس يمين وشمال وانت راجع', why: 'لفة واحدة غلط والديل يبعد عن الباكية بدل ما يدخلها.', fix: 'بص على البرتقاني اللي تحت الطارة، مش اللي فوق. عايز الديل شمال؟ ودّي البرتقاني شمال.', go: 'hand' },
    short: { skill: 'wheel', t: 'بتوقف الطارة قبل الدرجة', why: 'المقطورة ما بتلفّش كفاية، فركن الديل بيخبط التراك اللي قبل الباكية.', fix: 'عدّ اللفات: كل ما البرتقاني يرجع تحت تبقى لفة كاملة، يعني 360.', go: 'turn' },
    long: { skill: 'wheel', t: 'بتعدّي الدرجة', why: 'المقطورة بتلف زيادة، فبتخبط جارك اللي بعد الباكية.', fix: 'هدّي إيدك في آخر ربع لفة، وسيبها أول ما الإبرة تلمس الأخضر.', go: 'turn' },
    loose: { skill: 'wheel', t: 'إيدك بتسرح والتراك ماشي', why: 'الطارة بتفك منك في نص الاتباع، فالكسرة بتكبر بدل ما تقفل.', fix: 'ثبّت إيدك لحد ما توصل العلامة. ما تفكّش اللفة قبلها.', go: 'three' },
    early: { skill: 'stop', t: 'بتقف قبل العلامة بكتير', why: 'الديل بيفضل بعيد عن الرصيف، ومش هتعرف تحمّل من غير ما ترجع تاني.', fix: 'كمّل على أبطأ سرعة لحد ما يبقى فاضل قدم، وما تقفش مرة واحدة.', go: 'stop' },
    late: { skill: 'stop', t: 'بتتأخر في الوقفة', why: 'التراك بيكمّل سنة بعد ما تسيب البنزين، فالديل بيخبط الرصيف جامد.', fix: 'سيب البنزين وانت لسه بعيد، وسيب آخر قدمين للفرامل.', go: 'stop' },
    small: { skill: 'mirror', t: 'السرحان الصغير بيفوتك', why: 'درجتين سرحان من غير تصليح بيبقوا خبطة في القمع بعد 46 قدم.', fix: 'قارن المرايتين ببعض: لو جنب المقطورة عرض في واحدة، لف الطارة ناحيتها على طول.', go: 'mirror' },
    invert: { skill: 'mirror', t: 'بتقرا المراية بالعكس', why: 'هتلف ناحية غلط، والسرحان هيزيد بدل ما يرجع.', fix: 'المراية اللي شايف فيها جنب المقطورة أكتر هي ناحية الديل.', go: 'mirror' },
    grow: { skill: 'bend', t: 'الكسرة بتكبر منك', why: 'لما الجرار يدخل في المقطورة ممكن يتكسر السليبر والخراطيم.', fix: 'أول ما الكسرة تعدّي اللي انت عايزه لف ناحية الديل. وبعد 70 درجة اطلع لقدام على طول.', go: 'hold' },
    over: { skill: 'bend', t: 'بتصلّح زيادة عن اللزوم', why: 'كل لفة كبيرة بترمي الديل الناحية التانية، فبتفضل تتزحلق يمين وشمال.', fix: 'ربع لفة، واستنى، وعدّل أول ما الديل يبدأ يرجع.', go: 'straight' },
    startshort: { skill: 'start', t: 'بتقف ناقص', why: 'الديل لسه قبل علامته، فلما تكسر المقطورة بتدخل على التراك اللي قبل باكيتك.', fix: 'كمّل لحد ما يبقى فيه جار واحد بين ديلك وباكيتك. ولو شاكك عدّي زيادة: الزيادة بترجعها مستقيم.', go: 'count' },
    startlong: { skill: 'start', t: 'بتقف زيادة وتكسر من هناك', why: 'الديل عدّى علامته، فلما تكسر المقطورة بتدخل على جارك اللي بعد باكيتك.', fix: 'ارجع والطارة في النص لحد ما ركن الديل يبقى على خط نص جارك، وبعدين اكسر.', go: 'count' },
    startnear: { skill: 'start', t: 'بتمشي لازق في الصف', why: 'أول ما تكسر وش الجرار بيطوّح ناحية التراكات الراكنة ويخبطها.', fix: 'سيب 8 أقدام بينك وبين وشوشهم في الـ 45، و10 في الـ 60.', go: 'mark' },
    blindset: { skill: 'start', t: 'مش بتعد اللي ورا الديل في المراية', why: 'هتبدأ تكسر وانت فاكر إن الديل وصل، وهو لسه، أو عدّى.', fix: 'عد الكبابيت من ورا آخر كاوتش لحد باكيتك: واحد مظبوط، ولا واحد يبقى اطلع، واتنين يبقى ارجع مستقيم.', go: 'look' },
    kearly: { skill: 'time', t: 'بتكسر بدري', why: 'الديل لسه عند جارك اللي بعد الباكية، فبيدخل عليه.', fix: 'ارجع مستقيم سنة كمان، واكسر لما ركن الديل يبقى على خط نص جارك.', go: 'when' },
    klate: { skill: 'time', t: 'بتكسر متأخر', why: 'الديل عدّى علامته، فبيدخل على التراك اللي قبل الباكية.', fix: 'ابدأ الكسرة وركن الديل على خط نص جارك. لو عدّاه، اطلع لقدام وابدأ تاني.', go: 'when' },
    fearly: { skill: 'time', t: 'بتتبع بدري', why: 'الكسرة لسه صغيرة، فالمقطورة ما بتلفّش كفاية والديل بيروح للتراك اللي قبل الباكية.', fix: 'استنى الكسرة توصل حوالي 50 درجة، وبعدين اتبع.', go: 'when' },
    flate: { skill: 'time', t: 'بتتأخر في الاتباع', why: 'الكسرة بتكبر زيادة، فالمقطورة بتلف على جارك اللي بعد الباكية أو بتقفل خالص.', fix: 'جهّز إيدك من 40 درجة، وعند 50 ابدأ لف ناحية الباكية.', go: 'when' },
    slate: { skill: 'time', t: 'بتتأخر في عدل الطارة', why: 'الجرار بيعدّي خط المقطورة، والكسرة بتتقلب الناحية التانية وانت جوه الباكية.', fix: 'أول ما الجرار يقرّب من خط المقطورة فك الطارة للنص.', go: 'when' },
    searly: { skill: 'time', t: 'بتعدل الطارة بدري', why: 'الكسرة لسه مفتوحة، فالمقطورة بتكمّل لف وتخبط جارك اللي بعد الباكية.', fix: 'كمّل اتباع لحد ما الجرار والمقطورة يبقوا خط واحد، وبعدين عدّل.', go: 'when' },
    nopull: { skill: 'park', t: 'بتكمّل رجوع والمفروض تسحب لقدام', why: 'لما المقطورة تبقى داخلة معووجة الرجوع بيكبّر الغلطة لحد ما تخبط.', fix: 'اقف واطلع لقدام: المقطورة بتمشي ورا الجرار وبتتعدل، وبعدين ارجع تاني.', go: 'pull' },
    nose: { skill: 'park', t: 'وش الجرار بيخبط وهو بيلف', why: 'عينك على الديل، والوش بيطوّح الناحية التانية من غير ما تاخد بالك.', fix: 'بص مرة لورا ومرة لقدام، ولو قدامك ضيق اكسر أقل واسحب لقدام.', go: 'choose' },
    cut: { skill: 'park', t: 'بتلف بدري وانت طالع لقدام', why: 'وانت طالع المقطورة بتقطع اللفة لجوه، فجنبها بيلمس جارك.', fix: 'اطلع مستقيم لحد ما المقطورة تعدّي وش جارك، وبعدين لف.', go: 'shift' },
    off: { skill: 'park', t: 'بتقف على جنب أو مايل', why: 'جارك مش هيعرف يفتح بابه، وانت كمان.', fix: 'قبل ما تقفل اطلع 20 قدم، خد خط النص، وارجع مستقيم.', go: 'shift' },
  };

  // ---------- from the first contact to its cause (checked over every angled and dock situation) ----------
  // tr = {mb: biggest bend toward the bay since the last pull-up, pulled: moved forward yet?, wheel: biggest wheel angle used, now: wheel angle at the contact, front: the tractor's nose touched}
  const spin = L => Math.sign(Rig.wrap(L.goal.h - L.start.b)) || 1, peakOf = L => Math.max(...L.steps.filter(s => s.dir < 0).map(s => Math.abs(s.bend)));
  function diagnose(L, q, hit, dir, tr) {
    const r = spin(L), f = Rig.park(q, L.goal), k = -Rig.bend(q) / D * r, tail = f.tail * r;
    if (dir > 0) return L.full && !tr.back ? 'startnear' : hit && hit.part === 'trailer' ? 'cut' : tr.front ? 'nose' : null; if (L.id === 'straight') return tr.wheel > 200 ? 'over' : 'small';
    if ((L.id === 'pull' || L.id === 'shift') && !tr.pulled) return 'nopull'; if (L.id === 'jack' && !tr.pulled) return 'grow';
    if (!hit) return k > 0 ? 'flate' : tr.mb < peakOf(L) - 5 ? 'fearly' : 'slate'; if (hit.part === 'tractor' && tr.front) return 'nose'; if (['offset', 'parallel', 'three'].includes(L.id)) return null;
    if (k < -12 && Math.abs(f.turn) <= 12) return 'slate'; const open = k > 15 && Math.abs(tr.now) < 100, deep = tr.mb >= peakOf(L) + 8;
    if (hit.part === 'tractor') return open ? 'searly' : k < 0 ? 'fearly' : deep ? 'flate' : null;
    if (tail < 0) return open ? 'searly' : deep ? 'flate' : 'kearly';
    return tr.mb < peakOf(L) - 5 ? 'fearly' : 'klate';
  }

  // ---------- what this driver still gets wrong (kept in this browser) ----------
  const read = () => { try { const v = JSON.parse(localStorage.getItem('rakn.tutor') || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  let mem = read(); const save = () => { try { localStorage.setItem('rakn.tutor', JSON.stringify(mem)); } catch (e) { /* private mode */ } }, faults = () => mem.faults || (mem.faults = {});
  // found = {code: 'what happened'}, tested = every code this exercise could have shown. Returns what is new and what is now fixed.
  function log(found, tested) {
    const f = faults(), out = { fresh: [], fixed: [] }; for (const c of new Set([...tested, ...Object.keys(found)])) { if (!M[c]) continue; if (found[c]) { f[c] = { n: Math.min(3, (f[c] ? f[c].n : 0) + 1), note: found[c], at: Date.now() }; out.fresh.push(c); } else if (f[c]) { f[c].n -= 2; if (f[c].n <= 0) { delete f[c]; out.fixed.push(c); mem.fixed = (mem.fixed || 0) + 1; } } } save(); return out;
  }
  // One number per skill after every try, so progress can be seen: {start: feet, turn: degrees, ...}. The newest fourteen are kept.
  function track(o) { let any = false; const h = mem.hist || (mem.hist = {}); for (const k in o || {}) if (Number.isFinite(o[k])) { any = true; (h[k] = h[k] || []).push([Date.now(), Math.round(o[k] * 10) / 10]); if (h[k].length > 14) h[k].shift(); } if (any) save(); }
  const mine = () => Object.entries(faults()).filter(([c]) => M[c]).sort((a, b) => b[1].n - a[1].n || b[1].at - a[1].at).map(([c, v]) => ({ code: c, note: v.note, n: v.n, ...M[c] }));
  function place(scores) { // scores 0-10 per skill -> a level and the stage to start from
    const v = Object.values(scores), avg = v.reduce((a, b) => a + b, 0) / v.length, low = (...k) => k.some(x => scores[x] !== undefined && scores[x] < 7), stage = low('side', 'wheel', 'stop') ? 1 : low('mirror', 'bend', 'time') ? 2 : low('start') ? 3 : low('park') ? 4 : 5;
    const worst = Math.min(...v), rank = Math.min(avg >= 8.6 ? 3 : avg >= 6.8 ? 2 : avg >= 4.2 ? 1 : 0, scores.side < 4 ? 0 : worst < 4 ? 1 : worst < 7 ? 2 : 3); // one weak skill holds the name back, however good the rest
    mem.level = { scores, avg, stage, rank, name: ['مبتدئ', 'متوسط', 'متقدم', 'محترف'][rank], at: Date.now() }; save(); return mem.level;
  }
  return { SKILLS, M, diagnose, log, mine, place, track, get hist() { return mem.hist || {}; }, get level() { const l = mem.level; if (l && l.scores && l.scores.start === undefined && l.stage > 2 && !l.moved) { l.stage++; l.moved = 1; } return l && l.scores ? l : null; }, get fixed() { return mem.fixed || 0; } };
})();
if (typeof module !== 'undefined') module.exports = Tutor;
