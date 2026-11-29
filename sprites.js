// Retro Rush — original pixel art, drawn from string bitmaps (one palette letter per pixel).
const Sprites = (() => {
  const PAL = {
    a: '#1a1030', // outline / tyres
    b: '#2d2250', // dark interior
    c: '#3b2f6b', // asphalt
    d: '#ff3ea5', // magenta
    e: '#3ef0ff', // cyan
    f: '#ffffff', // white
    g: '#ff9a3c', // orange
    h: '#ffd27a', // light sand
    i: '#c9733a', // dark sand
    j: '#6bffb8', // mint
    k: '#b04bff', // purple
    l: '#ff6b6b', // coral
    m: '#ffe14a', // yellow
    n: '#20806e', // dark teal
    o: '#127a9e', // sea
    p: '#7a5cff', // violet glass
  };

  // pal overrides PAL, so vehicle templates can use their own letters.
  function make(name, rows, pal = {}) {
    const h = rows.length, w = rows[0].length;
    rows.forEach((r, y) => { if (r.length !== w) console.warn(`sprite ${name} row ${y} is ${r.length} wide, expected ${w}`); });
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = rows[y][x];
        if (ch !== '.') { g.fillStyle = pal[ch] || PAL[ch]; g.fillRect(x, y, 1, 1); }
      }
    }
    return c;
  }

  // ---- vehicles (top-down, front at the top) ----
  // o outline, W glass, G glass glare, Y headlight, R tail light, S white, E siren blue, K black,
  // B body, L body highlight, D body shadow.
  const VEH = { o: '#161a2e', W: '#1e2540', G: '#6d7fb0', Y: '#ffd76a', R: '#ff4a3d', S: '#f4f1e8', E: '#3d8bff', K: '#161a2e' };
  const body = (B, L, D) => Object.assign({ B, L, D }, VEH);

  function sedanRows() {
    return [
      '...oooooooo...',
      '..oYLLLLLLYo..',
      '.oLLLLLLLLLLo.',
      '.oBLLLLLLLLBo.',
      '.oBBBBBBBBBBo.',
      '.oBBBBBBBBBBo.',
      'DoBWWWWWWWWBoD',
      '.oWWGWWWWWWWo.',
      '.oWWWGWWWWWWo.',
      '.oDWWWWWWWWDo.',
      '.oDBBBBBBBBDo.',
      '.oDBLLLLLLBDo.',
      '.oDBLLLLLLBDo.',
      '.oDBBBBBBBBDo.',
      '.oDBBBBBBBBDo.',
      '.oDWWWWWWWWDo.',
      '.oDWWWWWWWWDo.',
      '.oDBBBBBBBBDo.',
      '.oBBBBBBBBBBo.',
      '.oDDDDDDDDDDo.',
      '.oRDDDDDDDDRo.',
      '..oooooooooo..',
    ];
  }

  // Player: blue sports car with twin white racing stripes.
  const playerRows = sedanRows().map(r => r.split('').map((ch, x) => ((x === 5 || x === 8) && 'BLD'.includes(ch) ? 'S' : ch)).join(''));

  // Player (new): red supercar with twin white stripes, exposed tyres, big rear spoiler.
  // T tyre, X exhaust chrome. Same 14x22 footprint as the classic car so hitboxes don't change.
  const gtRows = [
    '...oooooooo...',
    '..oYLSLLSLYo..',
    '.oLLLSBBSLLLo.',
    'ToBBBSBBSBBBoT',
    'ToBBKSKKSKBBoT',
    'ToBBBSBBSBBBoT',
    'ToBDBSBBSBDBoT',
    'ToBKKKKKKKKBoT',
    '.oKKKKKKKKKKo.',
    'BoKKKKKKKKKKoB',
    '.oKBBSBBSBBKo.',
    '.oKBBSBBSBBKo.',
    '.oKBBSBBSBBKo.',
    '.oBKKKKKKKKBo.',
    '.oBKKKKKKKKBo.',
    'ToBBBSBBSBBBoT',
    'ToLBBSBBSBBLoT',
    'ToLLLSLLSLLLoT',
    'ToDDDSDDSDDDoT',
    'ToBBBSBBSBBBoT',
    '.oRRDDDDDDRRo.',
    '..oXooooooXo..',
  ];
  const playerGT = make('player-gt', gtRows, Object.assign(body('#e0281e', '#ff5a44', '#9a1410'), { T: '#2a2a30', X: '#a8acb4', K: '#0c0c12', Y: '#f4e6b0' }));

  // Yellow muscle car: twin black stripes, grey hood scoop, black rear wing with white lettering.
  const muscle = make('player-muscle', [
    '...oooooooo...',
    '..oYBKBBKBYo..',
    '.oBBBKBBKBBBo.',
    'ToBBBKBBKBBBoT',
    'ToBBBXXXXBBBoT',
    'ToBBBXXXXBBBoT',
    'ToBBBKBBKBBBoT',
    '.oBBBKBBKBBBo.',
    'BoWWWWWWWWWWoB',
    '.oWGWWWWWWWWo.',
    '.oWWGWWWWWWWo.',
    '.oDBBKBBKBBDo.',
    '.oDBBKBBKBBDo.',
    '.oDBBKBBKBBDo.',
    '.oDWWWWWWWWDo.',
    'ToBBBKBBKBBBoT',
    'ToBBBKBBKBBBoT',
    'ToLBBKBBKBBLoT',
    'ToBBBKBBKBBBoT',
    '.oKKKKKKKKKKo.',
    '.KKSKSKKSKSKK.',
    '..oRooooooRo..',
  ], Object.assign(body('#f0b420', '#ffd860', '#b07c10'), { T: '#2a2a30', X: '#8a8c94', K: '#16161e' }));

  // Green rally car: white centre stripe, race-number plate on the hood, roof vent, fog lights, big wing.
  const rally = make('player-rally', [
    '...oooooooo...',
    '..oXLLSSLLXo..',
    '.oLBBBSSBBBLo.',
    'ToBSSSSSSSSBoT',
    'ToBSKKSKKSSBoT',
    'ToBSSKSSKSSBoT',
    'ToBSKSSKKSSBoT',
    '.oBSSSSSSSSBo.',
    'BoWWWWWWWWWWoB',
    '.oWGWWWWWWWWo.',
    '.oWWGWWWWWWWo.',
    '.oDBBKKKKBBDo.',
    '.oDBBKKKKBBDo.',
    '.oDBBBSSBBBDo.',
    '.oDWWWWWWWWDo.',
    'ToBBBBSSBBBBoT',
    'ToBBBBSSBBBBoT',
    'ToLBBBSSBBBLoT',
    'ToDDDDSSDDDDoT',
    '.oKKKKKKKKKKo.',
    'KKKKKKKKKKKKKK',
    '..oRooooooRo..',
  ], Object.assign(body('#4cc030', '#86e060', '#2c7c1c'), { T: '#2a2a30', X: '#d8dce4', K: '#16161e' }));

  // Cars the player can pick on the title screen.
  const playerCars = [
    { name: 'RED GT', spr: playerGT },
    { name: 'YELLOW MUSCLE', spr: muscle },
    { name: 'GREEN RALLY', spr: rally },
  ];

  // Rival racer: same sports car as the player, in red. It cuts into your lane.
  const racer = make('racer', playerRows, body('#d8203f', '#ff5a6e', '#8e1028'));

  // Speeders: striped sports cars that overtake you from behind.
  const speeder = [
    racer,
    make('speeder-orange', playerRows, body('#f07a1a', '#ffaa5a', '#a84a0a')),
    make('speeder-lime', playerRows, body('#6cc832', '#a2ec6a', '#3a7e16')),
    make('speeder-black', playerRows, body('#2a2a36', '#4a4a5a', '#16161e')),
  ];

  const sedan = [
    make('sedan-maroon', sedanRows(), body('#9a2a3a', '#c8505e', '#5e1424')),
    make('sedan-yellow', sedanRows(), body('#eab42a', '#ffdc6a', '#a87a14')),
    make('sedan-grey', sedanRows(), body('#97a1ae', '#c9d0d8', '#646e7c')),
    make('sedan-green', sedanRows(), body('#3aa868', '#6fd894', '#1f6e44')),
    make('sedan-purple', sedanRows(), body('#7a4cc8', '#a37cf0', '#4a2a88')),
    make('sedan-white', sedanRows(), body('#e2e4ea', '#ffffff', '#a4a8b4')),
    make('sedan-orange', sedanRows(), body('#e8742a', '#ffa45e', '#a44a14')),
  ];

  // Delivery van: boxy body with roof ribs.
  const vanRows = [
    '...oooooooo...',
    '..oYBBBBBBYo..',
    '.oBBBBBBBBBBo.',
    '.oBWWWWWWWWBo.',
    '.oBWWGWWWWWBo.',
    '.oBBBBBBBBBBo.',
  ];
  for (let i = 0; i < 15; i++) vanRows.push(i % 4 === 0 ? '.oDLLLLLLLLDo.' : '.oDBBBBBBBBDo.');
  vanRows.push('.oBBBBBBBBBBo.', '.oRDDDDDDDDRo.', '..oooooooooo..');
  const van = [
    make('van-white', vanRows, body('#e6e8ee', '#ffffff', '#a8aebb')),
    make('van-brown', vanRows, body('#9a6a3a', '#c4925a', '#64421f')),
    make('van-blue', vanRows, body('#3a6ab8', '#6a98e0', '#22427a')),
  ];

  // Ambulance: white with a red cross and a flashing red/blue light bar.
  const ambulanceRows = flip => [
    '...oooooooo...',
    '..oYSSSSSSYo..',
    '.oSSSSSSSSSSo.',
    '.oSWWWWWWWWSo.',
    '.oSWWGWWWWWSo.',
    '.oSSSSSSSSSSo.',
    flip ? '.oSEESSSSRRSo.' : '.oSRRSSSSEESo.',
    '.oSSSSSSSSSSo.',
    '.oUSSSSSSSSUo.',
    '.oUSSSSSSSSUo.',
    '.oUSSSRRSSSUo.',
    '.oUSSSRRSSSUo.',
    '.oUSRRRRRRSUo.',
    '.oUSRRRRRRSUo.',
    '.oUSSSRRSSSUo.',
    '.oUSSSRRSSSUo.',
    '.oUSSSSSSSSUo.',
    '.oUSSSSSSSSUo.',
    '.oURRRRRRRRUo.',
    '.oUSSSSSSSSUo.',
    '.oSSSSSSSSSSo.',
    '.oSSSSSSSSSSo.',
    '.oRSSSSSSSSRo.',
    '..oooooooooo..',
  ];
  const ambPal = Object.assign({}, VEH, { R: '#e0283c', U: '#c9ccd4' });
  const ambulance = [make('amb-a', ambulanceRows(false), ambPal), make('amb-b', ambulanceRows(true), ambPal)];

  // Motorbike with rider: B bike, H helmet, J jacket.
  const bikeRows = [
    '...o...',
    '..oYo..',
    '..oBo..',
    'oKKBKKo',
    '.oHHHo.',
    '.oHVHo.',
    '.oHHHo.',
    '.oJJJo.',
    '.oJJJo.',
    '..oBo..',
    '..oBo..',
    '..oKo..',
    '..oRo..',
    '...o...',
  ];
  const rider = (B, H, J) => Object.assign({ B, H, J, V: '#ffffff' }, VEH);
  const bike = [
    make('bike-red', bikeRows, rider('#e0283c', '#f4f1e8', '#2a2a3a')),
    make('bike-green', bikeRows, rider('#3aa868', '#1e1e2a', '#3a5a8a')),
    make('bike-black', bikeRows, rider('#2a2a3a', '#f2c22e', '#8a3a2a')),
    make('bike-blue', bikeRows, rider('#2f7fd8', '#e0283c', '#3a3a4a')),
  ];

  // Taxi: yellow with a roof sign and checker band.
  const taxiRows = sedanRows();
  taxiRows[11] = '.oDBBSSSSBBDo.';
  taxiRows[12] = '.oDBBSSSSBBDo.';
  taxiRows[13] = '.oDKSKSKSKSDo.';
  const taxi = make('taxi', taxiRows, body('#f2c22e', '#ffe27a', '#b08414'));

  // Police: navy and white with a two-frame light bar.
  const policeRows = flip => {
    const r = sedanRows();
    r[4] = '.oSSSSSSSSSSo.';
    r[5] = '.oSSSSSSSSSSo.';
    r[11] = flip ? '.oDBEESSRRBDo.' : '.oDBRRSSEEBDo.';
    r[17] = '.oSSSSSSSSSSo.';
    return r;
  };
  const policePal = body('#2a3550', '#45557a', '#1a2236');
  const police = [make('police-a', policeRows(false), policePal), make('police-b', policeRows(true), policePal)];

  // Box truck: red cab pulling a white trailer.
  const truckRows = [
    '...oooooooooo...',
    '..oYCCCCCCCCYo..',
    '.oCCCCCCCCCCCCo.',
    '.oCWWWWWWWWWWCo.',
    '.oCWWGWWWWWWWCo.',
    '.oCCCCCCCCCCCCo.',
    '.oKKKKKKKKKKKKo.',
    '..oooooooooooo..',
  ];
  for (let i = 0; i < 34; i++) truckRows.push(i % 3 === 0 ? '.oUUUUUUUUUUUUo.' : '.oUTTTTTTTTTTUo.');
  truckRows.push('.oRUUUUUUUUUURo.', '..oooooooooooo..');
  const truck = make('truck', truckRows, Object.assign({ C: '#c8302e', T: '#e6e8ee', U: '#b4b9c6' }, VEH));

  // Bus: long yellow coach with roof vents.
  const busRows = [
    '...oooooooooo...',
    '..oYBBBBBBBBYo..',
    '.oBBBBBBBBBBBBo.',
    '.oBWWWWWWWWWWBo.',
    '.oBWWGWWWWWWWBo.',
    '.oBBBBBBBBBBBBo.',
  ];
  for (let i = 0; i < 30; i++) busRows.push(i % 6 === 2 ? '.oDBLLLLLLLLBDo.' : '.oDBBBBBBBBBBDo.');
  busRows.push('.oBWWWWWWWWWWBo.', '.oBBBBBBBBBBBBo.', '.oRBBBBBBBBBBRo.', '..oooooooooooo..');
  const bus = make('bus', busRows, body('#f0b428', '#ffd76a', '#b5801a'));


  // Scenery.
  const rock = make('rock', [
    '..ii..',
    '.iihi.',
    'iihhii',
    '.iiii.',
  ]);


  // Deterministic per-pixel noise for foliage, bark and rock texture.
  const hash = (x, y, k) => {
    let h = Math.imul((x * 374761393 + y * 668265263 + Math.round(k * 1000) * 1442695041) | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
  // Like make(), but each pixel's colour comes from fn(x, y) (null = transparent).
  function paint(name, w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const col = fn(x, y);
        if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
      }
    }
    return c;
  }

  // Trees in 3/4 view, lit from the top-left. leaf = [outline, 5 tones dark→light], bark = [outline, dark, mid, light].
  // Broadleaf: clumpy round canopy over a trunk with flared roots; lean > 0 twists the trunk.
  function leafyTree(name, { w, h, R, squash = 0.9, k, leaf, bark, lean = 0, trunkW = 4 }) {
    const cx = (w - 1) / 2, cy = R * squash + 0.5, ground = h - 1, under = cy + R * squash;
    return paint(name, w, h, (x, y) => {
      const dx = x - cx, dy = (y - cy) / squash, th = Math.atan2(dy, dx);
      const d = Math.hypot(dx, dy) / (R * (1 + 0.09 * Math.sin(7 * th + k) + 0.06 * Math.sin(11 * th + 2 * k)));
      if (d <= 1) {
        if (d > 1 - 1.2 / R) return leaf[0];
        const t = 0.75 * dx / R + dy / R;
        let tone = t < -0.75 ? 4 : t < -0.2 ? 3 : t < 0.45 ? 2 : t < 0.9 ? 1 : 0;
        const cl = Math.sin(x * 1.25 + k) + Math.sin(y * 1.4 + x * 0.5 + 2 * k);
        if (cl > 1.35) tone++; else if (cl < -1.4 || hash(x, y, k) < 0.07) tone--;
        return leaf[1 + Math.max(0, Math.min(4, tone))];
      }
      if (y < cy) return null;
      const half = trunkW / 2 + (y === ground ? 2 : y === ground - 1 ? 1 : 0);
      const bx = x - (cx + lean * Math.sin((ground - y) * 0.45));
      if (Math.abs(bx) > half) return null;
      if (Math.abs(bx) > half - 1 || y === ground) return bark[0];
      if (y < under + 2) return bark[1]; // shade under the canopy
      return bx < -half / 3 ? bark[3] : bx > half / 3 || hash(x, y, k) < 0.15 ? bark[1] : bark[2];
    });
  }

  // Conifer: stacked jagged tiers (w should be odd so the tip lands on one pixel), thin trunk below.
  function pineTree(name, { w, h, tiers, k, leaf, bark, trunkH = 4, ragged = 1 }) {
    const cx = (w - 1) / 2, crown = h - trunkH;
    const halfAt = (y, side) => {
      if (y < 0 || y >= crown) return -1;
      const p = (y + 1) / crown, f = (p * tiers) % 1;
      return (w / 2 - 0.5) * Math.pow(p, 0.85) * (0.55 + 0.45 * f) + (hash(y, side, k) - 0.5) * ragged * 1.6 * Math.min(1, p * 2.5);
    };
    return paint(name, w, h, (x, y) => {
      const dx = x - cx, side = dx < 0 ? 0 : 1, hw = halfAt(y, side);
      if (hw >= 0 && Math.abs(dx) <= Math.max(hw, 0.5)) {
        if (Math.abs(dx) > hw - 1 || Math.abs(dx) > halfAt(y + 1, side)) return leaf[0];
        const s = dx / Math.max(hw, 1), f = ((y + 1) / crown * tiers) % 1;
        let tone = s < -0.35 ? 3 : s < 0.25 ? 2 : 1;
        if (f < 0.3) tone--; // tucked under the tier above
        if (s < -0.5 && f > 0.6) tone++;
        if (hash(x, y, k) < 0.1) tone += hash(y, x, k) < 0.5 ? 1 : -1;
        return leaf[1 + Math.max(0, Math.min(4, tone))];
      }
      if (y < crown - 1 || Math.abs(dx) > 1) return null;
      return y === h - 1 ? bark[0] : dx < 0 ? bark[3] : dx > 0 ? bark[1] : bark[2];
    });
  }

  const BARK = ['#24140c', '#4a2a18', '#6e4024', '#8e5a34'];
  const PALE_BARK = ['#3a3430', '#8a7e74', '#b8ac9e', '#e0d6ca'];
  const LEAF = {
    green: ['#163018', '#22502a', '#2e6a30', '#3f8a3a', '#5aaa48', '#84c860'],
    lime: ['#26401a', '#3e6a22', '#55882a', '#72a834', '#94c848', '#bce070'],
    teal: ['#10302c', '#1c4a3c', '#276250', '#357c60', '#4a9a72', '#6cb88a'],
    olive: ['#38401a', '#5e6a1e', '#7a8a26', '#98a830', '#b8c440', '#d8de68'],
    moss: ['#1a3020', '#28482c', '#365e38', '#467846', '#5a9050', '#78aa62'],
    spruce: ['#0c262c', '#163e48', '#205660', '#2c7076', '#3e8c8e', '#5aa8a4'],
    fir: ['#14321a', '#1e5026', '#2a6a30', '#3a863c', '#52a24c', '#74bc5e'],
  };
  const trees = [
    leafyTree('tree-oak', { w: 17, h: 20, R: 8, squash: 0.85, k: 0.4, leaf: LEAF.green, bark: BARK }),
    leafyTree('tree-lime', { w: 15, h: 19, R: 7, squash: 0.95, k: 1.7, leaf: LEAF.lime, bark: BARK }),
    leafyTree('tree-teal', { w: 15, h: 20, R: 7, squash: 0.9, k: 3.1, leaf: LEAF.teal, bark: BARK, trunkW: 3 }),
    leafyTree('tree-olive', { w: 17, h: 21, R: 8, squash: 0.7, k: 5.2, leaf: LEAF.olive, bark: PALE_BARK, lean: 1.5, trunkW: 3 }),
    leafyTree('tree-moss', { w: 16, h: 19, R: 7.5, squash: 0.95, k: 2.4, leaf: LEAF.moss, bark: BARK }),
    leafyTree('tree-small', { w: 13, h: 16, R: 6, squash: 0.9, k: 4.6, leaf: LEAF.green, bark: BARK, trunkW: 3 }),
    pineTree('pine-spruce', { w: 15, h: 24, tiers: 5, k: 0.9, leaf: LEAF.spruce, bark: BARK, ragged: 1.5 }),
    pineTree('pine-fir', { w: 15, h: 22, tiers: 4, k: 2.2, leaf: LEAF.fir, bark: BARK }),
    pineTree('pine-tall', { w: 13, h: 25, tiers: 5, k: 3.6, leaf: LEAF.moss, bark: BARK, trunkH: 6 }),
    pineTree('pine-bushy', { w: 15, h: 20, tiers: 4, k: 4.4, leaf: LEAF.fir, bark: BARK, trunkH: 3, ragged: 0.6 }),
  ];

  // Cacti, side-on like the trees. Columns are [x0, w, top, bottom] (rounded tops), elbows are
  // [x0, x1, y0, y1] arm joints; outline wherever the shape meets empty space.
  const CACTUS = { o: '#1e3a1a', d: '#2e6a2a', m: '#3f8a34', l: '#62ae46', rib: '#357a2e', spine: '#d8e8a0' };
  function cactusSprite(name, w, h, cols, elbows, flower = []) {
    const fill = (x, y) => {
      for (const [x0, cw, top, bot] of cols) {
        if (x < x0 || x >= x0 + cw || y < top || y > bot) continue;
        if (y === top && (x === x0 || x === x0 + cw - 1)) continue;
        const rel = (x - x0) / (cw - 1);
        if (cw >= 6 && x === x0 + (cw >> 1)) return CACTUS.rib;
        return rel < 0.35 ? CACTUS.l : rel < 0.65 ? CACTUS.m : CACTUS.d;
      }
      for (const [x0, x1, y0, y1] of elbows) {
        if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return y === y0 + 1 ? CACTUS.l : y === y1 - 1 ? CACTUS.d : CACTUS.m;
      }
      return null;
    };
    return paint(name, w, h, (x, y) => {
      const flw = flower.find(f => f[0] === x && f[1] === y);
      if (flw) return flw[2];
      const c = fill(x, y);
      if (!c) return null;
      if (!fill(x - 1, y) || !fill(x + 1, y) || !fill(x, y - 1) || y === h - 1 || !fill(x, y + 1)) return CACTUS.o;
      return hash(x, y, w) < 0.08 ? CACTUS.spine : c;
    });
  }
  // Round barrel cactus with vertical ribs and a flower on top.
  const barrel = paint('cactus-barrel', 9, 9, (x, y) => {
    if (y === 0 && (x === 4)) return '#ff6b9a';
    if (y === 1 && (x === 3 || x === 5)) return '#ff6b9a';
    if (y === 1 && x === 4) return '#ffe14a';
    const dx = (x - 4) / 4.5, dy = (y - 5) / 4;
    const d = Math.hypot(dx, dy);
    if (d > 1 || y < 1) return null;
    if (d > 0.78) return CACTUS.o;
    return x % 2 === 0 ? CACTUS.rib : dx < -0.2 ? CACTUS.l : dx > 0.3 ? CACTUS.d : CACTUS.m;
  });
  const cactus = [
    cactusSprite('cactus-saguaro', 18, 26, [[6, 6, 0, 25], [1, 4, 7, 16], [13, 4, 4, 13]], [[1, 6, 13, 16], [11, 16, 10, 13]]),
    cactusSprite('cactus-onearm', 14, 22, [[2, 6, 0, 21], [9, 4, 6, 14]], [[7, 12, 11, 14]], [[4, 0, '#ff6b9a'], [5, 0, '#ffe14a']]),
    cactusSprite('cactus-post', 8, 17, [[1, 6, 0, 16]], []),
    cactusSprite('cactus-tall', 18, 25, [[8, 6, 0, 24], [2, 4, 3, 11], [14, 4, 9, 16]], [[2, 8, 8, 11], [13, 17, 13, 16]]),
    barrel,
  ];

  // Desert sand (256px, tiles vertically): wavy wind-ripple dune stripes, as in the user's reference.
  const TAU = Math.PI * 2;
  const duneSand = paint('dune-sand', 256, 256, (x, y) => {
    const v = ((y * 30 / 256 + x * 0.05 + 1.5 * Math.sin(TAU * 3 * y / 256 + x / 17) + 0.4 * Math.sin(x / 7 + TAU * 5 * y / 256)) % 1 + 1) % 1;
    return v < 0.16 ? '#d4862c' : v < 0.26 ? '#f8c868' : null;
  });

  // Desert asphalt cracks (256px, tiles vertically): branching random-walk fissures.
  const roadCracks = (() => {
    const T = 256, c = document.createElement('canvas');
    c.width = c.height = T;
    const g = c.getContext('2d'), wrap = v => ((Math.floor(v) % T) + T) % T;
    const crack = (x, y, dir, len, seed) => {
      for (let i = 0; i < len; i++) {
        dir += (hash(i, seed, 5) - 0.5) * 0.9;
        x += Math.cos(dir); y += Math.sin(dir);
        g.fillStyle = '#26201f'; g.fillRect(wrap(x), wrap(y), 1, 1);
        g.fillStyle = '#5e5452'; g.fillRect(wrap(x), wrap(y + 1), 1, 1);
        if (hash(i, seed, 6) < 0.04 && len > 12) crack(x, y, dir + (hash(i, seed, 7) < 0.5 ? 1 : -1), len / 3, seed * 7 + i);
      }
    };
    for (let i = 0; i < 26; i++) crack(hash(i, 1, 4) * T, hash(i, 2, 4) * T, hash(i, 3, 4) * TAU, 20 + hash(i, 4, 4) * 50, i + 1);
    return c;
  })();

  // Canyon butte in 3/4 view: flat orange top with wind-worn contour rings and a lit rim, a striated
  // cliff face dropping Hc px below it, and a translucent shadow cast down-left.
  function butte(name, R, k, Hc, pal) {
    const n = Math.ceil(R * 2.5) + 2, shX = Math.ceil(Hc * 1.1), shY = Math.ceil(Hc * 0.6);
    const cx = shX + n / 2, cy = n / 2;
    const rad = (x, y) => {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, th = Math.atan2(dy, dx);
      return Math.hypot(dx, dy) / (R * (1 + 0.16 * Math.sin(3 * th + k) + 0.08 * Math.sin(5 * th + 2 * k)));
    };
    const depth = (x, y) => { for (let s = 1; s <= Hc; s++) if (rad(x, y - s) <= 1) return s; return 0; };
    return paint(name, n + shX, n + Hc + shY, (x, y) => {
      const t = rad(x, y), dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      if (t <= 1) {
        if (t > 1 - 1.3 / R) return dx + dy < 0 ? pal.rim : pal.edge;
        const ring = (t * R / 3.2 + 0.15 * Math.sin(4 * Math.atan2(dy, dx) + k)) % 1;
        if (ring < 0.16) return pal.line;
        return dx + dy < -R * 0.4 ? pal.light : pal.top;
      }
      const s = depth(x, y);
      if (s) {
        if (s === Hc) return pal.foot;
        if (s === 1) return pal.lip;
        const v = hash(x, 0, k);
        return pal.cliff[Math.max(0, (v < 0.3 ? 0 : v < 0.7 ? 1 : 2) - (dx > R * 0.4 ? 1 : 0))];
      }
      return rad(x + shX, y - shY) <= 1 || depth(x + shX, y - shY) ? pal.shadow : null;
    });
  }
  const redRock = {
    top: '#e8945a', light: '#f2a86c', line: '#c4683a', rim: '#f8c088', edge: '#b85a30',
    lip: '#b0603a', cliff: ['#5a2c18', '#7a4024', '#94522e'], foot: '#3a1a0e', shadow: 'rgba(60,20,30,0.38)',
  };
  const mesa = [butte('mesa-a', 11, 0.5, 7, redRock), butte('mesa-b', 8, 2.1, 5, redRock), butte('mesa-c', 13, 4.0, 9, redRock), butte('mesa-d', 16, 5.5, 10, redRock)];
  const boulder = butte('boulder', 3.5, 1.3, 2, {
    top: '#a8704e', light: '#bc8464', line: '#946044', rim: '#c89070', edge: '#7e5034',
    lip: '#7e5034', cliff: ['#3a2418', '#5e3a26', '#6e4430'], foot: '#2a180e', shadow: 'rgba(60,20,30,0.38)',
  });

  // Canyon floor overlay (256px, tiles vertically): broken wind-swept sand contours and pebbles.
  const canyonFloor = (() => {
    const T = 256, c = document.createElement('canvas');
    c.width = c.height = T;
    const g = c.getContext('2d'), wrap = v => ((Math.round(v) % T) + T) % T;
    for (let i = 0; i < 14; i++) {
      const base = i * T / 14 + hash(i, 1, 9) * 8, a = 4 + hash(i, 2, 9) * 5, ph = hash(i, 3, 9) * 6, gap = 14 + hash(i, 4, 9) * 20;
      for (let x = 0; x < T; x++) {
        if (Math.sin(x / gap + ph * 3) < -0.2) continue;
        const y = base + x * 0.22 + a * Math.sin(x / 19 + ph) + 2 * Math.sin(x / 7 + ph * 2);
        g.fillStyle = '#a65a32'; g.fillRect(x, wrap(y), 1, 1);
        g.fillStyle = '#dc945e'; g.fillRect(x, wrap(y - 1), 1, 1);
      }
    }
    for (let i = 0; i < 160; i++) {
      const x = Math.floor(hash(i, 5, 9) * T), y = Math.floor(hash(i, 6, 9) * T);
      g.fillStyle = '#6e3a22';
      if (hash(i, 7, 9) < 0.2) { g.fillRect(x, y, 2, 2); g.fillStyle = '#c08058'; }
      g.fillRect(x, y, 1, 1);
    }
    return c;
  })();


  // House in 3/4 view, turned so its entrance faces the road: the ridge runs across, we see the
  // long side wall, and the gable end, porch, door, steps and stone path are on the right (road)
  // side. houseL (left verge) is drawn as is; houseR is its mirror image.
  // rf = roof { light, dark, line, tiles }.
  function cottage(name, rf, wall, wallShade) {
    const O = '#2a1e1e', TRIM = '#f4ead8', GLASS = '#2a3450', GLARE = '#6d7fb0', STONE = '#c8c8cc';
    return paint(name, 28, 22, (x, y) => {
      if (x >= 4 && x <= 6 && y <= 2) return x === 4 || x === 6 || y === 0 ? O : '#8a6a5a';
      // Porch canopy over the door, on the road end.
      if (y >= 10 && y <= 11 && x >= 14 && x <= 22) return y === 10 ? (x === 14 || x === 22 ? O : rf.light) : rf.line;
      // Dormer on the front slope.
      const d = Math.abs(x - 10);
      if (y === 4 && d <= 1) return rf.light;
      if (y === 5 && d <= 2) return d === 2 ? O : rf.light;
      if (y >= 6 && y <= 8 && d <= 2) return d === 2 || y === 8 ? TRIM : x === 9 && y === 6 ? GLARE : GLASS;
      if (y === 9 && d <= 2) return rf.line;
      // Roof: narrow back slope, ridge, deep front slope; white barge trim on the gable (road) end.
      if (x >= 1 && x <= 21 && y >= 1 && y <= 11) {
        if (x === 1 || y === 1) return O;
        if (x >= 20) return x === 21 ? O : TRIM;
        if (y === 4) return rf.light;
        if (y < 4) return rf.light;
        if (y === 11) return rf.line;
        if (y % 2 === 1 || (rf.tiles && (x + (y & 2)) % 4 === 0)) return rf.line;
        return rf.dark;
      }
      // Side wall with windows, door under the porch.
      if (x >= 2 && x <= 20 && y >= 12 && y <= 18) {
        if (x === 2 || x === 20) return O;
        if (x === 15 || x === 19) return TRIM;
        if (x > 15 && x < 19) {
          if (y === 18) return '#a87a4a';
          if (y >= 13) return x === 18 && y === 15 ? '#ffd76a' : x === 16 ? '#5a3418' : '#6a3a1e';
          return wallShade;
        }
        for (const wx of [4, 10]) {
          if (x >= wx && x <= wx + 3 && y >= 13 && y <= 16) {
            if (x === wx || x === wx + 3 || y === 13 || y === 16) return '#5a3a22';
            return x === wx + 1 && y === 14 ? GLARE : GLASS;
          }
        }
        return y === 12 ? wallShade : wall;
      }
      // Stone base, then steps and a stone path out to the road.
      if (x >= 2 && x <= 20 && y >= 19 && y <= 20) return y === 20 || (x + (y & 1) * 2) % 4 === 0 ? '#5e5e66' : '#8a8a90';
      if (x >= 21 && x <= 22 && y >= 16 && y <= 19) return x === 22 ? '#a8a8b0' : STONE;
      if (x >= 23 && y >= 16 && y <= 19) return (x - 23) % 3 === 2 || y === 19 ? '#8a8a90' : STONE;
      if (y === 21 && [3, 5, 7].includes(x)) return x === 5 ? '#ffe14a' : '#ff6b9a';
      if (y === 21 && [4, 6].includes(x)) return '#3f8a3a';
      return null;
    });
  }
  const mirror = src => {
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const g = c.getContext('2d');
    g.scale(-1, 1); g.drawImage(src, -src.width, 0);
    return c;
  };
  const SHINGLE = { light: '#e8a050', dark: '#c07a30', line: '#8a4e1c' };
  const TILE = { light: '#e0704a', dark: '#b4502e', line: '#7a2e1c', tiles: true };
  const SLATE = { light: '#9aa0aa', dark: '#6e747e', line: '#464a52' };
  const houseL = [
    cottage('house-shingle', SHINGLE, '#e8d4a8', '#c8b088'),
    cottage('house-tile', TILE, '#e8d4a8', '#c8b088'),
    cottage('house-slate', SLATE, '#e8d4a8', '#c8b088'),
    cottage('house-tile-blue', TILE, '#c4d4e0', '#9cb0c0'),
    cottage('house-slate-sage', SLATE, '#c8d8b0', '#a4b88c'),
  ];
  const houseR = houseL.map(mirror);


  // 3x5 pixel font.
  const FONT = {
    A: '111101111101101', B: '110101110101110', C: '111100100100111', D: '110101101101110',
    E: '111100110100111', F: '111100110100100', G: '111100101101111', H: '101101111101101',
    I: '111010010010111', J: '001001001101111', K: '101101110101101', L: '100100100100111',
    // M and W are 5 px wide so they read clearly.
    M: '1000111011101011000110001', N: '110101101101101', O: '111101101101111', P: '111101111100100',
    Q: '111101101111001', R: '111101110101101', S: '111100111001111', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '1000110001101011010101010', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111',
    0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111',
    4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001',
    8: '111101111101111', 9: '111101111001111',
    ':': '000010000010000', '.': '000000000000010', '-': '000000111000000', '+': '000010111010000',
    '/': '001001010100100', '!': '010010010000010', ' ': '000000000000000',
  };

  // color may be a single color or an array of 5 (one per glyph row).
  function drawText(ctx, str, x, y, color, scale = 1, align = 'left') {
    str = String(str).toUpperCase();
    // Glyphs are 3 or 5 columns wide (15 or 25 bits); each is followed by a 1 px gap.
    const gw = ch => (FONT[ch] ? FONT[ch].length / 5 : 3);
    const w = [...str].reduce((s, ch) => s + (gw(ch) + 1) * scale, 0) - scale;
    if (align === 'center') x -= Math.floor(w / 2);
    else if (align === 'right') x -= w;
    let cx = x;
    for (const ch of str) {
      const g = FONT[ch], cols = gw(ch);
      if (g) {
        for (let row = 0; row < 5; row++) {
          ctx.fillStyle = Array.isArray(color) ? color[row] : color;
          for (let col = 0; col < cols; col++) {
            if (g[row * cols + col] === '1') ctx.fillRect(cx + col * scale, y + row * scale, scale, scale);
          }
        }
      }
      cx += (cols + 1) * scale;
    }
    return w;
  }

  // Service trucks (built after FONT so the lettering can be stamped in): cab with fenders,
  // long body with a centre stripe spelling a 6-letter word top to bottom.
  // lightBar replaces the cab roof row (used for the repair truck's flashing beacon).
  function serviceRows(word, lightBar) {
    const rows = [
      '....ooooooooo....',
      '.ooNAAAAAAAAANoo.',
      lightBar ? '.oNN' + lightBar + 'NNo.' : '.oNNAAAAAAAAANNo.',
      '.oNNAAAAAAAAANNo.',
      '.oNNAAAAAAAAANNo.',
      '.oNNAKKKKKKKANNo.',
      '.oNNKKKKKKKKKNNo.',
      '.oNNBYBYYYBYBNNo.',
      '.oNNBBBBBBBBBNNo.',
      '..oNBBBBBBBBBNo..',
      '...ooBBBBBBBoo...',
      '.....oKKKKKo.....',
      '..ooooooooooooo..',
      '.oRRRRSSSSSRRRRo.',
    ];
    for (let i = 0; i < 36; i++) rows.push(i % 8 === 3 ? 'YNRRRRSSSSSRRRRNY' : 'oNRRRRSSSSSRRRRNo');
    rows.push('.oRRRRSSSSSRRRRo.', '..ooooooooooooo..');
    stampWord(rows, word, 15);
    return rows;
  }

  // Write a word top-to-bottom (one letter every 6 rows) into columns 7–9 using palette key H.
  function stampWord(rows, word, startY) {
    [...word].forEach((ch, i) => {
      const g = FONT[ch];
      for (let row = 0; row < 5; row++) {
        const y = startY + i * 6 + row, cells = rows[y].split('');
        for (let col = 0; col < 3; col++) if (g[row * 3 + col] === '1') cells[7 + col] = 'H';
        rows[y] = cells.join('');
      }
    });
  }

  // Petrol tanker: teal cab with blue fenders, red tank with a light-blue stripe reading PETROL.
  const fuel = make('fuel', serviceRows('PETROL'), Object.assign({}, VEH, {
    A: '#5aa5b2', N: '#1f3fa0', B: '#a2d3d9', R: '#d8203f', S: '#b4dce6', H: '#c8102e',
  }));

  // Repair (tow) truck: green cab with mirrors and a roof light bar, light-grey
  // flatbed with orange side rails, dotted deck plates and a dark centre channel reading REPAIR.
  function repairRows(lightBar) {
    const rows = [
      '....ooooooooo....',
      '..ooVVVVVVVVVoo..',
      '.oVVVVVVVVVVVVVo.',
      'KoVWWWWWWWWWWWVoK',
      '.oVWWGWWWWWWWWVo.',
      '.oVWWWGWWWWWWWVo.',
      '.oVVVVVVVVVVVVVo.',
      '.ov' + lightBar + 'vo.',
      '.ovvvvvvvvvvvvvo.',
      '..oooooKKKooooo..',
      '.oOOOOOOOOOOOOOo.',
    ];
    for (let i = 0; i < 36; i++) {
      // Deck plates with a dotted texture; the last six rows are the lighter rear ramps.
      const plate = i >= 30 ? (i & 1 ? 'SpSS' : 'SSpS') : (i & 1 ? 'PpPP' : 'PPpP');
      rows.push('oO' + plate + 'CCCCC' + [...plate].reverse().join('') + 'Oo');
    }
    rows.push('.oROOOOOOOOOOORo.', '..ooooooooooooo..');
    stampWord(rows, 'REPAIR', 12);
    return rows;
  }
  const repairPal = Object.assign({}, VEH, {
    V: '#2f9e4a', v: '#1f6e34', O: '#f0a020', P: '#d8dade', S: '#eef0f2', p: '#a8acb6',
    C: '#4a4e58', H: '#ffe14a',
  });
  // The roof light bar row is left dark; the game draws the animated light bar over it.
  const repair = make('repair', repairRows('KKKKKKKKKKK'), repairPal);

  // Repair burst cogwheel (13×13), pre-drawn at 4 rotation steps so it can spin without
  // any canvas rotation (which would blur the pixels). 8 teeth repeat every 45°, so 4 steps
  // of 11.25° cover a full tooth cycle.
  const cogPal = { o: '#3a3e48', c: '#e4e8ee', d: '#9aa0ac', h: '#5a5e68' };
  function cogRows(phase) {
    const rows = [];
    for (let y = 0; y < 13; y++) {
      let row = '';
      for (let x = 0; x < 13; x++) {
        const dx = x - 6, dy = y - 6, d = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx) + phase + Math.PI * 2;
        const tooth = Math.abs((a % (Math.PI / 4)) - Math.PI / 8) < Math.PI / 14;
        let ch = '.';
        if (d <= 1.6) ch = 'h';
        else if (d <= 2.4) ch = 'o';
        else if (d <= 4.4) ch = dx + dy > 1 ? 'd' : 'c';
        else if (d <= 5.2) ch = 'o';
        else if (d <= 6.4 && tooth) ch = dx + dy > 1 ? 'd' : 'c';
        row += ch;
      }
      rows.push(row);
    }
    return rows;
  }
  const cog = [0, 1, 2, 3].map(i => make('cog' + i, cogRows(i * Math.PI / 16), cogPal));

  return { PAL, playerCars, racer, speeder, sedan, taxi, van, bike, ambulance, police, truck, bus, fuel, repair, cog, cactus, rock, trees, mesa, boulder, canyonFloor, duneSand, roadCracks, houseL, houseR, drawText };
})();
