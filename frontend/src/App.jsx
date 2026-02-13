import { useState, useEffect } from 'react'
import { fetchQuestions } from './api'
import { AR_CATS, AR_UI, STUDY_PLANS, STUDY_METHODOLOGY } from './translations'
import { useProgress, useBookmarks, useRoadmap } from './hooks/useStorage'
import './App.css'

const PAGE_SIZE = 20
const EXAM_TIME_MINS = 60

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function makeKey(cat, num) {
  return `${cat}|${num}`
}

/* ──────────────────────────────────────────────────────────────
   CDL KNOWLEDGE BANK — Domain-specific intelligence for
   generating smart, teaching-quality explanations.
   Each entry: keyword/phrase → { en, ar } explanation snippets
   that explain the CONCEPT, not just restate the answer.
   ────────────────────────────────────────────────────────────── */
const CDL_KNOWLEDGE_BANK = {
  // ═══ GENERAL KNOWLEDGE — Inspection, Safe Driving, Cargo ═══
  'containerized': {
    en: 'Containerized loads use standardized shipping containers designed for intermodal transport — seamlessly transferring between trucks, trains, and ships without unpacking. This is the backbone of global freight logistics.',
    ar: 'الحمولات المعبأة في حاويات تستخدم حاويات شحن موحدة مصممة للنقل متعدد الوسائط — تنتقل بسلاسة بين الشاحنات والقطارات والسفن بدون تفريغ.'
  },
  'implied consent': {
    en: 'Implied consent is a legal principle: by holding a CDL and driving commercially, you automatically agree to be tested for alcohol/drugs if an officer requests it. Refusing the test results in automatic CDL suspension — often for 1 year or more.',
    ar: 'الموافقة الضمنية مبدأ قانوني: بحملك رخصة CDL والقيادة التجارية، فإنك توافق تلقائياً على إجراء فحص كحول/مخدرات. رفض الفحص يؤدي لتعليق الرخصة تلقائياً — غالباً لسنة أو أكثر.'
  },
  'pre-trip inspection': {
    en: 'The pre-trip inspection is a systematic check of your entire vehicle BEFORE driving. It\'s required by FMCSA regulations and catches mechanical defects that could cause crashes. The ignition key should be in your pocket during the inspection to prevent accidental startup.',
    ar: 'فحص ما قبل الرحلة هو فحص منهجي لمركبتك بالكامل قبل القيادة. مطلوب بموجب لوائح FMCSA ويكتشف العيوب الميكانيكية. يجب أن يكون مفتاح التشغيل في جيبك أثناء الفحص لمنع التشغيل العرضي.'
  },
  'ignition key': {
    en: 'During pre-trip inspection, keep the ignition key in your pocket. This prevents someone from accidentally starting the engine while you\'re under or near the vehicle checking components.',
    ar: 'أثناء فحص ما قبل الرحلة، احتفظ بمفتاح التشغيل في جيبك. هذا يمنع أي شخص من تشغيل المحرك عن طريق الخطأ أثناء فحصك للمركبة.'
  },
  'work zone': {
    en: 'Highway work zones have reduced speed limits AND require extra caution. In adverse weather, reduce speed BELOW the posted work zone limit. Fines are typically doubled in work zones, and workers\' lives depend on your attention.',
    ar: 'مناطق العمل على الطرق السريعة لها حدود سرعة مخفضة وتتطلب حذراً إضافياً. في الطقس السيئ، خفّض السرعة أقل من الحد المنشور. الغرامات عادة مضاعفة في مناطق العمل.'
  },
  'adverse weather': {
    en: 'In adverse weather (rain, snow, fog), you must reduce speed below the posted limit. Stopping distance increases dramatically — up to 10x on ice. If you can\'t see, can\'t stop, or can\'t steer safely, pull over.',
    ar: 'في الطقس السيئ (مطر، ثلج، ضباب)، يجب تخفيض السرعة أقل من الحد المنشور. مسافة التوقف تزداد بشكل كبير — تصل لـ10 أضعاف على الجليد.'
  },
  'shoulder': {
    en: 'If forced onto the shoulder, DO NOT brake hard or steer sharply back — this causes rollovers. Instead, come to a complete stop on the shoulder, then safely merge back when traffic allows.',
    ar: 'إذا اضطررت للخروج على الكتف، لا تفرمل بقوة أو تنعطف بحدة — هذا يسبب انقلاباً. بدلاً من ذلك، توقف تماماً ثم عد للطريق بأمان.'
  },
  'sleepy': {
    en: 'Drowsy driving is as dangerous as drunk driving. The ONLY safe remedy is to STOP and sleep. Coffee, fresh air, and radio are temporary — they don\'t fix fatigue. Hours-of-Service rules exist specifically to prevent fatigue-related crashes.',
    ar: 'القيادة بنعاس خطيرة كالقيادة تحت تأثير الكحول. العلاج الوحيد الآمن هو التوقف والنوم. القهوة والهواء النقي حلول مؤقتة لا تعالج التعب.'
  },
  'hazardous material': {
    en: 'ALL hazardous materials pose health and safety risks — that\'s what makes them "hazardous." Not all require placards (depends on quantity), and not all roads allow HazMat transport. Drivers need a HazMat endorsement on their CDL.',
    ar: 'جميع المواد الخطرة تشكل مخاطر صحية وسلامة — لهذا تسمى "خطرة." ليس كلها تتطلب لافتات (يعتمد على الكمية)، وليس كل الطرق تسمح بنقلها.'
  },
  'placard': {
    en: 'Placards are diamond-shaped signs on vehicles warning of hazardous cargo. They\'re required based on the material type and quantity — NOT on every load. Placards must be readable from all 4 sides of the vehicle.',
    ar: 'اللافتات هي علامات ماسية الشكل على المركبات تحذر من حمولة خطرة. مطلوبة بناءً على نوع المادة وكميتها — ليس على كل حمولة. يجب أن تكون مقروءة من الجهات الأربع.'
  },
  'dui': {
    en: 'DUI/DWI in a commercial vehicle: First offense = 1 year CDL disqualification. If carrying HazMat, it\'s 3 years. Second offense = lifetime ban. The BAC limit for CDL holders is 0.04% — HALF the normal limit.',
    ar: 'القيادة تحت تأثير الكحول في مركبة تجارية: أول مخالفة = سنة واحدة تعليق CDL. مع مواد خطرة = 3 سنوات. المخالفة الثانية = حظر مدى الحياة. حد الكحول 0.04% — نصف الحد العادي.'
  },
  'alcohol': {
    en: 'CDL holders face stricter alcohol rules: 0.04% BAC limit (vs 0.08% for regular drivers). You cannot drive within 4 hours of consuming any alcohol. First DUI = 1 year suspension; hauling HazMat = 3 years.',
    ar: 'حاملو CDL يخضعون لقواعد كحول أشد: حد 0.04% (مقابل 0.08% للسائقين العاديين). لا يمكنك القيادة خلال 4 ساعات من تناول أي كحول.'
  },
  '1 year': {
    en: 'A 1-year CDL disqualification applies to first-offense DUI, refusing an alcohol test, leaving the scene of an accident, or using a CMV to commit a felony.',
    ar: 'تعليق CDL لمدة سنة يطبق على أول مخالفة قيادة تحت تأثير الكحول، رفض فحص الكحول، مغادرة موقع حادث، أو استخدام المركبة التجارية لارتكاب جناية.'
  },
  'shift': {
    en: 'Correct gear shifting maintains vehicle control, especially on hills. In a manual transmission CMV, incorrect shifting can cause the vehicle to stall on a grade, lose speed, or even roll backwards — all potentially fatal situations.',
    ar: 'تغيير التروس الصحيح يحافظ على التحكم بالمركبة، خاصة على المنحدرات. التغيير الخاطئ قد يسبب توقف المحرك أو فقدان السرعة أو التراجع للخلف.'
  },
  'gear': {
    en: 'Select the right gear BEFORE starting down a hill — never try to shift while descending. Use the same gear going down that you would need going up. Lower gears provide more engine braking power.',
    ar: 'اختر الترس المناسب قبل النزول — لا تحاول تغيير التروس أثناء النزول. استخدم نفس الترس الذي ستحتاجه للصعود. التروس المنخفضة توفر قوة فرملة محرك أكبر.'
  },
  'tiedown': {
    en: 'Cargo securement requires the right number and type of tiedowns based on cargo length and weight. At minimum: 1 tiedown for cargo under 5 feet, 2 for 5-10 feet, plus 1 for each additional 10 feet. Tiedowns must be in working order.',
    ar: 'تثبيت الحمولة يتطلب العدد والنوع الصحيح من أدوات الربط. الحد الأدنى: 1 رباط للحمولة أقل من 5 أقدام، 2 لـ5-10 أقدام، +1 لكل 10 أقدام إضافية.'
  },
  'cargo': {
    en: 'Proper cargo securement prevents shifting, falling, or spilling. Always inspect cargo within the first 50 miles, then every 3 hours or 150 miles. Drivers are ALWAYS responsible for their cargo, even if someone else loaded it.',
    ar: 'تثبيت الحمولة الصحيح يمنع الانزلاق والسقوط. افحص الحمولة خلال أول 50 ميل، ثم كل 3 ساعات أو 150 ميل. السائق مسؤول دائماً عن حمولته حتى لو حمّلها شخص آخر.'
  },
  'inspect': {
    en: 'Vehicle inspection is the driver\'s responsibility — no exceptions. Pre-trip, en-route, and post-trip inspections catch problems before they cause accidents. Inspect tires, brakes, lights, mirrors, coupling, cargo, and all safety equipment.',
    ar: 'فحص المركبة مسؤولية السائق — بدون استثناءات. فحص ما قبل الرحلة وأثناءها وبعدها يكتشف المشاكل قبل أن تسبب حوادث.'
  },
  'mirror': {
    en: 'Mirrors should be adjusted BEFORE driving and checked every 5-8 seconds while driving. Proper mirror adjustment eliminates most blind spots. You should be able to see the sides of your trailer/vehicle and the road behind.',
    ar: 'يجب ضبط المرايا قبل القيادة والتحقق منها كل 5-8 ثوان أثناء القيادة. الضبط الصحيح يزيل معظم النقاط العمياء.'
  },
  'blind spot': {
    en: 'Commercial vehicles have large blind spots (No-Zones) on all sides. The right side is the most dangerous. Always check mirrors before lane changes, turns, and merges. If you can\'t see a car\'s mirrors, the driver can\'t see you.',
    ar: 'المركبات التجارية لها نقاط عمياء كبيرة في جميع الجهات. الجانب الأيمن هو الأخطر. تحقق من المرايا دائماً قبل تغيير المسار أو الانعطاف.'
  },
  'stopping distance': {
    en: 'Total stopping distance = Perception distance + Reaction distance + Braking distance. At 55 mph, a loaded truck needs about 400+ feet to stop — the length of a football field. Speed, road conditions, brake condition, and vehicle weight all affect this.',
    ar: 'مسافة التوقف الكلية = مسافة الإدراك + مسافة رد الفعل + مسافة الفرملة. عند 55 ميل/ساعة، شاحنة محملة تحتاج 400+ قدم للتوقف.'
  },
  'following distance': {
    en: 'The safe following distance for CMVs is at least 1 second per 10 feet of vehicle length at speeds under 40 mph. Above 40 mph, add 1 extra second. In poor conditions, double the following distance.',
    ar: 'مسافة المتابعة الآمنة للمركبات التجارية: ثانية واحدة على الأقل لكل 10 أقدام من طول المركبة تحت 40 ميل/ساعة. فوق 40 أضف ثانية إضافية.'
  },
  'speed': {
    en: 'Speed management is critical for CMVs. Higher speeds dramatically increase stopping distance and crash severity. On curves, reduce speed BEFORE entering. On downgrades, use lower gears and the braking effect of the engine.',
    ar: 'إدارة السرعة حاسمة للمركبات التجارية. السرعات العالية تزيد مسافة التوقف بشكل كبير. على المنحنيات، خفّض السرعة قبل الدخول.'
  },
  'downgrade': {
    en: 'On steep downgrades: Select proper gear BEFORE descending. Use engine braking as primary control. Apply service brakes in a "snub" method (brake, release, repeat) to prevent brake fade from overheating.',
    ar: 'على المنحدرات الحادة: اختر الترس المناسب قبل النزول. استخدم فرملة المحرك كتحكم أساسي. استخدم الفرامل بطريقة "الضغط والإفلات" لمنع فشل الفرامل.'
  },
  'brake fade': {
    en: 'Brake fade occurs when brakes overheat from excessive use, usually on long downgrades. The brakes lose stopping power. Prevention: use the correct gear and engine braking. If brakes fail, use the escape ramp.',
    ar: 'فشل الفرامل يحدث عند ارتفاع حرارتها من الاستخدام المفرط على المنحدرات الطويلة. الفرامل تفقد قوة التوقف. الوقاية: استخدم الترس الصحيح وفرملة المحرك.'
  },
  'escape ramp': {
    en: 'Escape ramps are built on steep downgrades for vehicles with brake failure. They use loose gravel or sand to slow and stop runaway trucks. ALWAYS use an escape ramp if available — it\'s safer than any other option.',
    ar: 'مرافق الهروب مبنية على المنحدرات الحادة للمركبات التي فقدت فراملها. تستخدم الحصى أو الرمل لإيقاف الشاحنات الهاربة. استخدمها دائماً إذا توفرت.'
  },
  'tire': {
    en: 'Tire inspection: Check tread depth (minimum 4/32" on steer tires, 2/32" on others), inflation pressure, cuts, bulges, and valve stems. Mismatched tires on dual wheels causes uneven wear and potential blowouts.',
    ar: 'فحص الإطارات: تحقق من عمق المداس (4/32 بوصة على الأقل لإطارات التوجيه)، ضغط النفخ، القطع، الانتفاخات. الإطارات غير المتطابقة تسبب تآكلاً غير متساوٍ.'
  },
  'fire': {
    en: 'Vehicle fires: For tire fires, use water. For electrical fires, use CO2 or dry chemical (NOT water). For fuel fires, use dry chemical or foam. Know your extinguisher type and location. Stop as soon as safely possible.',
    ar: 'حرائق المركبات: للإطارات استخدم الماء. للحرائق الكهربائية استخدم CO2 أو مسحوق جاف (ليس ماء). لحرائق الوقود استخدم مسحوق جاف أو رغوة.'
  },
  'skid': {
    en: 'Skids occur when tires lose traction. If you start to skid: take your foot off the brake/accelerator, steer in the direction you want to go, and do NOT use the trailer brakes — this makes jackknifing worse.',
    ar: 'الانزلاق يحدث عندما تفقد الإطارات الثبات. إذا بدأت بالانزلاق: ارفع قدمك عن الفرامل/المسرّع، وجّه بالاتجاه المطلوب، ولا تستخدم فرامل المقطورة.'
  },
  'hydroplan': {
    en: 'Hydroplaning occurs when tires ride on a thin film of water instead of the road. It can happen at speeds as low as 30 mph. Reduce speed in rain, especially on curves. Good tire tread depth is your best defense.',
    ar: 'الانزلاق المائي يحدث عندما تتحرك الإطارات على طبقة رقيقة من الماء بدلاً من الطريق. يمكن أن يحدث بسرعة منخفضة تصل لـ30 ميل/ساعة.'
  },
  'railroad': {
    en: 'At railroad crossings: Never shift gears on the tracks. Look both ways, listen, and be prepared to stop. Some vehicles (buses, HazMat) must ALWAYS stop at railroad crossings, regardless of signals.',
    ar: 'عند تقاطعات السكك الحديدية: لا تغير التروس على القضبان أبداً. انظر في كلا الاتجاهين واستعد للتوقف. بعض المركبات يجب أن تتوقف دائماً عند التقاطعات.'
  },
  'hours of service': {
    en: 'Hours of Service (HOS) rules prevent fatigue: 11-hour driving limit after 10 consecutive hours off duty. 14-hour on-duty window. 60/70-hour limit in 7/8 days. 30-minute break required after 8 hours of driving.',
    ar: 'قواعد ساعات الخدمة تمنع التعب: حد قيادة 11 ساعة بعد 10 ساعات راحة متواصلة. نافذة عمل 14 ساعة. حد 60/70 ساعة في 7/8 أيام.'
  },
  'log book': {
    en: 'The driver\'s log book (or ELD - Electronic Logging Device) records your hours of service. It must show: driving time, on-duty not driving, sleeper berth, and off-duty time. Falsifying logs is a serious federal offense.',
    ar: 'سجل السائق (أو جهاز التسجيل الإلكتروني) يسجل ساعات خدمتك. يجب أن يوضح: وقت القيادة، وقت العمل بدون قيادة، مكان النوم، ووقت الراحة.'
  },
  'weight': {
    en: 'Federal weight limits: 20,000 lbs per single axle, 34,000 lbs per tandem axle, 80,000 lbs gross vehicle weight. Overweight vehicles cause road damage and handling problems. Always check weight at scales.',
    ar: 'حدود الوزن الفيدرالية: 20,000 رطل للمحور المفرد، 34,000 للمحور المزدوج، 80,000 الوزن الإجمالي. المركبات الزائدة تسبب تلف الطرق ومشاكل تحكم.'
  },
  'center of gravity': {
    en: 'A high center of gravity increases rollover risk, especially on curves and off-ramps. Keep the heaviest cargo low and centered. Liquid in partially-filled tanks shifts the center of gravity dangerously.',
    ar: 'مركز الثقل المرتفع يزيد خطر الانقلاب، خاصة على المنحنيات. ضع الحمولة الأثقل في الأسفل والوسط. السوائل في الخزانات الممتلئة جزئياً تحرك مركز الثقل بشكل خطير.'
  },
  'rollover': {
    en: 'Rollovers are the #1 cause of tanker truck deaths. Causes: speeding on curves, high center of gravity, sudden steering, and liquid surge. Slow down BEFORE curves — the posted speed is for cars, not trucks.',
    ar: 'الانقلاب هو السبب الأول لوفيات شاحنات الصهاريج. الأسباب: السرعة على المنحنيات، مركز ثقل مرتفع، توجيه مفاجئ. خفّض السرعة قبل المنحنيات.'
  },

  // ═══ AIR BRAKES ═══
  'air brake': {
    en: 'Air brakes use compressed air instead of hydraulic fluid. They have a dual system (primary + secondary) for safety. Air pressure must be maintained above 60 PSI for safe operation. Below 20-45 PSI, the spring brakes activate automatically.',
    ar: 'فرامل الهواء تستخدم هواء مضغوط بدلاً من السائل الهيدروليكي. لها نظام مزدوج (أساسي + ثانوي) للسلامة. يجب الحفاظ على الضغط فوق 60 PSI.'
  },
  'psi': {
    en: 'Key air brake PSI thresholds: Cut-out pressure ~125 PSI. Cut-in pressure ~100 PSI. Low pressure warning at 60 PSI. Spring brakes engage at 20-45 PSI. Build-up rate should reach 85-100 PSI within 45 seconds.',
    ar: 'عتبات PSI الرئيسية: ضغط القطع ~125. ضغط البدء ~100. تحذير انخفاض الضغط عند 60. فرامل النابض تعمل عند 20-45. معدل البناء يصل لـ85-100 خلال 45 ثانية.'
  },
  'compressor': {
    en: 'The air compressor pumps air into storage tanks. It\'s driven by the engine through gears or a belt. The governor controls cut-in (~100 PSI) and cut-out (~125 PSI) pressures. Check the compressor belt and listen for air leaks.',
    ar: 'ضاغط الهواء يضخ الهواء في خزانات التخزين. يعمل بواسطة المحرك. المنظم يتحكم بضغط البدء (~100 PSI) والقطع (~125 PSI).'
  },
  'spring brake': {
    en: 'Spring brakes are fail-safe: they apply automatically when air pressure drops below 20-45 PSI. They\'re held OFF by air pressure — when air is released (parking), powerful springs apply the brakes. Never push the brake pedal when spring brakes are on.',
    ar: 'فرامل النابض آمنة عند الفشل: تعمل تلقائياً عندما ينخفض ضغط الهواء تحت 20-45 PSI. تبقى معطلة بضغط الهواء — عند تفريغ الهواء، نوابض قوية تطبق الفرامل.'
  },
  'slack adjuster': {
    en: 'Slack adjusters connect brake chambers to brake shoes. They compensate for brake shoe wear. Automatic slack adjusters are common but must still be inspected. Manual ones need periodic adjustment to maintain proper brake shoe-to-drum clearance.',
    ar: 'منظمات الخلوص تربط غرف الفرامل بأحذية الفرامل. تعوض عن تآكل أحذية الفرامل. التلقائية شائعة لكن تحتاج فحص. اليدوية تحتاج ضبط دوري.'
  },
  'brake drum': {
    en: 'When brakes are applied, brake shoes press against the inside of the brake drum. Overheating expands the drum away from the shoes, causing brake fade. Check drums for cracks, and ensure shoes are not contaminated with oil or grease.',
    ar: 'عند تطبيق الفرامل، تضغط أحذية الفرامل على داخل طبلة الفرامل. ارتفاع الحرارة يوسع الطبلة بعيداً عن الأحذية مسبباً فشل الفرامل.'
  },
  'dual air': {
    en: 'The dual air brake system has two independent systems (primary and secondary). If one fails, the other still provides braking on some wheels. The primary system typically operates rear brakes; the secondary operates front brakes.',
    ar: 'نظام الفرامل الهوائية المزدوج له نظامان مستقلان. إذا فشل أحدهما، الآخر يوفر فرملة على بعض العجلات. الأساسي يشغل الفرامل الخلفية عادة.'
  },
  'air tank': {
    en: 'Air tanks store compressed air for the braking system. They must be drained daily to remove moisture that accumulates from compressed air. Water in air lines can freeze in winter, causing total brake failure.',
    ar: 'خزانات الهواء تخزن الهواء المضغوط لنظام الفرامل. يجب تفريغها يومياً لإزالة الرطوبة. الماء في خطوط الهواء يمكن أن يتجمد شتاءً مسبباً فشل الفرامل كلياً.'
  },
  'drain': {
    en: 'Air tanks must be drained regularly (daily at minimum) to remove water and oil buildup. Moisture in the air system causes corrosion and can freeze in cold weather, blocking air flow and causing brake failure.',
    ar: 'يجب تفريغ خزانات الهواء بانتظام (يومياً كحد أدنى) لإزالة تراكم الماء والزيت. الرطوبة تسبب التآكل ويمكن أن تتجمد في الطقس البارد.'
  },
  'low air pressure': {
    en: 'The low air pressure warning (buzzer/light) activates at 60 PSI. If you see/hear this while driving: STOP immediately and safely. Continuing to drive will cause spring brakes to lock at 20-45 PSI, possibly causing a crash.',
    ar: 'تحذير انخفاض ضغط الهواء (جرس/ضوء) يعمل عند 60 PSI. إذا رأيته/سمعته أثناء القيادة: توقف فوراً وبأمان. الاستمرار سيسبب قفل فرامل النابض.'
  },
  'air leak': {
    en: 'Air leaks reduce braking ability. To test: with the engine off and brakes released, air loss should not exceed 3 PSI in one minute (single vehicle) or 4 PSI (combination). Listen for hissing sounds during walk-around inspection.',
    ar: 'تسربات الهواء تقلل قدرة الفرملة. للاختبار: مع إيقاف المحرك وتحرير الفرامل، يجب ألا يتجاوز فقدان الهواء 3 PSI في الدقيقة (مركبة واحدة) أو 4 PSI (مركبة مركبة).'
  },
  'brake chamber': {
    en: 'Brake chambers convert air pressure into mechanical force to push brake shoes against drums. Type 30 chambers are common for drive axles. Check push rod travel — excessive travel means brakes need adjustment.',
    ar: 'غرف الفرامل تحول ضغط الهواء إلى قوة ميكانيكية لدفع أحذية الفرامل. تحقق من مسافة قضيب الدفع — المسافة الزائدة تعني أن الفرامل تحتاج ضبط.'
  },
  'fanning': {
    en: 'Fanning the brakes (repeated light tapping) is dangerous because it uses up air faster than the compressor can replace it. Use steady pressure instead. On downgrades, use the snub braking technique.',
    ar: 'التمروح بالفرامل (الضغط المتكرر الخفيف) خطير لأنه يستهلك الهواء أسرع مما يمكن للضاغط تعويضه. استخدم ضغطاً ثابتاً بدلاً من ذلك.'
  },
  'governor': {
    en: 'The governor controls the air compressor. It cuts out (stops pumping) at about 125 PSI and cuts in (starts pumping) at about 100 PSI. A malfunctioning governor can cause dangerously low or high air pressure.',
    ar: 'المنظم يتحكم بضاغط الهواء. يقطع (يوقف الضخ) عند حوالي 125 PSI ويبدأ (يبدأ الضخ) عند حوالي 100 PSI.'
  },

  // ═══ COMBINATION VEHICLES ═══
  'jackknife': {
    en: 'Jackknifing occurs when the tractor\'s drive wheels lose traction and the trailer pushes the tractor sideways, folding like a jackknife. Causes: braking too hard, speeding on curves, or driving on slick roads. Prevention: don\'t over-brake, reduce speed.',
    ar: 'الانثناء (jackknife) يحدث عندما تفقد عجلات القيادة الثبات والمقطورة تدفع الجرار جانبياً. الأسباب: فرملة قوية، سرعة على المنحنيات. الوقاية: لا تفرمل بقوة.'
  },
  'coupling': {
    en: 'Coupling procedure: Back tractor to trailer, raise landing gear slightly, connect air lines (blue to blue = service, red to red = emergency), check fifth wheel lock, do a pull test, raise landing gear fully.',
    ar: 'إجراء التوصيل: أرجع الجرار للمقطورة، ارفع قوائم الارتكاز قليلاً، وصّل خطوط الهواء (أزرق=خدمة، أحمر=طوارئ)، تحقق من قفل العجلة الخامسة.'
  },
  'uncoupling': {
    en: 'Uncoupling procedure: Chock wheels, lower landing gear, disconnect air lines and electrical, unlock fifth wheel, pull tractor forward slowly. Make sure the trailer is on firm level ground before uncoupling.',
    ar: 'إجراء فك التوصيل: ثبّت العجلات، أنزل قوائم الارتكاز، افصل خطوط الهواء والكهرباء، افتح قفل العجلة الخامسة، واسحب الجرار للأمام ببطء.'
  },
  'fifth wheel': {
    en: 'The fifth wheel is the coupling device between the tractor and semi-trailer. The trailer\'s kingpin locks into the fifth wheel jaws. Always visually inspect the coupling — check for gaps between the upper and lower fifth wheel.',
    ar: 'العجلة الخامسة هي جهاز التوصيل بين الجرار والمقطورة نصف المقطورة. الكينج بن يقفل في فكي العجلة الخامسة. افحص التوصيل دائماً بصرياً.'
  },
  'kingpin': {
    en: 'The kingpin is the heavy steel pin on the front bottom of a trailer that locks into the fifth wheel. If the kingpin doesn\'t seat properly, the trailer can separate from the tractor while driving — always do a tug test.',
    ar: 'الكينج بن هو دبوس فولاذي ثقيل في مقدمة أسفل المقطورة يقفل في العجلة الخامسة. إذا لم يثبت بشكل صحيح، المقطورة قد تنفصل أثناء القيادة.'
  },
  'landing gear': {
    en: 'Landing gear (trailer legs) supports the front of the trailer when not coupled to a tractor. Raise it fully after coupling to prevent dragging. Lower it before uncoupling so the trailer doesn\'t collapse nose-first.',
    ar: 'قوائم الارتكاز تدعم مقدمة المقطورة عندما لا تكون متصلة بالجرار. ارفعها تماماً بعد التوصيل. أنزلها قبل فك التوصيل حتى لا تنهار المقطورة.'
  },
  'trailer swing': {
    en: 'Trailer swing (offtracking) occurs when the trailer\'s rear wheels track inside of the tractor\'s path during turns. The longer the trailer, the more it offtracks. Always swing wide enough to avoid hitting curbs, signs, or other vehicles.',
    ar: 'انحراف المقطورة يحدث عندما تتبع عجلات المقطورة الخلفية مساراً داخلياً عن مسار الجرار أثناء الانعطاف. كلما كانت المقطورة أطول، زاد الانحراف.'
  },
  'crack the whip': {
    en: 'The crack-the-whip effect causes the last trailer in doubles/triples to sway violently during sudden lane changes or high speeds. This is why the lightest trailer goes last and the heaviest goes first.',
    ar: 'تأثير "كسر السوط" يسبب تأرجح المقطورة الأخيرة في المقطورات المزدوجة/الثلاثية بعنف. لهذا توضع المقطورة الأخف في الآخر والأثقل في الأول.'
  },
  'dolly': {
    en: 'A converter dolly connects the second (or third) trailer in doubles/triples. It has its own axle, air brakes, and a fifth wheel. Inspect the dolly\'s coupling, air lines, lights, and tires carefully.',
    ar: 'الدولي المحول يربط المقطورة الثانية (أو الثالثة) في المقطورات المزدوجة/الثلاثية. له محور خاص وفرامل هواء وعجلة خامسة. افحصه بعناية.'
  },

  // ═══ HAZARDOUS MATERIALS ═══
  'hazmat endorsement': {
    en: 'The HazMat endorsement requires a written knowledge test, a TSA security threat assessment, and a background check. You must know: hazard classes, labeling, placarding, loading rules, emergency procedures, and shipping papers.',
    ar: 'تصريح المواد الخطرة يتطلب اختبار معرفة كتابي، تقييم أمني من TSA، وفحص خلفية. يجب أن تعرف: فئات الخطر، التسميات، اللافتات، وإجراءات الطوارئ.'
  },
  'shipping paper': {
    en: 'Shipping papers describe the hazardous materials being transported: proper shipping name, hazard class, ID number, packing group, and quantity. Keep them within reach while driving and in the door pocket when away from the vehicle.',
    ar: 'أوراق الشحن تصف المواد الخطرة: الاسم الصحيح، فئة الخطر، رقم التعريف، مجموعة التعبئة، والكمية. احتفظ بها في متناول يدك أثناء القيادة.'
  },
  'hazard class': {
    en: 'There are 9 hazard classes: 1-Explosives, 2-Gases, 3-Flammable Liquids, 4-Flammable Solids, 5-Oxidizers, 6-Poisons, 7-Radioactive, 8-Corrosives, 9-Miscellaneous. Each has specific handling and placarding rules.',
    ar: 'هناك 9 فئات خطر: 1-متفجرات، 2-غازات، 3-سوائل قابلة للاشتعال، 4-مواد صلبة قابلة للاشتعال، 5-مؤكسدات، 6-سموم، 7-مشعة، 8-أكّالة، 9-متنوعة.'
  },
  'erg': {
    en: 'The ERG (Emergency Response Guidebook) tells first responders how to handle HazMat incidents. Use the UN/NA identification number or material name to look up the correct response guide. The ERG is updated every 4 years.',
    ar: 'دليل الاستجابة للطوارئ (ERG) يخبر المستجيبين كيفية التعامل مع حوادث المواد الخطرة. استخدم رقم التعريف UN/NA للبحث عن الدليل الصحيح.'
  },
  'explosive': {
    en: 'Class 1 Explosives: Never smoke near them. Never transport detonators with other explosives. Never transfer Class 1 materials between vehicles on a public road. Placards required for ANY quantity.',
    ar: 'متفجرات فئة 1: لا تدخن بالقرب منها أبداً. لا تنقل المفجرات مع متفجرات أخرى. لا تنقل مواد فئة 1 بين المركبات على طريق عام. اللافتات مطلوبة لأي كمية.'
  },
  'flammable': {
    en: 'Flammable materials (Class 3 liquids, Class 4 solids) ignite easily. No smoking within 25 feet. Keep engine running during loading/unloading of flammable liquids for power, but shut off if not needed. Ground the vehicle to prevent static sparks.',
    ar: 'المواد القابلة للاشتعال تشتعل بسهولة. ممنوع التدخين على بعد 25 قدم. أوقف المحرك إذا لم يكن ضرورياً. أرضّ المركبة لمنع شرارات الكهرباء الساكنة.'
  },
  'corrosive': {
    en: 'Class 8 Corrosives destroy living tissue and metal on contact. Load them below other cargo (not above) to prevent leaks onto other materials. If spilled, they can damage the vehicle structure itself.',
    ar: 'الأكّالات فئة 8 تدمر الأنسجة الحية والمعادن عند التلامس. حمّلها أسفل الحمولة الأخرى لمنع التسرب. إذا انسكبت، يمكن أن تدمر هيكل المركبة.'
  },
  'radioactive': {
    en: 'Class 7 Radioactive materials require specific training. The Radioactive Yellow-III label means the highest radiation level. Keep distance and limit time near these materials. Special routing may be required.',
    ar: 'المواد المشعة فئة 7 تتطلب تدريباً خاصاً. ملصق أصفر-III يعني أعلى مستوى إشعاع. حافظ على المسافة وقلل الوقت بالقرب من هذه المواد.'
  },

  // ═══ TANK VEHICLES ═══
  'liquid surge': {
    en: 'Liquid surge (slosh) occurs when liquid cargo moves inside a partially-filled tank during braking, turning, or acceleration. This can push the truck through an intersection or cause a rollover. Surge is strongest in smooth-bore (unbaffled) tanks.',
    ar: 'التموج السائل يحدث عندما تتحرك الحمولة السائلة داخل خزان ممتلئ جزئياً أثناء الفرملة أو الانعطاف. يمكن أن يدفع الشاحنة عبر تقاطع أو يسبب انقلاباً.'
  },
  'baffle': {
    en: 'Baffles are internal walls with holes that reduce front-to-back liquid surge. They DON\'T prevent side-to-side surge. Smooth-bore (unbaffled) tanks have no baffles — they\'re used for sanitary loads (food, milk) but have the most surge.',
    ar: 'الحواجز هي جدران داخلية بثقوب تقلل تموج السائل الأمامي-الخلفي. لا تمنع التموج الجانبي. الخزانات الملساء بدون حواجز لها أكبر تموج.'
  },
  'unbaffled': {
    en: 'Unbaffled (smooth-bore) tanks are used for food-grade liquids because baffles are hard to clean. Without baffles, liquid surge is at maximum — drivers must brake much earlier and more gradually.',
    ar: 'الخزانات بدون حواجز تستخدم للسوائل الغذائية لأن الحواجز صعبة التنظيف. بدون حواجز، التموج في أقصاه — يجب الفرملة أبكر وبتدرج أكبر.'
  },
  'outage': {
    en: 'Outage (ullage) is the empty space left in a tank to allow for liquid expansion as temperature rises. Never completely fill a tank — the expanding liquid can rupture the tank or blow off the manhole cover.',
    ar: 'الفراغ (outage) هو المساحة الفارغة في الخزان للسماح بتمدد السائل مع ارتفاع الحرارة. لا تملأ الخزان بالكامل أبداً — السائل المتمدد قد يكسر الخزان.'
  },
  'bulkhead': {
    en: 'Bulkheads divide a tank into separate compartments. Unlike baffles, bulkheads are solid walls — they completely separate sections, allowing different liquids in each compartment. Weight distribution changes as compartments empty.',
    ar: 'الحواجز الصلبة تقسم الخزان إلى حجرات منفصلة. على عكس الحواجز المثقبة، هي جدران صلبة تسمح بسوائل مختلفة في كل حجرة.'
  },
  'tank vehicle': {
    en: 'Tank vehicles require extra caution: high center of gravity, liquid surge effects, and heavy weight. Slow down on curves, brake earlier, and avoid sudden movements. Partially-loaded tanks are more dangerous than full ones due to surge.',
    ar: 'مركبات الخزانات تتطلب حذراً إضافياً: مركز ثقل مرتفع، تأثيرات تموج السائل. أبطئ على المنحنيات، افرمل أبكر. الخزانات الممتلئة جزئياً أخطر من الممتلئة.'
  },

  // ═══ TRANSPORTING PASSENGERS ═══
  'passenger': {
    en: 'Passenger transport requires ensuring safety of all riders. Announce stops, turns, and route changes. Help passengers with disabilities. Ensure the aisle is clear. Never leave the bus unattended with passengers aboard.',
    ar: 'نقل الركاب يتطلب ضمان سلامة جميع الركاب. أعلن عن المحطات والمنعطفات. ساعد الركاب من ذوي الإعاقة. تأكد من خلو الممر. لا تترك الحافلة بدون مراقبة.'
  },
  'standee line': {
    en: 'The standee line marks the boundary behind which standing passengers must stay. No one is allowed in front of this line. At highway speeds, no standing passengers are allowed at all.',
    ar: 'خط الوقوف يحدد الحد الذي يجب أن يقف خلفه الركاب الواقفون. لا يُسمح لأحد أمام هذا الخط. على سرعات الطرق السريعة، لا يُسمح بركاب واقفين.'
  },
  'evacuation': {
    en: 'Evacuate the bus when: fire or danger of fire, the bus is in an unsafe position, or there\'s an imminent crash danger. Know all emergency exits (windows, hatches, doors). Account for all passengers during evacuation.',
    ar: 'أخلِ الحافلة عند: وجود حريق أو خطر حريق، الحافلة في وضع غير آمن، أو خطر اصطدام وشيك. اعرف جميع مخارج الطوارئ. عُد جميع الركاب أثناء الإخلاء.'
  },

  // ═══ SCHOOL BUS ═══
  'danger zone': {
    en: 'The danger zone extends 10 feet in all directions around the school bus — this is where children are at greatest risk of being hit. Children should walk at least 10 feet in front of the bus so the driver can see them.',
    ar: 'منطقة الخطر تمتد 10 أقدام في جميع الاتجاهات حول حافلة المدرسة — هنا يكون الأطفال في أكبر خطر. يجب أن يمشي الأطفال 10 أقدام على الأقل أمام الحافلة.'
  },
  'loading': {
    en: 'School bus loading/unloading: Activate warning lights 200 feet before the stop. Use the stop arm. Check mirrors for children. Count children getting off and watch them reach safety. Never move the bus until all children are safe.',
    ar: 'تحميل/تنزيل حافلة المدرسة: فعّل أضواء التحذير 200 قدم قبل التوقف. استخدم ذراع التوقف. تحقق من المرايا. عُد الأطفال وراقبهم حتى يصلوا بأمان.'
  },
  'school bus': {
    en: 'School bus drivers have the highest responsibility — children\'s lives depend on you. Master: danger zones, loading/unloading procedures, mirror usage, railroad crossing protocol, and emergency evacuation. Never use cell phones while driving.',
    ar: 'سائقو حافلات المدرسة لديهم أعلى مسؤولية. أتقن: مناطق الخطر، إجراءات التحميل/التنزيل، استخدام المرايا، بروتوكول تقاطعات السكك، والإخلاء الطارئ.'
  },
  'stop arm': {
    en: 'The school bus stop arm extends when the bus door opens and the red lights flash. Traffic in both directions must stop (except on divided highways). Check that all traffic has stopped before allowing children to cross.',
    ar: 'ذراع التوقف يمتد عند فتح باب الحافلة ووميض الأضواء الحمراء. يجب أن تتوقف حركة المرور في كلا الاتجاهين (إلا على الطرق المقسومة).'
  },
  'crossing arm': {
    en: 'The crossing control arm (if equipped) extends from the front bumper when the door opens. It forces children to walk far enough in front of the bus so the driver can see them — keeping them out of the front danger zone.',
    ar: 'ذراع التحكم بالعبور يمتد من المصد الأمامي عند فتح الباب. يجبر الأطفال على المشي بعيداً بما يكفي أمام الحافلة ليتمكن السائق من رؤيتهم.'
  },

  // ═══ DOUBLES/TRIPLES ═══
  'double': {
    en: 'Double trailers amplify every driving hazard: more rollover risk, longer stopping distance, worse crack-the-whip effect. The heaviest trailer goes first (closest to the tractor). Always check all coupling points.',
    ar: 'المقطورات المزدوجة تضخم كل خطر قيادة: خطر انقلاب أكبر، مسافة توقف أطول، تأثير كسر السوط أسوأ. المقطورة الأثقل تذهب أولاً (الأقرب للجرار).'
  },
  'triple': {
    en: 'Triple trailers require the most skill. Coupling order matters: heaviest trailer first, lightest last. Maximum crack-the-whip effect. Most states restrict triples to specific highways. Extra inspections required at all coupling points.',
    ar: 'المقطورات الثلاثية تتطلب أعلى مهارة. ترتيب التوصيل مهم: الأثقل أولاً، الأخف آخراً. أقصى تأثير كسر السوط. معظم الولايات تقيد الثلاثيات بطرق محددة.'
  },

  // ═══ COMMON WRONG-ANSWER PATTERNS ═══
  'not required': {
    en: 'In CDL testing, "not required" claims are usually wrong when it comes to safety inspections. Drivers are ALWAYS required to inspect their vehicle, cargo, and safety equipment — no exceptions.',
    ar: 'في اختبارات CDL، ادعاءات "غير مطلوب" عادة خاطئة عندما يتعلق الأمر بفحوصات السلامة. السائقون مطالبون دائماً بفحص مركبتهم وحمولتهم.'
  },
  'never': {
    en: 'Absolute words like "never" and "always" in CDL answers are often (but not always) red flags. CDL regulations usually have context-dependent rules. Read the full answer carefully before choosing.',
    ar: 'الكلمات المطلقة مثل "أبداً" و"دائماً" في إجابات CDL غالباً (وليس دائماً) علامات تحذيرية. لوائح CDL عادة لها قواعد تعتمد على السياق.'
  },
  'all': {
    en: 'Watch out for "all" in CDL answers — absolute statements are often incorrect. For example, NOT all roads allow HazMat, NOT all hazardous loads need placards (depends on quantity), and NOT all tire problems are visible.',
    ar: 'احذر من "جميع" في إجابات CDL — العبارات المطلقة غالباً غير صحيحة. مثلاً: ليس كل الطرق تسمح بالمواد الخطرة، وليس كل الأحمال تحتاج لافتات.'
  },

  // ═══ MORE GENERAL KNOWLEDGE TOPICS ═══
  'bridge': {
    en: 'Bridges freeze before roads because cold air circulates above AND below them. Posted weight limits are legal maximums. Bridges and overpasses also have height restrictions — know your vehicle height.',
    ar: 'الجسور تتجمد قبل الطرق لأن الهواء البارد يدور فوقها وتحتها. حدود الوزن المنشورة هي الحد الأقصى القانوني. الجسور لها أيضاً قيود ارتفاع.'
  },
  'fog': {
    en: 'In fog: slow down, use low beam headlights (NOT high beams — they reflect off fog), increase following distance, and be prepared to pull over if visibility drops to near zero.',
    ar: 'في الضباب: أبطئ، استخدم الأضواء المنخفضة (ليس العالية — تنعكس عن الضباب)، زد مسافة المتابعة، واستعد للتوقف إذا انعدمت الرؤية.'
  },
  'black ice': {
    en: 'Black ice is a thin, nearly invisible layer of ice on the road. Most common at 28-40°F on bridges, overpasses, and shaded areas. If you suspect black ice, reduce speed gradually — do NOT brake suddenly.',
    ar: 'الجليد الأسود هو طبقة رقيقة شبه مرئية من الجليد على الطريق. شائع بين 28-40°F على الجسور والمناطق المظللة. لا تفرمل فجأة.'
  },
  'mountain': {
    en: 'Mountain driving: use a low gear on BOTH upgrades and downgrades. Going down, the right gear controls speed without overheating brakes. Test brakes at the top of the grade. Use escape ramps if brakes fail.',
    ar: 'القيادة الجبلية: استخدم ترساً منخفضاً عند الصعود والنزول. النزول بالترس الصحيح يتحكم بالسرعة بدون تسخين الفرامل. اختبر الفرامل في أعلى المنحدر.'
  },
  'curve': {
    en: 'Reduce speed BEFORE entering a curve, not during it. The posted speed on curve signs is for cars — trucks need to go 5-10 mph slower due to their higher center of gravity and rollover risk.',
    ar: 'خفّض السرعة قبل الدخول في المنحنى، ليس أثناءه. السرعة المنشورة على لافتات المنحنيات للسيارات — الشاحنات تحتاج أبطأ بـ5-10 ميل/ساعة.'
  },
  'night': {
    en: 'At night: reduce speed because you can only see as far as your headlights. Low beams illuminate about 250 feet; high beams about 350-500 feet. At 55 mph, you need 400+ feet to stop — adjust your speed.',
    ar: 'ليلاً: خفّض السرعة لأنك ترى فقط بقدر إضاءة مصابيحك. المنخفضة تنير 250 قدم تقريباً. عند 55 ميل/ساعة، تحتاج 400+ قدم للتوقف.'
  },
  'turn': {
    en: 'Right turns are the most dangerous for trucks because of offtracking. Swing wide enough for the trailer to clear the corner, but don\'t swing so wide that another vehicle tries to pass on your right.',
    ar: 'الانعطافات اليمينية هي الأخطر للشاحنات بسبب الانحراف. انعطف بعرض كافٍ لتمرير المقطورة، لكن لا تفتح كثيراً حتى لا تمر مركبة من يمينك.'
  },
  'backing': {
    en: 'Backing a CMV: Use a spotter when possible. Check behind the vehicle BEFORE backing. Back slowly. Turn the steering wheel in the direction you want the trailer to go. Get out and check if you\'re unsure of clearance.',
    ar: 'الرجوع بالمركبة التجارية: استخدم مرشداً عند الإمكان. تحقق خلف المركبة قبل الرجوع. ارجع ببطء. أدر المقود باتجاه حركة المقطورة المطلوب.'
  },
  'lane change': {
    en: 'Lane changes in a CMV: Signal early. Check mirrors. Check blind spots. Change lanes gradually. Never change lanes in an intersection, on a curve, or near a railroad crossing.',
    ar: 'تغيير المسار في مركبة تجارية: أشر مبكراً. تحقق من المرايا. تحقق من النقاط العمياء. غيّر المسار تدريجياً. لا تغير أبداً في تقاطع أو منحنى.'
  },
  'emergency': {
    en: 'Emergency equipment required: fire extinguisher (proper type and charged), spare fuses (unless equipped with circuit breakers), and warning devices (3 reflective triangles). Know how to use each one.',
    ar: 'معدات الطوارئ المطلوبة: طفاية حريق (نوع مناسب ومشحونة)، فيوزات احتياطية، وأجهزة تحذير (3 مثلثات عاكسة). اعرف كيف تستخدم كل واحدة.'
  },
  'triangle': {
    en: 'Reflective triangles must be placed within 10 minutes of stopping: one at 10 feet, one at 100 feet, and one at 200 feet behind your vehicle. On a two-lane road, place one 200 feet ahead and one 200 feet behind.',
    ar: 'المثلثات العاكسة يجب وضعها خلال 10 دقائق من التوقف: واحد على بعد 10 أقدام، واحد على 100 قدم، وواحد على 200 قدم خلف مركبتك.'
  },
  'coolant': {
    en: 'Engine coolant keeps the engine from overheating AND protects against freezing. Check the coolant level during pre-trip. A sudden loss of coolant indicates a leak — pull over immediately. Never remove the radiator cap when hot.',
    ar: 'سائل التبريد يمنع المحرك من ارتفاع الحرارة ويحمي من التجمد. تحقق من المستوى أثناء الفحص. فقدان مفاجئ يشير لتسرب — توقف فوراً.'
  },
  'steering': {
    en: 'Power steering failure: The steering wheel becomes very hard to turn but you CAN still steer — it just takes much more effort. Safely pull over immediately. Do NOT continue driving with power steering failure.',
    ar: 'فشل التوجيه المعزز: عجلة القيادة تصبح صعبة جداً لكن يمكنك التوجيه — يحتاج جهداً أكبر. توقف بأمان فوراً. لا تستمر بالقيادة.'
  },
  'exhaust': {
    en: 'Exhaust system leaks are dangerous — carbon monoxide is odorless and deadly. Check the exhaust system during pre-trip inspection. Symptoms of CO exposure: headache, dizziness, drowsiness. Open windows if you suspect a leak.',
    ar: 'تسربات نظام العادم خطيرة — أول أكسيد الكربون عديم الرائحة وقاتل. افحص نظام العادم أثناء الفحص. أعراض التعرض: صداع، دوخة، نعاس.'
  },
  'suspension': {
    en: 'Suspension system issues: Look for cracked or broken leaf springs, leaking shock absorbers, missing or damaged U-bolts, and proper air spring inflation. Bad suspension affects steering, braking, and ride height.',
    ar: 'مشاكل نظام التعليق: ابحث عن نوابض متشققة أو مكسورة، ممتصات صدمات متسربة، براغي U مفقودة. التعليق السيء يؤثر على التوجيه والفرملة.'
  },
  'coupling device': {
    en: 'Coupling devices (fifth wheel, pintle hook, drawbar) must be inspected for cracks, excessive wear, and proper mounting. Loose coupling can cause trailer separation — always do a tug test after coupling.',
    ar: 'أجهزة التوصيل (العجلة الخامسة، خطاف البنتل، قضيب السحب) يجب فحصها للتشققات والتآكل والتثبيت الصحيح. التوصيل المفكوك قد يسبب انفصال المقطورة.'
  },
  'headlight': {
    en: 'Headlights must be used from sunset to sunrise and in conditions of reduced visibility (fog, rain, snow). Use low beams when following other vehicles or in fog. High beams are for open highway use when no traffic is ahead.',
    ar: 'المصابيح الأمامية يجب استخدامها من الغروب للشروق وفي ظروف الرؤية المنخفضة. استخدم الأضواء المنخفضة عند متابعة مركبات أخرى أو في الضباب.'
  },
  'load': {
    en: 'Loading cargo correctly: Distribute weight evenly. Keep the center of gravity low. Secure cargo to prevent movement. Don\'t exceed axle weight limits or gross vehicle weight. Inspect load before and during the trip.',
    ar: 'تحميل الحمولة بشكل صحيح: وزّع الوزن بالتساوي. حافظ على مركز الثقل منخفضاً. ثبّت الحمولة. لا تتجاوز حدود وزن المحور أو الوزن الإجمالي.'
  },
  'braking distance': {
    en: 'Braking distance increases with speed — doubling your speed QUADRUPLES your braking distance. Example: from 20 mph to 40 mph, braking distance goes from 25 feet to 100 feet. Always adjust speed for conditions.',
    ar: 'مسافة الفرملة تزداد مع السرعة — مضاعفة السرعة تضاعف مسافة الفرملة 4 مرات. مثال: من 20 إلى 40 ميل/ساعة، المسافة تزيد من 25 إلى 100 قدم.'
  },
  'perception': {
    en: 'Perception time is how long it takes you to RECOGNIZE a hazard. Average perception time is 3/4 second. At 55 mph, you travel 60 feet in that time. Add reaction time (3/4 second more) — you\'ve already gone 120 feet before braking even begins.',
    ar: 'وقت الإدراك هو المدة التي تستغرقها لتمييز الخطر. المتوسط 3/4 ثانية. عند 55 ميل/ساعة، تقطع 60 قدم في ذلك الوقت. أضف وقت رد الفعل — 120 قدم قبل بدء الفرملة.'
  }
}

/* ──────────────────────────────────────────────────────────────
   buildSmartExplanation(q) — Generates structured, teaching-quality
   explanations by analyzing question keywords against CDL_KNOWLEDGE_BANK.
   Returns: { correct: { letter, text, whyEn, whyAr },
              wrongs: [{ letter, text, whyEn, whyAr }],
              tipEn, tipAr }
   ────────────────────────────────────────────────────────────── */
function buildSmartExplanation(q) {
  const correctLetter = q.correct_answer_letter
  const answers = { A: q.answer_a, B: q.answer_b, C: q.answer_c }
  const correctText = answers[correctLetter] || ''

  // Collect all text to analyze
  const allText = `${q.question} ${q.answer_a || ''} ${q.answer_b || ''} ${q.answer_c || ''}`.toLowerCase()

  // Find matching knowledge bank entries (sorted by match quality)
  const matches = []
  for (const [keyword, info] of Object.entries(CDL_KNOWLEDGE_BANK)) {
    const kw = keyword.toLowerCase()
    if (allText.includes(kw)) {
      // Prioritize question-level matches over answer-level
      const inQuestion = q.question.toLowerCase().includes(kw)
      const inCorrect = correctText.toLowerCase().includes(kw)
      const priority = (inQuestion ? 3 : 0) + (inCorrect ? 2 : 0) + (kw.length > 8 ? 1 : 0)
      matches.push({ keyword, ...info, priority })
    }
  }
  matches.sort((a, b) => b.priority - a.priority)

  // Build correct answer explanation
  let whyCorrectEn = ''
  let whyCorrectAr = ''
  if (matches.length > 0) {
    whyCorrectEn = matches[0].en
    whyCorrectAr = matches[0].ar
    // Add a secondary insight if we have more matches
    if (matches.length > 1 && matches[1].priority > 1 && matches[1].keyword !== matches[0].keyword) {
      whyCorrectEn += ' ' + matches[1].en
      whyCorrectAr += ' ' + matches[1].ar
    }
  } else {
    // Fallback — generate explanation from category context
    const catContextEN = {
      'General Knowledge': 'This is a core CDL knowledge requirement. The correct answer reflects federal safety regulations and standard operating procedures for commercial vehicle operation.',
      'Air Brakes': 'Understanding air brake systems is critical for CDL endorsement. The correct answer reflects how compressed air braking systems function and must be maintained.',
      'Combination Vehicles': 'Combination vehicle operation requires understanding coupling, uncoupling, and the unique handling characteristics of tractor-trailer rigs.',
      'Transporting Passengers': 'Passenger transport demands the highest safety standards. The correct answer reflects passenger protection regulations and best practices.',
      'Hazardous Materials': 'HazMat regulations protect public safety. The correct answer reflects proper handling, labeling, and emergency response procedures.',
      'Tank Vehicles': 'Tank vehicle operation involves unique physics — liquid surge, high center of gravity, and specialized loading procedures.',
      'Double Triple': 'Doubles and triples have amplified handling risks. The correct answer reflects proper coupling, weight distribution, and driving techniques.',
      'School Bus': 'School bus safety puts children\'s lives first. The correct answer reflects loading/unloading procedures, danger zones, and emergency protocols.',
    }
    const catContextAR = {
      'General Knowledge': 'هذا متطلب أساسي في معرفة CDL. الإجابة الصحيحة تعكس لوائح السلامة الفيدرالية وإجراءات التشغيل القياسية للمركبات التجارية.',
      'Air Brakes': 'فهم أنظمة فرامل الهواء ضروري لتصريح CDL. الإجابة الصحيحة تعكس كيف تعمل أنظمة الفرامل الهوائية ويجب صيانتها.',
      'Combination Vehicles': 'تشغيل المركبات المركبة يتطلب فهم التوصيل والفصل وخصائص المناورة الفريدة.',
      'Transporting Passengers': 'نقل الركاب يتطلب أعلى معايير السلامة. الإجابة الصحيحة تعكس لوائح حماية الركاب.',
      'Hazardous Materials': 'لوائح المواد الخطرة تحمي السلامة العامة. الإجابة الصحيحة تعكس إجراءات المناولة والتسمية والاستجابة للطوارئ.',
      'Tank Vehicles': 'تشغيل مركبات الخزانات ينطوي على فيزياء فريدة — تموج السائل ومركز الثقل المرتفع.',
      'Double Triple': 'المقطورات المزدوجة والثلاثية لها مخاطر مناورة مضخمة. الإجابة تعكس التوصيل وتوزيع الوزن الصحيح.',
      'School Bus': 'سلامة حافلة المدرسة تضع حياة الأطفال أولاً. الإجابة تعكس إجراءات التحميل ومناطق الخطر.',
    }
    whyCorrectEn = catContextEN[q.category] || 'This is the correct answer according to CDL regulations and best practices.'
    whyCorrectAr = catContextAR[q.category] || 'هذه هي الإجابة الصحيحة وفقاً للوائح CDL وأفضل الممارسات.'
  }

  // Build wrong answer explanations
  const wrongs = []
  const wrongLetters = ['A', 'B', 'C'].filter(l => l !== correctLetter && answers[l])
  for (const wl of wrongLetters) {
    const wText = answers[wl] || ''
    const wLower = wText.toLowerCase()
    let whyWrongEn = ''
    let whyWrongAr = ''

    // Check for common wrong-answer patterns
    if (wLower.includes('not required') || wLower.includes('are not required')) {
      whyWrongEn = 'This is incorrect because CDL safety rules rarely exempt drivers from inspection or safety requirements. As a CDL driver, you are ALWAYS responsible for checking your vehicle and cargo.'
      whyWrongAr = 'هذا غير صحيح لأن قواعد سلامة CDL نادراً ما تعفي السائقين من الفحص أو متطلبات السلامة. كسائق CDL، أنت مسؤول دائماً عن فحص مركبتك.'
    } else if (wLower.includes('never') || wLower.includes('always') || wLower.includes('all ')) {
      whyWrongEn = 'This answer uses absolute language. CDL rules are usually context-dependent — there are exceptions and specific conditions that apply. Absolute statements in CDL tests are often incorrect.'
      whyWrongAr = 'هذه الإجابة تستخدم لغة مطلقة. قواعد CDL عادة تعتمد على السياق — هناك استثناءات وشروط محددة. العبارات المطلقة غالباً غير صحيحة.'
    } else if (wLower.includes('only') || wLower.includes('just')) {
      whyWrongEn = 'This answer is too narrow or limiting. CDL regulations typically have broader requirements or considerations than what this option suggests.'
      whyWrongAr = 'هذه الإجابة محدودة جداً. لوائح CDL عادة لها متطلبات أوسع مما تقترحه هذه الإجابة.'
    } else if (/\d+\s*(hour|year|month|mph|feet|foot|mile|psi|minute)/.test(wLower)) {
      whyWrongEn = 'This answer contains an incorrect number or threshold. CDL regulations have specific numerical standards — memorize the key numbers for your exam.'
      whyWrongAr = 'هذه الإجابة تحتوي على رقم أو حد غير صحيح. لوائح CDL لها معايير رقمية محددة — احفظ الأرقام الرئيسية لامتحانك.'
    } else {
      // Generate a contextual wrong-answer explanation
      whyWrongEn = `This option does not accurately represent the correct CDL regulation or procedure. While it may sound plausible, it either misrepresents the rule, confuses the procedure, or doesn't address the core safety principle being tested.`
      whyWrongAr = `هذا الخيار لا يمثل بدقة لائحة أو إجراء CDL الصحيح. قد يبدو معقولاً، لكنه إما يحرّف القاعدة أو يخلط الإجراء أو لا يعالج مبدأ السلامة الأساسي.`
    }

    wrongs.push({ letter: wl, text: wText, whyEn: whyWrongEn, whyAr: whyWrongAr })
  }

  // Build memory tip
  let tipEn = ''
  let tipAr = ''
  if (matches.length > 0) {
    // Create a tip from the top keyword
    const topKw = matches[0].keyword
    const tipPatterns = [
      { en: `Remember: "${topKw}" in CDL = Safety first. This concept appears frequently on the exam.`, ar: `تذكر: "${topKw}" في CDL = السلامة أولاً. هذا المفهوم يظهر كثيراً في الامتحان.` },
    ]
    // Generate contextual tips based on category
    const catTips = {
      'General Knowledge': { en: `Key CDL concept: When in doubt about "${topKw}", always choose the safest option. The CDL exam rewards cautious, safety-first thinking.`, ar: `مفهوم CDL رئيسي: عند الشك بشأن "${topKw}"، اختر دائماً الخيار الأكثر أماناً. امتحان CDL يكافئ التفكير الحذر.` },
      'Air Brakes': { en: `Air brake tip: "${topKw}" is critical — air brake failure is the #1 cause of truck crashes on downgrades. Know your PSI numbers cold.`, ar: `نصيحة فرامل الهواء: "${topKw}" حاسم — فشل فرامل الهواء السبب الأول لحوادث الشاحنات على المنحدرات. احفظ أرقام PSI جيداً.` },
      'Combination Vehicles': { en: `Combination tip: "${topKw}" — always check coupling twice. A missed coupling step can mean trailer separation at highway speed.`, ar: `نصيحة المركبات المركبة: "${topKw}" — تحقق من التوصيل مرتين دائماً. خطوة توصيل مفقودة قد تعني انفصال المقطورة على سرعة الطريق السريع.` },
      'Hazardous Materials': { en: `HazMat tip: "${topKw}" — know your 9 hazard classes and when placards are required. Lives depend on proper HazMat handling.`, ar: `نصيحة المواد الخطرة: "${topKw}" — اعرف فئات الخطر التسع ومتى تكون اللافتات مطلوبة. الأرواح تعتمد على المناولة الصحيحة.` },
      'Tank Vehicles': { en: `Tank tip: "${topKw}" — partially loaded tanks are MORE dangerous than full ones. Liquid surge is the invisible killer.`, ar: `نصيحة الخزانات: "${topKw}" — الخزانات الممتلئة جزئياً أخطر من الممتلئة. تموج السائل هو القاتل الخفي.` },
      'Transporting Passengers': { en: `Passenger tip: "${topKw}" — passenger safety is your #1 job. Never compromise on loading procedures or emergency preparedness.`, ar: `نصيحة الركاب: "${topKw}" — سلامة الركاب مهمتك الأولى. لا تتنازل عن إجراءات التحميل أو الاستعداد للطوارئ.` },
      'Double Triple': { en: `Doubles/Triples tip: "${topKw}" — heaviest trailer first, lightest last. The crack-the-whip effect can flip your last trailer.`, ar: `نصيحة المزدوجة/الثلاثية: "${topKw}" — المقطورة الأثقل أولاً، الأخف آخراً. تأثير كسر السوط قد يقلب مقطورتك الأخيرة.` },
      'School Bus': { en: `School bus tip: "${topKw}" — 10 feet in every direction is the danger zone. Children\'s lives depend on your vigilance.`, ar: `نصيحة حافلة المدرسة: "${topKw}" — 10 أقدام في كل اتجاه هي منطقة الخطر. حياة الأطفال تعتمد على يقظتك.` },
    }
    const catTip = catTips[q.category]
    if (catTip) {
      tipEn = catTip.en
      tipAr = catTip.ar
    } else {
      tipEn = tipPatterns[0].en
      tipAr = tipPatterns[0].ar
    }
  } else {
    tipEn = 'Study tip: Read ALL answer choices carefully before selecting. Eliminate obviously wrong answers first, then compare the remaining options.'
    tipAr = 'نصيحة دراسة: اقرأ جميع الخيارات بعناية قبل الاختيار. استبعد الإجابات الخاطئة الواضحة أولاً، ثم قارن الخيارات المتبقية.'
  }

  return {
    correct: { letter: correctLetter, text: correctText, whyEn: whyCorrectEn, whyAr: whyCorrectAr },
    wrongs,
    tipEn,
    tipAr,
  }
}

/* ──────────────────────────────────────────────────────────────
   DualExplanation — Renders structured, rich explanation content
   with ✅ correct, ❌ wrong, and 💡 tip sections in BOTH languages.
   Uses new CSS classes: .explain-section, .explain-correct, etc.
   ────────────────────────────────────────────────────────────── */
function DualExplanation({ q, compact }) {
  const expl = buildSmartExplanation(q)

  return (
    <div className={`dual-explanation ${compact ? 'compact' : ''}`}>
      {/* ── English ── */}
      <div className="dual-lang-block dual-lang-en" dir="ltr">
        <div className="dual-lang-bar" />
        <div className="dual-lang-content">
          <span className="dual-lang-label">English</span>
          <div className="explain-section explain-correct">
            <span className="explain-icon">✅</span>
            <div className="explain-text">
              <strong>{expl.correct.letter}) {expl.correct.text}</strong>
              <p>{expl.correct.whyEn}</p>
            </div>
          </div>
          {!compact && expl.wrongs.map((w) => (
            <div key={w.letter} className="explain-section explain-wrong">
              <span className="explain-icon">❌</span>
              <div className="explain-text">
                <strong>{w.letter}) {w.text}</strong>
                <p>{w.whyEn}</p>
              </div>
            </div>
          ))}
          <div className="explain-section explain-tip">
            <span className="explain-icon">💡</span>
            <div className="explain-text">
              <p>{expl.tipEn}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Arabic ── */}
      <div className="dual-lang-block dual-lang-ar" dir="rtl">
        <div className="dual-lang-bar" />
        <div className="dual-lang-content">
          <span className="dual-lang-label">العربية</span>
          <div className="explain-section explain-correct">
            <span className="explain-icon">✅</span>
            <div className="explain-text">
              <strong>{expl.correct.letter}) {expl.correct.text}</strong>
              <p>{expl.correct.whyAr}</p>
            </div>
          </div>
          {!compact && expl.wrongs.map((w) => (
            <div key={w.letter} className="explain-section explain-wrong">
              <span className="explain-icon">❌</span>
              <div className="explain-text">
                <strong>{w.letter}) {w.text}</strong>
                <p>{w.whyAr}</p>
              </div>
            </div>
          ))}
          <div className="explain-section explain-tip">
            <span className="explain-icon">💡</span>
            <div className="explain-text">
              <p>{expl.tipAr}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   CDL COURSE DATA — Complete CDL Manual Study Course
   Based on FMCSA Commercial Driver's License Manual
   Bilingual: English + Arabic | With SVG Illustrations
   ══════════════════════════════════════════════════════════════ */
const CDL_COURSE_DATA = [
  {
    id: 'general',
    icon: '📋',
    title_en: 'General Knowledge',
    title_ar: 'المعرفة العامة',
    desc_en: 'The foundation of your CDL — vehicle systems, safe driving, cargo handling, and federal regulations every commercial driver must know.',
    desc_ar: 'أساس رخصة CDL — أنظمة المركبات، القيادة الآمنة، التعامل مع الحمولة، واللوائح الفيدرالية التي يجب على كل سائق تجاري معرفتها.',
    color: '#4f46e5',
    sections: [
      {
        title_en: 'Vehicle Inspection',
        title_ar: 'فحص المركبة',
        icon: '🔧',
        content_en: [
          { type: 'heading', text: 'Why Vehicle Inspection Matters' },
          { type: 'paragraph', text: 'Vehicle inspections are your FIRST line of defense against crashes. Federal Motor Carrier Safety Regulations (FMCSR) require three types of inspection: pre-trip (before driving), en-route (during the trip), and post-trip (after parking). A thorough inspection takes 30-50 minutes and can save your life.' },
          { type: 'important', text: 'You are legally responsible for your vehicle\'s condition. If you drive an unsafe vehicle, YOU get the citation — not the company.' },
          { type: 'heading', text: 'Pre-Trip Inspection Checklist' },
          { type: 'list', items: [
            'Engine compartment — Check oil level, coolant level, power steering fluid, belt tension, and leaks',
            'Cab interior — Test gauges, warning lights, mirrors, steering wheel play, horn, windshield wipers, seat belt, emergency equipment',
            'Headlights & signals — All lights working: headlights (low/high), turn signals, 4-way flashers, brake lights, clearance lights',
            'Walk-around — Tires (tread depth 4/32" steer, 2/32" others), lug nuts, wheel seals, suspension, brakes, exhaust, frame',
            'Coupling system — Fifth wheel, kingpin, air/electrical lines, landing gear (combination vehicles)',
            'Cargo — Properly secured, no leaks/spills, doors closed, tiedowns tight'
          ]},
          { type: 'svg', id: 'truck-inspection' },
          { type: 'tip', text: 'Memory trick: "ECWWCC" — Engine, Cab, Walk-around, Wheels, Coupling, Cargo. Go in this order every time so you never miss anything.' },
        ],
        content_ar: [
          { type: 'heading', text: 'لماذا فحص المركبة مهم' },
          { type: 'paragraph', text: 'فحوصات المركبة هي خط دفاعك الأول ضد الحوادث. لوائح سلامة النقل الفيدرالية (FMCSR) تتطلب ثلاثة أنواع من الفحص: قبل الرحلة (قبل القيادة)، أثناء الرحلة (خلال الرحلة)، وبعد الرحلة (بعد الوقوف). الفحص الشامل يستغرق 30-50 دقيقة ويمكن أن ينقذ حياتك.' },
          { type: 'important', text: 'أنت مسؤول قانونياً عن حالة مركبتك. إذا قدت مركبة غير آمنة، أنت تحصل على المخالفة — وليس الشركة.' },
          { type: 'heading', text: 'قائمة فحص ما قبل الرحلة' },
          { type: 'list', items: [
            'حجرة المحرك — تحقق من مستوى الزيت، سائل التبريد، سائل التوجيه المعزز، شد الأحزمة، والتسربات',
            'داخل الكابينة — اختبر العدادات، أضواء التحذير، المرايا، لعب عجلة القيادة، البوق، المساحات، حزام الأمان، معدات الطوارئ',
            'المصابيح والإشارات — جميع الأضواء تعمل: المصابيح الأمامية، إشارات الانعطاف، أضواء الفرامل، أضواء الخلوص',
            'الجولة الخارجية — الإطارات (عمق المداس 4/32 بوصة للتوجيه)، صواميل العجلات، التعليق، الفرامل، العادم، الإطار',
            'نظام التوصيل — العجلة الخامسة، الكينج بن، خطوط الهواء/الكهرباء، قوائم الارتكاز',
            'الحمولة — مثبتة بشكل صحيح، بدون تسربات، الأبواب مغلقة، أدوات الربط محكمة'
          ]},
          { type: 'svg', id: 'truck-inspection' },
          { type: 'tip', text: 'حيلة للحفظ: "محرك، كابينة، جولة، عجلات، توصيل، حمولة" — اتبع هذا الترتيب كل مرة حتى لا تنسى شيئاً.' },
        ],
      },
      {
        title_en: 'Controlling Your Vehicle',
        title_ar: 'التحكم بمركبتك',
        icon: '🎮',
        content_en: [
          { type: 'heading', text: 'Steering & Speed Management' },
          { type: 'paragraph', text: 'Controlling a commercial vehicle requires mastery of steering, speed management, space management, and communication with other drivers. A fully loaded truck at 55 mph needs the length of a football field to stop.' },
          { type: 'heading', text: 'Stopping Distance Formula' },
          { type: 'paragraph', text: 'Total Stopping Distance = Perception Distance + Reaction Distance + Braking Distance. At 55 mph: Perception (60 ft) + Reaction (60 ft) + Braking (280 ft) = 400 feet total. This DOUBLES on wet roads and increases up to 10x on ice.' },
          { type: 'svg', id: 'stopping-distance' },
          { type: 'heading', text: 'Speed Management Rules' },
          { type: 'list', items: [
            'On curves — Slow down BEFORE the curve. Posted speed is for cars, subtract 5-10 mph for trucks',
            'On downgrades — Select proper gear BEFORE descending. Use engine braking. Apply brakes with "snub" method',
            'On wet roads — Reduce speed by 1/3. Example: 55 mph becomes ~35 mph',
            'On packed snow — Reduce speed by 1/2. Example: 55 mph becomes ~27 mph',
            'On ice — STOP driving if possible. If you must drive, reduce speed to a crawl',
            'In fog — Use low beams only. High beams reflect back and blind you',
          ]},
          { type: 'heading', text: 'Following Distance' },
          { type: 'paragraph', text: 'The safe following rule: 1 second for every 10 feet of vehicle length when traveling below 40 mph. Above 40 mph, add 1 additional second. A 60-foot truck at 50 mph needs at least 7 seconds of following distance. In bad conditions, double it.' },
          { type: 'tip', text: 'The most common CDL exam mistake: Not knowing stopping distance increases with the SQUARE of speed. Doubling speed = 4x braking distance!' },
        ],
        content_ar: [
          { type: 'heading', text: 'التوجيه وإدارة السرعة' },
          { type: 'paragraph', text: 'التحكم بمركبة تجارية يتطلب إتقان التوجيه، إدارة السرعة، إدارة المسافات، والتواصل مع السائقين الآخرين. شاحنة محملة بالكامل عند 55 ميل/ساعة تحتاج طول ملعب كرة قدم للتوقف.' },
          { type: 'heading', text: 'معادلة مسافة التوقف' },
          { type: 'paragraph', text: 'مسافة التوقف الكلية = مسافة الإدراك + مسافة رد الفعل + مسافة الفرملة. عند 55 ميل/ساعة: إدراك (60 قدم) + رد فعل (60 قدم) + فرملة (280 قدم) = 400 قدم إجمالي. تتضاعف على الطرق الرطبة وتزيد حتى 10 أضعاف على الجليد.' },
          { type: 'svg', id: 'stopping-distance' },
          { type: 'heading', text: 'قواعد إدارة السرعة' },
          { type: 'list', items: [
            'على المنحنيات — أبطئ قبل المنحنى. السرعة المنشورة للسيارات، اطرح 5-10 ميل/ساعة للشاحنات',
            'على المنحدرات — اختر الترس المناسب قبل النزول. استخدم فرملة المحرك',
            'على الطرق الرطبة — خفّض السرعة بمقدار 1/3',
            'على الثلج المضغوط — خفّض السرعة بمقدار 1/2',
            'على الجليد — توقف عن القيادة إن أمكن',
            'في الضباب — استخدم الأضواء المنخفضة فقط',
          ]},
          { type: 'heading', text: 'مسافة المتابعة' },
          { type: 'paragraph', text: 'قاعدة المتابعة الآمنة: ثانية واحدة لكل 10 أقدام من طول المركبة تحت 40 ميل/ساعة. فوق 40 ميل/ساعة، أضف ثانية إضافية. شاحنة 60 قدم عند 50 ميل/ساعة تحتاج 7 ثوان على الأقل. في الظروف السيئة، ضاعفها.' },
          { type: 'tip', text: 'الخطأ الأكثر شيوعاً في امتحان CDL: عدم معرفة أن مسافة التوقف تزداد بمربع السرعة. مضاعفة السرعة = 4 أضعاف مسافة الفرملة!' },
        ],
      },
      {
        title_en: 'Cargo Management',
        title_ar: 'إدارة الحمولة',
        icon: '📦',
        content_en: [
          { type: 'heading', text: 'Cargo Securement Rules' },
          { type: 'paragraph', text: 'Proper cargo securement prevents accidents, protects other drivers, and is required by federal law. The driver is ALWAYS responsible for cargo — even if someone else loaded it. You must inspect your cargo before starting, within the first 50 miles, and then every 3 hours or 150 miles.' },
          { type: 'heading', text: 'Tiedown Requirements' },
          { type: 'list', items: [
            'Cargo under 5 feet — At least 1 tiedown',
            'Cargo 5 to 10 feet — At least 2 tiedowns',
            'Cargo over 10 feet — 2 tiedowns + 1 additional for every 10 extra feet',
            'Tiedowns must be the right TYPE for the cargo (chains, straps, cables)',
            'Combined strength of tiedowns must equal 1.5x the weight of the cargo',
          ]},
          { type: 'svg', id: 'cargo-securement' },
          { type: 'heading', text: 'Weight Distribution & Center of Gravity' },
          { type: 'paragraph', text: 'How you load cargo affects vehicle stability. A high center of gravity causes rollovers on curves. Federal weight limits: 20,000 lbs per single axle, 34,000 lbs per tandem axle, 80,000 lbs gross vehicle weight. Overloaded trucks handle poorly and damage roads.' },
          { type: 'important', text: 'Keep heavy cargo LOW and CENTERED. A top-heavy load is the #1 cause of rollovers on curves and exit ramps.' },
          { type: 'tip', text: 'Exam key: The driver is ALWAYS responsible for cargo. "Someone else loaded it" is never an excuse. You must check it yourself.' },
        ],
        content_ar: [
          { type: 'heading', text: 'قواعد تثبيت الحمولة' },
          { type: 'paragraph', text: 'تثبيت الحمولة الصحيح يمنع الحوادث ويحمي السائقين الآخرين وهو مطلوب بموجب القانون الفيدرالي. السائق مسؤول دائماً عن الحمولة — حتى لو حمّلها شخص آخر. يجب فحص الحمولة قبل البدء، خلال أول 50 ميل، ثم كل 3 ساعات أو 150 ميل.' },
          { type: 'heading', text: 'متطلبات أدوات الربط' },
          { type: 'list', items: [
            'حمولة أقل من 5 أقدام — رباط واحد على الأقل',
            'حمولة 5 إلى 10 أقدام — رباطان على الأقل',
            'حمولة أكثر من 10 أقدام — رباطان + رباط إضافي لكل 10 أقدام',
            'يجب أن تكون الأربطة من النوع المناسب للحمولة',
            'القوة المجمعة للأربطة يجب أن تساوي 1.5 ضعف وزن الحمولة',
          ]},
          { type: 'svg', id: 'cargo-securement' },
          { type: 'heading', text: 'توزيع الوزن ومركز الثقل' },
          { type: 'paragraph', text: 'طريقة تحميل الحمولة تؤثر على استقرار المركبة. مركز ثقل مرتفع يسبب انقلاب على المنحنيات. حدود الوزن الفيدرالية: 20,000 رطل للمحور المفرد، 34,000 للمحور المزدوج، 80,000 الوزن الإجمالي.' },
          { type: 'important', text: 'ضع الحمولة الثقيلة في الأسفل والوسط. الحمولة المرتفعة هي السبب الأول للانقلاب على المنحنيات.' },
          { type: 'tip', text: 'مفتاح الامتحان: السائق مسؤول دائماً عن الحمولة. "شخص آخر حمّلها" ليس عذراً أبداً.' },
        ],
      },
    ],
  },
  {
    id: 'airbrakes',
    icon: '💨',
    title_en: 'Air Brakes',
    title_ar: 'الفرامل الهوائية',
    desc_en: 'Master the air brake system — how it works, key PSI thresholds, inspection procedures, and emergency protocols.',
    desc_ar: 'أتقن نظام فرامل الهواء — كيف يعمل، عتبات PSI الرئيسية، إجراءات الفحص، وبروتوكولات الطوارئ.',
    color: '#06b6d4',
    sections: [
      {
        title_en: 'How Air Brakes Work',
        title_ar: 'كيف تعمل فرامل الهواء',
        icon: '⚙️',
        content_en: [
          { type: 'heading', text: 'The Air Brake System' },
          { type: 'paragraph', text: 'Air brakes use compressed air instead of hydraulic fluid to stop vehicles. The system has three main subsystems: the service brake (foot pedal for normal stopping), the parking brake (spring brakes for parking), and the emergency brake (activates automatically on air loss).' },
          { type: 'svg', id: 'air-brake-system' },
          { type: 'heading', text: 'Key Components' },
          { type: 'list', items: [
            'Air compressor — Pumps air into storage tanks. Driven by the engine via gears or belt',
            'Governor — Controls compressor. Cut-out at ~125 PSI, cut-in at ~100 PSI',
            'Air storage tanks — Store compressed air. Must be drained daily to remove moisture',
            'Brake chambers — Convert air pressure to mechanical force on brake shoes',
            'Slack adjusters — Connect chambers to brake shoes. Compensate for wear',
            'Brake drums & shoes — Shoes press against drums to create friction and stop the wheel',
            'S-cam — Twisted by the slack adjuster to push brake shoes against the drum',
          ]},
          { type: 'heading', text: 'Critical PSI Numbers' },
          { type: 'important', text: 'Memorize these numbers — they appear on EVERY CDL air brake exam:' },
          { type: 'list', items: [
            '125 PSI — Governor cut-out (compressor stops pumping)',
            '100 PSI — Governor cut-in (compressor starts pumping)',
            '60 PSI — Low air pressure warning activates (buzzer/light)',
            '20-45 PSI — Spring brakes lock on automatically',
            '45 seconds — Maximum time to build from 85 to 100 PSI',
            '3 PSI/minute — Maximum air loss rate (single vehicle, brakes off)',
            '4 PSI/minute — Maximum air loss rate (combination vehicle, brakes off)',
          ]},
          { type: 'tip', text: 'PSI memory trick: "125-100-60-45-20" — Think of it counting down. Governor cuts out at 125, cuts in at 100, warning at 60, build-up test at 45 seconds, springs engage at 20-45.' },
        ],
        content_ar: [
          { type: 'heading', text: 'نظام فرامل الهواء' },
          { type: 'paragraph', text: 'فرامل الهواء تستخدم هواء مضغوط بدلاً من السائل الهيدروليكي لإيقاف المركبات. النظام له ثلاثة أنظمة فرعية: فرامل الخدمة (دواسة القدم للتوقف العادي)، فرامل الوقوف (فرامل النابض للوقوف)، وفرامل الطوارئ (تعمل تلقائياً عند فقدان الهواء).' },
          { type: 'svg', id: 'air-brake-system' },
          { type: 'heading', text: 'المكونات الرئيسية' },
          { type: 'list', items: [
            'ضاغط الهواء — يضخ الهواء في خزانات التخزين. يعمل بواسطة المحرك',
            'المنظم — يتحكم بالضاغط. يقطع عند ~125 PSI، يبدأ عند ~100 PSI',
            'خزانات تخزين الهواء — تخزن الهواء المضغوط. يجب تفريغها يومياً لإزالة الرطوبة',
            'غرف الفرامل — تحول ضغط الهواء إلى قوة ميكانيكية',
            'منظمات الخلوص — تربط الغرف بأحذية الفرامل',
            'طبلات وأحذية الفرامل — الأحذية تضغط على الطبلات لتوليد احتكاك',
            'كام S — يُلف بواسطة منظم الخلوص لدفع أحذية الفرامل',
          ]},
          { type: 'heading', text: 'أرقام PSI الحرجة' },
          { type: 'important', text: 'احفظ هذه الأرقام — تظهر في كل امتحان فرامل هواء CDL:' },
          { type: 'list', items: [
            '125 PSI — قطع المنظم (الضاغط يتوقف عن الضخ)',
            '100 PSI — بدء المنظم (الضاغط يبدأ الضخ)',
            '60 PSI — تحذير انخفاض ضغط الهواء يعمل (جرس/ضوء)',
            '20-45 PSI — فرامل النابض تقفل تلقائياً',
            '45 ثانية — الحد الأقصى للبناء من 85 إلى 100 PSI',
            '3 PSI/دقيقة — الحد الأقصى لفقدان الهواء (مركبة واحدة)',
            '4 PSI/دقيقة — الحد الأقصى لفقدان الهواء (مركبة مركبة)',
          ]},
          { type: 'tip', text: 'حيلة حفظ PSI: "125-100-60-45-20" — فكر بها كعد تنازلي. المنظم يقطع عند 125، يبدأ عند 100، تحذير عند 60، اختبار البناء 45 ثانية، النوابض تعمل عند 20-45.' },
        ],
      },
      {
        title_en: 'Dual Air Brake System & Inspection',
        title_ar: 'نظام الفرامل المزدوج والفحص',
        icon: '🔍',
        content_en: [
          { type: 'heading', text: 'The Dual System' },
          { type: 'paragraph', text: 'Modern trucks use a dual air brake system with TWO independent systems — primary and secondary. If one system fails, the other provides partial braking. The primary typically controls rear axle brakes; the secondary controls front axle brakes. Both share the same brake pedal.' },
          { type: 'heading', text: 'Spring Brakes (Parking/Emergency)' },
          { type: 'paragraph', text: 'Spring brakes are your fail-safe. They are held OFF by air pressure during normal driving. When air pressure drops (parking or emergency), powerful springs apply the brakes automatically. This is why they\'re called "fail-safe" — they work even when everything else fails.' },
          { type: 'important', text: 'NEVER push the brake pedal down when spring brakes are on. The combined force can damage brake components.' },
          { type: 'heading', text: 'Air Brake Inspection Steps' },
          { type: 'list', items: [
            'Test low pressure warning — pump brake pedal to reduce air. Warning must activate before 60 PSI',
            'Test spring brakes — continue pumping. Spring brakes must engage between 20-45 PSI',
            'Test air build-up rate — with engine at idle, pressure should go from 85 to 100 PSI in 45 seconds or less',
            'Test air leakage rate — engine off, brakes released: should not lose more than 3 PSI in 1 minute (single) or 4 PSI (combination)',
            'Test service brakes — with vehicle moving slowly (~5 mph), apply brakes firmly. Vehicle should stop straight, without pulling',
          ]},
          { type: 'svg', id: 'dual-air-system' },
          { type: 'tip', text: 'Exam favorite: "What happens if one system fails?" Answer: The other system still has enough air to stop the vehicle, but stopping power is reduced. Pull over safely immediately.' },
        ],
        content_ar: [
          { type: 'heading', text: 'النظام المزدوج' },
          { type: 'paragraph', text: 'الشاحنات الحديثة تستخدم نظام فرامل هوائية مزدوج بنظامين مستقلين — أساسي وثانوي. إذا فشل أحدهما، الآخر يوفر فرملة جزئية. الأساسي يتحكم عادة بفرامل المحور الخلفي؛ الثانوي يتحكم بفرامل المحور الأمامي.' },
          { type: 'heading', text: 'فرامل النابض (الوقوف/الطوارئ)' },
          { type: 'paragraph', text: 'فرامل النابض هي نظام الأمان الاحتياطي. تبقى معطلة بضغط الهواء أثناء القيادة العادية. عندما ينخفض ضغط الهواء، نوابض قوية تطبق الفرامل تلقائياً. لهذا تسمى "آمنة عند الفشل".' },
          { type: 'important', text: 'لا تضغط على دواسة الفرامل أبداً عندما تكون فرامل النابض مفعلة. القوة المجتمعة يمكن أن تتلف مكونات الفرامل.' },
          { type: 'heading', text: 'خطوات فحص فرامل الهواء' },
          { type: 'list', items: [
            'اختبار تحذير الضغط المنخفض — اضغط دواسة الفرامل لتقليل الهواء. التحذير يجب أن يعمل قبل 60 PSI',
            'اختبار فرامل النابض — استمر بالضغط. يجب أن تعمل بين 20-45 PSI',
            'اختبار معدل بناء الهواء — الضغط يجب أن ينتقل من 85 إلى 100 PSI خلال 45 ثانية',
            'اختبار معدل تسرب الهواء — يجب ألا يتجاوز 3 PSI/دقيقة (مركبة واحدة) أو 4 PSI (مركبة)',
            'اختبار فرامل الخدمة — بسرعة بطيئة (~5 ميل/ساعة)، طبق الفرامل بقوة',
          ]},
          { type: 'svg', id: 'dual-air-system' },
          { type: 'tip', text: 'سؤال الامتحان المفضل: "ماذا يحدث إذا فشل نظام واحد؟" الجواب: النظام الآخر لا يزال لديه هواء كافٍ لإيقاف المركبة، لكن قوة التوقف تقل. توقف بأمان فوراً.' },
        ],
      },
    ],
  },
  {
    id: 'combination',
    icon: '🚛',
    title_en: 'Combination Vehicles',
    title_ar: 'المركبات المركبة',
    desc_en: 'Coupling, uncoupling, and the unique handling characteristics of tractor-trailer rigs.',
    desc_ar: 'التوصيل، الفصل، وخصائص المناورة الفريدة لمجموعات الجرار والمقطورة.',
    color: '#8b5cf6',
    sections: [
      {
        title_en: 'Coupling & Uncoupling',
        title_ar: 'التوصيل والفصل',
        icon: '🔗',
        content_en: [
          { type: 'heading', text: 'Coupling Procedure (Step by Step)' },
          { type: 'paragraph', text: 'Coupling is one of the most critical skills for combination vehicle drivers. An improperly coupled trailer can separate at highway speed — a catastrophic event. Follow these steps EXACTLY every time.' },
          { type: 'list', items: [
            'Step 1: Inspect the fifth wheel — Check for damage, proper lubrication, and that the jaws are open',
            'Step 2: Inspect the trailer — Check kingpin is not bent/broken. Make sure trailer brakes are locked and wheels chocked',
            'Step 3: Back under the trailer — Align the tractor fifth wheel with the trailer kingpin. Back slowly until the fifth wheel engages the kingpin',
            'Step 4: Check the coupling — Pull tractor forward gently against locked trailer brakes (tug test). Get out and visually verify no space between upper and lower fifth wheel. Locking jaws must be closed around the kingpin',
            'Step 5: Connect air lines — Blue (service) to blue, red (emergency) to red. Supply air, check for leaks',
            'Step 6: Connect electrical — Plug in the 7-way electrical cord for lights',
            'Step 7: Raise landing gear — Fully retracted to prevent dragging',
            'Step 8: Test — Check all lights, brakes, and do another walk-around',
          ]},
          { type: 'svg', id: 'coupling-system' },
          { type: 'heading', text: 'Uncoupling Procedure' },
          { type: 'list', items: [
            'Step 1: Position on firm, level ground. Chock trailer wheels',
            'Step 2: Lower landing gear until it touches ground with some pressure on it',
            'Step 3: Disconnect air lines and electrical cord. Secure to dummy couplers or hang properly',
            'Step 4: Unlock the fifth wheel release handle',
            'Step 5: Pull tractor forward slowly until fifth wheel clears the kingpin',
            'Step 6: Secure the tractor. Inspect the trailer that it\'s stable on its landing gear',
          ]},
          { type: 'important', text: 'The TUG TEST is critical. After coupling, pull forward with trailer brakes locked. If the trailer moves, the coupling FAILED — redo it.' },
          { type: 'tip', text: 'Air line color memory: "Blue = Brake Service" (both start with B). Red = Emergency (red = danger/emergency).' },
        ],
        content_ar: [
          { type: 'heading', text: 'إجراء التوصيل (خطوة بخطوة)' },
          { type: 'paragraph', text: 'التوصيل من أهم المهارات لسائقي المركبات المركبة. مقطورة موصلة بشكل خاطئ يمكن أن تنفصل على سرعة الطريق السريع — حدث كارثي. اتبع هذه الخطوات بدقة كل مرة.' },
          { type: 'list', items: [
            'الخطوة 1: افحص العجلة الخامسة — تحقق من التلف والتشحيم وأن الفكوك مفتوحة',
            'الخطوة 2: افحص المقطورة — تحقق أن الكينج بن غير منحنٍ/مكسور. تأكد أن فرامل المقطورة مقفلة',
            'الخطوة 3: ارجع تحت المقطورة — محاذاة العجلة الخامسة مع الكينج بن. ارجع ببطء',
            'الخطوة 4: تحقق من التوصيل — اسحب الجرار للأمام برفق (اختبار السحب). انزل وتحقق بصرياً',
            'الخطوة 5: وصّل خطوط الهواء — أزرق (خدمة) بأزرق، أحمر (طوارئ) بأحمر',
            'الخطوة 6: وصّل الكهرباء — سلك الكهرباء 7 طرق للأضواء',
            'الخطوة 7: ارفع قوائم الارتكاز — مطوية بالكامل لمنع السحب',
            'الخطوة 8: اختبر — تحقق من جميع الأضواء والفرامل',
          ]},
          { type: 'svg', id: 'coupling-system' },
          { type: 'heading', text: 'إجراء الفصل' },
          { type: 'list', items: [
            'الخطوة 1: قف على أرض مستوية صلبة. ثبّت عجلات المقطورة',
            'الخطوة 2: أنزل قوائم الارتكاز حتى تلمس الأرض بضغط',
            'الخطوة 3: افصل خطوط الهواء والكهرباء. ثبتها بشكل آمن',
            'الخطوة 4: افتح قفل مقبض تحرير العجلة الخامسة',
            'الخطوة 5: اسحب الجرار للأمام ببطء',
            'الخطوة 6: ثبّت الجرار. تحقق أن المقطورة مستقرة',
          ]},
          { type: 'important', text: 'اختبار السحب حاسم. بعد التوصيل، اسحب للأمام مع فرامل المقطورة مقفلة. إذا تحركت المقطورة، التوصيل فشل.' },
          { type: 'tip', text: 'حفظ ألوان خطوط الهواء: "أزرق = خدمة الفرامل". أحمر = طوارئ (أحمر = خطر/طوارئ).' },
        ],
      },
      {
        title_en: 'Safe Driving & Jackknife Prevention',
        title_ar: 'القيادة الآمنة ومنع الانثناء',
        icon: '⚠️',
        content_en: [
          { type: 'heading', text: 'Jackknifing' },
          { type: 'paragraph', text: 'Jackknifing occurs when the tractor\'s drive wheels lose traction and the trailer pushes the tractor sideways, folding the rig like a jackknife. It happens in seconds and is nearly impossible to recover from once it starts.' },
          { type: 'svg', id: 'jackknife-diagram' },
          { type: 'heading', text: 'Causes of Jackknifing' },
          { type: 'list', items: [
            'Over-braking — Braking too hard, especially on slippery surfaces',
            'Speeding on curves — Centrifugal force pushes the trailer outward',
            'Trailer is lighter than tractor — Empty or lightly loaded trailers jackknife easier',
            'Sudden steering — Quick lane changes at speed',
          ]},
          { type: 'heading', text: 'Prevention' },
          { type: 'list', items: [
            'Brake gently and early. Never slam the brakes',
            'Keep cargo properly loaded — an empty trailer is more dangerous than a full one',
            'Slow down in rain, snow, and ice BEFORE you need to brake',
            'When trailer starts to skid, take your foot OFF the brake — let the wheels regain traction',
            'NEVER use the trailer hand brake to try to stop a jackknife',
          ]},
          { type: 'heading', text: 'Trailer Swing & Offtracking' },
          { type: 'paragraph', text: 'On turns, the trailer wheels follow a shorter path than the tractor (offtracking). The longer the trailer, the more it cuts inside the turn. When turning right, swing wide enough so the trailer clears the curb — but not so wide that cars try to pass on your right.' },
          { type: 'tip', text: 'Remember: "Turn right, go wide. But watch the right side." Right turns are the most dangerous because of the blind spot and offtracking.' },
        ],
        content_ar: [
          { type: 'heading', text: 'الانثناء (Jackknifing)' },
          { type: 'paragraph', text: 'الانثناء يحدث عندما تفقد عجلات القيادة الثبات والمقطورة تدفع الجرار جانبياً. يحدث في ثوانٍ ويكاد يكون مستحيل التعافي منه بعد بدايته.' },
          { type: 'svg', id: 'jackknife-diagram' },
          { type: 'heading', text: 'أسباب الانثناء' },
          { type: 'list', items: [
            'فرملة مفرطة — الفرملة بقوة، خاصة على الأسطح الزلقة',
            'السرعة على المنحنيات — قوة الطرد المركزي تدفع المقطورة للخارج',
            'المقطورة أخف من الجرار — المقطورات الفارغة تنثني أسهل',
            'توجيه مفاجئ — تغيير المسار السريع بسرعة عالية',
          ]},
          { type: 'heading', text: 'الوقاية' },
          { type: 'list', items: [
            'افرمل بلطف ومبكراً. لا تضغط الفرامل بقوة أبداً',
            'حافظ على الحمولة محملة بشكل صحيح — المقطورة الفارغة أخطر من الممتلئة',
            'أبطئ في المطر والثلج والجليد قبل أن تحتاج للفرملة',
            'عندما تبدأ المقطورة بالانزلاق، ارفع قدمك عن الفرامل',
            'لا تستخدم فرامل المقطورة اليدوية أبداً لمحاولة إيقاف الانثناء',
          ]},
          { type: 'heading', text: 'تأرجح المقطورة والانحراف' },
          { type: 'paragraph', text: 'عند الانعطاف، عجلات المقطورة تتبع مساراً أقصر من الجرار (الانحراف). كلما كانت المقطورة أطول، زاد القطع في داخل المنعطف.' },
          { type: 'tip', text: 'تذكر: "انعطف يميناً، افتح واسعاً. لكن راقب الجانب الأيمن." الانعطافات اليمينية هي الأخطر.' },
        ],
      },
    ],
  },
  {
    id: 'hazmat',
    icon: '☢️',
    title_en: 'Hazardous Materials',
    title_ar: 'المواد الخطرة',
    desc_en: 'Placards, shipping papers, loading rules, and emergency response for dangerous cargo.',
    desc_ar: 'اللافتات، أوراق الشحن، قواعد التحميل، والاستجابة للطوارئ للحمولة الخطرة.',
    color: '#ef4444',
    sections: [
      {
        title_en: 'HazMat Classes & Placards',
        title_ar: 'فئات المواد الخطرة واللافتات',
        icon: '⚠️',
        content_en: [
          { type: 'heading', text: 'The 9 Hazard Classes' },
          { type: 'paragraph', text: 'The Department of Transportation (DOT) classifies hazardous materials into 9 classes. Each class has specific handling, placarding, and emergency response requirements. You MUST know all 9 for the HazMat endorsement exam.' },
          { type: 'svg', id: 'hazmat-classes' },
          { type: 'list', items: [
            'Class 1 — Explosives (dynamite, ammunition, fireworks)',
            'Class 2 — Gases (propane, oxygen, chlorine) — Div 2.1 Flammable, 2.2 Non-flammable, 2.3 Poisonous',
            'Class 3 — Flammable Liquids (gasoline, diesel, alcohol)',
            'Class 4 — Flammable Solids (matches, sulfur, magnesium)',
            'Class 5 — Oxidizers & Organic Peroxides (ammonium nitrate, hydrogen peroxide)',
            'Class 6 — Poisons & Infectious Substances (pesticides, medical waste)',
            'Class 7 — Radioactive (uranium, medical isotopes)',
            'Class 8 — Corrosives (battery acid, sodium hydroxide)',
            'Class 9 — Miscellaneous Dangerous Goods (dry ice, lithium batteries)',
          ]},
          { type: 'heading', text: 'Placarding Rules' },
          { type: 'paragraph', text: 'Placards are diamond-shaped warning signs placed on all 4 sides of a vehicle. Required when carrying: ANY amount of explosives, poison gas, or radioactive materials; OR 1,001+ pounds of other hazardous materials. The shipper provides placards, but the DRIVER is responsible for making sure they are displayed correctly.' },
          { type: 'important', text: 'You need a HazMat endorsement on your CDL to haul placarded amounts. This requires a written test AND a TSA background check.' },
          { type: 'tip', text: 'Memory trick for the 9 classes: "Every Good Firefighter Fights Odd Poisonous Radioactive Corrosive Messes" — Explosives, Gases, Flammable liquids, Flammable solids, Oxidizers, Poisons, Radioactive, Corrosives, Miscellaneous.' },
        ],
        content_ar: [
          { type: 'heading', text: 'فئات الخطر التسع' },
          { type: 'paragraph', text: 'وزارة النقل (DOT) تصنف المواد الخطرة إلى 9 فئات. كل فئة لها متطلبات مناولة ولافتات واستجابة طوارئ محددة. يجب أن تعرف جميع الـ9 لامتحان تصريح المواد الخطرة.' },
          { type: 'svg', id: 'hazmat-classes' },
          { type: 'list', items: [
            'فئة 1 — متفجرات (ديناميت، ذخيرة، ألعاب نارية)',
            'فئة 2 — غازات (بروبان، أكسجين، كلور)',
            'فئة 3 — سوائل قابلة للاشتعال (بنزين، ديزل، كحول)',
            'فئة 4 — مواد صلبة قابلة للاشتعال (كبريت، ماغنسيوم)',
            'فئة 5 — مؤكسدات وبيروكسيدات عضوية',
            'فئة 6 — سموم ومواد معدية (مبيدات، نفايات طبية)',
            'فئة 7 — مواد مشعة (يورانيوم، نظائر طبية)',
            'فئة 8 — أكّالات (حمض البطارية، هيدروكسيد الصوديوم)',
            'فئة 9 — بضائع خطرة متنوعة (ثلج جاف، بطاريات ليثيوم)',
          ]},
          { type: 'heading', text: 'قواعد اللافتات' },
          { type: 'paragraph', text: 'اللافتات هي علامات تحذير ماسية الشكل توضع على الجهات الأربع للمركبة. مطلوبة عند نقل: أي كمية من المتفجرات أو الغاز السام أو المواد المشعة؛ أو 1,001+ رطل من المواد الخطرة الأخرى.' },
          { type: 'important', text: 'تحتاج تصريح مواد خطرة على CDL لنقل كميات تتطلب لافتات. يتطلب اختبار كتابي وفحص خلفية TSA.' },
          { type: 'tip', text: 'حيلة حفظ الـ9 فئات: احفظها بالترتيب — متفجرات، غازات، سوائل مشتعلة، صلبة مشتعلة، مؤكسدات، سموم، مشعة، أكّالة، متنوعة.' },
        ],
      },
    ],
  },
  {
    id: 'tanker',
    icon: '🛢️',
    title_en: 'Tank Vehicles',
    title_ar: 'مركبات الصهاريج',
    desc_en: 'Liquid surge, baffles, center of gravity, and the unique dangers of hauling liquid cargo.',
    desc_ar: 'تموج السائل، الحواجز، مركز الثقل، والأخطار الفريدة لنقل الحمولة السائلة.',
    color: '#f59e0b',
    sections: [
      {
        title_en: 'Liquid Surge & Tank Design',
        title_ar: 'تموج السائل وتصميم الخزان',
        icon: '🌊',
        content_en: [
          { type: 'heading', text: 'The Danger of Liquid Surge' },
          { type: 'paragraph', text: 'Liquid surge (slosh) is the most dangerous aspect of tank vehicle operation. When you brake, turn, or accelerate, the liquid inside moves — sometimes powerfully enough to push a fully loaded tanker through an intersection or flip it on a curve.' },
          { type: 'svg', id: 'liquid-surge' },
          { type: 'heading', text: 'Tank Types' },
          { type: 'list', items: [
            'Baffled tanks — Have internal walls with holes that reduce front-to-back surge. Do NOT prevent side-to-side surge',
            'Unbaffled (smooth-bore) tanks — No internal walls. Used for food-grade liquids (milk, juice) because baffles are hard to sanitize. Most dangerous — maximum surge',
            'Compartmented tanks — Divided by solid bulkheads into separate compartments. Can carry different liquids. Weight shifts as compartments empty',
          ]},
          { type: 'heading', text: 'Outage (Ullage)' },
          { type: 'paragraph', text: 'Never fill a tank 100%. You must leave "outage" — empty space for liquid to expand as temperature rises. Without outage, expanding liquid can rupture the tank or blow off manhole covers. The amount of outage depends on the liquid and expected temperature changes.' },
          { type: 'important', text: 'Partially loaded tanks are MORE dangerous than full ones. The liquid has more room to surge. Drive extra cautiously with partial loads.' },
          { type: 'heading', text: 'Driving Tips for Tank Vehicles' },
          { type: 'list', items: [
            'Brake MUCH earlier than you would with dry cargo',
            'Take curves slower — the high center of gravity makes rollovers easy',
            'Avoid sudden lane changes or quick steering',
            'On downgrades, use a lower gear than you would for dry cargo',
            'In stop-and-go traffic, leave extra following distance for surge effect on braking',
          ]},
          { type: 'tip', text: 'The #1 killer in tanker accidents is ROLLOVER from taking curves too fast. The posted speed on curve signs is for cars — tankers need to go 5-10 mph slower.' },
        ],
        content_ar: [
          { type: 'heading', text: 'خطر تموج السائل' },
          { type: 'paragraph', text: 'تموج السائل هو الجانب الأخطر في تشغيل مركبات الصهاريج. عندما تفرمل أو تنعطف أو تسرّع، السائل بالداخل يتحرك — أحياناً بقوة كافية لدفع صهريج عبر تقاطع أو قلبه على منحنى.' },
          { type: 'svg', id: 'liquid-surge' },
          { type: 'heading', text: 'أنواع الخزانات' },
          { type: 'list', items: [
            'خزانات بحواجز — جدران داخلية بثقوب تقلل التموج الأمامي-الخلفي. لا تمنع التموج الجانبي',
            'خزانات بدون حواجز (ملساء) — بدون جدران داخلية. للسوائل الغذائية. الأخطر — أقصى تموج',
            'خزانات بحجرات — مقسمة بحواجز صلبة. يمكن نقل سوائل مختلفة. الوزن يتغير مع تفريغ الحجرات',
          ]},
          { type: 'heading', text: 'الفراغ (Outage)' },
          { type: 'paragraph', text: 'لا تملأ الخزان 100% أبداً. يجب ترك "فراغ" — مساحة فارغة لتمدد السائل مع ارتفاع الحرارة. بدون فراغ، السائل المتمدد يمكن أن يكسر الخزان.' },
          { type: 'important', text: 'الخزانات الممتلئة جزئياً أخطر من الممتلئة. السائل لديه مساحة أكبر للتموج. قد بحذر إضافي مع الأحمال الجزئية.' },
          { type: 'heading', text: 'نصائح قيادة مركبات الصهاريج' },
          { type: 'list', items: [
            'افرمل أبكر بكثير مما تفعل مع الحمولة الجافة',
            'خذ المنحنيات أبطأ — مركز الثقل المرتفع يسهل الانقلاب',
            'تجنب تغيير المسار المفاجئ أو التوجيه السريع',
            'على المنحدرات، استخدم ترساً أقل',
            'في حركة المرور المتقطعة، اترك مسافة متابعة إضافية',
          ]},
          { type: 'tip', text: 'القاتل الأول في حوادث الصهاريج هو الانقلاب من أخذ المنحنيات بسرعة كبيرة. السرعة المنشورة للسيارات — الصهاريج تحتاج أبطأ بـ5-10 ميل/ساعة.' },
        ],
      },
    ],
  },
  {
    id: 'passenger',
    icon: '👥',
    title_en: 'Transporting Passengers',
    title_ar: 'نقل الركاب',
    desc_en: 'Passenger safety, loading/unloading, emergency evacuation, and bus operation rules.',
    desc_ar: 'سلامة الركاب، التحميل/التنزيل، الإخلاء الطارئ، وقواعد تشغيل الحافلات.',
    color: '#10b981',
    sections: [
      {
        title_en: 'Passenger Safety & Bus Operations',
        title_ar: 'سلامة الركاب وتشغيل الحافلات',
        icon: '🚌',
        content_en: [
          { type: 'heading', text: 'Your #1 Job: Passenger Safety' },
          { type: 'paragraph', text: 'As a passenger vehicle driver, every decision you make affects the lives of your passengers. You must ensure safe loading/unloading, maintain vehicle control, and be prepared for emergencies at all times.' },
          { type: 'heading', text: 'Before Driving' },
          { type: 'list', items: [
            'Complete a thorough pre-trip inspection including all emergency equipment',
            'Check that all emergency exits work and are not blocked',
            'Verify the aisle is clear — no luggage, standing passengers behind the standee line',
            'Ensure all required signage is posted (No Smoking, emergency exit instructions)',
            'Check mirrors, wheelchair lift (if equipped), kneeling feature',
          ]},
          { type: 'heading', text: 'Standee Line Rules' },
          { type: 'paragraph', text: 'The standee line marks the boundary behind which standing passengers must stay. No one is allowed in front of this line. At speeds above 15 mph (on most buses), NO standing passengers are allowed.' },
          { type: 'heading', text: 'Emergency Evacuation' },
          { type: 'list', items: [
            'Evacuate when: fire or danger of fire, vehicle in unsafe position, or imminent crash danger',
            'Know ALL emergency exits: doors, windows, roof hatches',
            'Help disabled passengers first',
            'Account for ALL passengers after evacuation',
            'Move passengers at least 100 feet away and upwind from the vehicle',
          ]},
          { type: 'important', text: 'Never leave the bus with passengers aboard and the engine running. If you must leave, secure the vehicle and take the key.' },
          { type: 'tip', text: 'Exam key: Passenger safety always comes FIRST. When in doubt on a test question, the answer that prioritizes passenger safety is almost always correct.' },
        ],
        content_ar: [
          { type: 'heading', text: 'مهمتك الأولى: سلامة الركاب' },
          { type: 'paragraph', text: 'كسائق مركبة ركاب، كل قرار تتخذه يؤثر على حياة ركابك. يجب أن تضمن تحميل/تنزيل آمن، والتحكم بالمركبة، والاستعداد للطوارئ في جميع الأوقات.' },
          { type: 'heading', text: 'قبل القيادة' },
          { type: 'list', items: [
            'أكمل فحص ما قبل الرحلة الشامل بما في ذلك جميع معدات الطوارئ',
            'تحقق أن جميع مخارج الطوارئ تعمل وغير مسدودة',
            'تأكد أن الممر خالٍ — لا أمتعة، الركاب الواقفون خلف خط الوقوف',
            'تأكد من وجود جميع اللافتات المطلوبة (ممنوع التدخين، تعليمات الطوارئ)',
            'تحقق من المرايا، مصعد الكرسي المتحرك، ميزة الانخفاض',
          ]},
          { type: 'heading', text: 'قواعد خط الوقوف' },
          { type: 'paragraph', text: 'خط الوقوف يحدد الحد الذي يجب أن يقف خلفه الركاب الواقفون. لا يُسمح لأحد أمام هذا الخط. على سرعات فوق 15 ميل/ساعة، لا يُسمح بركاب واقفين.' },
          { type: 'heading', text: 'الإخلاء الطارئ' },
          { type: 'list', items: [
            'أخلِ عند: وجود حريق، المركبة في وضع غير آمن، أو خطر اصطدام وشيك',
            'اعرف جميع مخارج الطوارئ: أبواب، نوافذ، فتحات السقف',
            'ساعد الركاب من ذوي الإعاقة أولاً',
            'عُد جميع الركاب بعد الإخلاء',
            'انقل الركاب 100 قدم على الأقل بعيداً وعكس اتجاه الريح',
          ]},
          { type: 'important', text: 'لا تترك الحافلة أبداً مع الركاب على متنها والمحرك يعمل. إذا اضطررت للمغادرة، ثبّت المركبة وخذ المفتاح.' },
          { type: 'tip', text: 'مفتاح الامتحان: سلامة الركاب تأتي دائماً أولاً. عند الشك في سؤال الاختبار، الإجابة التي تعطي الأولوية لسلامة الركاب صحيحة دائماً تقريباً.' },
        ],
      },
    ],
  },
  {
    id: 'doubles',
    icon: '🔗',
    title_en: 'Doubles & Triples',
    title_ar: 'المقطورات المزدوجة والثلاثية',
    desc_en: 'Coupling order, crack-the-whip effect, and special handling for multi-trailer rigs.',
    desc_ar: 'ترتيب التوصيل، تأثير كسر السوط، والمعالجة الخاصة للمقطورات المتعددة.',
    color: '#6366f1',
    sections: [
      {
        title_en: 'Doubles & Triples Operation',
        title_ar: 'تشغيل المزدوجة والثلاثية',
        icon: '🔗',
        content_en: [
          { type: 'heading', text: 'Coupling Order Matters' },
          { type: 'paragraph', text: 'The order you place trailers critically affects stability. The heaviest trailer ALWAYS goes first (closest to the tractor). The lightest trailer goes last. This minimizes the crack-the-whip effect that causes the rear trailer to sway violently.' },
          { type: 'svg', id: 'doubles-triples' },
          { type: 'heading', text: 'The Crack-the-Whip Effect' },
          { type: 'paragraph', text: 'Like cracking a whip, the last trailer in a combination amplifies every movement of the tractor. A small lane change at the tractor becomes a violent sway at the last trailer. This effect is strongest with triples and is the main reason triples are restricted to certain highways.' },
          { type: 'heading', text: 'Coupling Doubles' },
          { type: 'list', items: [
            'Step 1: Couple the tractor to the first (heaviest) semi-trailer normally',
            'Step 2: Position the converter dolly in front of the second trailer',
            'Step 3: Back the first combination under the second trailer\'s nose',
            'Step 4: Lock the dolly fifth wheel onto the second trailer\'s kingpin',
            'Step 5: Connect all air and electrical lines',
            'Step 6: Raise the second trailer\'s landing gear',
            'Step 7: Inspect ALL coupling points, do a pull test',
          ]},
          { type: 'important', text: 'Triples coupling: heaviest first, lightest last. Inspect EVERY coupling point — you now have 3x the connection points that could fail.' },
          { type: 'heading', text: 'Safe Driving Tips' },
          { type: 'list', items: [
            'Allow MUCH more following distance — stopping distance is greatly increased',
            'Make lane changes and turns very gradually',
            'Avoid sudden braking — the rear trailer will whip',
            'Go slower on curves than with single trailers',
            'Check all mirrors constantly — your rig is very long',
          ]},
          { type: 'tip', text: 'Weight order memory: "Heavy-Medium-Light from front to back" — just like stacking blocks. Put the heavy stuff on the bottom (close to the tractor) so it doesn\'t whip around.' },
        ],
        content_ar: [
          { type: 'heading', text: 'ترتيب التوصيل مهم' },
          { type: 'paragraph', text: 'ترتيب وضع المقطورات يؤثر بشكل حاسم على الاستقرار. المقطورة الأثقل دائماً أولاً (الأقرب للجرار). الأخف في الآخر. هذا يقلل تأثير كسر السوط.' },
          { type: 'svg', id: 'doubles-triples' },
          { type: 'heading', text: 'تأثير كسر السوط' },
          { type: 'paragraph', text: 'مثل كسر السوط، المقطورة الأخيرة تضخم كل حركة للجرار. تغيير مسار صغير عند الجرار يصبح تأرجحاً عنيفاً في المقطورة الأخيرة.' },
          { type: 'heading', text: 'توصيل المزدوجة' },
          { type: 'list', items: [
            'الخطوة 1: وصّل الجرار بأول مقطورة (الأثقل) بشكل عادي',
            'الخطوة 2: ضع الدولي المحول أمام المقطورة الثانية',
            'الخطوة 3: ارجع المجموعة الأولى تحت أنف المقطورة الثانية',
            'الخطوة 4: أقفل العجلة الخامسة للدولي على كينج بن المقطورة الثانية',
            'الخطوة 5: وصّل جميع خطوط الهواء والكهرباء',
            'الخطوة 6: ارفع قوائم ارتكاز المقطورة الثانية',
            'الخطوة 7: افحص جميع نقاط التوصيل واعمل اختبار سحب',
          ]},
          { type: 'important', text: 'توصيل الثلاثية: الأثقل أولاً، الأخف آخراً. افحص كل نقطة توصيل — لديك الآن 3 أضعاف نقاط الاتصال التي قد تفشل.' },
          { type: 'heading', text: 'نصائح القيادة الآمنة' },
          { type: 'list', items: [
            'اترك مسافة متابعة أكبر بكثير',
            'غيّر المسار وانعطف بتدرج كبير',
            'تجنب الفرملة المفاجئة — المقطورة الخلفية ستتأرجح',
            'أبطئ على المنحنيات أكثر من المقطورات المفردة',
            'تحقق من جميع المرايا باستمرار',
          ]},
          { type: 'tip', text: 'حفظ ترتيب الوزن: "ثقيل-متوسط-خفيف من الأمام للخلف" — مثل تكديس المكعبات. ضع الثقيل في الأسفل.' },
        ],
      },
    ],
  },
  {
    id: 'schoolbus',
    icon: '🚌',
    title_en: 'School Bus',
    title_ar: 'الحافلة المدرسية',
    desc_en: 'Danger zones, loading/unloading children, railroad crossings, and emergency procedures.',
    desc_ar: 'مناطق الخطر، تحميل/تنزيل الأطفال، تقاطعات السكك الحديدية، وإجراءات الطوارئ.',
    color: '#eab308',
    sections: [
      {
        title_en: 'Danger Zones & Loading',
        title_ar: 'مناطق الخطر والتحميل',
        icon: '⚠️',
        content_en: [
          { type: 'heading', text: 'The School Bus Danger Zone' },
          { type: 'paragraph', text: 'The danger zone extends 10 feet in all directions around the school bus. This is where children are at greatest risk of being struck — either by the bus itself or by passing motorists who don\'t stop. As the driver, you MUST control this zone.' },
          { type: 'svg', id: 'danger-zone' },
          { type: 'heading', text: 'Loading & Unloading Procedures' },
          { type: 'list', items: [
            'Activate amber warning lights 200 feet before the stop',
            'When stopped: activate red flashing lights AND extend the stop arm',
            'Open the door only when all traffic has stopped',
            'Children must walk at least 10 feet in front of the bus (where driver can see them)',
            'Count students getting off. Wait until they are at least 10 feet away from the bus',
            'Check ALL mirrors before moving. If you cannot account for a child, SECURE the bus and get out to check',
            'NEVER move the bus until all children are safely off the road',
          ]},
          { type: 'heading', text: 'Railroad Crossing Protocol' },
          { type: 'paragraph', text: 'School buses MUST stop at ALL railroad crossings. Stop between 15 and 50 feet from the nearest rail. Open the door and window to listen for trains. Look both directions. Do NOT shift gears while crossing the tracks.' },
          { type: 'important', text: 'A child\'s life depends on YOUR attention. Never use a cell phone, eat, or have ANY distraction while loading/unloading. Keep your eyes on the mirrors and the danger zone.' },
          { type: 'tip', text: 'The most tested school bus topic: the 10-foot danger zone. If a question mentions "danger zone," the answer almost always involves 10 feet.' },
        ],
        content_ar: [
          { type: 'heading', text: 'منطقة الخطر في الحافلة المدرسية' },
          { type: 'paragraph', text: 'منطقة الخطر تمتد 10 أقدام في جميع الاتجاهات حول الحافلة المدرسية. هنا يكون الأطفال في أكبر خطر للإصابة. كسائق، يجب أن تتحكم في هذه المنطقة.' },
          { type: 'svg', id: 'danger-zone' },
          { type: 'heading', text: 'إجراءات التحميل والتنزيل' },
          { type: 'list', items: [
            'فعّل الأضواء الكهرمانية التحذيرية 200 قدم قبل التوقف',
            'عند التوقف: فعّل الأضواء الحمراء الوامضة ومد ذراع التوقف',
            'افتح الباب فقط عندما تتوقف جميع حركة المرور',
            'يجب أن يمشي الأطفال 10 أقدام على الأقل أمام الحافلة',
            'عُد الطلاب النازلين. انتظر حتى يبتعدوا 10 أقدام على الأقل',
            'تحقق من جميع المرايا قبل التحرك',
            'لا تحرك الحافلة أبداً حتى يكون جميع الأطفال في أمان',
          ]},
          { type: 'heading', text: 'بروتوكول تقاطع السكك الحديدية' },
          { type: 'paragraph', text: 'حافلات المدرسة يجب أن تتوقف عند جميع تقاطعات السكك الحديدية. توقف بين 15 و50 قدم من أقرب سكة. افتح الباب والنافذة للاستماع. انظر في كلا الاتجاهين. لا تغير التروس أثناء العبور.' },
          { type: 'important', text: 'حياة الطفل تعتمد على انتباهك. لا تستخدم الهاتف أبداً أو تأكل أثناء التحميل/التنزيل. حافظ على عينيك على المرايا ومنطقة الخطر.' },
          { type: 'tip', text: 'الموضوع الأكثر اختباراً في حافلة المدرسة: منطقة الخطر 10 أقدام. إذا ذكر سؤال "منطقة الخطر"، الجواب يتضمن دائماً تقريباً 10 أقدام.' },
        ],
      },
    ],
  },
]

/* ── SVG Illustration Components ── */
function CourseSVG({ id }) {
  const svgs = {
    'truck-inspection': (
      <svg viewBox="0 0 600 280" className="course-svg">
        <defs><linearGradient id="truckGrad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#4f46e5"/><stop offset="100%" stopColor="#8b5cf6"/></linearGradient></defs>
        <rect x="10" y="10" width="580" height="260" rx="16" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
        {/* Truck body */}
        <rect x="180" y="80" width="280" height="100" rx="8" fill="url(#truckGrad)" opacity="0.15" stroke="url(#truckGrad)" strokeWidth="2"/>
        <rect x="100" y="90" width="90" height="80" rx="8" fill="url(#truckGrad)" opacity="0.25" stroke="url(#truckGrad)" strokeWidth="2"/>
        {/* Cab window */}
        <rect x="110" y="100" width="60" height="35" rx="4" fill="#bfdbfe" stroke="#4f46e5" strokeWidth="1.5"/>
        {/* Wheels */}
        <circle cx="150" cy="195" r="22" fill="#334155" stroke="#1e293b" strokeWidth="2"/><circle cx="150" cy="195" r="10" fill="#64748b"/>
        <circle cx="310" cy="195" r="22" fill="#334155" stroke="#1e293b" strokeWidth="2"/><circle cx="310" cy="195" r="10" fill="#64748b"/>
        <circle cx="400" cy="195" r="22" fill="#334155" stroke="#1e293b" strokeWidth="2"/><circle cx="400" cy="195" r="10" fill="#64748b"/>
        {/* Inspection points with circles */}
        <circle cx="135" cy="100" r="8" fill="#ef4444" opacity="0.9"/><text x="135" y="104" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">1</text>
        <circle cx="100" cy="145" r="8" fill="#f59e0b" opacity="0.9"/><text x="100" y="149" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">2</text>
        <circle cx="150" cy="220" r="8" fill="#10b981" opacity="0.9"/><text x="150" y="224" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">3</text>
        <circle cx="355" cy="80" r="8" fill="#06b6d4" opacity="0.9"/><text x="355" y="84" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">4</text>
        <circle cx="470" cy="145" r="8" fill="#8b5cf6" opacity="0.9"/><text x="470" y="149" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">5</text>
        {/* Legend */}
        <text x="490" y="80" fill="#ef4444" fontSize="10" fontWeight="600">1 Engine</text>
        <text x="490" y="96" fill="#f59e0b" fontSize="10" fontWeight="600">2 Cab</text>
        <text x="490" y="112" fill="#10b981" fontSize="10" fontWeight="600">3 Tires</text>
        <text x="490" y="128" fill="#06b6d4" fontSize="10" fontWeight="600">4 Cargo</text>
        <text x="490" y="144" fill="#8b5cf6" fontSize="10" fontWeight="600">5 Lights</text>
        <text x="300" y="255" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="500">Pre-Trip Inspection Points</text>
      </svg>
    ),
    'stopping-distance': (
      <svg viewBox="0 0 600 220" className="course-svg">
        <rect x="10" y="10" width="580" height="200" rx="16" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
        {/* Road */}
        <rect x="40" y="110" width="520" height="40" rx="6" fill="#334155"/>
        <line x1="60" y1="130" x2="540" y2="130" stroke="#fbbf24" strokeWidth="2" strokeDasharray="12 8"/>
        {/* Truck icon */}
        <rect x="50" y="96" width="45" height="28" rx="4" fill="#4f46e5"/><rect x="42" y="102" width="16" height="18" rx="3" fill="#818cf8"/>
        {/* Distance segments */}
        <rect x="100" y="80" width="100" height="20" rx="4" fill="#f59e0b" opacity="0.8"/>
        <text x="150" y="94" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold">Perception 60ft</text>
        <rect x="205" y="80" width="100" height="20" rx="4" fill="#f97316" opacity="0.8"/>
        <text x="255" y="94" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold">Reaction 60ft</text>
        <rect x="310" y="80" width="200" height="20" rx="4" fill="#ef4444" opacity="0.8"/>
        <text x="410" y="94" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold">Braking 280ft</text>
        {/* Total */}
        <line x="100" y1="60" x2="510" y2="60" stroke="#4f46e5" strokeWidth="2"/>
        <text x="305" y="55" textAnchor="middle" fill="#4f46e5" fontSize="12" fontWeight="bold">Total: 400 feet at 55 mph</text>
        {/* Arrow */}
        <polygon points="510,56 520,60 510,64" fill="#4f46e5"/>
        <text x="300" y="185" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="500">Stopping Distance = Perception + Reaction + Braking</text>
      </svg>
    ),
    'air-brake-system': (
      <svg viewBox="0 0 600 260" className="course-svg">
        <rect x="10" y="10" width="580" height="240" rx="16" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
        {/* Compressor */}
        <rect x="40" y="60" width="90" height="50" rx="8" fill="#06b6d4" opacity="0.2" stroke="#06b6d4" strokeWidth="2"/>
        <text x="85" y="80" textAnchor="middle" fill="#06b6d4" fontSize="10" fontWeight="700">Compressor</text>
        <text x="85" y="98" textAnchor="middle" fill="#0891b2" fontSize="9">Pumps air</text>
        {/* Governor */}
        <rect x="160" y="60" width="80" height="50" rx="8" fill="#8b5cf6" opacity="0.2" stroke="#8b5cf6" strokeWidth="2"/>
        <text x="200" y="80" textAnchor="middle" fill="#8b5cf6" fontSize="10" fontWeight="700">Governor</text>
        <text x="200" y="98" textAnchor="middle" fill="#7c3aed" fontSize="9">100-125 PSI</text>
        {/* Tank */}
        <rect x="270" y="50" width="100" height="70" rx="12" fill="#4f46e5" opacity="0.15" stroke="#4f46e5" strokeWidth="2"/>
        <text x="320" y="80" textAnchor="middle" fill="#4f46e5" fontSize="10" fontWeight="700">Air Tanks</text>
        <text x="320" y="98" textAnchor="middle" fill="#4338ca" fontSize="9">Store air</text>
        {/* Brake chamber */}
        <rect x="400" y="60" width="80" height="50" rx="8" fill="#f59e0b" opacity="0.2" stroke="#f59e0b" strokeWidth="2"/>
        <text x="440" y="80" textAnchor="middle" fill="#f59e0b" fontSize="10" fontWeight="700">Brake</text>
        <text x="440" y="98" textAnchor="middle" fill="#d97706" fontSize="9">Chamber</text>
        {/* Wheel */}
        <circle cx="530" cy="85" r="30" fill="#334155" stroke="#1e293b" strokeWidth="2"/><circle cx="530" cy="85" r="12" fill="#64748b"/>
        <text x="530" y="89" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="600">WHEEL</text>
        {/* Flow arrows */}
        <line x1="130" y1="85" x2="155" y2="85" stroke="#06b6d4" strokeWidth="2" markerEnd="url(#arrowC)"/>
        <line x1="240" y1="85" x2="265" y2="85" stroke="#8b5cf6" strokeWidth="2"/>
        <line x1="370" y1="85" x2="395" y2="85" stroke="#4f46e5" strokeWidth="2"/>
        <line x1="480" y1="85" x2="498" y2="85" stroke="#f59e0b" strokeWidth="2"/>
        {/* PSI scale */}
        <rect x="60" y="150" width="460" height="30" rx="6" fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="1"/>
        <rect x="60" y="150" width="460" height="30" rx="6" fill="none"/>
        <rect x="60" y="150" width="92" height="30" rx="6" fill="#ef4444" opacity="0.2"/>
        <rect x="152" y="150" width="138" height="30" fill="#f59e0b" opacity="0.15"/>
        <rect x="290" y="150" width="92" height="30" fill="#10b981" opacity="0.15"/>
        <rect x="382" y="150" width="138" height="30" rx="6" fill="#06b6d4" opacity="0.15"/>
        <text x="106" y="170" textAnchor="middle" fill="#ef4444" fontSize="9" fontWeight="700">20-45 PSI</text>
        <text x="106" y="180" textAnchor="middle" fill="#ef4444" fontSize="7">SPRING LOCK</text>
        <text x="221" y="170" textAnchor="middle" fill="#f59e0b" fontSize="9" fontWeight="700">60 PSI</text>
        <text x="221" y="180" textAnchor="middle" fill="#f59e0b" fontSize="7">WARNING</text>
        <text x="336" y="170" textAnchor="middle" fill="#10b981" fontSize="9" fontWeight="700">100 PSI</text>
        <text x="336" y="180" textAnchor="middle" fill="#10b981" fontSize="7">CUT-IN</text>
        <text x="451" y="170" textAnchor="middle" fill="#06b6d4" fontSize="9" fontWeight="700">125 PSI</text>
        <text x="451" y="180" textAnchor="middle" fill="#06b6d4" fontSize="7">CUT-OUT</text>
        <text x="300" y="220" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="500">Air Brake System Flow & PSI Thresholds</text>
      </svg>
    ),
    'dual-air-system': (
      <svg viewBox="0 0 600 200" className="course-svg">
        <rect x="10" y="10" width="580" height="180" rx="16" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
        {/* Primary system */}
        <rect x="40" y="35" width="240" height="60" rx="10" fill="#4f46e5" opacity="0.1" stroke="#4f46e5" strokeWidth="2"/>
        <text x="160" y="55" textAnchor="middle" fill="#4f46e5" fontSize="12" fontWeight="700">PRIMARY SYSTEM</text>
        <text x="160" y="75" textAnchor="middle" fill="#4338ca" fontSize="10">Rear axle brakes</text>
        {/* Secondary system */}
        <rect x="320" y="35" width="240" height="60" rx="10" fill="#06b6d4" opacity="0.1" stroke="#06b6d4" strokeWidth="2"/>
        <text x="440" y="55" textAnchor="middle" fill="#06b6d4" fontSize="12" fontWeight="700">SECONDARY SYSTEM</text>
        <text x="440" y="75" textAnchor="middle" fill="#0891b2" fontSize="10">Front axle brakes</text>
        {/* Brake pedal */}
        <rect x="250" y="120" width="100" height="40" rx="8" fill="#10b981" opacity="0.2" stroke="#10b981" strokeWidth="2"/>
        <text x="300" y="140" textAnchor="middle" fill="#10b981" fontSize="10" fontWeight="700">BRAKE PEDAL</text>
        <text x="300" y="154" textAnchor="middle" fill="#059669" fontSize="9">Controls both</text>
        {/* Lines */}
        <line x1="160" y1="95" x2="270" y2="120" stroke="#4f46e5" strokeWidth="1.5" strokeDasharray="4"/>
        <line x1="440" y1="95" x2="330" y2="120" stroke="#06b6d4" strokeWidth="1.5" strokeDasharray="4"/>
        <text x="300" y="183" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="500">If one system fails, the other still provides braking</text>
      </svg>
    ),
    'cargo-securement': (
      <svg viewBox="0 0 600 200" className="course-svg">
        <rect x="10" y="10" width="580" height="180" rx="16" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
        {/* Flatbed */}
        <rect x="60" y="100" width="480" height="12" rx="3" fill="#64748b"/>
        {/* Cargo boxes */}
        <rect x="80" y="50" width="80" height="50" rx="4" fill="#4f46e5" opacity="0.2" stroke="#4f46e5" strokeWidth="1.5"/>
        <text x="120" y="80" textAnchor="middle" fill="#4f46e5" fontSize="9" fontWeight="600">&lt;5 ft</text>
        <rect x="200" y="40" width="120" height="60" rx="4" fill="#8b5cf6" opacity="0.2" stroke="#8b5cf6" strokeWidth="1.5"/>
        <text x="260" y="75" textAnchor="middle" fill="#8b5cf6" fontSize="9" fontWeight="600">5-10 ft</text>
        <rect x="360" y="30" width="160" height="70" rx="4" fill="#06b6d4" opacity="0.2" stroke="#06b6d4" strokeWidth="1.5"/>
        <text x="440" y="70" textAnchor="middle" fill="#06b6d4" fontSize="9" fontWeight="600">&gt;10 ft</text>
        {/* Tiedowns */}
        <line x1="120" y1="45" x2="120" y2="100" stroke="#ef4444" strokeWidth="2.5"/><circle cx="120" cy="45" r="4" fill="#ef4444"/>
        <line x1="230" y1="35" x2="230" y2="100" stroke="#ef4444" strokeWidth="2.5"/><circle cx="230" cy="35" r="4" fill="#ef4444"/>
        <line x1="290" y1="35" x2="290" y2="100" stroke="#ef4444" strokeWidth="2.5"/><circle cx="290" cy="35" r="4" fill="#ef4444"/>
        <line x1="390" y1="25" x2="390" y2="100" stroke="#ef4444" strokeWidth="2.5"/><circle cx="390" cy="25" r="4" fill="#ef4444"/>
        <line x1="440" y1="25" x2="440" y2="100" stroke="#ef4444" strokeWidth="2.5"/><circle cx="440" cy="25" r="4" fill="#ef4444"/>
        <line x1="490" y1="25" x2="490" y2="100" stroke="#ef4444" strokeWidth="2.5"/><circle cx="490" cy="25" r="4" fill="#ef4444"/>
        {/* Labels */}
        <text x="120" y="130" textAnchor="middle" fill="#4f46e5" fontSize="10" fontWeight="600">1 tiedown</text>
        <text x="260" y="130" textAnchor="middle" fill="#8b5cf6" fontSize="10" fontWeight="600">2 tiedowns</text>
        <text x="440" y="130" textAnchor="middle" fill="#06b6d4" fontSize="10" fontWeight="600">3 tiedowns</text>
        <text x="300" y="170" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="500">Minimum Tiedown Requirements by Cargo Length</text>
      </svg>
    ),
    'coupling-system': (
      <svg viewBox="0 0 600 200" className="course-svg">
        <rect x="10" y="10" width="580" height="180" rx="16" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
        {/* Tractor */}
        <rect x="60" y="70" width="120" height="60" rx="8" fill="#4f46e5" opacity="0.2" stroke="#4f46e5" strokeWidth="2"/>
        <text x="120" y="95" textAnchor="middle" fill="#4f46e5" fontSize="11" fontWeight="700">TRACTOR</text>
        <text x="120" y="115" textAnchor="middle" fill="#4338ca" fontSize="9">5th Wheel →</text>
        {/* Fifth wheel coupling area */}
        <rect x="190" y="80" width="60" height="40" rx="6" fill="#f59e0b" opacity="0.3" stroke="#f59e0b" strokeWidth="2"/>
        <text x="220" y="98" textAnchor="middle" fill="#f59e0b" fontSize="8" fontWeight="700">5TH</text>
        <text x="220" y="110" textAnchor="middle" fill="#f59e0b" fontSize="8" fontWeight="700">WHEEL</text>
        {/* Kingpin */}
        <circle cx="220" cy="100" r="6" fill="#ef4444" stroke="#dc2626" strokeWidth="2"/>
        <text x="220" y="70" textAnchor="middle" fill="#ef4444" fontSize="9" fontWeight="600">Kingpin</text>
        {/* Trailer */}
        <rect x="260" y="70" width="240" height="60" rx="8" fill="#8b5cf6" opacity="0.15" stroke="#8b5cf6" strokeWidth="2"/>
        <text x="380" y="95" textAnchor="middle" fill="#8b5cf6" fontSize="11" fontWeight="700">TRAILER</text>
        <text x="380" y="115" textAnchor="middle" fill="#7c3aed" fontSize="9">← Kingpin</text>
        {/* Air lines */}
        <rect x="195" y="140" width="30" height="14" rx="4" fill="#3b82f6"/><text x="210" y="151" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="700">BLUE</text>
        <rect x="230" y="140" width="30" height="14" rx="4" fill="#ef4444"/><text x="245" y="151" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="700">RED</text>
        <text x="210" y="170" textAnchor="middle" fill="#3b82f6" fontSize="8">Service</text>
        <text x="245" y="170" textAnchor="middle" fill="#ef4444" fontSize="8">Emergency</text>
        {/* Landing gear */}
        <line x1="270" y1="130" x2="270" y2="160" stroke="#64748b" strokeWidth="3"/>
        <line x1="280" y1="130" x2="280" y2="160" stroke="#64748b" strokeWidth="3"/>
        <text x="275" y="178" textAnchor="middle" fill="#64748b" fontSize="8">Landing Gear</text>
        {/* Wheels */}
        <circle cx="100" cy="145" r="14" fill="#334155"/><circle cx="100" cy="145" r="6" fill="#64748b"/>
        <circle cx="380" cy="145" r="14" fill="#334155"/><circle cx="380" cy="145" r="6" fill="#64748b"/>
        <circle cx="460" cy="145" r="14" fill="#334155"/><circle cx="460" cy="145" r="6" fill="#64748b"/>
      </svg>
    ),
    'jackknife-diagram': (
      <svg viewBox="0 0 600 200" className="course-svg">
        <rect x="10" y="10" width="580" height="180" rx="16" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
        {/* Normal position */}
        <text x="150" y="35" textAnchor="middle" fill="#10b981" fontSize="11" fontWeight="700">✓ NORMAL</text>
        <rect x="60" y="50" width="60" height="30" rx="4" fill="#10b981" opacity="0.3" stroke="#10b981" strokeWidth="1.5"/>
        <rect x="125" y="50" width="110" height="30" rx="4" fill="#10b981" opacity="0.15" stroke="#10b981" strokeWidth="1.5"/>
        {/* Jackknife position */}
        <text x="430" y="35" textAnchor="middle" fill="#ef4444" fontSize="11" fontWeight="700">✕ JACKKNIFE</text>
        <rect x="370" y="50" width="60" height="30" rx="4" fill="#ef4444" opacity="0.3" stroke="#ef4444" strokeWidth="1.5" transform="rotate(-35 400 65)"/>
        <rect x="420" y="50" width="110" height="30" rx="4" fill="#ef4444" opacity="0.15" stroke="#ef4444" strokeWidth="1.5"/>
        {/* Arrow showing push force */}
        <text x="460" y="110" textAnchor="middle" fill="#ef4444" fontSize="9">Trailer pushes</text>
        <text x="460" y="125" textAnchor="middle" fill="#ef4444" fontSize="9">tractor sideways</text>
        {/* Causes list */}
        <text x="100" y="120" fill="#64748b" fontSize="9">• Over-braking</text>
        <text x="100" y="138" fill="#64748b" fontSize="9">• Speeding on curves</text>
        <text x="100" y="156" fill="#64748b" fontSize="9">• Empty trailer</text>
        <text x="100" y="174" fill="#64748b" fontSize="9">• Wet/icy roads</text>
        <text x="300" y="120" fill="#10b981" fontSize="9">• Brake gently & early</text>
        <text x="300" y="138" fill="#10b981" fontSize="9">• Reduce speed on curves</text>
        <text x="300" y="156" fill="#10b981" fontSize="9">• Keep trailer loaded</text>
        <text x="300" y="174" fill="#10b981" fontSize="9">• Foot OFF brake if skidding</text>
        <text x="100" y="108" fill="#ef4444" fontSize="10" fontWeight="700">Causes:</text>
        <text x="300" y="108" fill="#10b981" fontSize="10" fontWeight="700">Prevention:</text>
      </svg>
    ),
    'hazmat-classes': (
      <svg viewBox="0 0 600 220" className="course-svg">
        <rect x="10" y="10" width="580" height="200" rx="16" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
        {[
          { x: 45, c: '#ef4444', n: '1', t: 'Explosive' },
          { x: 107, c: '#10b981', n: '2', t: 'Gas' },
          { x: 169, c: '#ef4444', n: '3', t: 'Flam Liq' },
          { x: 231, c: '#f59e0b', n: '4', t: 'Flam Sol' },
          { x: 293, c: '#eab308', n: '5', t: 'Oxidizer' },
          { x: 355, c: '#7c3aed', n: '6', t: 'Poison' },
          { x: 417, c: '#fbbf24', n: '7', t: 'Radio' },
          { x: 479, c: '#1e293b', n: '8', t: 'Corrosive' },
          { x: 541, c: '#64748b', n: '9', t: 'Misc' },
        ].map((h, i) => (
          <g key={i}>
            <rect x={h.x} y="40" width="50" height="50" rx="4" fill={h.c} opacity="0.15" stroke={h.c} strokeWidth="2" transform={`rotate(45 ${h.x + 25} ${65})`}/>
            <text x={h.x + 25} y="70" textAnchor="middle" fill={h.c} fontSize="16" fontWeight="800">{h.n}</text>
            <text x={h.x + 25} y="120" textAnchor="middle" fill={h.c} fontSize="8" fontWeight="600">{h.t}</text>
          </g>
        ))}
        <text x="300" y="155" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="500">9 DOT Hazard Classes — Memorize All!</text>
        <text x="300" y="175" textAnchor="middle" fill="#94a3b8" fontSize="9">Placards required: ANY amount of Class 1, 2.3, 7 | 1,001+ lbs for others</text>
      </svg>
    ),
    'liquid-surge': (
      <svg viewBox="0 0 600 200" className="course-svg">
        <rect x="10" y="10" width="580" height="180" rx="16" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
        {/* Tank - still */}
        <text x="150" y="35" textAnchor="middle" fill="#10b981" fontSize="10" fontWeight="700">Stable (Full)</text>
        <ellipse cx="150" cy="95" rx="100" ry="40" fill="none" stroke="#64748b" strokeWidth="2"/>
        <ellipse cx="150" cy="95" rx="98" ry="38" fill="#06b6d4" opacity="0.2"/>
        {/* Tank - surging */}
        <text x="430" y="35" textAnchor="middle" fill="#ef4444" fontSize="10" fontWeight="700">Surge (Partial Load)</text>
        <ellipse cx="430" cy="95" rx="100" ry="40" fill="none" stroke="#64748b" strokeWidth="2"/>
        <path d="M 340 95 Q 370 60 410 100 Q 450 130 490 75 Q 520 50 530 95" fill="#06b6d4" opacity="0.3" stroke="#ef4444" strokeWidth="1.5"/>
        {/* Arrow showing surge direction */}
        <text x="430" y="150" textAnchor="middle" fill="#ef4444" fontSize="9" fontWeight="600">← Liquid rushes forward on braking →</text>
        <text x="300" y="178" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="500">Partial loads create dangerous surge — brake earlier!</text>
      </svg>
    ),
    'danger-zone': (
      <svg viewBox="0 0 600 260" className="course-svg">
        <rect x="10" y="10" width="580" height="240" rx="16" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
        {/* Danger zone - red area */}
        <rect x="130" y="60" width="340" height="150" rx="12" fill="#ef4444" opacity="0.08" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="6"/>
        <text x="300" y="55" textAnchor="middle" fill="#ef4444" fontSize="11" fontWeight="700">⚠️ DANGER ZONE — 10 ft all directions</text>
        {/* Bus */}
        <rect x="220" y="110" width="160" height="50" rx="8" fill="#eab308" opacity="0.3" stroke="#eab308" strokeWidth="2"/>
        <text x="300" y="140" textAnchor="middle" fill="#92400e" fontSize="12" fontWeight="800">SCHOOL BUS</text>
        {/* 10ft labels */}
        <line x1="220" y1="135" x2="150" y2="135" stroke="#ef4444" strokeWidth="1.5"/><text x="170" y="130" fill="#ef4444" fontSize="9" fontWeight="600">10 ft</text>
        <line x1="380" y1="135" x2="450" y2="135" stroke="#ef4444" strokeWidth="1.5"/><text x="420" y="130" fill="#ef4444" fontSize="9" fontWeight="600">10 ft</text>
        <line x1="300" y1="110" x2="300" y2="75" stroke="#ef4444" strokeWidth="1.5"/><text x="310" y="85" fill="#ef4444" fontSize="9" fontWeight="600">10 ft</text>
        <line x1="300" y1="160" x2="300" y2="195" stroke="#ef4444" strokeWidth="1.5"/><text x="310" y="185" fill="#ef4444" fontSize="9" fontWeight="600">10 ft</text>
        {/* Children icons */}
        <text x="300" y="78" textAnchor="middle" fontSize="18">👦</text>
        <text x="155" y="145" textAnchor="middle" fontSize="14">🚶</text>
        <text x="445" y="145" textAnchor="middle" fontSize="14">🚶</text>
        <text x="300" y="220" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="500">Children must walk at least 10 feet in front of the bus where the driver can see them</text>
      </svg>
    ),
    'doubles-triples': (
      <svg viewBox="0 0 600 200" className="course-svg">
        <rect x="10" y="10" width="580" height="180" rx="16" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
        {/* Tractor */}
        <rect x="30" y="75" width="70" height="40" rx="6" fill="#4f46e5" opacity="0.3" stroke="#4f46e5" strokeWidth="2"/>
        <text x="65" y="98" textAnchor="middle" fill="#4f46e5" fontSize="8" fontWeight="700">TRACTOR</text>
        {/* Trailer 1 - heaviest */}
        <rect x="110" y="70" width="130" height="50" rx="6" fill="#ef4444" opacity="0.15" stroke="#ef4444" strokeWidth="2"/>
        <text x="175" y="93" textAnchor="middle" fill="#ef4444" fontSize="9" fontWeight="700">HEAVIEST</text>
        <text x="175" y="108" textAnchor="middle" fill="#ef4444" fontSize="8">1st (closest)</text>
        {/* Dolly */}
        <rect x="248" y="85" width="25" height="20" rx="4" fill="#f59e0b" opacity="0.4" stroke="#f59e0b" strokeWidth="1.5"/>
        <text x="260" y="99" textAnchor="middle" fill="#f59e0b" fontSize="6" fontWeight="700">DOLLY</text>
        {/* Trailer 2 - medium */}
        <rect x="280" y="70" width="120" height="50" rx="6" fill="#8b5cf6" opacity="0.15" stroke="#8b5cf6" strokeWidth="2"/>
        <text x="340" y="93" textAnchor="middle" fill="#8b5cf6" fontSize="9" fontWeight="700">MEDIUM</text>
        <text x="340" y="108" textAnchor="middle" fill="#8b5cf6" fontSize="8">2nd</text>
        {/* Dolly 2 */}
        <rect x="408" y="85" width="25" height="20" rx="4" fill="#f59e0b" opacity="0.4" stroke="#f59e0b" strokeWidth="1.5"/>
        {/* Trailer 3 - lightest */}
        <rect x="440" y="70" width="120" height="50" rx="6" fill="#10b981" opacity="0.15" stroke="#10b981" strokeWidth="2"/>
        <text x="500" y="93" textAnchor="middle" fill="#10b981" fontSize="9" fontWeight="700">LIGHTEST</text>
        <text x="500" y="108" textAnchor="middle" fill="#10b981" fontSize="8">3rd (last)</text>
        {/* Whip effect arrow */}
        <path d="M 500 130 Q 480 150 500 155 Q 520 160 500 170" fill="none" stroke="#ef4444" strokeWidth="2"/>
        <text x="500" y="185" textAnchor="middle" fill="#ef4444" fontSize="8" fontWeight="600">Whip effect ↑</text>
        {/* Wheels */}
        <circle cx="65" cy="125" r="10" fill="#334155"/><circle cx="175" cy="130" r="10" fill="#334155"/><circle cx="340" cy="130" r="10" fill="#334155"/><circle cx="500" cy="130" r="10" fill="#334155"/>
        <text x="300" y="45" textAnchor="middle" fill="#4f46e5" fontSize="11" fontWeight="700">Triple Trailer — Weight Order: Heavy → Medium → Light</text>
      </svg>
    ),
  }
  return svgs[id] || null
}

const CAT_ICONS = {
  'General Knowledge': '📋',
  'Air Brakes': '💨',
  'Combination Vehicles': '🚛',
  'Transporting Passengers': '👥',
  'Hazardous Materials': '☢️',
  'Tank Vehicles': '🛢️',
  'Double Triple': '🔗',
  'School Bus': '🚌',
}

function App() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lang, setLang] = useState('en')
  const [tab, setTab] = useState('course')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [courseChapter, setCourseChapter] = useState(null)
  const [courseSection, setCourseSection] = useState(0)

  const { recordAnswer, getProgress } = useProgress()
  const { toggleBookmark, isBookmarked, getBookmarks } = useBookmarks()
  const { roadmap, selectPlan, toggleDayComplete, isDayCompleted, resetPlan } = useRoadmap()
  const [expandedDay, setExpandedDay] = useState(null)

  const [allQuestions, setAllQuestions] = useState([])
  const [filteredQuestions, setFilteredQuestions] = useState([])
  const [browsePage, setBrowsePage] = useState(0)
  const [search, setSearch] = useState('')
  const [activeCat, setActiveCat] = useState('all')
  const [expandedId, setExpandedId] = useState(null)
  const [qFilter, setQFilter] = useState('all')

  const [quizCat, setQuizCat] = useState(null)
  const [quizMode, setQuizMode] = useState('random')
  const [quizQs, setQuizQs] = useState([])
  const [quizIdx, setQuizIdx] = useState(0)
  const [quizAnswers, setQuizAnswers] = useState({})
  const [quizScore, setQuizScore] = useState({ ok: 0, no: 0 })
  const [quizPhase, setQuizPhase] = useState('setup')
  const [examTimeLeft, setExamTimeLeft] = useState(null)
  const [examTimerId, setExamTimerId] = useState(null)

  const [flashcardIdx, setFlashcardIdx] = useState(0)
  const [flashcardFlipped, setFlashcardFlipped] = useState(false)
  const [flashcardQs, setFlashcardQs] = useState([])

  useEffect(() => {
    fetchQuestions()
      .then((res) => {
        setData(res)
        const flat = []
        for (const [cat, d] of Object.entries(res.tests || {})) {
          for (const q of d.questions || []) {
            flat.push({ ...q, category: cat })
          }
        }
        setAllQuestions(flat)
        setFilteredQuestions(flat)
        setError(null)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!data) return
    let filtered = allQuestions
    if (activeCat !== 'all') filtered = filtered.filter((q) => q.category === activeCat)
    if (search.trim()) {
      const s = search.toLowerCase()
      filtered = filtered.filter(
        (q) =>
          q.question?.toLowerCase().includes(s) ||
          q.answer_a?.toLowerCase().includes(s) ||
          q.answer_b?.toLowerCase().includes(s) ||
          q.answer_c?.toLowerCase().includes(s)
      )
    }
    if (qFilter === 'bookmarked') {
      const bm = getBookmarks()
      filtered = filtered.filter((q) => bm[makeKey(q.category, q.number)])
    } else if (qFilter === 'wrong') {
      const prog = getProgress()
      filtered = filtered.filter((q) => {
        const p = prog[makeKey(q.category, q.number)]
        return p && p.last === 'wrong'
      })
    }
    setFilteredQuestions(filtered)
    setBrowsePage(0)
  }, [activeCat, search, data, allQuestions, qFilter, getProgress, getBookmarks])

  const totalPages = Math.ceil(filteredQuestions.length / PAGE_SIZE)
  const pageQs = filteredQuestions.slice(browsePage * PAGE_SIZE, (browsePage + 1) * PAGE_SIZE)

  const t = (en, ar) => (lang === 'ar' ? ar : en)
  const catName = (c) => (lang === 'ar' ? (AR_CATS[c] || c) : c)

  useEffect(() => {
    if (examTimeLeft === null) return
    if (examTimeLeft <= 0) {
      if (examTimerId) clearInterval(examTimerId)
      setQuizPhase('results')
      setExamTimeLeft(null)
    }
  }, [examTimeLeft])

  useEffect(() => {
    return () => { if (examTimerId) clearInterval(examTimerId) }
  }, [examTimerId])

  const startQuiz = (opts = {}) => {
    const mode = opts.mode ?? quizMode
    if (!quizCat) return
    let qs = quizCat === 'all' ? [...allQuestions] : allQuestions.filter((q) => q.category === quizCat)
    if (mode === 'wrong') {
      const prog = getProgress()
      qs = qs.filter((q) => prog[makeKey(q.category, q.number)]?.last === 'wrong')
    } else if (mode === 'bookmarked') {
      const bm = getBookmarks()
      qs = qs.filter((q) => bm[makeKey(q.category, q.number)])
    }
    if (qs.length === 0 && (mode === 'wrong' || mode === 'bookmarked')) {
      alert(lang === 'ar' ? 'لا توجد أسئلة للمراجعة' : 'No questions to review')
      return
    }
    if (mode === 'random' || mode === 'exam') qs = shuffle(qs)
    if (mode === 'exam') qs = qs.slice(0, 50)
    setQuizQs(qs); setQuizIdx(0); setQuizAnswers({}); setQuizScore({ ok: 0, no: 0 }); setQuizPhase('active')
    if (mode === 'exam') {
      setExamTimeLeft(EXAM_TIME_MINS * 60)
      const id = setInterval(() => setExamTimeLeft((prev) => (prev != null ? Math.max(0, prev - 1) : null)), 1000)
      setExamTimerId(id)
    }
  }

  const quizAnswer = (letter) => {
    if (quizAnswers[quizIdx] !== undefined) return
    const q = quizQs[quizIdx]
    const isCorrect = letter === q.correct_answer_letter
    recordAnswer(q.category, q.number, isCorrect)
    setQuizAnswers((prev) => ({ ...prev, [quizIdx]: letter }))
    setQuizScore((prev) => ({ ok: prev.ok + (isCorrect ? 1 : 0), no: prev.no + (isCorrect ? 0 : 1) }))
  }

  const quizNext = () => {
    if (quizIdx < quizQs.length - 1) setQuizIdx((i) => i + 1)
    else { if (examTimerId) clearInterval(examTimerId); setExamTimeLeft(null); setQuizPhase('results') }
  }
  const quizPrev = () => { if (quizIdx > 0) setQuizIdx((i) => i - 1) }
  const endQuiz = () => { if (examTimerId) clearInterval(examTimerId); setExamTimeLeft(null); setQuizPhase('setup'); setTab('quiz') }

  const startFlashcards = () => {
    let qs = quizCat === 'all' ? shuffle([...allQuestions]) : shuffle(allQuestions.filter((q) => q.category === quizCat))
    setFlashcardQs(qs); setFlashcardIdx(0); setFlashcardFlipped(false)
  }

  const progress = getProgress()
  const totalAttempted = Object.keys(progress).length
  const totalRight = Object.values(progress).reduce((a, p) => a + (p?.right || 0), 0)
  const accuracy = totalAttempted > 0 ? Math.round((totalRight / totalAttempted) * 100) : 0
  const coverage = allQuestions.length > 0 ? Math.round((totalAttempted / allQuestions.length) * 100) : 0
  const byCategory = {}
  for (const q of allQuestions) {
    const key = makeKey(q.category, q.number)
    const p = progress[key]
    if (!byCategory[q.category]) byCategory[q.category] = { total: 0, attempted: 0, right: 0 }
    byCategory[q.category].total++
    if (p) { byCategory[q.category].attempted++; byCategory[q.category].right += p.right || 0 }
  }

  if (loading) return (
    <div className="loading-screen">
      <div className="loading-spinner" />
      <h2>CDL Master Pro</h2>
      <p>{t('Loading your study materials...', 'جاري تحميل مواد الدراسة...')}</p>
    </div>
  )
  if (error) return <div className="error-screen"><div className="error-icon">!</div><h2>{t('Connection Error', 'خطأ في الاتصال')}</h2><p>{error}</p><p className="error-hint">{t('Make sure the backend server is running on port 8000', 'تأكد من تشغيل الخادم على المنفذ 8000')}</p></div>

  const categories = Object.keys(data.tests || {})
  const NAV_ITEMS = [
    { id: 'course', icon: '📚', label: t('Course', 'الدورة') },
    { id: 'roadmap', icon: '🗺️', label: t('Roadmap', 'خطة الدراسة') },
    { id: 'browse', icon: '📖', label: t('Questions', 'الأسئلة') },
    { id: 'quiz', icon: '🎯', label: t('Quiz', 'اختبار') },
    { id: 'flashcards', icon: '🃏', label: t('Flashcards', 'البطاقات') },
    { id: 'stats', icon: '📊', label: t('Analytics', 'التحليلات') },
  ]

  return (
    <div className={`app ${lang === 'ar' ? 'rtl' : ''}`}>
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : 'collapsed'}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">
            <span className="brand-icon">🚛</span>
            {sidebarOpen && <span className="brand-text">CDL Master<span className="brand-pro">PRO</span></span>}
          </div>
          <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? '◂' : '▸'}
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`sidebar-nav-item ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
              title={item.label}
            >
              <span className="nav-icon">{item.icon}</span>
              {sidebarOpen && <span className="nav-label">{item.label}</span>}
            </button>
          ))}
        </nav>

        {sidebarOpen && (
          <div className="sidebar-stats">
            <div className="sidebar-stat">
              <div className="sidebar-stat-value">{totalAttempted}</div>
              <div className="sidebar-stat-label">{t('Answered', 'تمت الإجابة')}</div>
            </div>
            <div className="sidebar-stat">
              <div className="sidebar-stat-value">{accuracy}%</div>
              <div className="sidebar-stat-label">{t('Accuracy', 'الدقة')}</div>
            </div>
          </div>
        )}

        <div className="sidebar-footer">
          <button className="lang-toggle" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>
            <span className="lang-flag">{lang === 'en' ? '🌍' : '🌍'}</span>
            {sidebarOpen && <span>{lang === 'en' ? 'عربي' : 'English'}</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Top Bar */}
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu" onClick={() => setSidebarOpen(!sidebarOpen)}>☰</button>
            <div>
              <h1 className="page-title">
                {tab === 'course' && t('CDL Study Course', 'دورة دراسة CDL')}
                {tab === 'roadmap' && t('Study Roadmap', 'خطة الدراسة')}
                {tab === 'browse' && t('Question Bank', 'بنك الأسئلة')}
                {tab === 'quiz' && t('Practice Quiz', 'اختبار تدريبي')}
                {tab === 'flashcards' && t('Flashcards', 'البطاقات التعليمية')}
                {tab === 'stats' && t('Analytics & Progress', 'التحليلات والتقدم')}
              </h1>
              <p className="page-subtitle">{data.total_questions} {t('questions across 8 categories', 'سؤال في 8 فئات')}</p>
            </div>
          </div>
          <div className="topbar-right">
            <div className="topbar-metric">
              <span className="metric-value">{coverage}%</span>
              <span className="metric-label">{t('Coverage', 'التغطية')}</span>
            </div>
            <div className="topbar-metric accent">
              <span className="metric-value">{accuracy}%</span>
              <span className="metric-label">{t('Accuracy', 'الدقة')}</span>
            </div>
          </div>
        </header>

        <div className="content-area">

          {/* ===== COURSE ===== */}
          {tab === 'course' && (
            <div className="course-section">
              {!courseChapter ? (
                <>
                  <div className="section-header">
                    <h2>{t('CDL Study Manual', 'دليل دراسة CDL')}</h2>
                    <p>{t('Complete CDL course based on the FMCSA Commercial Driver\'s License Manual. Study every topic in English & Arabic with diagrams.', 'دورة CDL كاملة مبنية على دليل رخصة القيادة التجارية FMCSA. ادرس كل موضوع بالإنجليزية والعربية مع رسوم توضيحية.')}</p>
                  </div>
                  <div className="course-grid">
                    {CDL_COURSE_DATA.map((ch) => (
                      <div key={ch.id} className="course-chapter-card" onClick={() => { setCourseChapter(ch.id); setCourseSection(0) }} style={{ '--chapter-color': ch.color }}>
                        <div className="chapter-icon-wrap" style={{ background: `linear-gradient(135deg, ${ch.color}15, ${ch.color}30)` }}>
                          <span className="chapter-icon">{ch.icon}</span>
                        </div>
                        <div className="chapter-info">
                          <h3 className="chapter-title" style={{ color: ch.color }}>{lang === 'ar' ? ch.title_ar : ch.title_en}</h3>
                          <p className="chapter-desc">{lang === 'ar' ? ch.desc_ar : ch.desc_en}</p>
                          <div className="chapter-meta">
                            <span className="chapter-sections">{ch.sections.length} {t('sections', 'أقسام')}</span>
                          </div>
                        </div>
                        <span className="chapter-arrow">→</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (() => {
                const ch = CDL_COURSE_DATA.find(c => c.id === courseChapter)
                if (!ch) return null
                const sec = ch.sections[courseSection]
                const content = lang === 'ar' ? sec.content_ar : sec.content_en

                return (
                  <div className="course-reader">
                    <div className="course-reader-nav">
                      <button className="btn btn-ghost btn-back" onClick={() => setCourseChapter(null)}>← {t('All Chapters', 'جميع الفصول')}</button>
                      <div className="course-breadcrumb">
                        <span style={{ color: ch.color }}>{ch.icon} {lang === 'ar' ? ch.title_ar : ch.title_en}</span>
                        <span className="breadcrumb-sep">›</span>
                        <span>{sec.icon} {lang === 'ar' ? sec.title_ar : sec.title_en}</span>
                      </div>
                    </div>

                    {/* Section tabs */}
                    {ch.sections.length > 1 && (
                      <div className="course-section-tabs">
                        {ch.sections.map((s, i) => (
                          <button key={i} className={`course-tab ${courseSection === i ? 'active' : ''}`} onClick={() => setCourseSection(i)} style={courseSection === i ? { borderColor: ch.color, color: ch.color } : {}}>
                            {s.icon} {lang === 'ar' ? s.title_ar : s.title_en}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="course-content" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                      <h2 className="course-content-title" style={{ color: ch.color }}>{sec.icon} {lang === 'ar' ? sec.title_ar : sec.title_en}</h2>
                      {content.map((block, i) => {
                        if (block.type === 'heading') return <h3 key={i} className="course-heading">{block.text}</h3>
                        if (block.type === 'paragraph') return <p key={i} className="course-paragraph">{block.text}</p>
                        if (block.type === 'list') return (
                          <ul key={i} className="course-list">
                            {block.items.map((item, j) => <li key={j}>{item}</li>)}
                          </ul>
                        )
                        if (block.type === 'important') return (
                          <div key={i} className="course-important">
                            <span className="course-important-icon">⚠️</span>
                            <p>{block.text}</p>
                          </div>
                        )
                        if (block.type === 'tip') return (
                          <div key={i} className="course-tip">
                            <span className="course-tip-icon">💡</span>
                            <p>{block.text}</p>
                          </div>
                        )
                        if (block.type === 'svg') return <div key={i} className="course-svg-wrap"><CourseSVG id={block.id} /></div>
                        return null
                      })}
                    </div>

                    {/* Section navigation */}
                    <div className="course-section-nav">
                      <button className="btn btn-outline" disabled={courseSection === 0} onClick={() => setCourseSection(s => s - 1)}>← {t('Previous', 'السابق')}</button>
                      <span className="course-section-counter">{courseSection + 1} / {ch.sections.length}</span>
                      {courseSection < ch.sections.length - 1 ? (
                        <button className="btn btn-primary" onClick={() => setCourseSection(s => s + 1)}>{t('Next', 'التالي')} →</button>
                      ) : (
                        <button className="btn btn-success" onClick={() => setCourseChapter(null)}>✓ {t('Complete', 'إكمال')}</button>
                      )}
                    </div>
                  </div>
                )
              })()}
            </div>
          )}

          {/* ===== ROADMAP ===== */}
          {tab === 'roadmap' && (
            <div className="roadmap-section">
              {!roadmap.activePlan ? (
                <>
                  <div className="section-header">
                    <h2>{t('Choose Your Study Plan', 'اختر خطة دراستك')}</h2>
                    <p>{t('Pick a plan that fits your schedule and experience level', 'اختر خطة تناسب جدولك ومستوى خبرتك')}</p>
                  </div>
                  <div className="methodology-section">
                    <h3 className="methodology-title">{t('Our Study Methods', 'طرق الدراسة المتبعة')}</h3>
                    <div className="methodology-grid">
                      {STUDY_METHODOLOGY.map((m) => (
                        <div key={m.id} className="methodology-card">
                          <div className="methodology-icon">{m.icon}</div>
                          <h4>{lang === 'ar' ? m.title_ar : m.title_en}</h4>
                          <p>{lang === 'ar' ? m.desc_ar : m.desc_en}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="plan-grid">
                    {Object.entries(STUDY_PLANS).map(([id, plan]) => (
                      <div key={id} className="plan-card" onClick={() => selectPlan(id)}>
                        <div className="plan-ribbon">{id === '14day' ? t('Recommended', 'موصى بها') : ''}</div>
                        <div className="plan-icon">{plan.icon}</div>
                        <h3 className="plan-name">{lang === 'ar' ? plan.name_ar : plan.name_en}</h3>
                        <p className="plan-desc">{lang === 'ar' ? plan.desc_ar : plan.desc_en}</p>
                        <div className="plan-meta">
                          <span className="plan-days-count">{plan.days.length} {t('days', 'يوم')}</span>
                          <span className="plan-questions">{data.total_questions} {t('questions', 'سؤال')}</span>
                        </div>
                        <button className="btn btn-primary btn-block">{t('Start This Plan', 'ابدأ هذه الخطة')}</button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                (() => {
                  const plan = STUDY_PLANS[roadmap.activePlan]
                  if (!plan) return null
                  const completedCount = Object.keys(roadmap.completedDays || {}).length
                  const totalDays = plan.days.length
                  const progressPct = Math.round((completedCount / totalDays) * 100)
                  const currentDay = completedCount + 1

                  return (
                    <>
                      <div className="roadmap-topbar">
                        <div>
                          <h2 className="roadmap-plan-title">{plan.icon} {lang === 'ar' ? plan.name_ar : plan.name_en}</h2>
                          <p className="roadmap-plan-desc">{lang === 'ar' ? plan.desc_ar : plan.desc_en}</p>
                        </div>
                        <button className="btn btn-ghost" onClick={resetPlan}>{t('Change Plan', AR_UI['Change Plan'])}</button>
                      </div>

                      <div className="progress-hero">
                        <div className="progress-ring-container">
                          <svg className="progress-ring" viewBox="0 0 120 120">
                            <circle className="progress-ring-bg" cx="60" cy="60" r="52" />
                            <circle className="progress-ring-fill" cx="60" cy="60" r="52" style={{ strokeDasharray: `${2 * Math.PI * 52}`, strokeDashoffset: `${2 * Math.PI * 52 * (1 - progressPct / 100)}` }} />
                          </svg>
                          <div className="progress-ring-text">
                            <span className="progress-ring-pct">{progressPct}%</span>
                            <span className="progress-ring-label">{t('Complete', 'مكتمل')}</span>
                          </div>
                        </div>
                        <div className="progress-details">
                          <div className="progress-detail-item">
                            <span className="detail-num">{completedCount}</span>
                            <span className="detail-label">{t('Days Done', 'أيام مكتملة')}</span>
                          </div>
                          <div className="progress-detail-item">
                            <span className="detail-num">{totalDays - completedCount}</span>
                            <span className="detail-label">{t('Days Left', 'أيام متبقية')}</span>
                          </div>
                          <div className="progress-detail-item">
                            <span className="detail-num">{totalAttempted}</span>
                            <span className="detail-label">{t('Questions Done', 'أسئلة مكتملة')}</span>
                          </div>
                        </div>
                      </div>

                      <div className="roadmap-timeline">
                        {plan.days.map((day) => {
                          const completed = isDayCompleted(day.day)
                          const isCurrent = day.day === currentDay && !completed
                          const isLocked = day.day > currentDay && !completed
                          const isExpanded = expandedDay === day.day
                          const milestoneLabel = day.milestone === 'start'
                            ? { icon: '🚀', en: 'Your Journey Begins!', ar: 'رحلتك تبدأ!' }
                            : day.milestone === 'halfway'
                            ? { icon: '🎯', en: 'Halfway There!', ar: 'وصلت للنصف!' }
                            : day.milestone === 'complete'
                            ? { icon: '🏆', en: 'Finish Line!', ar: 'خط النهاية!' }
                            : null
                          return (
                            <div key={day.day}>
                              {milestoneLabel && (
                                <div className={`milestone-banner milestone-${day.milestone}`}>
                                  <span className="milestone-icon">{milestoneLabel.icon}</span>
                                  <span className="milestone-text">{lang === 'ar' ? milestoneLabel.ar : milestoneLabel.en}</span>
                                </div>
                              )}
                              <div className={`timeline-item ${completed ? 'completed' : ''} ${isCurrent ? 'current' : ''} ${isLocked ? 'locked' : ''} ${isExpanded ? 'expanded' : ''}`} onClick={() => setExpandedDay(isExpanded ? null : day.day)}>
                                <div className="timeline-connector">
                                  <div className={`timeline-dot ${completed ? 'done' : isCurrent ? 'active' : ''}`}>
                                    {completed ? '✓' : day.day}
                                  </div>
                                  {day.day < totalDays && <div className="timeline-line" />}
                                </div>
                                <div className="timeline-card">
                                  <div className="timeline-card-header">
                                    <div>
                                      <span className="timeline-day-num">{t('Day', 'يوم')} {day.day}</span>
                                      <h4 className="timeline-day-title">{lang === 'ar' ? day.title_ar : day.title_en}</h4>
                                      {day.category && day.category !== 'all' && <span className="timeline-cat-tag">{CAT_ICONS[day.category] || ''} {catName(day.category)}</span>}
                                    </div>
                                    <div className="timeline-status">
                                      {completed && <span className="badge badge-success">{t('Done', 'تم')} ✓</span>}
                                      {isCurrent && <span className="badge badge-primary">{t('Today', 'اليوم')}</span>}
                                      {isLocked && <span className="badge badge-muted">🔒</span>}
                                    </div>
                                  </div>
                                  {isExpanded && (
                                    <div className="timeline-card-body">
                                      {day.key_concepts_en && (
                                        <div className="key-concepts-section">
                                          <h5>🎯 {t('Key Concepts', 'المفاهيم الأساسية')}</h5>
                                          <div className="key-concepts-grid">
                                            {(lang === 'ar' ? day.key_concepts_ar : day.key_concepts_en).map((c, i) => (
                                              <span key={i} className="key-concept-tag">{c}</span>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                      <div className="tips-section">
                                        <h5>{t('Tips', 'نصائح')}</h5>
                                        <ul>{(lang === 'ar' ? day.tips_ar : day.tips_en).map((tip, i) => <li key={i}>{tip}</li>)}</ul>
                                      </div>
                                      {day.memory_techniques_en && (
                                        <div className="memory-section">
                                          <h5>💡 {t('Memory Techniques', 'تقنيات الحفظ')}</h5>
                                          <div className="memory-dual">
                                            <div className="memory-lang memory-en" dir="ltr">
                                              <span className="memory-lang-label">English</span>
                                              <ul>{day.memory_techniques_en.map((m, i) => <li key={i}>{m}</li>)}</ul>
                                            </div>
                                            <div className="memory-lang memory-ar" dir="rtl">
                                              <span className="memory-lang-label">العربية</span>
                                              <ul>{day.memory_techniques_ar.map((m, i) => <li key={i}>{m}</li>)}</ul>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                      <div className="tasks-section">
                                        <h5>{t('Tasks', 'المهام')}</h5>
                                        <ul>{(lang === 'ar' ? day.tasks_ar : day.tasks_en).map((task, i) => <li key={i}>{task}</li>)}</ul>
                                      </div>
                                      <div className="timeline-actions">
                                        {!isLocked && day.category && day.category !== 'all' && (
                                          <button className="btn btn-sm btn-outline" onClick={(e) => { e.stopPropagation(); setActiveCat(day.category); setTab('browse') }}>📖 {t('Browse', 'تصفح')}</button>
                                        )}
                                        {!isLocked && <button className="btn btn-sm btn-outline" onClick={(e) => { e.stopPropagation(); setQuizCat(day.category !== 'all' ? day.category : 'all'); setTab('quiz') }}>🎯 {t('Quiz', 'اختبار')}</button>}
                                        {!isLocked && <button className="btn btn-sm btn-outline" onClick={(e) => { e.stopPropagation(); setQuizCat(day.category !== 'all' ? day.category : 'all'); setTab('flashcards') }}>🃏 {t('Cards', 'بطاقات')}</button>}
                                        {!completed && !isLocked && <button className="btn btn-sm btn-success" onClick={(e) => { e.stopPropagation(); toggleDayComplete(day.day) }}>✓ {t('Complete', 'إكمال')}</button>}
                                        {completed && <button className="btn btn-sm btn-ghost" onClick={(e) => { e.stopPropagation(); toggleDayComplete(day.day) }}>↩ {t('Undo', 'تراجع')}</button>}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </>
                  )
                })()
              )}
            </div>
          )}

          {/* ===== BROWSE ===== */}
          {tab === 'browse' && (
            <div className="browse-section">
              <div className="browse-toolbar">
                <div className="search-wrapper">
                  <span className="search-icon">🔍</span>
                  <input type="text" className="search-input" placeholder={t('Search questions, answers...', 'ابحث في الأسئلة والإجابات...')} value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <select className="select-input" value={activeCat} onChange={(e) => setActiveCat(e.target.value)}>
                  <option value="all">{t('All Categories', 'جميع الفئات')}</option>
                  {categories.map((c) => <option key={c} value={c}>{catName(c)}</option>)}
                </select>
                <div className="filter-group">
                  {['all', 'bookmarked', 'wrong'].map((f) => (
                    <button key={f} className={`filter-chip ${qFilter === f ? 'active' : ''}`} onClick={() => setQFilter(f)}>
                      {f === 'all' ? t('All', 'الكل') : f === 'bookmarked' ? `⭐ ${t('Saved', 'محفوظ')}` : `❌ ${t('Wrong', 'خطأ')}`}
                    </button>
                  ))}
                </div>
              </div>
              <div className="results-count">{filteredQuestions.length} {t('questions found', 'سؤال')}</div>
              <div className="questions-grid">
                {pageQs.map((q, i) => {
                  const globalIdx = browsePage * PAGE_SIZE + i + 1
                  const qid = `${q.category}-${q.number}`
                  const expanded = expandedId === qid
                  return (
                    <div key={qid} className={`question-card ${expanded ? 'expanded' : ''}`} onClick={() => setExpandedId(expanded ? null : qid)}>
                      <div className="qcard-header">
                        <div className="qcard-num">#{globalIdx}</div>
                        <div className="qcard-text">{q.question}</div>
                        <div className="qcard-actions">
                          <button className={`bookmark-btn ${isBookmarked(q.category, q.number) ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); toggleBookmark(q.category, q.number) }}>⭐</button>
                          <span className="qcard-cat">{CAT_ICONS[q.category] || ''} {catName(q.category)}</span>
                        </div>
                      </div>
                      {expanded && (
                        <div className="qcard-body">
                          {[{ l: 'A', t: q.answer_a }, { l: 'B', t: q.answer_b }, { l: 'C', t: q.answer_c }].filter((o) => o.t).map((o) => (
                            <div key={o.l} className={`answer-row ${o.l === q.correct_answer_letter ? 'correct' : ''}`}>
                              <span className="answer-letter">{o.l}</span>
                              <span>{o.t}</span>
                            </div>
                          ))}
                          <DualExplanation q={q} />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
              {totalPages > 1 && (
                <div className="pagination">
                  <button className="btn btn-sm btn-outline" disabled={browsePage === 0} onClick={() => setBrowsePage((p) => Math.max(0, p - 1))}>←</button>
                  <span className="page-info">{browsePage + 1} / {totalPages}</span>
                  <button className="btn btn-sm btn-outline" disabled={browsePage >= totalPages - 1} onClick={() => setBrowsePage((p) => Math.min(totalPages - 1, p + 1))}>→</button>
                </div>
              )}
            </div>
          )}

          {/* ===== QUIZ ===== */}
          {tab === 'quiz' && (
            <div className="quiz-section">
              {quizPhase === 'setup' && (
                <>
                  <div className="section-header">
                    <h2>{t('Choose Category & Mode', 'اختر الفئة والوضع')}</h2>
                  </div>
                  <div className="cat-selector">
                    <div className={`cat-option ${quizCat === 'all' ? 'selected' : ''}`} onClick={() => setQuizCat('all')}>
                      <span className="cat-option-icon">📋</span>
                      <span className="cat-option-name">{catName('All Tests')}</span>
                      <span className="cat-option-count">{allQuestions.length}</span>
                    </div>
                    {categories.map((c) => (
                      <div key={c} className={`cat-option ${quizCat === c ? 'selected' : ''}`} onClick={() => setQuizCat(c)}>
                        <span className="cat-option-icon">{CAT_ICONS[c] || '📄'}</span>
                        <span className="cat-option-name">{catName(c)}</span>
                        <span className="cat-option-count">{data.tests[c].total_questions}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mode-selector">
                    {['random', 'exam', 'inorder', 'wrong', 'bookmarked'].map((m) => (
                      <button key={m} className={`mode-chip ${quizMode === m ? 'active' : ''}`} onClick={() => setQuizMode(m)}>
                        {m === 'random' && '🎲'} {m === 'exam' && '📝'} {m === 'inorder' && '📑'} {m === 'wrong' && '❌'} {m === 'bookmarked' && '⭐'}
                        {' '}{m === 'inorder' ? t('In Order', 'بالترتيب') : m === 'random' ? t('Random', 'عشوائي') : m === 'exam' ? t('Exam', 'امتحان') : m === 'wrong' ? t('Wrong Only', 'الأخطاء') : t('Bookmarked', 'محفوظ')}
                      </button>
                    ))}
                  </div>
                  {quizMode === 'exam' && <p className="exam-info">📝 {t('50 questions, 60 minutes, 80% to pass', '50 سؤال، 60 دقيقة، 80% للنجاح')}</p>}
                  <button className="btn btn-primary btn-lg" disabled={!quizCat} onClick={startQuiz}>
                    {t('Start Quiz', 'ابدأ الاختبار')} {quizCat ? `— ${catName(quizCat === 'all' ? 'All Tests' : quizCat)}` : ''}
                  </button>
                </>
              )}

              {quizPhase === 'active' && quizQs.length > 0 && (
                <div className="quiz-active">
                  <div className="quiz-progress-bar">
                    <div className="quiz-progress-fill" style={{ width: `${((quizIdx + 1) / quizQs.length) * 100}%` }} />
                  </div>
                  <div className="quiz-meta-row">
                    <span className="quiz-counter">{quizIdx + 1} / {quizQs.length}</span>
                    {examTimeLeft != null && <span className="quiz-timer">⏱ {Math.floor(examTimeLeft / 60)}:{String(examTimeLeft % 60).padStart(2, '0')}</span>}
                    <span className="quiz-score">{quizScore.ok} {t('correct', 'صحيح')}</span>
                  </div>
                  <div className="quiz-question-card">
                    <h3 className="quiz-q-text">{quizQs[quizIdx].question}</h3>
                    <div className="quiz-answers">
                      {[{ l: 'A', t: quizQs[quizIdx].answer_a }, { l: 'B', t: quizQs[quizIdx].answer_b }, { l: 'C', t: quizQs[quizIdx].answer_c }].filter((o) => o.t).map((o) => {
                        const answered = quizAnswers[quizIdx] !== undefined
                        const isCorrect = o.l === quizQs[quizIdx].correct_answer_letter
                        const isWrong = answered && o.l === quizAnswers[quizIdx] && !isCorrect
                        return (
                          <button key={o.l} className={`quiz-answer ${answered ? 'locked' : ''} ${isCorrect && answered ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`} onClick={() => quizAnswer(o.l)} disabled={answered}>
                            <span className="quiz-answer-letter">{o.l}</span>
                            <span className="quiz-answer-text">{o.t}</span>
                          </button>
                        )
                      })}
                    </div>
                    {quizAnswers[quizIdx] !== undefined && (
                      <DualExplanation q={quizQs[quizIdx]} />
                    )}
                  </div>
                  <div className="quiz-nav">
                    <button className="btn btn-outline" disabled={quizIdx === 0} onClick={quizPrev}>← {t('Prev', 'السابق')}</button>
                    <button className="btn btn-primary" onClick={quizNext}>{quizIdx === quizQs.length - 1 ? t('Finish', 'إنهاء') : t('Next', 'التالي')} →</button>
                  </div>
                </div>
              )}

              {quizPhase === 'results' && (
                <div className="quiz-results">
                  <div className={`results-hero ${Math.round((quizScore.ok / Math.max(1, Object.keys(quizAnswers).length)) * 100) >= 80 ? 'pass' : 'fail'}`}>
                    <div className="results-score">{Math.round((quizScore.ok / Math.max(1, Object.keys(quizAnswers).length)) * 100)}%</div>
                    <h2>{Math.round((quizScore.ok / Math.max(1, Object.keys(quizAnswers).length)) * 100) >= 80 ? t('You Passed!', 'لقد نجحت!') : t('Keep Studying', 'واصل الدراسة')}</h2>
                    <p>{Math.round((quizScore.ok / Math.max(1, Object.keys(quizAnswers).length)) * 100) >= 80 ? t('Great job! You\'re on track for your CDL exam.', 'عمل رائع! أنت على الطريق الصحيح.') : t('You need 80% to pass. Review your mistakes and try again.', 'تحتاج 80% للنجاح. راجع أخطاءك وحاول مرة أخرى.')}</p>
                  </div>
                  <div className="results-stats">
                    <div className="result-stat correct"><span className="result-stat-num">{quizScore.ok}</span><span>{t('Correct', 'صحيح')}</span></div>
                    <div className="result-stat wrong"><span className="result-stat-num">{quizScore.no}</span><span>{t('Wrong', 'خطأ')}</span></div>
                    <div className="result-stat total"><span className="result-stat-num">{Object.keys(quizAnswers).length}</span><span>{t('Total', 'المجموع')}</span></div>
                  </div>
                  <div className="results-actions">
                    <button className="btn btn-primary" onClick={() => startQuiz({ mode: 'wrong' })}>❌ {t('Review Wrong Answers', 'مراجعة الأخطاء')}</button>
                    <button className="btn btn-outline" onClick={endQuiz}>{t('Back to Menu', 'العودة للقائمة')}</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ===== FLASHCARDS ===== */}
          {tab === 'flashcards' && (
            <div className="flashcard-section">
              {flashcardQs.length === 0 ? (
                <>
                  <div className="section-header">
                    <h2>{t('Flashcards', 'البطاقات التعليمية')}</h2>
                    <p>{t('Tap to flip and reveal the answer', 'اضغط للقلب وكشف الإجابة')}</p>
                  </div>
                  <div className="cat-selector">
                    <div className={`cat-option ${quizCat === 'all' ? 'selected' : ''}`} onClick={() => setQuizCat('all')}>
                      <span className="cat-option-icon">📋</span>
                      <span className="cat-option-name">{catName('All Tests')}</span>
                    </div>
                    {categories.map((c) => (
                      <div key={c} className={`cat-option ${quizCat === c ? 'selected' : ''}`} onClick={() => setQuizCat(c)}>
                        <span className="cat-option-icon">{CAT_ICONS[c] || '📄'}</span>
                        <span className="cat-option-name">{catName(c)}</span>
                      </div>
                    ))}
                  </div>
                  <button className="btn btn-primary btn-lg" disabled={!quizCat} onClick={startFlashcards}>{t('Start Flashcards', 'ابدأ البطاقات')}</button>
                </>
              ) : (
                <>
                  <button className="btn btn-ghost btn-back" onClick={() => setFlashcardQs([])}>← {t('Back', 'رجوع')}</button>
                  <div className="flashcard-counter">{flashcardIdx + 1} / {flashcardQs.length}</div>
                  <div className={`flashcard-3d ${flashcardFlipped ? 'flipped' : ''}`} onClick={() => setFlashcardFlipped((f) => !f)}>
                    <div className="fc-face fc-front">
                      <span className="fc-hint">{t('Tap to reveal answer', 'اضغط لكشف الإجابة')}</span>
                      <p className="fc-q">{flashcardQs[flashcardIdx].question}</p>
                    </div>
                    <div className="fc-face fc-back">
                      <div className="fc-answer">✓ {flashcardQs[flashcardIdx].correct_answer_letter}) {(flashcardQs[flashcardIdx].correct_answer_letter === 'A' ? flashcardQs[flashcardIdx].answer_a : flashcardQs[flashcardIdx].correct_answer_letter === 'B' ? flashcardQs[flashcardIdx].answer_b : flashcardQs[flashcardIdx].answer_c)}</div>
                      <DualExplanation q={flashcardQs[flashcardIdx]} compact />
                    </div>
                  </div>
                  <div className="flashcard-controls">
                    <button className="btn btn-outline btn-round" disabled={flashcardIdx === 0} onClick={() => { setFlashcardIdx((i) => i - 1); setFlashcardFlipped(false) }}>←</button>
                    <button className="btn btn-primary btn-round" onClick={() => { setFlashcardIdx((i) => (i + 1) % flashcardQs.length); setFlashcardFlipped(false) }}>→</button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ===== STATS ===== */}
          {tab === 'stats' && (
            <div className="stats-section">
              <div className="stats-grid">
                <div className="stat-card-lg">
                  <div className="stat-card-icon">📊</div>
                  <div className="stat-card-value">{totalAttempted}</div>
                  <div className="stat-card-label">{t('Questions Answered', 'أسئلة تمت الإجابة')}</div>
                  <div className="stat-card-bar"><div className="stat-card-bar-fill" style={{ width: `${coverage}%` }} /></div>
                </div>
                <div className="stat-card-lg">
                  <div className="stat-card-icon">🎯</div>
                  <div className="stat-card-value">{accuracy}%</div>
                  <div className="stat-card-label">{t('Accuracy Rate', 'معدل الدقة')}</div>
                  <div className="stat-card-bar"><div className="stat-card-bar-fill accent" style={{ width: `${accuracy}%` }} /></div>
                </div>
                <div className="stat-card-lg">
                  <div className="stat-card-icon">📈</div>
                  <div className="stat-card-value">{coverage}%</div>
                  <div className="stat-card-label">{t('Coverage', 'التغطية')}</div>
                  <div className="stat-card-bar"><div className="stat-card-bar-fill success" style={{ width: `${coverage}%` }} /></div>
                </div>
              </div>
              <div className="category-breakdown">
                <h3>{t('Performance by Category', 'الأداء حسب الفئة')}</h3>
                <div className="category-bars">
                  {Object.entries(byCategory).map(([cat, s]) => {
                    const catAccuracy = s.attempted > 0 ? Math.round((s.right / s.attempted) * 100) : 0
                    const catCoverage = Math.round((s.attempted / s.total) * 100)
                    return (
                      <div key={cat} className="cat-bar-row">
                        <div className="cat-bar-info">
                          <span className="cat-bar-icon">{CAT_ICONS[cat] || '📄'}</span>
                          <span className="cat-bar-name">{catName(cat)}</span>
                          <span className="cat-bar-stats">{s.right}/{s.attempted} ({s.total})</span>
                        </div>
                        <div className="cat-bar-track">
                          <div className={`cat-bar-fill ${catAccuracy >= 80 ? 'good' : catAccuracy >= 60 ? 'ok' : 'low'}`} style={{ width: `${catCoverage}%` }} />
                        </div>
                        <span className="cat-bar-pct">{catAccuracy}%</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  )
}

export default App
