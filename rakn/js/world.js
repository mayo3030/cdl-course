// world.js: the lot in 3D. Map x -> X, map y -> Z, height -> Y, all in feet. Two views: from above, and from the cab with mirrors.
const World = (() => {
  const D = Math.PI / 180, S = 1 / 400; let T;
  const LOOK = { // roughness, metalness, colour, reflections
    paint: ['#1b56b8', 0.3, 0], paint2: ['#123a7e', 0.4, 0], white: ['#dfe2e1', 0.45, 0], metal: ['#aeb4b8', 0.36, 0.9], chrome: ['#d8dde0', 0.14, 1], black: ['#17191b', 0.55, 0], rubber: ['#17181a', 0.9, 0], glass: ['#0b1016', 0.07, 0.4], lampw: ['#f1f4ef', 0.15, 0], lampa: ['#ff9416', 0.3, 0], lampr: ['#c0101a', 0.3, 0], orange: ['#f0501a', 0.42, 0], decal: ['#f6f6f3', 0.45, 0], taper: ['#b9141f', 0.35, 0], gap: ['#0a0b0c', 0.9, 0], frame: ['#24272a', 0.65, 0.3], leaf: ['#50683a', 0.95, 0], bark: ['#4a3c2f', 0.95, 0], conc: ['#a9aaa6', 0.95, 0],
  };
  const PAINTS = ['#8e2b30', '#e7e9e8', '#1f5a4e', '#c8a04a', '#3a3f45', '#5c7796', '#b9bdc0', '#d9dbda'], BOXES = ['#e3e5e4', '#e9e7df', '#cfd6da', '#dfe2e1', '#c9cdd0', '#e6e8e7'], CARS = ['#b7babd', '#23262a', '#7d1f25', '#dfe1e1', '#33506e', '#5c625f', '#8b8f92'];
  let gl, scene, sun, shelf, geo = {}, sky, env, site, statics, cab, box, wheels = [], ground, tile, tileN, top, seat, ribbon, ghost, flag, stripe, W = 1, H = 1, dpr = 1, ok = false, cabOn = false, panes = [];

  const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  function unpack(m) {
    const out = {}; for (const k in m) { const q = m[k], g = new T.BufferGeometry(), ao = new Uint8Array(bytes(q.a)), col = new Uint8Array(ao.length * 3); for (let i = 0; i < ao.length; i++) { const v = 40 + ao[i] * 215 / 255; col[i * 3] = v * 0.98; col[i * 3 + 1] = v * 0.99; col[i * 3 + 2] = v; }
      g.setAttribute('position', new T.BufferAttribute(new Int16Array(bytes(q.p)), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bytes(q.m)), 3, true)); g.setAttribute('color', new T.BufferAttribute(col, 3, true)); g.setIndex(new T.BufferAttribute(q.w === 32 ? new Uint32Array(bytes(q.i)) : new Uint16Array(bytes(q.i)), 1)); out[k] = g; } return out;
  }
  const mats = {};
  function mat(k, color) { const id = k + (color || ''); if (mats[id]) return mats[id]; const l = LOOK[k], m = new T.MeshStandardMaterial({ color: color || l[0], roughness: l[1], metalness: l[2], vertexColors: true, envMapIntensity: k === 'glass' ? 1.25 : 1 }); if (k.startsWith('lamp')) { m.emissive = new T.Color(l[0]); m.emissiveIntensity = 0.18; } return mats[id] = m; }
  function solid(parts, colors = {}, cast = true) { const g = new T.Group(); for (const k in parts) { const m = new T.Mesh(parts[k], mat(k, colors[k])); m.scale.setScalar(S); m.castShadow = cast && k !== 'gap'; m.receiveShadow = true; g.add(m); } return g; }
  const M4 = () => new T.Matrix4();
  function many(parts, list, tint) { // one instanced mesh per material; tint(material, i) -> colour
    if (!list.length) return; for (const k in parts) { const base = tint && tint(k, 0) ? '#ffffff' : undefined, m = new T.InstancedMesh(parts[k], mat(k, base), list.length); m.castShadow = k !== 'gap'; m.receiveShadow = true; m.frustumCulled = false;
      list.forEach(([x, y, h, s = 1], i) => { m.setMatrixAt(i, M4().compose(new T.Vector3(x, 0, y), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -h * D), new T.Vector3(S * s, S * s, S * s))); if (base) m.setColorAt(i, new T.Color(tint(k, i))); }); statics.add(m); }
  }

  async function start(canvas, tell = () => {}) {
    T = window.THREE; if (!T) throw new Error('three.js is missing');
    gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.outputColorSpace = T.SRGBColorSpace; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.14; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
    const res = await fetch('models.json'); let raw = ''; // show real progress while the trucks load
    if (res.body && res.body.getReader) { const rd = res.body.getReader(), dec = new TextDecoder(); let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; raw += dec.decode(value, { stream: true }); tell(n); } raw += dec.decode(); } else raw = await res.text();
    const j = JSON.parse(raw); for (const k in j) geo[k] = unpack(j[k]);
    const tx = (u, srgb) => new Promise((yes, no) => new T.TextureLoader().load(u, t => { if (srgb) t.colorSpace = T.SRGBColorSpace; yes(t); }, undefined, no));
    [sky, tile, tileN] = await Promise.all([tx('img/sky.jpg', true), tx('img/asphalt.jpg'), tx('img/asphalt_n.jpg')]); for (const t of [tile, tileN]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; }
    sky.mapping = T.EquirectangularReflectionMapping; const pm = new T.PMREMGenerator(gl); env = pm.fromEquirectangular(sky).texture; pm.dispose();
    scene = new T.Scene(); scene.environment = env; scene.background = new T.WebGLCubeRenderTarget(1024).fromEquirectangularTexture(gl, sky).texture; gl.autoClear = false; scene.fog = new T.Fog('#c3cdd4', 300, 1500);
    sun = new T.DirectionalLight('#fff1d8', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.12; const sc = sun.shadow.camera; sc.left = sc.bottom = -112; sc.right = sc.top = 112; sc.near = 20; sc.far = 460; scene.add(sun, sun.target);
    cab = solid(geo.cab); box = solid(geo.box); mats.paint.roughness = 0.24; for (const s of [-1, 1]) { const g = solid(geo.steer); g.position.set(Rig.L1, 0, s * 3.55); if (s > 0) g.scale.z = -1; cab.add(g); wheels.push(g); } scene.add(cab, box);
    { const g = new T.CylinderGeometry(1.15, 1.15, 7.6, 28, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(1, 0.52, 1); shelf = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#1d2023', roughness: 0.92, envMapIntensity: 0.55 })); shelf.position.set(15.15, 6.98, 0); shelf.visible = false; cab.add(shelf); }
    statics = new T.Group(); scene.add(statics); top = new T.PerspectiveCamera(20, 1, 10, 3000); seat = new T.PerspectiveCamera(50, 1, 0.4, 3000);
    // guides on the ground
    const gm = o => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false, side: T.DoubleSide, ...o });
    const strip = rgb => { const c = Ground.sheet(128, 96), k = c.getContext('2d'); k.fillStyle = `rgba(${rgb},.34)`; k.fillRect(0, 0, 128, 96); k.fillStyle = `rgba(${rgb},1)`; k.fillRect(0, 0, 9, 96); k.fillRect(119, 0, 9, 96); k.strokeStyle = 'rgba(255,255,255,.95)'; k.lineWidth = 9; k.lineCap = k.lineJoin = 'round'; k.beginPath(); k.moveTo(42, 34); k.lineTo(64, 58); k.lineTo(86, 34); k.stroke(); const t = new T.CanvasTexture(c); t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
    ribbon = {}; for (const [d, rgb] of [[-1, '255,92,28'], [1, '40,120,255']]) { const g = new T.BufferGeometry(), N = 42; g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(N * 4), 2)); const ix = []; for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); const m = new T.Mesh(g, gm({ map: strip(rgb) })); m.frustumCulled = false; m.renderOrder = 3; ribbon[d] = m; scene.add(m); }
    ghost = new T.Mesh(new T.BufferGeometry(), gm({ color: '#ffffff', opacity: 0.95 })); ghost.renderOrder = 2; ghost.frustumCulled = false; scene.add(ghost);
    { const c = Ground.sheet(256, 256), k = c.getContext('2d'); k.fillStyle = 'rgba(255,92,28,.5)'; k.beginPath(); k.arc(128, 128, 118, 0, 7); k.fill(); k.strokeStyle = '#fff'; k.lineWidth = 12; k.stroke(); k.fillStyle = '#fff'; k.beginPath(); k.arc(128, 128, 26, 0, 7); k.fill(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; flag = new T.Mesh(new T.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), gm({ map: t })); flag.renderOrder = 2; flag.visible = false; scene.add(flag); }
    stripe = new T.Mesh(new T.PlaneGeometry(1.3, 15).rotateX(-Math.PI / 2), gm({ color: '#ff5c1c' })); stripe.renderOrder = 2; stripe.visible = false; scene.add(stripe); // the end of the trailer, drawn on the ground toward the row
    ok = true;
  }

  function wallTexture(kind) { // metal siding or brick, drawn once
    const c = Ground.sheet(256, 256), k = c.getContext('2d'), r = Ground.seeded(8);
    if (kind === 'siding') { k.fillStyle = '#c4c9cc'; k.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 16) { const g = k.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(0.72, 'rgba(0,0,0,.05)'); g.addColorStop(0.86, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,.08)'); k.fillStyle = g; k.fillRect(x, 0, 16, 256); } }
    else if (kind === 'roof') { k.fillStyle = '#a7aaa8'; k.fillRect(0, 0, 256, 256); for (let i = 0; i < 60; i++) { const x = r() * 256, y = r() * 256, s = 14 + r() * 50, l = k.createRadialGradient(x, y, 0, x, y, s); l.addColorStop(0, r() > 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(40,44,46,.10)'); l.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = l; k.fillRect(0, 0, 256, 256); } k.strokeStyle = 'rgba(60,64,66,.35)'; k.lineWidth = 1.2; for (let y = 0; y < 256; y += 42.67) { k.beginPath(); k.moveTo(0, y); k.lineTo(256, y); k.stroke(); } }
    else { k.fillStyle = '#8d8a83'; k.fillRect(0, 0, 256, 256); for (let y = 0, i = 0; y < 256; y += 16, i++) for (let x = i % 2 ? -16 : 0; x < 256; x += 32) { const v = r() * 26 - 13; k.fillStyle = `rgb(${142 + v},${84 + v * 0.8},${66 + v * 0.7})`; k.fillRect(x + 1, y + 1, 30, 14); } }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const cache = {}; const once = (k, f) => cache[k] || (cache[k] = f());
  let batch = new Map(); // boxes are collected per material and merged into one mesh each
  const FACES = [[[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1], [1, 0, 0]], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0], [-1, 0, 0]], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0], [0, 1, 0]], [[0, 0, 1], [0, 1, 1], [1, 1, 1], [1, 0, 1], [0, 0, 1]], [[1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 0], [0, 0, -1]]];
  function block(x0, y0, x1, y1, z0, z1, m, cast = true, unit = 0, only) { // unit = feet per texture repeat; only = which faces (0 east, 1 west, 2 top, 3 south, 4 north)
    const k = m.uuid + cast; let b = batch.get(k); if (!b) batch.set(k, b = { m, cast, p: [], n: [], u: [], i: [] }); const at = v => [v[0] ? x1 : x0, v[1] ? z1 : z0, v[2] ? y1 : y0];
    FACES.forEach((f, fi) => { if (only && !only.includes(fi)) return; const s = b.p.length / 3, q = f.slice(0, 4).map(at), nn = f[4]; q.forEach(v => { b.p.push(...v); b.n.push(...nn); const c = nn[1] ? [v[0], v[2]] : nn[0] ? [v[2], v[1]] : [v[0], v[1]]; b.u.push(unit ? c[0] / unit : 0, unit ? c[1] / unit : 0); }); const [a, d, e] = q, cr = (d[1] - a[1]) * (e[2] - a[2]) - (d[2] - a[2]) * (e[1] - a[1]), cy = (d[2] - a[2]) * (e[0] - a[0]) - (d[0] - a[0]) * (e[2] - a[2]), cz = (d[0] - a[0]) * (e[1] - a[1]) - (d[1] - a[1]) * (e[0] - a[0]), out = cr * nn[0] + cy * nn[1] + cz * nn[2] > 0; b.i.push(...(out ? [s, s + 1, s + 2, s, s + 2, s + 3] : [s, s + 2, s + 1, s, s + 3, s + 2])); });
  }
  function flush() { for (const b of batch.values()) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setIndex(b.i); const m = new T.Mesh(g, b.m); m.castShadow = b.cast; m.receiveShadow = true; m.userData.mine = true; statics.add(m); } batch = new Map(); }
  function building([x0, y0, x1, y1], kind, high) {
    const wall = once(kind, () => new T.MeshStandardMaterial({ map: wallTexture(kind), roughness: 0.78, metalness: kind === 'siding' ? 0.12 : 0 })), roof = once('roof', () => new T.MeshStandardMaterial({ map: wallTexture('roof'), roughness: 0.95 })), trim = once('trim', () => new T.MeshStandardMaterial({ color: '#33587f', roughness: 0.5 })), e = 0.7;
    block(x0, y0, x1, y1, 0, high, wall, true, kind === 'siding' ? 9 : 6, [0, 1, 3, 4]); block(x0, y0, x1, y1, 0, high, roof, true, 40, [2]);
    block(x0 - e, y0 - e, x1 + e, y0 + 0.4, high - 1.4, high + 1, trim); block(x0 - e, y1 - 0.4, x1 + e, y1 + e, high - 1.4, high + 1, trim); block(x0 - e, y0, x0 + 0.4, y1, high - 1.4, high + 1, trim); block(x1 - 0.4, y0, x1 + e, y1, high - 1.4, high + 1, trim);
    const unitM = once('hvac', () => new T.MeshStandardMaterial({ color: '#8f9698', roughness: 0.6, metalness: 0.3 })), dark = once('fan', () => new T.MeshStandardMaterial({ color: '#2b2f33', roughness: 0.8 })); if (x1 - x0 > 26 && y1 - y0 > 40) for (let y = y0 + 24, i = 0; y < y1 - 14; y += 47, i++) { const x = (x0 + x1) / 2 + (i % 2 ? 8 : -7); block(x - 5, y, x + 5, y + 8, high, high + 4.2, unitM); block(x - 3.4, y + 1, x + 0.6, y + 5, high + 4.2, high + 4.6, dark); }
  }
  function doors(d, high) { // dock doors with seals, bumpers and lamps on the face of the wall
    const f = d.face, z = d.x, M = k => once('dock' + k, () => new T.MeshStandardMaterial({ color: k, roughness: 0.7 }));
    for (const y of d.y) { const px = (a, b) => f > 0 ? [z + a, z + b] : [z - b, z - a], [a0, a1] = px(0, 0.15), [s0, s1] = px(0, 0.75), [b0, b1] = px(0, 0.7); block(a0, y - 4.2, a1, y + 4.2, 4, 13.2, M('#e8eae8'), false); for (let i = 1; i < 4; i++) { const [l0, l1] = px(0.1, 0.2); block(l0, y - 4.2, l1, y + 4.2, 4 + i * 2.3 - 0.06, 4 + i * 2.3 + 0.06, M('#a9adae'), false); }
      block(s0, y - 5.4, s1, y - 4.2, 3.6, 14.2, M('#1b1d20')); block(s0, y + 4.2, s1, y + 5.4, 3.6, 14.2, M('#1b1d20')); block(s0, y - 5.4, s1, y + 5.4, 13.1, 14.4, M('#1b1d20')); for (const k of [-3.4, 3.4]) block(b0, y + k - 0.5, b1, y + k + 0.5, 2.4, 4, M('#26292c')); const [p0, p1] = px(0, 0.35); block(p0, y - 4.2, p1, y + 4.2, 3.4, 4, M('#d9b233'), false); }
    void high;
  }
  function clear() { if (!statics) return; statics.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh && o.userData.mine) o.geometry.dispose(); }); statics.clear(); if (ground) { scene.remove(ground); ground.material.map.dispose(); ground.material.dispose(); ground.geometry.dispose(); ground = null; } }

  function load(s, goal) {
    if (!ok) return; clear(); seenQ = ''; site = s; const b = s.box, w = b[2] - b[0], h = b[3] - b[1], scale = Math.min(9, Math.sqrt(4.6e6 / (w * h))), cv = Ground.bake(s, goal, scale), t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const detail = m => { m.onBeforeCompile = q => { q.uniforms.dt = { value: tile }; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvG=(modelMatrix*vec4(position,1.)).xz/10.;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;uniform sampler2D dt;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat fd=1.-smoothstep(.003,.011,length(fwidth(vG)));float dd=mix(.5,texture2D(dt,vG).r,.25+.75*fd);diffuseColor.rgb*=.46+dd*1.08;').replace('#include <normal_fragment_maps>', 'vec3 mapN=mix(vec3(.5,.5,1.),texture2D(normalMap,vG).xyz,.12+.88*fd)*2.-1.;mapN.xy*=normalScale;normal=normalize(tbn*mapN);'); }; return m; };
    ground = new T.Mesh(new T.PlaneGeometry(w, h).rotateX(-Math.PI / 2), detail(new T.MeshStandardMaterial({ map: t, normalMap: tileN, normalScale: new T.Vector2(0.55, 0.55), roughness: 0.93 }))); ground.position.set(b[0] + w / 2, 0, b[1] + h / 2); ground.receiveShadow = true; scene.add(ground);
    const far = new T.Mesh(new T.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2), once('far', () => detail(new T.MeshStandardMaterial({ color: '#6b6d6f', normalMap: tileN, normalScale: new T.Vector2(0.4, 0.4), roughness: 0.95 })))); far.position.y = -0.12; far.receiveShadow = true; statics.add(far);
    const n = s.trucks.length, at = ([x, y, hd]) => [x, y, hd]; many(geo.rig, s.trucks.map(at), (k, i) => k === 'paint' ? PAINTS[(i * 5 + 1) % PAINTS.length] : k === 'paint2' ? PAINTS[(i * 5 + 1) % PAINTS.length] : k === 'white' ? BOXES[(i * 3 + 2) % BOXES.length] : null); many(geo.drop, s.trailers.map(at), (k, i) => k === 'white' ? BOXES[(i * 5 + n) % BOXES.length] : null); many(geo.car, s.cars.map(at), (k, i) => k === 'paint' ? CARS[(i * 3 + 1) % CARS.length] : null);
    const high = s.high || (s.look === 'dock' ? 22 : 16); for (const q of s.walls) if (!(s.look === 'street' && s.docks && q[2] - q[0] < 40 && q[3] - q[1] < 20)) building(q, s.look === 'dock' ? 'siding' : 'brick', high); else building(q, 'siding', high); if (s.docks) doors(s.docks, high);
    const conc = once('conc', () => new T.MeshStandardMaterial({ color: '#b8b6af', roughness: 0.95 })); for (const [x, a, c, k, up = 0.5] of s.curbs || []) block(Math.min(x, x - k), a, Math.max(x, x - k), c, 0, up, conc, false);
    const coneM = once('cone', () => new T.MeshStandardMaterial({ color: '#f0521b', roughness: 0.6 })), coneW = once('conew', () => new T.MeshStandardMaterial({ color: '#f5f5f2', roughness: 0.5 })), rub = once('coneb', () => new T.MeshStandardMaterial({ color: '#1d1f21', roughness: 0.9 })), cg = once('coneg', () => [new T.CylinderGeometry(0.12, 0.52, 2.3, 14), new T.CylinderGeometry(0.245, 0.37, 0.7, 14), new T.BoxGeometry(1.35, 0.16, 1.35)]);
    if (s.cones.length) [[cg[0], coneM, 1.25], [cg[1], coneW, 1.45], [cg[2], rub, 0.08]].forEach(([q, m, y]) => { const i = new T.InstancedMesh(q, m, s.cones.length); i.castShadow = true; i.frustumCulled = false; s.cones.forEach(([x, z], j) => i.setMatrixAt(j, M4().makeTranslation(x, y, z))); statics.add(i); });
    // poles at the back of the rows, trees beyond them
    const r = Ground.seeded(31), tr = [], po = []; if (s.look === 'lot') { for (let y = b[1] + 20; y < b[3]; y += 62) for (const x of [b[0] + 26, b[2] - 22]) po.push([x, y, 90]); for (let i = 0; i < 26; i++) { const e = i % 4, k = r(); tr.push(e < 2 ? [(e ? b[2] + 12 : b[0] - 12) + (r() - 0.5) * 14, b[1] + k * h, r() * 360, 0.8 + r() * 0.6] : [b[0] + k * w, (e === 2 ? b[1] - 12 : b[3] + 12) + (r() - 0.5) * 10, r() * 360, 0.8 + r() * 0.6]); } }
    if (s.look === 'street') for (const [x, a, c, k, up] of s.curbs || []) if (!up) for (let y = a + 14; y < c - 8; y += 46) tr.push([x - k * 0.62, y, r() * 360, 0.62 + r() * 0.2]);
    if (s.look === 'dock') for (let y = b[1] + 30; y < b[3]; y += 78) po.push([s.docks.face > 0 ? b[2] - 6 : b[0] + 6, y, 0]);
    many(geo.tree, tr); many(geo.pole, po); flush();
    ghost.geometry.dispose(); ghost.geometry = new T.BufferGeometry(); for (const d of [-1, 1]) ribbon[d].visible = false; flag.visible = false;
  }

  let seenQ = '', stale = 0; // shadows are redrawn only when the rig has moved, and then every third frame
  function pose(q, wheel) {
    if (!ok) return; const k = `${q.x.toFixed(2)},${q.y.toFixed(2)},${q.a.toFixed(3)},${q.b.toFixed(3)}`; if (k !== seenQ) { stale = seenQ ? stale + 1 : 3; seenQ = k; } else if (stale) stale = 3; if (stale > 2) { gl.shadowMap.needsUpdate = true; stale = 0; } cab.position.set(q.x, 0, q.y); cab.rotation.y = -q.a; box.position.set(q.x, 0, q.y); box.rotation.y = -q.b; for (const w of wheels) w.rotation.y = -wheel / Rig.RATIO * D * (w.scale.z < 0 ? 1 : 1);
    const cx = q.x - 14 * Math.cos(q.b), cy = q.y - 14 * Math.sin(q.b); sun.target.position.set(cx, 0, cy); sun.position.set(cx - 0.47 * 260, 0.588 * 260 + 40, cy - 0.657 * 260);
  }
  function dashes(polys) { // dashed outline as thin quads
    const v = []; for (const p of polys) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L; for (let t = 0; t < L - 0.6; t += 3.1) { const e = Math.min(L, t + 1.9), w = 0.2, P = (d, s) => [a.x + ux * d - uy * s, 0.14, a.y + uy * d + ux * s]; v.push(...P(t, -w), ...P(e, -w), ...P(e, w), ...P(t, -w), ...P(e, w), ...P(t, w)); } } return v;
  }
  function guide({ next, sweep, spot, bar }) { // next = pose to stop at, sweep = {q, wheel, dir}, spot = round target, bar = {q, side}: a stripe at the tail, toward the row
    if (!ok) return; if (next !== undefined) { ghost.geometry.dispose(); ghost.geometry = new T.BufferGeometry(); if (next) ghost.geometry.setAttribute('position', new T.Float32BufferAttribute(dashes([Rig.corners(Rig.trailerBox(next)), Rig.corners(Rig.box(next.x, next.y, next.a, 5.4, 22.7, 4.05))]), 3)); ghost.visible = !!next; }
    if (bar !== undefined) { stripe.visible = !!bar; if (bar) { const t = Rig.tail(bar.q), a = bar.q.b, o = 11.8 * bar.side; stripe.position.set(t.x + Math.sin(a) * o, 0.17, t.y - Math.cos(a) * o); stripe.rotation.y = -a; } }
    if (spot !== undefined) { flag.visible = !!spot; if (spot) flag.position.set(spot.x, 0.16, spot.y); }
    if (sweep !== undefined) { for (const d of [-1, 1]) ribbon[d].visible = false; if (!sweep) return; const { wheel, dir } = sweep, p = Rig.copy(sweep.q), m = ribbon[dir], P = m.geometry.attributes.position, U = m.geometry.attributes.uv; let n = 0, len = 0; const max = dir < 0 ? 44 : 36;
      while (len <= max && n < 42) { const c = Rig.corners(dir < 0 ? Rig.trailerBox(p) : Rig.tractorBox(p)), a = dir < 0 ? c[2] : c[0], b = dir < 0 ? c[3] : c[1]; P.setXYZ(n * 2, a.x, 0.18, a.y); P.setXYZ(n * 2 + 1, b.x, 0.18, b.y); U.setXY(n * 2, 0, -len / 7); U.setXY(n * 2 + 1, 1, -len / 7); n++; len += 1.5; let stop = false; for (let i = 0; i < 6; i++) { if (Math.abs(Rig.bend(p)) > Rig.JACK) { stop = true; break; } Rig.step(p, dir * Rig.DS, wheel); } if (stop) break; }
      m.visible = n > 1; m.geometry.setDrawRange(0, Math.max(0, (n - 1) * 6)); P.needsUpdate = U.needsUpdate = true; }
  }

  function size(w, h, r) { W = w; H = h; dpr = r; if (gl) { gl.setPixelRatio(r); gl.setSize(w, h, false); } }
  function above(c) { // c = {x, y, s}: map point at the centre and pixels per foot
    const TILT = (site && site.tilt || 17) * D, d = H / 2 / (Math.tan(top.fov / 2 * D) * c.s); top.aspect = W / H; top.near = d * 0.5; top.far = d + 700; top.position.set(c.x, d * Math.cos(TILT), c.y + d * Math.sin(TILT)); top.up.set(0, 0, -1); top.lookAt(c.x, 0, c.y); top.updateProjectionMatrix();
    scene.fog.near = 5000; scene.fog.far = 9000; gl.setScissorTest(false); gl.setViewport(0, 0, W, H); gl.clear(); gl.render(scene, top);
  }
  const V = () => new T.Vector3(); let tmp;
  function project(x, y, z = 0) { tmp = tmp || V(); tmp.set(x, z, y).project(top); return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H }; }

  // ---------- the cab: windshield when rolling forward, flat and convex mirrors when backing ----------
  function split(dir, high = H, lens = null) { // high = how much of the picture is not under a sheet; lens = {side, x, y}: one mirror drawn large, at the trailer corner (x, y) and whatever stands behind it
    if (lens) { const g = 8, a = Math.round((high - g * 3) * 0.66), w = Math.min((W - g * 3) / 2, 340), l = W / 2 - g / 2 - w, y = a + 2 * g, big = { x: g, y: g, w: W - 2 * g, h: a }; panes = [null, lens.side < 0 ? big : null, lens.side > 0 ? big : null, { x: l, y, w, h: high - g - y }, { x: W / 2 + g / 2, y, w, h: high - g - y }]; return panes; }
    const g = 8, w = Math.min((W - g * 3) / 2, 340), l = W / 2 - g / 2 - w, x = W / 2 + g / 2, room = high - g * 3;
    if (dir > 0) { const a = Math.round(room * 0.54), y = a + 2 * g; panes = [{ x: g, y: g, w: W - 2 * g, h: a }, { x: l, y, w, h: room - a }, { x, y, w, h: room - a }, null, null]; }
    else { const a = Math.round(room * 0.6), y = a + 2 * g; panes = [null, { x: l, y: g, w, h: a }, { x, y: g, w, h: a }, { x: l, y, w, h: room - a }, { x, y, w, h: room - a }]; } return panes;
  }
  function inside(q, lens = null) {
    const c = Math.cos(q.a), s = Math.sin(q.a), P = (x, y) => [q.x + c * x - s * y, q.y + s * x + c * y], back = q.a + Math.PI; scene.fog.near = 260; scene.fog.far = 1700;
    const m = (k, yaw, pitch, fov) => [...P(14.86, 5.0 * k), 7.9, back - yaw * k * D, pitch * D, fov, true], cams = [[...P(13.2, -1.9), 8.6, q.a, -4 * D, 84, false], m(-1, 8, -5, 36), m(1, 8, -5, 36), m(-1, 20, -15, 82), m(1, 20, -15, 82)];
    if (lens) { const i = lens.side < 0 ? 1 : 2, k = cams[i], r = panes[i], dx = lens.x - k[0], dy = lens.y - k[1], wide = Math.max(11.2, 6.2 * r.w / r.h); k[3] = Math.atan2(dy, dx) - lens.side * (8.7 - wide / 2) * D; k[4] = -Math.atan2(k[2], Math.hypot(dx, dy)) + (wide * r.h / r.w / 2 - 0.6) * D; k[5] = wide; } // framed so that the hoods beside the trailer stay out of it
    gl.setScissorTest(false); gl.setClearColor('#14171a'); gl.clear(); gl.setScissorTest(true); const raw = gl.getContext(), ff = raw.frontFace;
    panes.forEach((r, i) => { if (!r) return; const [x, y, z, yaw, pitch, fov, flip] = cams[i]; gl.setViewport(r.x, H - r.y - r.h, r.w, r.h); gl.setScissor(r.x, H - r.y - r.h, r.w, r.h); seat.aspect = r.w / r.h; seat.fov = 2 * Math.atan(Math.tan(fov / 2 * D) / seat.aspect) / D; seat.position.set(x, z, y); seat.up.set(0, 1, 0); seat.lookAt(x + Math.cos(yaw) * Math.cos(pitch), z + Math.sin(pitch), y + Math.sin(yaw) * Math.cos(pitch)); seat.updateProjectionMatrix();
      if (flip) { seat.projectionMatrix.elements[0] *= -1; seat.projectionMatrixInverse.copy(seat.projectionMatrix).invert(); raw.frontFace = v => ff.call(raw, v === raw.CW ? raw.CCW : raw.CW); }
      gl.state.setFlipSided(true); gl.state.setFlipSided(false); shelf.visible = i === 0; gl.render(scene, seat); shelf.visible = false;
      if (flip) { raw.frontFace = ff; gl.state.setFlipSided(true); gl.state.setFlipSided(false); } });
    gl.setScissorTest(false);
  }
  function front(q, hidden = 0) { // standing by the bumper: the steer tires turn with the wheel; hidden = pixels covered from below
    const c = Math.cos(q.a), s = Math.sin(q.a), P = (x, y) => [q.x + c * x - s * y, q.y + s * x + c * y], [x, y] = P(41, -15.5), [tx, ty] = P(17.5, 0.6); scene.fog.near = 260; scene.fog.far = 1700; gl.setScissorTest(false); gl.setViewport(0, 0, W, H); gl.clear();
    const see = H - hidden, wide = W / see; seat.aspect = W / H; seat.fov = Math.min(100, 2 * Math.atan(Math.tan(21 * D) * Math.max(1, 1.25 / wide) * H / see) / D); seat.position.set(x, 5.6, y); seat.up.set(0, 1, 0); seat.lookAt(tx, 4.6, ty); if (hidden) seat.setViewOffset(W, H, 0, hidden / 2, W, H); seat.updateProjectionMatrix(); gl.render(scene, seat); if (hidden) seat.clearViewOffset();
  }
  return { start, load, pose, guide, size, above, front, project, split, inside, get ok() { return ok; }, get info() { return gl && gl.info.render; }, dbg: () => ({ scene, gl, top, sun, mats, cab, box }) };
})();
