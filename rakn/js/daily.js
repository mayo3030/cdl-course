// daily.js: three things to do today, picked from this driver's own mistakes, and how each of his numbers has moved since the first try.
const Daily = (() => {
  const { ORDER, item } = Course, KEY = 'rakn.day', PARKS = ['a45', 'a60', 'dock', 'sight', 'parallel', 'dockt', 'street', 'photo'];
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }, save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* private mode */ } };
  const stamp = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }; let mem = read();
  function today(stars) {
    if (mem && mem.day === stamp(Date.now()) && Array.isArray(mem.list)) return mem; const out = [], add = (id, why) => { if (out.length < 3 && id && (id === 'level' || item(id)) && !out.some(x => x.id === id)) out.push({ id, why, done: false }); }, got = id => (stars[id] || 0) + (stars[id + '-b'] || 0);
    const bugs = Tutor.mine(), run = mem && mem.day === stamp(Date.now() - 864e5) && mem.all ? mem.run || 0 : 0; if (!Tutor.level) add('level', 'اعرف بدايتك'); if (bugs[0]) add(bugs[0].go, bugs[0].t); add(ORDER.find(id => !got(id)), 'درس جديد'); if (!got('where')) add('where', 'أهم درس'); if (bugs[1] && bugs[1].go !== (bugs[0] || {}).go) add(bugs[1].go, bugs[1].t);
    add([...PARKS].sort((a, b) => got(a) - got(b))[0], 'ركنة كاملة'); ORDER.slice().sort((a, b) => got(a) - got(b)).forEach(id => add(id, 'حسّن نجومك')); mem = { day: stamp(Date.now()), run, all: false, list: out }; save(mem); return mem;
  }
  function done(id) { if (!mem || mem.day !== stamp(Date.now())) return; const x = mem.list.find(v => v.id === String(id).replace(/-b$/, '')); if (!x || x.done) return; x.done = true; if (mem.list.every(v => v.done) && !mem.all) { mem.all = true; mem.run = (mem.run || 0) + 1; } save(mem); }

  // name, unit, and whether a bigger number is the better one
  const NUM = { start: ['الوقفة على العلامة', 'قدم'], break: ['وقت الكسر', 'قدم'], follow: ['وقت الاتباع', 'درجة'], set: ['وقت العدل', 'درجة'], off: ['نص الباكية', 'قدم'], near: ['أقرب مسافة', 'قدم', true], hand: ['الطارة على الدرجة', 'درجة'], blind: ['الطارة من غير عداد', 'درجة'], foot: ['الوقفة في مكانها', 'قدم'], eyes: ['قراية المراية', '%', true], hold: ['ثبات الكسرة', '%', true] };
  const show = v => v >= 10 || Number.isInteger(v) ? Math.round(v) : v.toFixed(1), better = (k, a, b) => NUM[k][2] ? b > a : b < a;
  function progress() { // one line per number that has been measured at least twice
    const h = Tutor.hist; return Object.keys(NUM).filter(k => (h[k] || []).length > 1).map(k => { const v = h[k].map(x => x[1]), m = Math.max(...v, 0.1), first = v[0], last = v[v.length - 1], pts = v.map((y, i) => `${(3 + 58 * i / (v.length - 1)).toFixed(1)},${(23 - 19 * y / m).toFixed(1)}`), up = better(k, first, last), e = pts[pts.length - 1].split(','); return `<li class="${up ? 'g' : last === first ? '' : 'm'}"><span>${NUM[k][0]}</span><svg viewBox="0 0 66 26" aria-hidden="true"><polyline points="${pts.join(' ')}"/><circle cx="${e[0]}" cy="${e[1]}" r="3"/></svg><b>${show(first)} ← ${show(last)} <small>${NUM[k][1]}</small></b></li>`; }).join('');
  }
  function since(keys) { // what changed from the try before this one
    const h = Tutor.hist, out = []; for (const k of keys) { const v = (h[k] || []).map(x => x[1]); if (v.length < 2) continue; const [a, b] = v.slice(-2); if (Math.abs(a - b) >= (NUM[k][1] === 'قدم' ? 1 : 4)) out.push({ k, up: better(k, a, b), t: `${NUM[k][0]}: كانت ${show(a)}، بقت ${show(b)} ${NUM[k][1]}` }); } return out.sort((a, b) => b.up - a.up).slice(0, 2);
  }
  return { today, done, progress, since };
})();
