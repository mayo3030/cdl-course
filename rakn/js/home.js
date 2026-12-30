// home.js: the board. Seven stages like exits on one road, every exercise open, each with a moving picture and what it teaches. The mentor
// reads out today's plan and says what each stage is for.
const Home = (() => {
  'use strict';
  const $ = id => document.getElementById(id), { STAGES, ORDER, HARD } = Course; let api, at = -1;
  const got = id => (api.stars[id] || 0) + (api.stars[id + '-b'] || 0), most = id => Course.item(id).both ? 6 : 3, next = () => ORDER.find(id => !api.stars[id]);
  function card(id, tag) {
    const o = Course.item(id), h = Course.hard(id), n = got(id); return `<button class="ex${tag ? ' hot' : ''}" data-id="${id}"><span class="pic"><canvas data-id="${id}" aria-hidden="true"></canvas><i class="no">${Course.number(id)}</i><i class="hard">${[1, 2, 3].map(i => `<s${i <= h ? ' class="on"' : ''}></s>`).join('')}${HARD[h]}</i></span><b class="t">${o.title}</b><span class="teach"><b>بيعلمك</b> ${Course.teach(id)}</span><span class="got${n ? ' on' : ''}">${api.ic('i-star')}${n} من ${most(id)}${tag ? `<em>${tag}</em>` : ''}</span></button>`;
  }
  function plan(d, bugs, known) { // today's plan, said out loud
    const H = Talk.HI, l = d.list.filter(x => !x.done), name = x => x.id === 'level' ? H.level : Talk.TITLE[x.id]; if (!l.length) return [known ? H.again : H.first, H.done]; const lead = l.length === 1 ? [''] : l.length === 2 ? [H.one, H.three] : [H.one, H.two, H.three]; return [known ? H.again : H.first, H.plan, ...l.flatMap((x, i) => [lead[i], name(x)]), ...(bugs.length ? [H.bug, Talk.bug(bugs[0].code)] : []), H.go];
  }
  function paint() {
    const n = next(), any = ORDER.some(got), bugs = Tutor.mine(), lv = Tutor.level, cure = new Set(bugs.map(b => b.go)), tag = id => cure.has(id) ? 'بيصلّح غلطتك' : id === n && (any || !lv) ? (any ? 'كمّل من هنا' : 'أول تمرين') : '';
    $('cta').innerHTML = !any ? `<button class="cta" data-start="a45">${api.ic('i-play')}اركن أول ركنة</button>` : `<button class="cta" ${n ? `data-start="${n}"` : 'data-go="luck"'}>${api.ic('i-play')}${n ? `كمّل: ${Course.item(n).title}` : 'موقف عشوائي'}</button>`; // one touch and the truck is moving
    $('mine').hidden = !(bugs.length || lv); if (bugs.length || lv) { $('mine').className = 'mine wrap' + (bugs.length ? '' : ' fine'); $('mine').innerHTML = `<button data-go="level">${api.ic(bugs.length ? 'i-warn' : 'i-ok')}<span><b>${bugs.length ? (bugs.length === 1 ? 'عندك غلطة واحدة' : bugs.length === 2 ? 'عندك غلطتين' : `عندك ${bugs.length} أخطاء`) : `مستواك: ${lv.name}`}</b>${bugs.length ? `${bugs.length > 1 ? 'أولهم: ' : ''}${bugs[0].t}` : 'مفيش أخطاء متسجلة عليك'}</span><em>${bugs.length ? 'صلّحها' : 'التفاصيل'}</em></button>`; }
    const d = Daily.today(api.stars), k = d.list.filter(x => x.done).length; $('today').innerHTML = `${Mentor.strip(any || lv ? 'دوس واسمع هنعمل إيه النهارده.' : 'المنتور بتاعك. دوس واسمعني.', plan(d, bugs, any || lv), { talk: true })}<h2>خطة النهارده<span>${k === d.list.length ? 'خلصتها' : `${k} من ${d.list.length}`}${d.run > 1 ? `، ${d.run} أيام ورا بعض` : ''}</span></h2><ol>${d.list.map((x, i) => `<li><button class="${x.done ? 'done' : ''}" data-go="${x.id}"><i>${x.done ? api.ic('i-ok') : i + 1}</i><b>${x.id === 'level' ? 'حدّد مستواك' : Course.item(x.id).title}</b><span>${x.why}</span></button></li>`).join('')}</ol>`;
    $('exits').innerHTML = STAGES.map((s, i) => { const d = s.ids.filter(got).length; return `<li><button data-s="${i + 1}" aria-label="مرحلة ${i + 1}: ${s.name}، خلصت ${d} من ${s.ids.length}"><b>${i + 1}</b>${s.short}<i style="--w:${Math.round(100 * d / s.ids.length)}%"></i></button></li>`; }).join('');
    $('board').innerHTML = STAGES.map((s, i) => { const d = s.ids.filter(got).length, first = s.ids.find(x => !got(x)) || s.ids[0]; return `<section class="stage" id="s${i + 1}" aria-labelledby="s${i + 1}t"><div class="sign"><p class="tab">مرحلة ${i + 1}${lv && lv.stage === i + 1 ? '، دي مرحلتك' : ''}</p><div class="face"><h2 id="s${i + 1}t">${s.name}</h2><button class="begin" data-id="${first}">${d === s.ids.length ? 'راجعها' : d ? 'كمّلها' : 'ابدأها'}</button>${Mentor.strip(s.when, Talk.STAGE[i])}</div></div><div class="cards">${s.ids.map(x => card(x, tag(x))).join('')}</div></section>`; }).join('') + `<button class="luck" data-go="luck"><img src="img/luck.webp" alt="" loading="lazy" width="1000" height="375"><span><b>موقف عشوائي</b>ركنة من مكان عمرك ما بدأت منه</span></button>`;
    Preview.show([...document.querySelectorAll('.ex canvas')].map(c => [c, c.dataset.id])); Preview.play(!$('home').hidden); at = -1; spy();
  }
  const secs = () => STAGES.map((_, i) => $(`s${i + 1}`)), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function spy() { // which exit are we at? the little truck drives there
    const l = secs(); if (!l[0] || $('home').hidden) return; const h = $('bar').offsetHeight + 70; let k = 0; l.forEach((s, i) => { if (s.getBoundingClientRect().top < h) k = i; }); if (innerHeight + scrollY > document.documentElement.scrollHeight - 4) k = Math.max(k, l.findIndex(s => s.getBoundingClientRect().bottom > h)); if (k === at) return; at = k;
    document.querySelectorAll('#exits button').forEach((b, i) => b.setAttribute('aria-current', i === k)); const b = document.querySelector(`#exits [data-s="${k + 1}"]`), lane = $('lane').getBoundingClientRect(), r = b.getBoundingClientRect(), w = $('me').offsetWidth || 78; $('me').style.transform = `translateX(${Math.max(2, Math.min(lane.width - w - 2, r.left + r.width / 2 - lane.left - w / 2))}px) scaleX(-1)`;
  }
  function go(n) { const s = $(`s${n}`); if (s) scrollTo({ top: s.getBoundingClientRect().top + scrollY - $('bar').offsetHeight - 14, behavior: calm() ? 'auto' : 'smooth' }); }
  function back(y, id) { scrollTo(0, y || 0); const e = document.querySelector(`.ex[data-id="${id}"]`); if (!e) return; const r = e.getBoundingClientRect(); if (r.top < $('bar').offsetHeight || r.bottom > innerHeight) e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); } // closing an exercise lands on its own card
  function start(a) {
    api = a; Preview.still = calm(); let busy = false; addEventListener('scroll', () => { if (!busy) { busy = true; requestAnimationFrame(() => { busy = false; spy(); }); } }, { passive: true }); new ResizeObserver(() => { at = -1; spy(); }).observe($('bar'));
    $('home').addEventListener('click', e => { if (e.target.closest('.who,[data-talk]')) return; const s = e.target.closest('[data-s]'), q = e.target.closest('[data-start]'), g = e.target.closest('[data-go]'), b = e.target.closest('button[data-id]'); if (s) go(+s.dataset.s); else if (q) leave(() => api.start(q.dataset.start)); else if (g) { if (g.dataset.go === 'luck') leave(api.lucky); else leave(() => api.open(g.dataset.go)); } else if (b) leave(() => api.open(b.dataset.id)); });
  }
  const leave = f => { Preview.play(false); f(); };
  return { start, paint, go, back };
})();
