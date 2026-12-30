// course.js: the seven stages, and for every exercise what it teaches and how hard it is. Everything is open from the start.
const Course = (() => {
  const STAGES = [
    { short: 'إيدك', name: 'إيدك ورجلك', when: 'قبل أي ركنة: الطارة والديل والفرامل', ids: ['turn', 'hand', 'stop'] },
    { short: 'أساس', name: 'الحركة الأساسية', when: 'الرجوع المستقيم والكسرة والمرايات', ids: ['straight', 'three', 'when', 'hold', 'mirror'] },
    { short: 'بداية', name: 'الديل يقف فين؟', when: 'أهم دقيقة: الركنة بتتكسب قبل ما ترجع', ids: ['where', 'mark', 'count', 'look'] },
    { short: 'زوايا', name: 'ركنات بزاوية', when: 'لما تركن في تراك ستوب', ids: ['a45', 'a60', 'sight', 'photo', 'striped'] },
    { short: 'رصيف', name: 'أرصفة 90 درجة', when: 'لما تروح مخزن تحمّل أو تنزّل', ids: ['dock', 'dockt', 'street'] },
    { short: 'نقل', name: 'نقل وركن بالطول', when: 'offset وparallel زي تمارين الـ CDL', ids: ['offset', 'parallel'] },
    { short: 'إنقاذ', name: 'لما تبوظ منك', when: 'تصلّح الركنة بدل ما تبدأ من الأول', ids: ['pull', 'shift', 'jack', 'choose'] },
  ];
  const INFO = { // [what it teaches (follows the word "بيعلمك"), 1 easy .. 3 hard, picture of the skill]
    turn: ['تجيب الدرجة المطلوبة بالظبط، حتى من غير ما تبص', 1, 'i-wheel'], hand: ['تودي الديل يمين أو شمال وانت راجع من غير لخبطة', 1, 'i-wheel'], stop: ['تقف والديل قبل الرصيف بقدم واحد', 1, 'i-foot'],
    straight: ['تلحق الديل أول ما يسرح وترجع على خط واحد', 1, 'i-park'], three: ['التلات حركات اللي كل ركنة مبنية عليهم', 1, 'i-park'], when: ['تكسر وتتبع وتعدل في اللحظة الصح', 2, 'i-clock'], hold: ['تمسك المقطورة على زاوية من غير ما تقفل منك', 3, 'i-wheel'], mirror: ['تعرف الديل سارح فين من المرايات بس', 2, 'i-eye'],
    where: ['تعرف الديل يقف فين وعلى أساس إيه', 1, 'i-pin'], mark: ['تحط الديل على علامته قبل ما تلف', 1, 'i-pin'], count: ['تعد الباكيات من شباكك وتقف صح', 2, 'i-pin'], look: ['تتأكد من المراية إن ديلك في مكانه', 2, 'i-eye'],
    a45: ['تركن بين تراكين في التراك ستوب', 2, 'i-park'], a60: ['تعدّي جارين بدل جار لما الباكية تبقى أعدل', 2, 'i-park'], sight: ['تجهّز وانت طالع وتدخل باكية أحدّ من العادي', 2, 'i-park'], photo: ['تدخل ناحية مش شايفها والمقطورة مكسورة', 3, 'i-park'], striped: ['تقلب الكسرة من ناحية لناحية وتدخل', 3, 'i-park'],
    dock: ['تدخل باب التحميل في ساحة واسعة', 2, 'i-park'], dockt: ['تدخل باب التحميل والساحة ضيقة قدامك', 3, 'i-park'], street: ['تدخل ممر بين مبنيين من الشارع', 3, 'i-park'],
    offset: ['تنقل التريلا للحارة اللي جنبك وانت راجع', 2, 'i-park'], parallel: ['تركن بالطول بين تراكين جنب الرصيف', 3, 'i-park'],
    pull: ['تصلّح مقطورة داخلة على جارك بسحبة لقدام', 2, 'i-park'], shift: ['تبعد عن جارك لما تبقى لازق فيه جوه الباكية', 2, 'i-park'], jack: ['تفك الكسرة قبل ما الجرار يخبط المقطورة', 2, 'i-park'], choose: ['تبص على التراك وتعرف الخطوة الجاية إيه', 2, 'i-eye'],
  };
  const HARD = ['', 'سهل', 'وسط', 'صعب'], ORDER = STAGES.flatMap(s => s.ids);
  const item = id => Drills.list.find(d => d.id === id) || Plans.list.find(p => p.id === id), teach = id => INFO[id][0], hard = id => INFO[id][1], icon = id => INFO[id][2], number = id => ORDER.indexOf(id) + 1, stageOf = id => STAGES.findIndex(s => s.ids.includes(id));

  // The placement test: nine short parts, no hints, about six minutes.
  const EXAM = [
    { id: 'hand', skill: 'side', name: 'الديل يروح فين', how: 'هيتقالك ناحية. لف الطارة، ودوس بنزين وارجع.', set: { rounds: [[1, -90], [-1, -90], [1, 90]] } },
    { id: 'turn', skill: 'wheel', name: 'دقة الطارة', how: 'العداد متغطي. لف على الدرجة المكتوبة وسيب إيدك.', set: { rounds: [180, -360, 270], blind: 0 } },
    { id: 'stop', skill: 'stop', name: 'الوقفة', how: 'ارجع، واقف والديل قبل الرصيف بقدم. من غير أرقام.', set: { rounds: [[28, false], [38, false]] } },
    { id: 'mirror', skill: 'mirror', name: 'المرايات', how: 'بص في المرايات وقول الديل سارح فين.', set: { rounds: [10, -5, 0, -12] } },
    { id: 'hold', skill: 'bend', name: 'ثبات الكسرة', how: 'العداد هيقيس الكسرة. خلي الإبرة في الأخضر وانت راجع.', set: { rounds: [30], len: 60 } },
    { id: 'when', skill: 'time', name: 'التوقيت', how: 'التراك بيرجع لوحده. دوس الزرار في اللحظة الصح.', set: { rounds: [['break', 1], ['follow', 1], ['set', 1]] } },
    { id: 'count', skill: 'start', name: 'البداية', how: 'عدّي باكيتك وعدّ من شباكك، واقف والديل على علامته.', set: { rounds: [['a45', false, 0, 'top'], ['a45', false, 5, 'top']] } },
    { id: 'choose', skill: 'time', name: 'القرار', how: 'بص على التراك وقول الخطوة الجاية إيه.', set: { order: [3, 1, 2] } },
    { id: 'a45', skill: 'park', name: 'ركنة كاملة', how: 'اركن في الباكية الزرقا بطريقتك. معاك دقيقتين.', park: true, time: 120 },
  ];
  return { STAGES, ORDER, HARD, EXAM, item, teach, hard, icon, number, stageOf };
})();
