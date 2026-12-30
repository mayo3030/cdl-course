// words.js: turns a step into what the coach says. One place for every phrase, so the screen and the voice always agree.
const Words = (() => {
  const side = w => w > 0 ? 'يمين' : 'شمال', LAPS = ['', 'ربع لفة', 'نص لفة', 'تلات تربع لفة', 'لفة كاملة', 'لفة وربع', 'لفة ونص'];
  const lap = w => LAPS[Math.round(Math.abs(w) / 90)] || 'سنة صغيرة';
  const feet = n => n === 1 ? 'قدم واحد' : n === 2 ? 'قدمين' : n >= 3 && n <= 10 ? `${n} أقدام` : `${n} قدم`;
  const place = p => p.id === 'offset' ? 'الحارة' : p.id === 'parallel' ? 'المكان الفاضي' : p.dock ? 'الباب' : 'الباكية';
  const row = p => p.id === 'street' ? 'المبنى' : p.dock ? 'الأرصفة' : 'الباكيات';

  const spots = n => n === 1 ? 'باكية واحدة' : n === 2 ? 'باكيتين' : n <= 10 ? `${n} باكيات` : `${n} باكية`;
  function find(p, more) { // how the driver knows he has gone far enough past his spot. more = the whole reason, for the caption
    const id = p.id, door = p.dock ? 'باب' : 'باكية';
    if (id === 'a45') return more ? 'عدّ من شباكك وانت طالع. بعد خامس باكية بسنة الديل يبقى بين أول جار وتاني جار.' : 'اطلع وعدّ 5 باكيات بعد مكانك';
    if (id === 'a60') return more ? 'عدّ من شباكك وانت طالع. بعد سادس باكية بسنة الديل يبقى قدام تاني جار.' : 'اطلع وعدّ 6 باكيات بعد مكانك';
    if (id === 'sight') return more ? 'هنا في تحضير، فبتقف بدري: شباكك بين أول جار وتاني جار، ومنها تبدأ تلف.' : 'اطلع لحد ما شباكك يعدّي أول جار';
    if (id === 'street') return more ? 'شباكك يعدّي نص الباب بحوالي نص تريلا، 36 قدم. من هنا تبدأ تبعد.' : 'عدّي الباب بنص تريلا';
    if (id === 'parallel') return more ? 'الديل يعدّي أول المكان الفاضي بـ 5 أقدام، يعني جنب ديل التراك اللي قدام.' : 'اطلع لحد ما ديلك يعدّي المكان';
    return more ? `وش الجرار يوصل الخط اللي بعد تاني ${door}. من هنا يبدأ التحضير.` : `اطلع وعدّي ${p.dock ? 'بابين' : 'باكيتين'} ونص بعد مكانك`;
  }
  const turn = w => Math.abs(w) < 5 ? 'رجّع الطارة للنص' : `هات الطارة ${side(w)} على ${Math.abs(Math.round(w))} درجة`;
  function until(p, s) { // what the driver will see when it is time to stop
    const n = Math.round(Math.abs(s.bend));
    const flips = Math.abs(s.bend0) > 8 && s.bend0 * s.bend < 0;
    if (s.cue === 'count') return `مستقيم. ${find(p, true)}`;
    return { bend: flips ? `لحد ما الكسرة تتقلب وتوصل ${n} درجة` : `لحد ما الكسرة توصل ${n} درجة`, line: `لحد ما الجرار والمقطورة يبقوا ${n > 5 ? 'تقريبًا ' : ''}خط واحد`, in: p.id === 'offset' ? 'لحد ما الجرار كله يدخل الحارة' : 'لحد ما وش الجرار يدخل من باب الباكية', touch: 'لحد ما الديل يوصل لكاوتش الرصيف',
      dist: `حوالي ${feet(Math.round(s.len))}`, mouth: `لحد ما الديل يوصل باب ${p.dock ? 'الرصيف' : 'الباكية'}`, away: `لحد ما وش الجرار يبعد عن ${row(p)}`, pass: `لحد ما الديل يعدي ${place(p)}`, flip: 'لحد ما الكسرة تتقلب الناحية التانية', mark: 'لحد العلامة' }[s.cue];
  }
  function aim(p, s) { // the same thing in as few words as the screen on the dash can hold
    const n = Math.round(Math.abs(s.bend)), at = place(p), go = s.dir < 0 ? 'ارجع' : 'اطلع', flips = Math.abs(s.bend0) > 8 && s.bend0 * s.bend < 0;
    if (s.cue === 'count') return find(p);
    return { bend: flips ? `${go} لحد ما الكسرة تتقلب لـ ${n}` : `${go} لحد ما الكسرة توصل ${n} درجة`, line: `${go} لحد ما يبقوا خط واحد`, in: `${go} لحد ما تدخل ${at}`, touch: `${go} لحد الرصيف`, dist: `${go} حوالي ${feet(Math.round(s.len))}`, mouth: `${go} بالديل لباب الباكية`, away: `${go} وابعد عن ${row(p)}`, pass: `${go} لحد ما الديل يعدي ${at}`, flip: `${go} لحد ما الكسرة تتقلب`, mark: `${go} مستقيم لحد العلامة` }[s.cue];
  }
  function why(p, s) { // tail and bottom hand go to the side opposite the wheel when backing
    const t = side(-s.wheel), at = place(p);
    if (s.why === 'find') return find(p, true);
    return { live: 'الديل سرح ناحية؟ لف نفس الناحية سنة.', break: `البرتقاني هيروح ${t}، والديل يدخل معاه.`, follow: 'الجرار بيلف وييجي قدام المقطورة، والكسرة بتقفل.', set: `المقطورة باصة على ${at}. مستقيم وبالراحة.`,
      open: `ابعد عن ${row(p)} عشان تاخد مكان تلف فيه.`, ready: 'هتبدأ الرجوع والكسرة بدأت خلاص.', pass: 'بتسيب مسافة للديل يلف فيها.', near: 'مسافة صغيرة تقرّب الديل قبل ما تكسر.', unwind: 'المقطورة بتمشي وراك، فالكسرة بتصغر.', flip: 'الكسرة هتتقلب وتيجي ناحية شباكك.',
      more: 'بتزوّد الكسرة سنة قبل الدخول.', grow: 'الطارة في النص، والكسرة بتكبر لوحدها.', hold: 'عكست الطارة، فالكسرة ثبتت والمقطورة بتلف.', cross: 'الجرار بيدخل ورا المقطورة، والكسرة بتتقلب.', tuck: 'وش الجرار بيدخل الصف والمقطورة بتتعدل.', tidy: 'المقطورة بتتعدل ورا الجرار.',
      line: `وش الجرار بييجي على خط نص ${at}.`, back: `الجرار بيرجع لاتجاه ${at}، بس على خط النص.`, redo: 'بتاخد الخط من جديد، والمقطورة بتتعدل وراك.', again: 'نفس الركنة، بس من مكان صح.', lead: 'نوصل لنفس العلامة، وبعدها نكمّل زي ما كنا.' }[s.why];
  }
  // while the mentor sits beside the driver: what to do with the wheel, and what the truck is busy with
  const order = w => Math.abs(w) < 5 ? 'عدّل الطارة' : `لف ${side(w)} ${Talk.lap(w)}`, more = j => j.is === 'over' ? 'زيادة، رجّع شوية' : j.is === 'other' || j.left > 200 ? `كمّل ${side(j.turn)}` : `كمان شوية ${side(j.turn)}`;
  const DOING = { break: 'الديل بيدخل', follow: 'الجرار بيلحق الديل', set: 'راجعين على مهلنا', open: 'بنبعد وش الجرار', ready: 'المقطورة بتميل ورانا', pass: 'كمّل لقدام', near: 'بنقرّب الديل', unwind: 'الكسرة بتتفك', flip: 'الكسرة بتتقلب', more: 'الكسرة بتزيد', grow: 'سيبها تكبر لوحدها', hold: 'ماسكين الكسرة', cross: 'الجرار بيعدّي ورا الديل', tuck: 'وش الجرار داخل الصف', tidy: 'المقطورة بتتعدل', line: 'بناخد خط النص', back: 'بنتعدل على الخط', live: 'ارجع مستقيم', redo: 'اطلع مع الأخضر', again: 'ارجع مع الأخضر', lead: 'رايحين للعلامة' };
  const COUNTING = { a45: 'عد معايا خمسة', a60: 'عد معايا ستة', sight: 'اطلع لأول جار', dock: 'عدّي بابين ونص', dockt: 'عدّي بابين ونص', street: 'عدّي الباب', parallel: 'عدّي المكان الفاضي' }, doing = (p, s) => s.why === 'find' ? COUNTING[p.id] || find(p) : DOING[s.why] || DOING.set, pace = () => 'على مهلك', next = w => Math.abs(w) < 5 ? 'الجاية: عدّل' : `الجاية: ${side(w)}`;
  const short = { find: 'عدّ ووقّف', break: 'اكسر', follow: 'اتبع', set: 'اعدل', cross: 'اقلب', hold: 'ثبّت', more: 'اكسر', grow: 'سيبها تكسر', near: 'قرّب', tuck: 'اتبع', open: 'افتح', ready: 'جهّز', pass: 'عدّي', unwind: 'فك', flip: 'فك واقلب', line: 'خد الخط', back: 'اعدل الجرار', tidy: 'افرد', live: 'امشي مستقيم', redo: 'اطلع', again: 'ارجع', lead: 'للعلامة' };

  // Where the wheel is compared with where it should be: the heart of the gauge. 'ok' | 'low' | 'over' | 'other'
  function judge(wheel, want, tol) {
    if (Math.abs(wheel - want) <= tol) return { is: 'ok', left: 0, turn: 0 };
    const left = Math.max(5, Math.round(Math.abs(want - wheel) / 5) * 5), turnTo = Math.sign(want - wheel);
    if (Math.abs(want) < 5) return { is: 'low', left, turn: turnTo };
    const along = wheel * Math.sign(want); return { is: along > Math.abs(want) ? 'over' : along < -tol ? 'other' : 'low', left, turn: turnTo };
  }
  const verdict = j => j.is === 'ok' ? 'مظبوط' : j.is === 'over' ? `زيادة ${j.left}، رجّع` : j.is === 'other' ? `لف ${side(j.turn)} ${j.left}` : `ناقص ${j.left} ${side(j.turn)}`;
  return { order, more, doing, pace, next, side, lap, feet, spots, place, find, turn, until, aim, why, short, judge, verdict };
})();
if (typeof module !== 'undefined') module.exports = Words;
