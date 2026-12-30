// sites.js: every lot in the course. Feet, x right, y down the map; angles in degrees clockwise from +x.
// trucks / trailers / cars are [x, y, heading] with (x, y) = the front of the vehicle. walls are [x0, y0, x1, y1].
if (typeof require !== 'undefined' && typeof Rig === 'undefined') globalThis.Rig = require('./rig.js');
const Sites = (() => {
  const D = Math.PI / 180, LONG = 72.7, BOX = 53;
  const cos = d => Math.cos(d * D), sin = d => Math.sin(d * D);
  const site = o => Object.assign({ lines: [], hatch: null, trucks: [], trailers: [], walls: [], cars: [], cones: [], docks: null, width: 12.4, look: 'lot' }, o);

  // A row of bays. (x, y) = mouth of the first, dy = step down the aisle, h = parked heading.
  function row(x, y, dy, h, n, full, len = 80) {
    const lines = [], trucks = [];
    for (let i = 0; i <= n; i++) lines.push([x, y + dy * (i - 0.5), h + 180, len]);
    full.forEach(i => trucks.push([x - 1.5 * cos(h), y + dy * i - 1.5 * sin(h), h]));
    return { lines, trucks, bay: i => ({ x, y: y + dy * i, h: h * D }) };
  }
  const list = {};

  // ---------- the lot in the photo, measured from the screenshot at 9.6 px per foot ----------
  const IN_R = -23.8, IN_U = -51.4, IN_L = 204.1;
  list.photo = site({
    box: [-130, -112, 112, 152],
    lines: [
      ...[[36.9, 19.7], [34.5, 32.8], [31.9, 47], [24, 62.8], [23.4, 75], [21.9, 88.5], [19.6, 101.8], [18.2, 114.6], [16.7, 128.1], [15.1, 141.4]].map(p => [...p, IN_R, 86]),
      ...[[-10.4, -107.4], [-5.6, -95.3], [-0.8, -83.2], [4.2, -70.9], [8.9, -58.9], [13.2, -46.1], [18.3, -34.1], [23.1, -22.3], [28, -10], [32.6, 2.3], [38.3, 13.6]].map(p => [...p, IN_U, 80]),
      ...[[-55.4, -81.4], [-54.4, -68.8], [-53.3, -56.3], [-52.3, -43.2], [-51.3, -30.7], [-50.2, -17.9], [-49.4, -7.1], [-47.6, 8.1], [-46.5, 20.9], [-45.3, 34.3], [-41.2, 47.9], [-41.6, 61.1], [-41.5, 73.8], [-39.8, 86.6], [-39.1, 99], [-37.7, 111.4], [-36.7, 123.8], [-35.6, 136.4]].map(p => [...p, IN_L, 78]),
    ],
    hatch: [[38.3, 13.6], [36.9, 19.7], [100, -8], [62, -16]],
    trucks: [
      [36.1, 25.8, 156.2], [31.4, 52.4, 156.2], [35.3, 63.6, 156.2], [32.7, 77, 156.2], [32.3, 102.3, 156.2], [23.5, 130.8, 156.2],
      [30.2, 15, 128.6], [19.5, -8.6, 128.6], [12.9, -36, 128.6], [5.6, -63.8, 128.6], [-10.6, -99.7, 128.6],
      [-42.2, 28.5, 24.1], [-40.3, 41.7, 24.1], [-45.6, 65.2, 24.1], [-37.8, 93.5, 24.1], [-35.1, 106.4, 24.1], [-36.4, 117.8, 24.1], [-36.4, 131, 24.1],
    ],
    goal: { x: 33.2, y: 39.9, h: 156.2 * D },   // the bay marked in blue
    goal2: { x: -37, y: 54.6, h: 24.1 * D },    // the striped bay
    striped: { x: -37, y: 54.6, h: 24.1 * D },
    width: 12,
  });
  // the same lot turned half a turn, so a truck coming from the other end faces up the screen
  {
    const p = list.photo, f = (x, y) => [20 - x, 90 - y], t = g => { const [x, y] = f(g.x, g.y); return { x, y, h: g.h + Math.PI }; };
    list.back = site({ box: [-92, -62, 150, 202], lines: p.lines.map(([x, y, d, l]) => [...f(x, y), d + 180, l]), hatch: p.hatch.map(q => f(...q)), trucks: p.trucks.map(([x, y, h]) => [...f(x, y), h + 180]), goal: t(p.goal), width: 12, pitch: 12.9 });
  }

  // ---------- straight lane between cones ----------
  list.lane = site({ box: [-105, -95, 105, 135], width: 18, goal: { x: 0, y: 24, h: -90 * D }, lines: [[-9.5, -62, 90, 172], [9.5, -62, 90, 172], ...[-68, -54, -40, -26, 26, 40, 54, 68].map(x => [x, -29, 90, 90])] });
  for (let y = -58; y <= 104; y += 18) list.lane.cones.push([-9.5, y], [9.5, y]);
  [[-33, -20], [-47, -14], [-61, -25], [33, -26], [47, -16], [61, -22]].forEach(([x, y]) => list.lane.trucks.push([x, y, -90]));

  // ---------- 45 degree truck stop ----------
  const far = row(48, -48, 17.5, 225, 11, [0, 1, 4, 5, 6, 8, 9]);
  const wide = row(-17, 0, 24, -45, 5, [0, 4]);
  list.wide = site({ box: [-125, -85, 105, 155], lines: [...wide.lines, ...far.lines], trucks: [...wide.trucks, ...far.trucks], goal: wide.bay(2), width: 17 });
  [2, 3].forEach(i => [0, 26, 52].forEach(t => { const m = wide.lines[i]; list.wide.cones.push([m[0] + cos(135) * t, m[1] + sin(135) * t]); }));
  const long = row(48, -118, 17.5, 225, 15, [0, 2, 3, 4, 5, 8, 9, 10, 12, 13]), tight = row(-17, -87.5, 17.5, -45, 13, [0, 1, 3, 5, 6, 7, 9, 10, 12]); // the free one is number 8, and one more is empty higher up
  list.a45 = site({ box: [-125, -132, 105, 155], lines: [...tight.lines, ...long.lines], trucks: [...tight.trucks, ...long.trucks], goal: tight.bay(8), pitch: 17.5 });
  list.jam = site({ ...list.a45, trucks: list.a45.trucks.filter(k => k[0] > 0 || k[1] < -40 || k[1] > -4) }); // the same lot with room for a nose that has to swing out

  // ---------- 60 degree truck stop: the spots stand closer to straight in, so the tail has to go further past ----------
  const far60 = row(62, -110, 14.3, 210, 18, [0, 1, 3, 4, 5, 7, 8, 10, 11, 12, 14, 16]), near60 = row(-17, -90.5, 14.3, -30, 16, [0, 2, 3, 4, 5, 7, 8, 9, 11, 12, 14]);
  list.a60 = site({ box: [-125, -132, 130, 160], lines: [...near60.lines, ...far60.lines], trucks: [...near60.trucks, ...far60.trucks], goal: near60.bay(10), pitch: 14.3 });

  // ---------- warehouse docks at 90 degrees. Doors at x = -86, apron out to `out` ----------
  function docks(out) {
    const Y0 = 30, P = 13, WALL = -86, s = site({ box: [-125, -95, 105, 145], look: 'dock', width: 12.4, pitch: P, goal: { x: WALL + LONG + 0.4, y: Y0, h: 0 } });
    s.walls.push([-125, -95, WALL, 145]); s.docks = { x: WALL, y: [], face: 1 };
    for (let i = -8; i <= 8; i++) { const y = Y0 + i * P; s.docks.y.push(y); s.lines.push([WALL, y - P / 2, 0, 62]); if (i === 8) s.lines.push([WALL, y + P / 2, 0, 62]); if (!i) continue; if ([-1, 1, -3, 4, -6].includes(i)) s.trailers.push([WALL + BOX + 0.4, y, 0]); if ([-2, 3, 5].includes(i)) s.trucks.push([WALL + LONG + 0.4, y, 0]); }
    for (let y = -84; y <= 140; y += 13) { s.lines.push([out, y - 6.5, 0, 60]); if (![5, 20, 33].includes(y) && (y + 84) / 13 % 4 !== 3) s.trailers.push([out + 1.5, y, 180]); }
    return s;
  }
  list.d90 = docks(66); list.d90t = docks(44);

  // ---------- one door off a street: walls close on both sides, parked cars across the road ----------
  {
    const s = site({ box: [-125, -100, 100, 130], look: 'street', width: 15, goal: { x: -27, y: 24, h: 0 } }), W = 7.9;
    s.walls.push([-125, -100, -27, 24 - W], [-125, 24 + W, -27, 130], [-125, 24 - W, -27 - LONG - 0.8, 24 + W], [45, -100, 100, 130]);
    s.docks = { x: -27 - LONG - 0.8, y: [24], face: 1 }; s.curbs = [[-19, -100, 24 - W - 3, 8, 0.1], [-19, 24 + W + 3, 130, 8, 0.1], [37, -100, 130, -8]]; s.tilt = 9; s.high = 13;
    for (const y of [-78, -58, -37, 2, 23, 62, 84, 106]) s.cars.push([33.5, y, -90]);
    s.lines.push([3.5, -100, 90, 116], [3.5, 34, 90, 96]);
    list.street = s;
  }

  // ---------- lane to lane ----------
  {
    const s = site({ box: [-100, -165, 100, 140], width: 12.6, goal: { x: -6.3, y: 31, h: -90 * D }, lines: [[-12.6, -150, 90, 260], [12.6, -150, 90, 260], [0, 30, 90, 80], [-12.6, 30, 0, 12.6], [-12.6, 110, 0, 12.6]] });
    s.cones.push([-12.9, 30], [0, 30], [-12.9, 56], [0, 56], [-12.9, 82], [0, 82], [-12.9, 108], [0, 108]);
    [[-40, -30], [-54, -24], [40, -26], [54, -34], [40, -128], [-54, -132]].forEach(([x, y]) => s.trucks.push([x, y, -90])); [-61, -47, -33, 33, 47, 61].forEach(x => s.lines.push([x, -38, 90, 90], [x, -138, 90, 90]));
    list.offset = s;
  }

  // ---------- along the curb between two trucks (22 ft of spare room) ----------
  {
    const s = site({ box: [-100, -125, 100, 165], look: 'street', width: 11.4, goal: { x: -6.2, y: -14.5, h: -90 * D } });
    s.walls.push([-100, -125, -30, 165], [52, -125, 100, 165]); s.curbs = [[-12.4, -125, 165, 10], [42, -125, 165, -10]]; s.tilt = 12; s.high = 15;
    s.trucks.push([-6.2, -96, -90], [-6.2, 72.5, -90]); s.cars.push([-6.2, 152, -90]); for (const y of [-100, -78, -55, -20, 2, 48, 70, 118]) s.cars.push([38, y, 90]);
    s.lines.push([-0.2, -23, 180, 12], [-0.2, 72, 180, 12], [14, -125, 90, 290]);
    s.edge = -12.4; list.parallel = s;
  }

  // ---------- open lot for the wheel drills ----------
  list.open = site({ box: [-110, -95, 110, 115] });
  [[-50, -40, 0], [-50, -22, 0], [-50, 32, 0], [50, -58, 180], [50, -40, 180], [50, 32, 180], [50, 50, 180]].forEach(t => list.open.trucks.push(t));
  for (let y = -49; y <= 69; y += 18) list.open.lines.push([-46, y, 180, 90], [46, y, 0, 90]);

  // ---------- the practice pad: nothing to hit for 100 ft around ----------
  list.pad = site({ box: [-190, -160, 190, 160] });
  for (let y = -132; y <= 132; y += 17.5) { list.pad.lines.push([-104, y - 8.7, 180, 78], [104, y - 8.7, 0, 78]); const i = Math.round((y + 132) / 17.5); if (i % 5 < 2) list.pad.trucks.push([-105.5, y, 0]); if (i % 4 < 2) list.pad.trucks.push([105.5, y, 180]); }

  // Mirror image: the bay moves to the passenger side.
  const rad = h => Math.PI - h;
  function mirror(s) {
    const g = v => v && { x: -v.x, y: v.y, h: rad(v.h) }, m = a => a.map(([x, y, h]) => [-x, y, 180 - h]);
    return Object.assign({}, s, { box: [-s.box[2], s.box[1], -s.box[0], s.box[3]], lines: s.lines.map(([x, y, d, l]) => [-x, y, 180 - d, l]), hatch: s.hatch && s.hatch.map(([x, y]) => [-x, y]), trucks: m(s.trucks), trailers: m(s.trailers), cars: m(s.cars), cones: s.cones.map(([x, y]) => [-x, y]),
      walls: s.walls.map(([a, b, c, d]) => [-c, b, -a, d]), docks: s.docks && { x: -s.docks.x, y: s.docks.y, face: -s.docks.face }, curbs: s.curbs && s.curbs.map(([x, a, b, w, h]) => [-x, a, b, -w, h]), edge: s.edge === undefined ? undefined : -s.edge, goal: g(s.goal), goal2: g(s.goal2), flipped: !s.flipped });
  }
  const flipQ = q => ({ x: -q.x, y: q.y, a: rad(q.a), b: rad(q.b) });

  function solids(s) { // what the rig can hit
    const out = [], add = (b, kind) => out.push(Object.assign(b, { kind }));
    for (const [x, y, h] of s.trucks) add(Rig.box(x, y, h * D, -LONG, 0, 4.25), 'truck');
    for (const [x, y, h] of s.trailers) add(Rig.box(x, y, h * D, -BOX, 0, 4.25), 'trailer');
    for (const [x, y, h] of s.cars) add(Rig.box(x, y, h * D, -15.5, 0, 3.1), 'car');
    for (const [x, y] of s.cones) add(Rig.box(x, y, 0, -0.7, 0.7, 0.7), 'cone');
    for (const [a, b, c, d] of s.walls) for (let y = b; y < d - 0.01;) { const e = Math.min(d, y + 60); add({ x: (a + c) / 2, y: (y + e) / 2, hx: (c - a) / 2, hy: (e - y) / 2, c: 1, s: 0 }, 'wall'); y = e; }
    if (s.edge !== undefined) { const k = Math.sign(s.edge); add({ x: s.edge + k * 4, y: 0, hx: 3.9, hy: 100, c: 1, s: 0 }, 'curb'); }
    return out;
  }
  return { list, mirror, flipQ, solids, LONG, BOX };
})();
if (typeof module !== 'undefined') module.exports = Sites;
