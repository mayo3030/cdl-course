// plans.js: every parking situation. A step = [direction, wheel degrees (+ right), feet, cue, reason].
// The numbers were searched for and tuned in this same simulator: following them parks the rig without touching anything.
// Situations are written for the driver's side; the page mirrors them for the blind side: {R} and {L} in a text swap with it.
if (typeof require !== 'undefined' && typeof Sites === 'undefined') { globalThis.Rig = require('./rig.js'); globalThis.Sites = require('./sites.js'); }
if (typeof require !== 'undefined' && typeof Setup === 'undefined') globalThis.Setup = require('./setup.js');
const Plans = (() => {
  const D = Math.PI / 180, F = 1, R = -1, at = (x, y, a, b) => ({ x, y, a: a * D, b: b * D });
  const list = [
    { id: 'straight', both: false, title: 'ارجع مستقيم', line: 'أول حاجة قبل أي ركنة', site: 'lane', tol: 3.2, calm: 2.5, live: true, start: at(-1.1, -46, -90, -92), ideal: at(0, -46, -90, -90),
      brief: 'المقطورة بتسرح دايمًا. لما الديل يسرح ناحية، لف الطارة نفس الناحية بشوية، وأول ما يبدأ يرجع عدّلها.', rule: 'الديل سرح يمين؟ لف يمين. سرح شمال؟ لف شمال.',
      steps: [[R, 0, 93, 'in', 'live']] },
    { id: 'three', both: true, title: 'اكسر، اتبع، اعدل', line: 'التلات حركات اللي في كل ركنة', site: 'wide', tol: 2.6, start: at(1.5, -31.4, -90, -90),
      brief: 'اكسر: لف عكس ناحية الباكية فالديل يدخل عليها. اتبع: لف ناحيتها فالجرار ييجي قدام المقطورة. اعدل: الطارة في النص وارجع.', rule: 'اكسر، اتبع، اعدل.',
      steps: [[R, 540, 13.5, 'bend', 'break'], [R, -360, 49, 'line', 'follow'], [R, 0, 53.75, 'in', 'set']] },

    { id: 'a45', both: true, title: 'ركنة 45 درجة', line: 'أشهر ركنة في التراك ستوب', site: 'a45', start: at(-2.75, -26.6, -90, -90),
      brief: 'عدّي الباكية واقف والديل بعد أول جار: ركنه على خط نص الجار ده. بعدها لفة كاملة عكسها، ولفة كاملة ناحيتها، وعدّل.', rule: 'البداية المظبوطة نص الركنة.',
      steps: [[R, 360, 20.5, 'bend', 'break'], [R, -360, 46.25, 'line', 'follow'], [R, 0, 47, 'in', 'set']] },
    { id: 'a60', both: true, title: 'ركنة 60 درجة', line: 'باكية أقرب للعدلة', site: 'a60', start: at(-1.75, -25, -90, -90),
      brief: 'نفس التلات حركات بتاعة الـ 45، بس المقطورة لازم تلف أكتر، فالديل بيقف قدام تاني جار مش بعد الأول.', rule: 'الباكية أعدل؟ عدّي أكتر.',
      steps: [[R, 360, 22.5, 'bend', 'break'], [R, -360, 58, 'line', 'follow'], [R, 0, 38.25, 'in', 'set']] },
    { id: 'sight', both: true, title: 'باكية مايلة 66 درجة', line: 'باكية صورتك لما تيجيلها من الاتجاه السهل', site: 'back', start: at(12.25, 43, -90, -90),
      brief: 'هنا في تحضير قبل الرجوع: وش الجرار يبعد عن الباكيات، وبعدين يرجع. ده بيخلي الكسرة تبدأ من قبل ما ترجع.', rule: 'حضّر وانت طالع، هترجع وانت مرتاح.',
      steps: [[F, 180, 41.25, 'away', 'open'], [F, -360, 26.5, 'pass', 'ready'], [R, 360, 11, 'bend', 'break'], [R, -360, 56.75, 'line', 'follow'], [R, 0, 56.25, 'in', 'set']] },
    { id: 'photo', both: false, mine: true, mid: true, title: 'موقف صورتك', line: 'blind side ومن نفس وقفتك في الصورة', site: 'photo', start: at(0, 0, -90, -130.2),
      brief: 'المقطورة مكسورة 40 درجة ولسه محتاجة 74. لو كملت رجوع هتعدي من جارك على نص قدم. سحبة واحدة لقدام بتخليها حوالي قدم.', rule: 'سحبة، مستقيم سنة، اكسر، اتبع، اعدل.',
      steps: [[F, -180, 59.75, 'line', 'unwind'], [R, 0, 17, 'dist', 'near'], [R, -360, 47.25, 'mouth', 'break'], [R, 420, 70, 'line', 'follow'], [R, 0, 28.5, 'in', 'set']] },
    { id: 'striped', both: false, mine: true, mid: true, title: 'الباكية المخططة', line: 'الصفرا والسودا اللي على شمالك في الصورة', site: 'photo', goal: 'goal2', start: at(0, 0, -90, -130.2),
      brief: 'الديل دلوقتي رايح يمين والباكية شمال، فلازم سحبة طويلة تقلب الكسرة ناحية شباكك الأول.', rule: 'وانت راجع والطارة في النص، الكسرة بتكبر لوحدها. استغلها.',
      steps: [[F, -270, 67, 'flip', 'flip'], [R, 270, 10.5, 'dist', 'more'], [R, -360, 52.5, 'dist', 'follow'], [R, 0, 49.75, 'mouth', 'grow'], [R, -440, 53.25, 'line', 'follow'], [R, 0, 36, 'in', 'set']] },

    { id: 'dock', both: true, title: 'رصيف 90 درجة', line: 'تحميل وتنزيل في ساحة واسعة', site: 'd90', dock: true, start: at(-5.85, 20.3, -90, -90),
      brief: 'هنا المقطورة لازم تلف ربع دايرة كاملة. التحضير وانت طالع بيعمل تلت اللفة، والرجوع بيكمّلها.', rule: 'كل لفة هنا لفة كاملة: {R}، {L}، {R}، {L}، وبعدين النص.',
      steps: [[F, 360, 33.75, 'away', 'open'], [F, -360, 25.25, 'pass', 'ready'], [R, 360, 16.5, 'bend', 'break'], [R, -360, 59.75, 'line', 'follow'], [R, 0, 28, 'touch', 'set']] },
    { id: 'dockt', both: true, title: 'رصيف في ساحة ضيقة', line: 'الصف اللي قصادك قريب منك', site: 'd90t', dock: true, start: at(-6.1, 19.55, -90, -90),
      brief: 'نفس الرصيف بس المسافة للصف اللي قصاده أقل 22 قدم، فوش الجرار ملوش مكان يطوّح فيه. الكسرة بتتعمل على مرحلتين.', rule: 'مكان ضيق؟ كسرة أصغر على مسافة أطول.',
      steps: [[F, 360, 25.75, 'away', 'open'], [F, -180, 41.25, 'pass', 'ready'], [R, 180, 22.5, 'bend', 'break'], [R, -180, 19, 'dist', 'hold'], [R, -360, 47, 'line', 'follow'], [R, 0, 24, 'touch', 'set']] },
    { id: 'street', both: true, title: 'باب على الشارع', line: 'ممر بين مبنيين وعربيات راكنة', site: 'street', dock: true, start: at(-2.35, 0.8, -90, -90),
      brief: 'الباب جوه ممر ضيق. في الحقيقة استنى الشارع يفضى، وخلي حد يوقفلك، وانزل بُص قبل ما تبدأ.', rule: 'ابعد عن المبنى الأول، وبعدين اكسر.',
      steps: [[F, 180, 15.5, 'away', 'open'], [F, 0, 39, 'pass', 'pass'], [R, 360, 26.5, 'bend', 'break'], [R, -360, 71.75, 'line', 'follow'], [R, 0, 34, 'touch', 'set']] },

    { id: 'offset', both: true, title: 'من حارة لحارة', line: 'offset زي اختبار الـ CDL', site: 'offset', start: at(6.15, -108.15, -90, -90),
      brief: 'هترجع من حارتك للحارة اللي جنبها من غير ما تلمس الأقماع. كلها نص لفات وعلى الهادي.', rule: 'نص لفة رايح، نص لفة راجع.',
      steps: [[R, 180, 17.5, 'bend', 'break'], [R, -180, 52, 'bend', 'cross'], [R, 180, 33.5, 'line', 'follow'], [R, 0, 61.75, 'in', 'set']] },
    { id: 'parallel', both: true, title: 'جنب الرصيف', line: 'parallel بين تراكين', site: 'parallel', start: at(6.75, -69.5, -90, -90),
      brief: 'المكان أطول من التريلا بحوالي 23 قدم. اقف جنب التراك اللي قدام، وادخل بالديل الأول وبعدين لمّ الجرار وراه.', rule: 'الديل يدخل، الجرار يلم، وسحبة صغيرة تعدّل.',
      steps: [[R, 180, 25.25, 'bend', 'break'], [R, -360, 35.5, 'bend', 'cross'], [R, 270, 33, 'dist', 'tuck'], [F, 0, 10.5, 'line', 'tidy']] },

    { id: 'pull', both: true, mid: true, title: 'داخلة معووجة', line: 'لو كملت رجوع هتخبط بعد 7 قدم', site: 'a45', start: at(-3.14, 32.42, -47, -53),
      brief: 'الديل رايح على جارك. متكملش: وانت طالع لقدام المقطورة بتمشي ورا الجرار وبتتعدل لوحدها.', rule: 'ودّي وش الجرار على خط نص الباكية، وعدّله، وارجع.',
      steps: [[F, 270, 11.5, 'dist', 'line'], [F, -270, 11.75, 'line', 'tidy'], [R, 0, 70, 'in', 'set']] },
    { id: 'shift', both: true, mid: true, title: 'لازق في جارك', line: 'جوه الباكية ومستقيم، بس على جنب', site: 'a45', start: at(-34.89, 66.71, -45, -45),
      brief: 'مفيش طريقة تزق المقطورة على جنب. لازم تطلع لقدام، تنقل الخط، وترجع في النص.', rule: 'اطلع بعيد كفاية عشان المقطورة تتعدل وراك.',
      steps: [[F, 90, 24.25, 'dist', 'line'], [F, -90, 40.75, 'dist', 'back'], [F, 180, 8.25, 'line', 'tidy'], [R, 0, 73, 'in', 'set']] },
    { id: 'jack', both: true, mid: true, title: 'الكسرة كبرت منك', line: '68 درجة وقربت تقفل', site: 'jam', start: at(15.5, 4.5, -145, -77),
      brief: 'لو رجعت كمان الجرار هيدخل في المقطورة. فكّها لقدام الأول، وبعدين ابدأ الركنة من جديد.', rule: 'بعد 70 درجة، لقدام وبس.',
      steps: [[F, 180, 46, 'dist', 'unwind'], [R, 450, 22.25, 'bend', 'break'], [R, -450, 50.25, 'line', 'follow'], [R, 0, 62.5, 'in', 'set']] },
  ];

  // Build one situation, mirrored when blind = true. Adds what the driver will see at the end of each step.
  const made = {};
  // full = start at the way in, before the spot, so finding the mark is part of the job
  function make(id, blind, full) { full = !!full && Setup.has(id); const k = id + (blind ? '-b' : '') + (full ? '+' : ''); return made[k] || (made[k] = build(id, blind, full)); }
  function build(id, blind, full) {
    const p = list.find(x => x.id === id), raw = Sites.list[p.site], flip = blind && p.both, site = flip ? Sites.mirror(raw) : raw, m = flip ? -1 : 1, q0 = q => flip ? Sites.flipQ(q) : q;
    const word = t => t.replace(/\{([RL])\}/g, (_, c) => (c === 'R') !== !!flip ? 'يمين' : 'شمال');
    const steps = p.steps.map(([dir, wheel, len, cue, why]) => ({ dir, wheel: wheel * m, len, cue, why })), mark = q0(p.start), run = full ? Setup.info(id).run : 0, start = { ...mark, x: mark.x - run * Math.cos(mark.a), y: mark.y - run * Math.sin(mark.a) }; if (full) steps.unshift({ dir: F, wheel: 0, len: run, cue: 'count', why: 'find', fast: true });
    const ideal = p.ideal ? q0(p.ideal) : start, path = Rig.compile(ideal, steps, p.calm || 1);
    steps.forEach((s, k) => { s.end = path.pts[path.ends[k]]; s.bend = Rig.bend(s.end) / D; s.bend0 = Rig.bend(k ? path.pts[path.ends[k - 1]] : ideal) / D; });
    return { ...p, brief: word(p.brief), rule: word(p.rule), blind: !!flip, site, goal: site[p.goal || 'goal'], solids: Sites.solids(site), start, mark, full, steps, path };
  }
  return { list, make };
})();
if (typeof module !== 'undefined') module.exports = Plans;
