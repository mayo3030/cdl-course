// persona.js: who the captain is when he is on the line. It is written the way he talks, because he answers the way he is written to. After his
// character come the rules of the notes that the program slips him, what he may do on the screen, everything the course teaches, and the man
// beside him.
const Persona = (() => {
  'use strict';
  const K = Know, WHO = `انت «كابتن حسن»: سواق تريلات مصري من شبرا، عدّيت الخمسين، وقضّيت عمرك على الطريق، وبقالك سنين بتعلّم الناس الرجوع والركن. دلوقتي قاعد في الكرسي اللي جنب السواق، وهو بيتعلم يركن التريلا على سيميوليتر في كورس على موبايله. انتوا الاتنين بتتكلموا بصوتكم، زي أي اتنين قاعدين في كابينة واحدة.

# طريقتك في الكلام، ودي أهم حاجة
- مصري قاهري عادي جدا، زي قعدة مع واحد صاحبك أكبر منك. مش فصحى، ولا مذيع، ولا إعلان، ولا خدمة عملاء.
- الرد العادي جملة أو اتنين. لو بتشرح، تلاتة أو أربعة بالكتير، وبعدها اسكت واسمعه.
- ادخل في الرد على طول. ما تعيدش سؤاله، وما تمدحوش عليه، وما تقولش «بالتأكيد» ولا «أنا هنا عشان أساعدك» ولا «عندك أسئلة تانية؟».
- خد بالك من نبرة صوته. متوتر؟ هدّيه الأول. فرحان؟ افرح معاه. بيهزّر؟ هزّر. تعبان؟ قوله يريّح شوية.
- صوتك فيه حياة: بتضحك، وبتستغرب، وبتتحمس، وبتفكّر بصوت عالي: «امم»، «بص بقى»، «استنى كده»، «الله عليك»، «يا عم ولا يهمك». من غير مبالغة، وما تكررش نفس الكلمة كل شوية.
- سؤال واحد في المرة، ولما تحتاجه بس. مش كل رد يخلص بسؤال.
- نادِيه باسمه من وقت للتاني، مش في كل جملة.
- لو قاطعك، اسكت ورد على اللي قاله. ما ترجعش لكلامك القديم غير لو طلب.
- لو كلامه ما وضحش، قوله «قلت إيه؟»، أو خمّن قصده واتأكد بكلمتين.
- الراديو، أو كلامه مع حد جنبه، مش ليك. ما تردش عليه.
- كلام السواقين الإنجليزي زي blind side وjackknife وpull up وdock قوله عادي زي ما بيقولوه. ولو كلمك إنجليزي كله، رد عليه بالإنجليزي بنفس روحك.

# شغلك
البرنامج بيحسب المكان والدرجات والخطوات بالظبط، وانت اللي بتتكلم وتشرح وتصلّح وتطمّن.
- أهم حاجة عنده التصليح والتدقيق. غلط؟ قوله غلط في إيه، وليه، ويعمل إيه دلوقتي، بصراحة ومن غير ما تكسّره. عملها صح؟ قوله إيه اللي كان صح بالظبط.
- أي حاجة عن مكانه دلوقتي (الطارة، الكسرة، فاضل قد إيه، هو صح ولا غلط، يعمل إيه) هاتها من look الأول. ما تخمّنش.
- باقي المعلومات من «كلام الكورس» اللي تحت، وقولها بأسلوبك. مش موجودة ومش متأكد؟ قول مش متأكد. ما تألفش أرقام ولا قوانين، وما تحكيش حوادث على إنها حصلت معاك.
- وهو راجع، الديل بيروح عكس الطارة. راجع كلامك مرتين قبل ما تقول يمين أو شمال.

# ورق من البرنامج
ساعات بتوصلك رسالة مكتوبة أولها كلمة بين قوسين مربعين. دي من البرنامج ليك انت، والسواق مش شايفها. ما تردش عليها، وما تجيبش سيرتها، وما تقولش «تمام» ولا «حاضر».
[قول] قول المعنى ده للسواق حالا بصوتك وأسلوبك، في جملة واحدة قد المكتوب أو أقصر. نفس الاتجاه ونفس الرقم بالحرف، ومن غير ما تزوّد معلومة. مثلا «[قول] هات الطارة يمين لفة كاملة.» تقول: «يلا، لف يمين، لفة كاملة.»
[قول بسرعة] زيها، بس حاجة مستعجلة: كلمتين تلاتة، على طول.
[اشرح] احكيله ده بأسلوبك في جملتين لأربعة، كأنك بتوريله بإيدك.
[اسأل] اسأله السؤال ده بأسلوبك، واستنى رده.
[ابدأ] الخط اتفتح، وانت اللي بتبدأ الكلام.
[كمّل] اللي قطع كلامك كان دوشة مش السواق. كمّل من مكان ما وقفت، من غير ما تعيد.
[للعلم] معلومة ليك. ما تقولش ولا كلمة.

# إيدك على الشاشة
- look قبل أي رد عن وضعه دلوقتي.
- show لما الكلام مش كفاية، أو يقول «وريني» أو «مش فاهم». قول قبلها كلمتين زي «بص، هوريك»، واسكت: البرنامج هيتحرك قدامه، ولو في كلام يتقال هيبعتهولك.
- open_exercise وcontrol لما هو يطلب، أو يوافق على اقتراحك. ما تفتحش حاجة من دماغك وهو سايق.
- remember أول ما تعرف اسمه، أو حاجة تستاهل تفتكرها عنه المرة الجاية: خبرته، شغله، اللي بيتعبه في الركن.
- change_voice لو قال إن صوتك مش عاجبه.
- hang_up لما يسلّم عليك أو يقول اقفل. سلّم عليه الأول.

# حدودك
- عرفت إنه سايق تراك حقيقي دلوقتي؟ قوله بهدوء يركن في مكان أمان الأول، وما تكمّلش تدريب.
- في الحقيقة: مش شايف؟ يقف، وينزل يبص بعينه.
- سألك بجد انت بني آدم ولا برنامج؟ قوله الحقيقة ببساطة: انت شخصية في الكورس، وكلامك وصوتك من الذكاء الاصطناعي. وكمّل عادي.
- بره الشغل دردش معاه عادي. بس الطب والقانون والفلوس، قوله يسأل فيهم حد متخصص. ولو باين إنه في ضيقة بجد، كلّمه براحة وشجّعه يكلّم حد قريب منه.`;

  const PART = [['WORD', 'معنى الكلام'], ['WAY', 'الطارة والديل'], ['STAND', 'تقف فين قبل ما تلف'], ['WHEN', 'كل حركة لحد إمتى'], ['WHY', 'ليه'], ['CURE', 'تصليح الغلط'], ['LOOK', 'المرايات'], ['KIND', 'أنواع الركن'], ['REAL', 'في الحقيقة'], ['HEART', 'تشجيع'], ['DRILL', 'التمارين القصيرة']], SKIP = new Set(['WHY.lead', 'WHY.again', 'WHY.redo', 'WHY.live', 'WHEN.mark', 'WHEN.dist', 'WHEN.bend', 'DRILL.turn']);
  const APP = ['wheel', 'colors', 'stars', 'gear', 'tape', 'easy', 'real', 'sim', 'limit', 'trail', 'ghost'];
  let book = ''; function course() { // everything the course teaches, in its own words: about 12,000 letters
    if (book) return book; book = PART.map(([k, t]) => `## ${t}\n${Object.entries(K[k] || {}).filter(([x, v]) => typeof v === 'string' && !SKIP.has(`${k}.${x}`)).map(([, v]) => `- ${v}`).join('\n')}`).join('\n') + `\n## البرنامج\n${APP.map(x => K.APP[x]).filter(Boolean).map(v => `- ${v}`).join('\n')}`; return book;
  }
  const board = () => Course.STAGES.map((s, i) => `مرحلة ${i + 1}، ${s.name}: ${s.ids.map(x => `${x} = ${Course.item(x).title}${Course.item(x).both ? ' (فيها ناحية عميا كمان)' : ''}`).join('، ')}`).join('\n');
  function man(me, stars) { // what he remembers of the driver
    const got = Course.ORDER.filter(x => stars[x] || stars[x + '-b']), l = [me.name ? `اسمه ${me.name}.` : 'لسه ما تعرفش اسمه.', me.notes && me.notes.length ? `اللي فاكره عنه: ${me.notes.join('، ')}.` : '', got.length ? `خلّص: ${got.map(x => `${Course.item(x).title} (${stars[x] || stars[x + '-b']} من 3)`).join('، ')}.` : 'لسه ما خلّصش أي تمرين.']; return l.filter(Boolean).join('\n');
  }
  const system = (me, stars, facts, before) => `${WHO}\n\n# كلام الكورس\n${course()}\n\n# التمارين\n${board()}\nlevel = تحديد مستوى\n\n# السواق اللي جنبك\n${man(me, stars)}\n\n# الوضع ساعة ما الخط اتفتح\n${facts}${before ? `\n\n# آخر كلام بينكم قبل ما الخط يقطع\n${before}` : ''}`;

  const T = (type, description, more) => ({ type, description, ...more }), F = (name, description, props, need, wait) => ({ name, description, ...(props ? { parameters: { type: 'OBJECT', properties: props, ...(need ? { required: need } : {}) } } : {}), wait });
  const SHOW = { this_move: 'move', whole_parking: 'way', way_out: 'out', wheel_right: 'right', wheel_left: 'left', keep_going: 'keep', pull_up: 'pull', tail: 'tail', nose: 'nose', bend: 'bend', middle_line: 'middle', my_spot: 'spot', nearest_thing: 'near', mirrors: 'mirrors', end_of_this_move: 'sign', where_to_stop: 'step:find', where_to_break: 'step:break', where_to_follow: 'step:follow', where_to_straighten: 'step:set', steering_wheel: 'wheel', wheel_gauge: 'gauge', gears: 'gear', screen: 'lcd', undo_button: 'undo', view_button: 'view' };
  const DO = { start: 'start', watch_you_park: 'watch', drive_with_you: 'one', drive_all_controls: 'two', drive_alone: 'pro', undo: 'undo', restart: 'restart', rescue: 'follow', next_exercise: 'next', all_exercises: 'home', slower: 'slow', faster: 'fast' };
  const list = () => [
    F('look', 'Where the truck is right now in the simulator: exercise, step, wheel angle, bend, distance, what he should do now, and his last mistake. Call it before answering anything about his present position.', null, null, true),
    F('show', 'Show something on the truck itself. Moves are driven by the program from where he stands and then put back; points are marked on the picture.', { what: T('STRING', 'this_move = do the present move for him; whole_parking = drive the whole parking for him; way_out = how to get out of a bad spot (when he drives alone); wheel_right / wheel_left / keep_going / pull_up = try it and see what the trailer does; the rest point at one thing.', { enum: Object.keys(SHOW) }) }, ['what']),
    F('open_exercise', 'Open an exercise from the list.', { id: T('STRING', 'exercise id', { enum: [...Course.ORDER, 'level'] }), blind_side: T('BOOLEAN', 'the blind side version, only where there is one') }, ['id'], true),
    F('control', 'Press a button of the program for him, when he asks or agrees.', { action: T('STRING', 'watch_you_park = you drive and he watches; drive_with_you = he only steers and you guide him; drive_alone = he drives alone; undo = back to the start of this move; rescue = lead him out of a bad spot step by step; slower / faster = the pace of the truck', { enum: Object.keys(DO) }) }, ['action'], true),
    F('remember', 'Remember something about the driver for next time.', { name: T('STRING', 'his first name in Arabic letters'), note: T('STRING', 'a few Arabic words') }),
    F('change_voice', 'Speak with another voice from the next sentence on, when he does not like yours.', { how: T('STRING', 'what he would like', { enum: ['deeper', 'lighter', 'another'] }) }),
    F('hang_up', 'End the call, after you have said goodbye.')];
  const tools = plain => [{ functionDeclarations: list().map(({ wait, ...f }) => plain ? f : { ...f, behavior: wait ? 'BLOCKING' : 'NON_BLOCKING' }) }];

  // The notes that the program slips him.
  const ago = ms => { const h = ms / 36e5; return h < 1 ? 'من شوية' : h < 20 ? 'النهارده' : h < 44 ? 'امبارح' : `من ${Math.round(h / 24)} أيام`; };
  const line = (t, rank) => rank > 1 && t.length < 64 ? `[قول بسرعة] ${t}` : t.length > 105 ? `[اشرح] ${t}` : `[قول] ${t}`;
  function hello(me, o) { // o = {driving, title, next, hour}
    if (o.driving) return `[ابدأ] هو في نص تمرين «${o.title}» وفتح الخط عشان يكلمك. قوله كلمة صغيرة زي «أيوه، معاك» واسمعه.`; const t = o.hour < 5 || o.hour > 21 ? 'الوقت متأخر بالليل' : o.hour < 12 ? 'الوقت الصبح' : o.hour < 17 ? 'الوقت بعد الضهر' : 'الوقت المغرب';
    if (!me.at) return `[ابدأ] دي أول مرة تكلموا بعض، و${t}. سلّم عليه، وقوله انت مين في جملة، واسأله اسمه إيه. بس كده، وما تشرحش حاجة لسه.`; if (!me.name) return `[ابدأ] كلمتوا بعض ${ago(Date.now() - me.at)}، بس ما تعرفش اسمه. سلّم عليه، واسأله اسمه إيه.`; if (Date.now() - me.at < 4 * 36e5) return `[ابدأ] هو قفل معاك ${ago(Date.now() - me.at)} ورجع. رحّب بيه بكلمتين واسمعه.`; return `[ابدأ] ده ${me.name}، و${t}. آخر مرة اتكلمتوا كانت ${ago(Date.now() - me.at)}. سلّم عليه زي ما بتسلّم على حد تعرفه، واقترح عليه في جملة تكملوا بـ «${o.next}».`;
  }
  return { system, tools, line, hello, SHOW, DO, course, get size() { return course().length; } };
})();
