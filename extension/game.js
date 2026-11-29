// Retro Rush — endless top-down highway racer.
(() => {
  'use strict';

  // W = road/world width; the dashboard column (PANEL_W) sits to its right, CW = full canvas width.
  const W = 256, PANEL_W = 48, CW = W + PANEL_W, H = 240, HUD_H = 20, PLAY_H = H - HUD_H, PLAYER_SY = 170;
  // M_PER_PX is chosen so distance matches the speedometer (km/h → m per frame at 60 fps).
  const PX_PER_KMH = 0.0155, M_PER_PX = 1000 / 3600 / 60 / PX_PER_KMH, SEG = 480, CHUNK = 34, ZONE_M = 5000, MAX_DIFF_M = 60000;
  const MAX_SPEED = 400, SHIFT_SPEED = 200, SPEEDER_TOP = 370;
  // km/h → px per frame. Strictly proportional, so what you see always matches the speedometer
  // (halving the number halves the scroll). Used for every vehicle so relative speeds stay consistent.
  const kmhToPx = v => v * PX_PER_KMH;
  const S = Sprites, P = S.PAL, T = (...a) => S.drawText(ctx, ...a);

  const ZONES = [
    { name: 'TOWN', ground: '#5aa845', speck: '#4a9438' },
    { name: 'GREEN VALLEY', ground: '#4f9e3c', speck: '#3d8a2e' },
    { name: 'DESERT', ground: '#eeaa48', speck: null },
    { name: 'ROCKY CANYONS', ground: '#c97a48', speck: '#b86c3e' },
  ];
  const TOWN = 0, GREEN = 1, DESERT = 2, CANYON = 3, SIDEWALK = 8, GRAVEL = 6;
  const ROAD = '#4a4e5a', CURB = ['#d23a3a', '#c9ccd4'], LINE = '#ece8dc';
  // w/h = body hitbox, sw = sprite width. ai: straight | dodge (cuts into your lane once) | weave.
  // weave = how far (in lane units) a weaving vehicle sways; flash = 2-frame light bar animation.
  const RIVALS = {
    sedan: { w: 12, h: 20, sw: 14, min: 130, max: 180, ai: 'straight' },
    taxi: { w: 12, h: 20, sw: 14, min: 130, max: 175, ai: 'straight' },
    van: { w: 12, h: 22, sw: 14, min: 115, max: 155, ai: 'straight' },
    bike: { w: 5, h: 12, sw: 7, min: 140, max: 185, ai: 'weave', weave: 0.35 },
    ambulance: { w: 12, h: 22, sw: 14, min: 160, max: 195, ai: 'straight', flash: true },
    racer: { w: 12, h: 20, sw: 14, min: 150, max: 190, ai: 'dodge' },
    // Speeders come up from behind faster than you, swerve round you and cut across in front.
    speeder: { w: 12, h: 20, sw: 14, ai: 'overtake' },
    police: { w: 12, h: 20, sw: 14, min: 150, max: 185, ai: 'weave', weave: 0.8, flash: true },
    truck: { w: 14, h: 42, sw: 16, min: 100, max: 130, ai: 'straight' },
    bus: { w: 14, h: 38, sw: 16, min: 100, max: 130, ai: 'straight' },
    fuel: { w: 15, h: 50, sw: 17, min: 100, max: 125, ai: 'straight' },
    repair: { w: 15, h: 47, sw: 17, min: 100, max: 125, ai: 'straight' },
  };
  const FUEL_GAIN = 25, FUEL_NEED = 65, FADE_T = 28, START_Y = 16, TOOL_LIFE = 55;
  // Damage: 3rd hard hit totals the car; top speed drops with each level; edge scrapes below
  // EDGE_SAFE_SPEED only skid.
  const TOTALLED = 3, DAMAGE_TOP = [400, 360, 300], EDGE_SAFE_SPEED = 160, SMOKE_T = 50;
  // Per damage level: sideways steering pull (px/frame at speed) and fuel-burn multiplier (leak).
  const DAMAGE_PULL = [0, 0.22, 0.45], DAMAGE_FUEL = [1, 1.3, 1.7];
  const LOGO = ['#ffe14a', '#ffb340', '#ff7a3c', '#ff3ea5', '#c13bff'];

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  canvas.width = CW;
  // Pixel art must never be smoothed when scaled (resizing the canvas resets this to true).
  ctx.imageSmoothingEnabled = false;

  function resize() {
    // Fractional scale so the game fills the window edge to edge on its tighter axis.
    const s = Math.min(innerWidth / CW, innerHeight / H);
    canvas.style.width = CW * s + 'px';
    canvas.style.height = H * s + 'px';
  }
  addEventListener('resize', resize);
  resize();

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  function mulberry32(a) {
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- input ----------
  const keys = {};
  const BLOCK = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'];
  addEventListener('keydown', e => {
    if (BLOCK.includes(e.code)) e.preventDefault();
    Sound.init();
    if (!keys[e.code]) onPress(e.code);
    keys[e.code] = true;
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  // Click the dashboard speaker icon to mute/unmute.
  const onSpeaker = e => {
    const r = canvas.getBoundingClientRect();
    const cx = (e.clientX - r.left) * CW / r.width, cy = (e.clientY - r.top) * H / r.height;
    return cx >= W + 6 && cx <= CW - 6 && cy >= HUD_H + SOUND_Y && cy <= HUD_H + SOUND_Y + SOUND_H;
  };
  canvas.addEventListener('click', e => {
    if (!onSpeaker(e)) return;
    Sound.init();
    Sound.toggleMute();
  });
  canvas.addEventListener('mousemove', e => { canvas.style.cursor = onSpeaker(e) ? 'pointer' : 'default'; });
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    if (state === 'play') setPaused(true);
  });

  // Chosen car (title screen, left/right), remembered between visits.
  let carIdx = 0;
  try { carIdx = clamp(parseInt(localStorage.getItem('retroRush.car'), 10) || 0, 0, S.playerCars.length - 1); } catch (e) { /* storage unavailable */ }
  const carSprite = () => S.playerCars[carIdx].spr;
  function chooseCar(d) {
    const n = S.playerCars.length;
    carIdx = (carIdx + d + n) % n;
    try { localStorage.setItem('retroRush.car', String(carIdx)); } catch (e) { /* storage unavailable */ }
    Sound.pass();
  }

  function onPress(code) {
    if (code === 'KeyM') { Sound.toggleMute(); return; }
    if (state === 'title' && (code === 'ArrowLeft' || code === 'ArrowRight')) { chooseCar(code === 'ArrowLeft' ? -1 : 1); return; }
    const confirm = code === 'Enter' || code === 'Space' || code === 'ArrowUp';
    if (state === 'title' && confirm) startGame();
    else if (state === 'play' && (code === 'KeyP' || code === 'Escape')) setPaused(true);
    else if (state === 'pause' && (code === 'KeyP' || code === 'Escape' || confirm)) setPaused(false);
    else if (state === 'over' && confirm && overT > 40) startGame();
  }

  // ---------- road ----------
  let runSeed = 1, segCache = new Map();
  const BASE_SEG = { c: 128, h: 60 };
  const rngFor = n => mulberry32((runSeed ^ Math.imul(n | 0, 2654435761)) >>> 0);
  const diffAt = wy => clamp((wy * M_PER_PX) / MAX_DIFF_M, 0, 1);
  const zoneAt = wy => Math.floor(Math.max(0, wy) * M_PER_PX / ZONE_M) % ZONES.length;

  // Zone transitions: over the first BLEND_M of a zone the ground colour fades from the
  // previous zone, and scenery/ground details switch over block by block.
  const BLEND_M = 800;
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  ZONES.forEach(z => { z.rgb = hexRgb(z.ground); });
  function zoneMix(wy) {
    const m = Math.max(0, wy) * M_PER_PX, i = Math.floor(m / ZONE_M), n = ZONES.length;
    const z = i % n, prev = (i + n - 1) % n;
    return { z, prev, f: i === 0 || z === DESERT || prev === DESERT ? 1 : clamp((m - i * ZONE_M) / BLEND_M, 0, 1) };
  }

  // Desert edges: one wavy sand front across the screen instead of the block-by-block blend. The sand
  // drifts over the neighbouring zone (before the desert starts, and past where it ends), so the
  // scene changes over once. Returns the zone at (wy, x) near a desert edge, else -1.
  const SAND_AMP = 40;
  function sandEdge(wy, x) {
    const n = ZONES.length, i = Math.round(Math.max(0, wy) * M_PER_PX / ZONE_M);
    const before = (i + n - 1) % n, after = i % n;
    if (i === 0 || (before !== DESERT && after !== DESERT)) return -1;
    const B = i * ZONE_M / M_PER_PX;
    if (Math.abs(wy - B) > SAND_AMP * 2.3) return -1;
    const wave = 1.2 + 0.6 * Math.sin(x / 31 + i) + 0.3 * Math.sin(x / 13 + 2 * i) + 0.1 * Math.sin(x / 5 + i);
    const front = after === DESERT ? B - SAND_AMP * wave : B + SAND_AMP * wave;
    return wy >= front ? after : before;
  }
  function groundAt(wy) {
    const { z, prev, f } = zoneMix(wy);
    if (f >= 1) return ZONES[z].ground;
    const a = ZONES[prev].rgb, b = ZONES[z].rgb;
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(',')})`;
  }
  function featureZone(wy, block) {
    const { z, prev, f } = zoneMix(wy);
    if (f >= 1) return z;
    return ((Math.imul(block | 0, 2246822519) >>> 0) / 4294967296) < f ? z : prev;
  }

  function seg(i) {
    if (i < 3) return BASE_SEG;
    let s = segCache.get(i);
    if (s) return s;
    const prev = seg(i - 1), r = rngFor(i), d = diffAt(i * SEG);
    let h = lerp(66, 40, d) + r() * 20 - 6;
    if (r() < 0.06 + d * 0.14) h -= 12;
    h = clamp(h, 30, 76);
    let c = 128 + (r() * 2 - 1) * lerp(8, 56, d);
    c = clamp(c, prev.c - 70, prev.c + 70);
    c = clamp(c, 12 + h, 244 - h);
    s = { c, h };
    segCache.set(i, s);
    return s;
  }

  function roadAt(wy) {
    const f = wy / SEG, i = Math.floor(f), t = f - i;
    const a = seg(i), b = seg(i + 1), s = t * t * (3 - 2 * t);
    const c = a.c + (b.c - a.c) * s, h = a.h + (b.h - a.h) * s;
    return { c, h, l: c - h, r: c + h };
  }

  // ---------- state ----------
  let state = 'title', frame = 0, camY = 0, hi = loadHi();
  let player, fuel, score, rivals, parts, booms, popups, marks, toolFx;
  let spawnAcc, spawnGap, fuelAcc, fuelGap, overAcc, overGap, repairAcc, repairDue, endT, shake, banner, lastZone, overT = 0, newHi = false;

  function loadHi() {
    try { return parseInt(localStorage.getItem('retroRush.hi'), 10) || 0; } catch (e) { return 0; }
  }
  function saveHi() {
    try { localStorage.setItem('retroRush.hi', String(hi)); } catch (e) { /* storage unavailable */ }
  }

  function newRun() {
    runSeed = (Math.random() * 4294967296) >>> 0;
    segCache = new Map();
    camY = 0;
    player = { x: 128, y: 0, speed: 0, skid: 0, yaw: 0, state: 'drive', boomT: 0, inv: 0, damage: 0, hitCool: 0, smokeT: 0, pullDir: 0, scratch: 0 };
    marks = []; toolFx = [];
    fuel = 100; score = 0;
    rivals = []; parts = []; booms = []; popups = [];
    spawnAcc = 0; spawnGap = 200; fuelAcc = 0; fuelGap = 1; overAcc = 0; overGap = 600; repairAcc = 0; repairDue = 0;
    endT = 0; shake = 0; lastZone = 0;
    banner = null;
  }

  function startGame() {
    newRun();
    state = 'play';
    banner = { text: ZONES[0].name, t: 150 };
    Sound.start();
    Sound.startMusic();
  }

  function setPaused(p) {
    state = p ? 'pause' : 'play';
    if (p) { Sound.stopMusic(); Sound.engine(0, false); Sound.nearby([]); } else Sound.startMusic();
  }

  function gameOver() {
    state = 'over'; overT = 0;
    newHi = Math.floor(score) > hi;
    if (newHi) { hi = Math.floor(score); saveHi(); }
    Sound.engine(0, false);
    Sound.nearby([]);
    Sound.stopMusic();
    Sound.gameOver();
  }

  // ---------- update ----------
  function update() {
    // The frame counter drives light bars and blinking, so it holds still while paused.
    if (state !== 'pause') frame++;
    if (state === 'play') updatePlay();
    else if (state === 'over') { overT++; updateFx(); }
  }

  function updatePlay() {
    const p = player;
    let dist = 0;
    if (p.inv > 0) p.inv--;

    if (p.state === 'boom') {
      if (--p.boomT <= 0) respawn();
    } else {
      const dir = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
      if (fuel <= 0) p.speed = Math.max(0, p.speed - 1.5);
      else if (keys.ArrowDown) p.speed = Math.max(0, p.speed - 4);
      else if (keys.ArrowUp) {
        // Automatic gearbox: ~4 s to SHIFT_SPEED in gear 1, then an ever-harder pull to top speed
        // (~30 s total; the last 50 km/h take the longest).
        const f = (p.speed - SHIFT_SPEED) / (MAX_SPEED - SHIFT_SPEED);
        const acc = p.speed < SHIFT_SPEED ? 0.85 : 0.06 + 0.4 * (1 - f) * (1 - f);
        p.speed = Math.min(DAMAGE_TOP[p.damage], p.speed + acc);
      } else p.speed = Math.max(0, p.speed - 0.6);

      if (p.speed > 5) p.x += dir * Math.min(1.8, 0.6 + p.speed / 250);
      // Bent steering: a damaged car keeps pulling to one side.
      if (p.damage && p.speed > 30) p.x += p.pullDir * DAMAGE_PULL[p.damage] * Math.min(1, p.speed / 200);
      if (p.skid) {
        // A short sideways nudge that settles quickly, faster if you counter-steer.
        p.x += p.skid;
        p.skid *= dir && Math.sign(dir) === -Math.sign(p.skid) ? 0.7 : 0.88;
        if (Math.abs(p.skid) < 0.1) p.skid = 0;
      }
      // Fishtail: the body slides with the bump while the nose swings the opposite way.
      // (plus a slight crooked nose toward the pull when damaged)
      p.yaw += (-p.skid * 0.35 + p.pullDir * DAMAGE_PULL[p.damage] * 0.1 - p.yaw) * 0.3;
      if (Math.abs(p.yaw) > 0.06) {
        // Tyre marks from both rear wheels (sprite-local (±5, 8), rotated by yaw).
        const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
        for (const lx of [-5, 5]) marks.push({ x: p.x + lx * c - 8 * s, wy: p.y - (lx * s + 8 * c), life: 90 });
      }

      dist = kmhToPx(p.speed);
      p.y += dist;
      score += dist * 0.1;
      if (fuel > 0) fuel = Math.max(0, fuel - (0.011 + p.speed * 0.000045) * DAMAGE_FUEL[p.damage]);
      // Fuel leak: oil drips left on the road behind a damaged car.
      if (p.damage && p.speed > 0 && frame % 14 === 0) marks.push({ x: p.x + (Math.random() - 0.5) * 4, wy: p.y - 6, life: 120 });

      const rd = roadAt(p.y);
      if (p.x - 6 < rd.l || p.x + 6 > rd.r) {
        // Scraping the road edge: bounce back onto the road. Slow = just a skid; fast = damage.
        const side = p.x < rd.c ? 1 : -1;
        p.x = clamp(p.x, rd.l + 7, rd.r - 7);
        if (p.speed >= EDGE_SAFE_SPEED) damage(side);
        else {
          p.skid = side * 1.2;
          p.speed *= 0.85;
          if (p.hitCool <= 0) { p.hitCool = 20; shake = 3; Sound.skid(); }
        }
      }
      if (p.hitCool > 0) p.hitCool--;
      if (p.smokeT > 0 && p.smokeT-- % 2 === 0) {
        // A short puff of smoke right after a damaging hit: grey at first, black when heavily damaged.
        parts.push({
          x: p.x + (Math.random() - 0.5) * 6, wy: p.y + 7, vx: (Math.random() - 0.5) * 0.4, vy: 0.2 + Math.random() * 0.4,
          life: 30 + Math.random() * 20, c: p.damage === 1 ? '#9a9aa4' : '#3a3a42',
        });
      }
    }
    camY = p.y;

    spawnAcc += dist;
    if (spawnAcc >= spawnGap && trySpawnRival()) {
      spawnAcc = 0;
      spawnGap = lerp(320, 90, diffAt(p.y)) * (0.7 + Math.random() * 0.6);
    }
    // Tankers only come when fuel is getting low: none above FUEL_NEED, and the emptier the tank
    // the sooner the next one (fuelGap is a random factor re-rolled per tanker). At most one
    // unused tanker on the road at a time.
    if (fuel > FUEL_NEED || rivals.some(r => r.type === 'fuel' && !r.used)) fuelAcc = 0;
    else {
      fuelAcc += dist;
      const need = 1 - fuel / FUEL_NEED;
      if (fuelAcc >= lerp(4200, 900, need) * (1 + diffAt(p.y) * 0.4) * fuelGap && trySpawnRival('fuel')) {
        fuelAcc = 0;
        fuelGap = 0.6 + Math.random() * 0.8;
      }
    }
    // Repair trucks only come while you're damaged, one at a time, after repairDue frames.
    if (p.damage === 0) repairAcc = 0;
    else if (p.state === 'drive' && !rivals.some(r => r.type === 'repair' && !r.used)
      && ++repairAcc >= repairDue && trySpawnRival('repair')) repairAcc = 0;
    if (p.state === 'drive' && p.speed > 60 && p.speed < SPEEDER_TOP - 30 && ++overAcc >= overGap) {
      overAcc = 0;
      overGap = lerp(900, 240, diffAt(p.y)) * (0.7 + Math.random() * 0.6);
      spawnSpeeder();
    }

    updateRivals();
    collide();
    updateFx();

    const z = zoneAt(p.y);
    if (z !== lastZone) { lastZone = z; banner = { text: ZONES[z].name, t: 150 }; Sound.zone(); }
    if (banner && --banner.t <= 0) banner = null;

    if (fuel > 0 && fuel < 25 && frame % 45 === 0) Sound.lowFuel();
    if (fuel <= 0 && p.state === 'drive' && p.speed <= 0 && ++endT > 50) { gameOver(); return; }
    if (shake > 0) shake--;
    Sound.engine(p.state === 'drive' ? p.speed : 0, true);
    engineSounds();
  }

  // Trucks, buses, tankers and tow trucks rumble, and speeders and racers scream, for as long as
  // they're near you: louder the closer they are, pitched up while closing in and down while
  // pulling away. The fuel tanker honks when it comes near, as a cue that fuel is here.
  const ENGINE = {
    truck: 'diesel', bus: 'diesel', fuel: 'diesel', repair: 'diesel', speeder: 'racer', racer: 'racer',
  };
  const ENGINE_RANGE = { diesel: 150, racer: 200 }, ENGINE_VOL = { diesel: 0.9, racer: 0.8 };
  function engineSounds() {
    const p = player, list = [];
    for (const r of rivals) {
      const kind = ENGINE[r.type];
      if (!kind || r.fade || r.dead) continue;
      const rel = r.y - p.y, gap = Math.max(0, Math.abs(rel) - r.spec.h / 2), range = ENGINE_RANGE[kind];
      if (gap >= range) continue;
      const pan = clamp((r.x - p.x) / 40, -0.8, 0.8);
      const closing = (kmhToPx(p.speed) - kmhToPx(r.speed)) * (Math.sign(rel) || 1);
      list.push({ key: r, kind, vol: ENGINE_VOL[kind] * (1 - gap / range) ** 1.5, pan, pitch: 1 + clamp(closing * 0.06, -0.15, 0.15) });
      if (r.type === 'fuel' && !r.hornDone && gap < 120) { r.hornDone = true; Sound.fuelHorn(pan); }
    }
    Sound.nearby(p.state === 'drive' ? list.sort((a, b) => b.vol - a.vol).slice(0, 4) : []);
  }

  // want: force a specific type (fuel trucks); otherwise pick by difficulty.
  function trySpawnRival(want) {
    const d = diffAt(player.y);
    let type = want || 'sedan';
    if (!want) {
      const weights = [
        // Calm civilian traffic early; police and rival racers take over as distance grows.
        ['sedan', 1 - 0.6 * d], ['taxi', 0.12 - 0.06 * d], ['van', 0.15], ['bike', 0.12 + 0.2 * d],
        ['ambulance', 0.05 + 0.05 * d], ['racer', 0.05 + 1.1 * d], ['police', 0.02 + 1.0 * d],
        ['truck', 0.04 + 0.15 * d], ['bus', 0.04 + 0.15 * d],
      ];
      let roll = Math.random() * weights.reduce((s, w) => s + w[1], 0);
      for (const [t, w] of weights) { if ((roll -= w) < 0) { type = t; break; } }
    }
    const spec = RIVALS[type];
    const speed = lerp(spec.min, spec.max, Math.random());
    // Only spawn cars the player is fast enough to catch up with.
    if (player.speed < speed + 25) return false;
    const y = camY + PLAYER_SY + spec.h / 2 + 8;
    let lane = Math.random() * 1.8 - 0.9;
    for (const o of rivals) {
      if (Math.abs(o.y - y) < 50 && Math.abs(o.lane - lane) < 0.6) lane = o.lane > 0 ? o.lane - 1.1 : o.lane + 1.1;
    }
    lane = clamp(lane, -0.9, 0.9);
    if (rivals.some(o => Math.abs(o.y - y) < 40 && Math.abs(o.lane - lane) < 0.5)) return !want;
    rivals.push({
      type, spec, x: 0, y, speed, lane, base: lane, target: lane, t: Math.random() * 100,
      skin: Math.floor(Math.random() * 1000), passed: false, switched: false, dead: false, used: false,
    });
    return true;
  }

  // Spawn a speeder just below the screen, on the opposite side of the road from the player.
  function spawnSpeeder() {
    const y = camY + PLAYER_SY - PLAY_H - 30, rd = roadAt(y);
    const side = player.x > rd.c ? -1 : 1;
    rivals.push({
      type: 'speeder', spec: RIVALS.speeder, x: rd.c, y, speed: 0, boost: 60 + Math.random() * 60,
      lane: side * (0.5 + Math.random() * 0.4), target: 0, base: 0, t: 0,
      skin: Math.floor(Math.random() * 1000), passed: true, switched: false, dead: false, used: false,
    });
    rivals[rivals.length - 1].target = rivals[rivals.length - 1].lane;
    Sound.horn();
  }

  function updateRivals() {
    for (const r of rivals) {
      r.t++;
      if (r.fade && --r.fade <= 0) r.dead = true;
      const overtaker = r.spec.ai === 'overtake', competitor = overtaker || r.spec.ai === 'dodge';
      // Speeders always stay a margin faster than the player, however fast you go.
      if (overtaker) r.speed = Math.min(SPEEDER_TOP, Math.max(player.speed, 100) + r.boost);
      const rd = roadAt(r.y), avail = Math.max(0, rd.h - r.spec.sw / 2 - 3);
      const ahead = r.y - player.y;
      if (overtaker) {
        const pLane = clamp((player.x - rd.c) / (avail || 1), -1, 1);
        // Closing in from behind: keep clear of the player's lane.
        if (ahead < 0 && ahead > -110 && Math.abs(player.x - r.x) < 20) r.target = pLane > 0 ? -0.85 : 0.85;
        // Just got past: cut across in front of the player.
        if (!r.switched && ahead > 45) { r.switched = true; r.target = pLane; }
      }
      if (r.spec.ai === 'dodge' && !r.switched && ahead > 10 && ahead < 95) {
        r.switched = true;
        r.target = clamp((player.x - rd.c) / (avail || 1), -1, 1);
      }
      if (r.spec.ai === 'weave') r.target = clamp(r.base + Math.sin(r.t * 0.045) * r.spec.weave, -1, 1);
      // Traffic avoidance (after the AI picks its lane, so it wins): competing cars steer
      // around anything ahead or alongside — tankers included; everyone queues behind a car in front.
      for (const o of rivals) {
        if (o === r || o.dead || o.fade) continue;
        const dy = o.y - r.y, near = (o.spec.h + r.spec.h) / 2, wide = (o.spec.sw + r.spec.sw) / 2;
        if (Math.abs(o.x - r.x) >= wide + (competitor ? 4 : 0)) continue;
        if (competitor && dy > -near && dy < near + 70) r.target = clamp(o.lane > r.lane ? o.lane - 1 : o.lane + 1, -0.95, 0.95);
        if (dy > 0 && dy < near + 6) r.speed = Math.min(r.speed, o.speed);
      }
      r.y += kmhToPx(r.speed);
      const steer = overtaker ? 0.06 : 0.03;
      r.lane += clamp(r.target - r.lane, -steer, steer);
      r.x = rd.c + r.lane * avail;
      if (!r.passed && player.state === 'drive' && player.y - r.y > 24) {
        r.passed = true;
        score += 50;
        popup(r.x, r.y, '+50', P.e);
        Sound.pass();
      }
      // Pass-by sound starts ~2.5s before a vehicle draws level with you, from either direction.
      const rel = r.y - player.y, closing = (kmhToPx(player.speed) - kmhToPx(r.speed)) * Math.sign(rel);
      if (!r.heard && closing > 0 && Math.abs(rel) / closing <= 150 && player.state === 'drive' && !r.fade) {
        r.heard = true;
        Sound.passBy(r.type, clamp((r.x - player.x) / 40, -0.8, 0.8), clamp(Math.abs(rel) / closing / 60, 0.3, 2.5));
      }
    }
    separateRivals();
    rivals = rivals.filter(r => {
      const sy = PLAYER_SY - (r.y - camY);
      return !r.dead && sy < PLAY_H + 40 && sy > -90;
    });
  }

  // Final pass so no two vehicles ever overlap (weavers and lane-changers can otherwise drift
  // into a neighbour). Side-by-side pairs are pushed apart sideways (weavers move their sway
  // centre too); nose-to-tail pairs put the rear one back behind and slow it to match.
  function separateRivals() {
    for (let i = 0; i < rivals.length; i++) {
      for (let j = i + 1; j < rivals.length; j++) {
        const a = rivals[i], b = rivals[j];
        if (a.fade || b.fade || a.dead || b.dead) continue;
        const ox = (a.spec.sw + b.spec.sw) / 2 + 1 - Math.abs(a.x - b.x);
        const oy = (a.spec.h + b.spec.h) / 2 + 2 - Math.abs(a.y - b.y);
        if (ox <= 0 || oy <= 0) continue;
        if (ox < oy) {
          const s = a.x < b.x ? -1 : 1;
          for (const [r, dir] of [[a, s], [b, -s]]) {
            const rd = roadAt(r.y), avail = Math.max(1, rd.h - r.spec.sw / 2 - 3), d = dir * (ox / 2) / avail;
            r.lane = clamp(r.lane + d, -1, 1);
            r.base = clamp(r.base + d, -1, 1);
            r.target = r.spec.ai === 'weave' ? r.target + d : r.lane;
            r.x = rd.c + r.lane * avail;
          }
        } else {
          const [front, back] = a.y > b.y ? [a, b] : [b, a];
          back.y = front.y - (a.spec.h + b.spec.h) / 2 - 2;
          back.speed = Math.min(back.speed, front.speed);
        }
      }
    }
  }

  function collide() {
    const p = player;
    if (p.state !== 'drive') return;
    if (p.inv <= 0) {
      for (const r of rivals) {
        const dx = p.x - r.x, dy = p.y - r.y;
        const ox = (12 + r.spec.w) / 2 - Math.abs(dx), oy = (20 + r.spec.h) / 2 - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        if (r.type === 'fuel' || r.type === 'repair') {
          // Touching a service truck uses it (once); it then fades away and you drive straight through.
          if (!r.used) {
            r.used = true;
            r.fade = FADE_T;
            score += 500;
            if (r.type === 'fuel') {
              fuel = Math.min(100, fuel + FUEL_GAIN);
              popup(r.x, r.y, 'FUEL +' + FUEL_GAIN, P.m);
              sparkle(r.x, r.y, [P.m, P.j, P.f, P.e]);
              Sound.knock();
              Sound.pickup();
            } else {
              p.damage = 0;
              p.smokeT = 0;
              p.pullDir = 0;
              popup(r.x, r.y, 'REPAIRED!', P.j);
              toolBurst(r.x, r.y);
              Sound.knock();
              Sound.repair();
            }
          }
          continue;
        }
        if (r.y < p.y) {
          // Hit from behind is the other car's fault: it backs off (and swerves); you only get a nudge.
          r.y = p.y - (20 + r.spec.h) / 2 - 1;
          r.speed = Math.min(r.speed, p.speed);
          r.target = p.x > r.x ? -0.9 : 0.9;
          if (!r.bumped) { r.bumped = true; p.skid = (Math.sign(dx) || 1) * 0.8; shake = 3; Sound.skid(); Sound.knock(); }
          continue;
        }
        // You hit it. Only a fast rear-end wrecks you; side contact at any speed is just a skid.
        const rearEnd = ox >= oy;
        if (rearEnd && p.speed - r.speed < 60) {
          // Slow nose-to-tail tap: drop back behind it and match its speed.
          p.y = r.y - (20 + r.spec.h) / 2 - 1;
          p.speed = Math.min(p.speed, r.speed * 0.9);
          shake = 2;
          if (!r.tapped) { r.tapped = true; Sound.skid(); Sound.knock(); }
          continue;
        }
        if (!rearEnd) {
          // Side swipe: a bounce and a skid. Harder bumps (faster, or steering into the car) cost
          // more speed and score and scratch the car; enough scratches add up to a damage level.
          const s = Math.sign(dx) || 1;
          const into = ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) === -s;
          const sev = clamp((p.speed - 80) / 250, 0, 1) + (into ? 0.3 : 0);
          p.x += s * (ox + 0.5);
          p.skid = s * 1.1;
          p.speed *= 0.92 - 0.1 * Math.min(1, sev);
          if (frame - (r.swipedAt || -99) > 30) {
            r.swipedAt = frame;
            p.scratch += sev * 0.4;
            if (sev > 0.5) {
              const loss = Math.min(Math.floor(score), 100);
              score -= loss;
              popup(p.x, p.y, loss ? 'SCRAPE -' + loss : 'SCRAPE!', P.l);
            }
            if (p.scratch >= 1) { p.scratch = 0; if (damage(s)) return; }
          }
          r.lane = clamp(r.lane - s * 0.15, -1, 1);
          r.target = r.lane;
          shake = 3;
          Sound.skid();
          Sound.knock();
        } else {
          // Fast rear-end: a damaging hit. Bounce back behind it unless this one totals the car.
          if (damage(0)) { r.dead = true; explode(r.x, r.y); return; }
          p.y = r.y - (20 + r.spec.h) / 2 - 1;
          p.speed = Math.min(p.speed, r.speed * 0.6);
        }
      }
    }
  }

  // A hard hit. Hits 1 and 2 dent the car (it keeps driving, slower, smoking); hit 3 totals it.
  // side = direction to shove the car (0 = none). Returns true if the car was totalled.
  function damage(side) {
    const p = player;
    if (p.state === 'boom' || p.hitCool > 0) return false;
    p.damage++;
    p.scratch = 0;
    if (p.damage >= TOTALLED) {
      popup(p.x, p.y, 'TOTALLED!', P.l);
      crash();
      return true;
    }
    p.hitCool = 45;
    p.smokeT = SMOKE_T;
    if (!p.pullDir) p.pullDir = Math.random() < 0.5 ? -1 : 1;
    // Repair truck wait (frames), deliberately unpredictable. After the 1st hit: 35% chance it
    // comes quickly (5–10 s), otherwise 18–35 s. After the 2nd: 50/50 between 4–8 s and 12–20 s.
    scheduleRepair();
    p.speed *= 0.5;
    if (side) p.skid = side * 1.6;
    shake = 10;
    popup(p.x, p.y, p.damage === 1 ? 'DAMAGED!' : 'HEAVY DAMAGE!', P.l);
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, v = 0.5 + Math.random() * 2;
      parts.push({ x: p.x, wy: p.y + 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 15 + Math.random() * 15, c: i & 1 ? P.m : P.g });
    }
    Sound.hit();
    return false;
  }

  // Repair truck wait (frames), deliberately unpredictable. At damage 1: 35% chance it comes
  // quickly (5–10 s), otherwise 18–35 s. At damage 2: 50/50 between 4–8 s and 12–20 s.
  function scheduleRepair() {
    repairDue = player.damage === 1
      ? (Math.random() < 0.35 ? 300 + Math.random() * 300 : 1080 + Math.random() * 1020)
      : (Math.random() < 0.5 ? 240 + Math.random() * 240 : 720 + Math.random() * 480);
  }

  // Wrecking must never beat waiting for the tow truck: it costs fuel and score, and the car
  // comes back only patched up (damage 1), so only a repair truck fully fixes it.
  const WRECK_FUEL = 15, WRECK_SCORE = 500;
  function crash() {
    const p = player;
    if (p.state === 'boom') return;
    p.state = 'boom'; p.boomT = 70; p.speed = 0; p.skid = 0; p.yaw = 0;
    fuel = Math.max(0, fuel - WRECK_FUEL);
    const loss = Math.min(Math.floor(score), WRECK_SCORE);
    score -= loss;
    if (loss) popup(p.x, p.y - 14, '-' + loss, P.l);
    explode(p.x, p.y);
    shake = 14;
    Sound.crash();
  }

  function respawn() {
    const p = player;
    p.x = roadAt(p.y).c;
    p.state = 'drive';
    p.inv = 110;
    p.damage = 1;
    p.scratch = 0;
    p.pullDir = Math.random() < 0.5 ? -1 : 1;
    p.smokeT = SMOKE_T;
    repairAcc = 0;
    scheduleRepair();
    rivals = rivals.filter(r => Math.abs(r.y - p.y) > 70);
  }

  function explode(x, wy) {
    booms.push({ x, wy, t: 0 });
    const colors = [P.m, P.g, P.l, P.f];
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2, v = 0.5 + Math.random() * 2.5;
      parts.push({ x, wy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 30 + Math.random() * 30, c: colors[i % 4] });
    }
  }

  // Service-truck burst: sparks flying out in the given colours.
  function sparkle(x, wy, colors) {
    for (let i = 0; i < 150; i++) {
      const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 4.5;
      parts.push({
        x: x + (Math.random() - 0.5) * 16, wy: wy + (Math.random() - 0.5) * 48,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.8, life: 40 + Math.random() * 40, c: colors[i % 4],
      });
    }
  }

  // Repair burst: cogwheels spinning outward in a ring, drifting along with the car.
  function toolBurst(x, wy) {
    const n = 12, follow = kmhToPx(player.speed) * 0.9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3, v = 2 + Math.random() * 1.8;
      toolFx.push({
        x, wy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, follow, rot: Math.random() * 4,
        spin: (Math.random() < 0.5 ? -1 : 1) * (0.2 + Math.random() * 0.15), life: TOOL_LIFE,
      });
    }
  }

  function popup(x, wy, text, color) { popups.push({ x, wy, text, color, t: 50 }); }

  function updateFx() {
    for (const q of parts) { q.x += q.vx; q.wy += q.vy; q.vx *= 0.95; q.vy *= 0.95; q.life--; }
    parts = parts.filter(q => q.life > 0);
    for (const b of booms) b.t++;
    booms = booms.filter(b => b.t < 36);
    for (const m of marks) m.life--;
    marks = marks.filter(m => m.life > 0);
    for (const t of toolFx) { t.x += t.vx; t.wy += t.vy + t.follow; t.vx *= 0.95; t.vy *= 0.95; t.rot += t.spin; t.life--; }
    toolFx = toolFx.filter(t => t.life > 0);
    for (const u of popups) { u.wy += 0.6; u.t--; }
    popups = popups.filter(u => u.t > 0);
  }

  // ---------- render ----------
  function render() {
    const camR = Math.round(camY);
    const sy = wy => PLAYER_SY - (wy - camR);
    ctx.fillStyle = '#0b0716';
    ctx.fillRect(0, 0, CW, H);
    // The play area sits below the HUD bar.
    ctx.save();
    ctx.translate(0, HUD_H);
    if (shake > 0 && state !== 'pause') ctx.translate(Math.round((Math.random() - 0.5) * shake * 0.5), Math.round((Math.random() - 0.5) * shake * 0.5));

    drawWorld(camR);
    drawScenery(camR);
    drawSpeedStreaks();

    ctx.fillStyle = '#22242c';
    for (const m of marks) {
      ctx.globalAlpha = Math.min(0.55, m.life / 90 * 0.55);
      ctx.fillRect(Math.round(m.x) - 1, Math.round(sy(m.wy)), 2, 2);
    }
    ctx.globalAlpha = 1;

    drawShadows(sy);
    if (state !== 'title') {
      for (const r of rivals) {
        const spr = spriteFor(r);
        if (r.fade) {
          // Tanker fade-out: flashes bright, then shrinks and dissolves.
          const t = r.fade / FADE_T, s = 0.5 + 0.5 * t;
          const w = Math.round(spr.width * s), h = Math.round(spr.height * s);
          const fx = Math.round(r.x - w / 2), fy = Math.round(sy(r.y) - h / 2);
          ctx.globalAlpha = t;
          ctx.drawImage(spr, fx, fy, w, h);
          if (r.fade > FADE_T - 10) {
            // Additive second pass makes the truck glow bright for the first few frames.
            ctx.globalCompositeOperation = 'lighter';
            ctx.drawImage(spr, fx, fy, w, h);
            ctx.globalCompositeOperation = 'source-over';
          }
          ctx.globalAlpha = 1;
          continue;
        }
        const x = Math.round(r.x - spr.width / 2), y = Math.round(sy(r.y)) - (spr.height >> 1);
        ctx.drawImage(spr, x, y);
        if (r.type === 'fuel' || r.type === 'repair') drawLightBar(x, y, 0);
      }
    }

    drawPlayer();
    drawNight(camR, sy);

    for (const b of booms) {
      ctx.globalAlpha = 1 - b.t / 36;
      ctx.fillStyle = b.t < 6 ? P.f : b.t < 14 ? P.m : b.t < 24 ? P.g : P.l;
      ctx.beginPath(); ctx.arc(Math.round(b.x), Math.round(sy(b.wy)), 4 + b.t * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const q of parts) { ctx.fillStyle = q.c; ctx.fillRect(Math.round(q.x), Math.round(sy(q.wy)), 2, 2); }
    for (const t of toolFx) {
      // Cogwheels spin via pre-drawn frames and are drawn at native size only, so they stay crisp.
      const spr = S.cog[((Math.floor(t.rot) % 4) + 4) % 4];
      ctx.globalAlpha = Math.min(1, t.life / 15);
      ctx.drawImage(spr, Math.round(t.x - spr.width / 2), Math.round(sy(t.wy) - spr.height / 2));
      ctx.globalAlpha = 1;
    }
    for (const u of popups) T(u.text, Math.round(u.x), Math.round(sy(u.wy)) - 14, u.color, 1, 'center');

    // Warning arrows for speeders still below the screen.
    for (const r of rivals) {
      if (r.spec.ai !== 'overtake' || sy(r.y) < PLAY_H - 6 || !((frame >> 2) & 1)) continue;
      const x = Math.round(r.x);
      ctx.fillStyle = P.l;
      for (let i = 0; i < 5; i++) ctx.fillRect(x - i, PLAY_H - 9 + i, i * 2 + 1, 1);
    }

    ctx.restore();
    drawHUD();

    ctx.save();
    ctx.translate(0, HUD_H);
    drawDashboard();
    drawOverlay();
    ctx.restore();
  }

  // Above 300 km/h, faint white streaks flash along the road to sell the speed.
  function drawSpeedStreaks() {
    const k = clamp((player.speed - 300) / 100, 0, 1);
    if (k <= 0 || state !== 'play') return;
    const rd = roadAt(camY);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 10; i++) {
      ctx.globalAlpha = (0.08 + Math.random() * 0.17) * k;
      ctx.fillRect(Math.round(rd.l + 6 + Math.random() * (rd.r - rd.l - 12)), Math.round(Math.random() * PLAY_H), 1, 10 + Math.round(Math.random() * 18));
    }
    ctx.globalAlpha = 1;
  }

  // Day/night cycle by distance: day 6 km, dusk 1 km, night 4 km, dawn 1 km. Returns 0 (day) … 1 (night).
  function nightAt(wy) {
    const ph = (Math.max(0, wy) * M_PER_PX) % 12000;
    return ph < 6000 ? 0 : ph < 7000 ? (ph - 6000) / 1000 : ph < 11000 ? 1 : 1 - (ph - 11000) / 1000;
  }

  // Array sprites are either colour variants (pick by skin) or light-bar frames (flash).
  function spriteFor(r) {
    const set = S[r.type];
    return !Array.isArray(set) ? set : r.spec.flash ? set[(frame >> 3) & 1] : set[r.skin % set.length];
  }

  // Darken the scene, then add headlight beams and tail lights for every vehicle.
  function drawNight(camR, sy) {
    const dark = nightAt(camR);
    if (dark <= 0) return;
    ctx.fillStyle = `rgba(8,10,36,${0.68 * dark})`;
    ctx.fillRect(0, 0, W, PLAY_H);
    const cars = rivals.filter(r => !r.fade).map(r => ({ x: r.x, y: Math.round(sy(r.y)), w: r.spec.sw, h: r.spec.h + 2, bike: r.type === 'bike' }));
    // Headlights blink along with the car while it flashes back in after a respawn.
    if (player.state === 'drive' && !playerBlinkOff()) cars.push({ x: player.x, y: PLAYER_SY, w: 14, h: 22, bike: false });
    for (const c of cars) {
      const top = c.y - c.h / 2, bot = c.y + c.h / 2;
      const lamps = c.bike ? [0] : [-(c.w / 2 - 3), c.w / 2 - 3];
      // Headlight beams fade out gradually with distance.
      const beam = ctx.createLinearGradient(0, top, 0, top - BEAM_LEN);
      beam.addColorStop(0, `rgba(255,242,176,${0.24 * dark})`);
      beam.addColorStop(1, 'rgba(255,242,176,0)');
      ctx.fillStyle = beam;
      for (const off of lamps) {
        const lx = c.x + off;
        ctx.beginPath();
        ctx.moveTo(lx - 1, top); ctx.lineTo(lx + 1, top); ctx.lineTo(lx + 10, top - BEAM_LEN); ctx.lineTo(lx - 10, top - BEAM_LEN);
        ctx.fill();
      }
      ctx.globalAlpha = 0.3 * dark;
      ctx.fillStyle = '#ff3030';
      for (const off of lamps) { ctx.beginPath(); ctx.arc(c.x + off, bot - 1, 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = dark;
      for (const off of lamps) {
        ctx.fillStyle = '#fff8d0'; ctx.fillRect(Math.round(c.x + off) - 1, Math.round(top), 2, 1);
        ctx.fillStyle = '#ff3030'; ctx.fillRect(Math.round(c.x + off) - 1, Math.round(bot) - 2, 2, 1);
      }
    }

    // Service trucks stay visible at night: body lit up through the dark, and the roof light
    // bar shines on top with a coloured glow.
    for (const r of rivals) {
      if ((r.type !== 'fuel' && r.type !== 'repair') || r.fade) continue;
      const spr = spriteFor(r), x = Math.round(r.x - spr.width / 2), y = Math.round(sy(r.y)) - (spr.height >> 1);
      ctx.globalAlpha = 0.7 * dark;
      ctx.drawImage(spr, x, y);
      drawLightBar(x, y, dark);
    }
    ctx.globalAlpha = 1;

    // Your car stays fully lit at night, on a soft glow, so it never blends in with traffic.
    if (player.state === 'drive' && !playerBlinkOff()) {
      const glow = ctx.createRadialGradient(player.x, PLAYER_SY, 4, player.x, PLAYER_SY, 20);
      glow.addColorStop(0, `rgba(255,236,190,${0.35 * dark})`);
      glow.addColorStop(1, 'rgba(255,236,190,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(player.x - 20, PLAYER_SY - 20, 40, 40);
      drawPlayer();
    }
  }

  // Police-style roof light bar on the service trucks' cab (sprite rows 7–8, cols 3–13):
  // an orange half and a blue half that smoothly fade on and off alternately. At night (dark > 0)
  // each lit half also throws a soft glow.
  function drawLightBar(x, y, dark) {
    const s = Math.sin(frame * 0.18);
    const halves = [[x + 4, '#ff8a1a', Math.max(0, s)], [x + 9, '#3d8bff', Math.max(0, -s)]];
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#20232c';
    ctx.fillRect(x + 3, y + 7, 11, 2);
    for (const [hx, color, k] of halves) {
      ctx.fillStyle = color;
      if (dark) {
        ctx.globalAlpha = 0.5 * k * dark;
        ctx.beginPath(); ctx.arc(hx + 2, y + 8, 9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 0.3 + 0.7 * k;
      ctx.fillRect(hx, y + 7, 4, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Speaker icon (11×7) for the dashboard SOUND box; red cross when muted. Click the box to toggle.
  const SOUND_Y = 196, SOUND_H = 18, BEAM_LEN = 56;
  const SPEAKER_ON = ['...c....c..', '..cc..c..c.', 'cccc...c.c.', 'cccc...c.c.', 'cccc...c.c.', '..cc..c..c.', '...c....c..'];
  const SPEAKER_OFF = ['...c.......', '..cc..x...x', 'cccc...x.x.', 'cccc....x..', 'cccc...x.x.', '..cc..x...x', '...c.......'];
  function drawSpeaker(x, y, muted) {
    (muted ? SPEAKER_OFF : SPEAKER_ON).forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] === '.') continue;
        ctx.fillStyle = row[rx] === 'x' ? '#ff3030' : '#c8ccd4';
        ctx.fillRect(x + rx, y + ry, 1, 1);
      }
    });
  }

  // Front-view mini car (7×7) for the damage row: body (c), glass (g), headlights (y), tyres (t).
  // A used life is greyed out all over, headlights off.
  const CAR_ICON = ['.ccccc.', 'cgggggc', 'cgggggc', 'ccccccc', 'cycccyc', 'ccccccc', 'tt...tt'];
  function drawCarIcon(x, y, used) {
    const colors = used
      ? { c: '#4a4e58', g: '#23252c', y: '#6b6f7a', t: '#33363e' }
      : { c: '#3ccf4e', g: '#16233f', y: '#fff8d0', t: '#8a8f99' };
    CAR_ICON.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] === '.') continue;
        ctx.fillStyle = colors[row[rx]];
        ctx.fillRect(x + rx, y + ry, 1, 1);
      }
    });
  }

  // Neon instrument cluster in its own column right of the road (x = W..CW), so it never
  // covers the play area: segmented arc speedometer, digital speed, segmented fuel bar, gear.
  const DASH_ON = '#7dff3a', DASH_DIM = '#173117', DASH_TXT = '#ffe14a';
  const gaugeColor = f => (f < 0.45 ? '#3ccf4e' : f < 0.6 ? '#a8e030' : f < 0.75 ? '#ffe14a' : f < 0.88 ? '#ff9a2a' : '#ff3030');

  function drawDashboard() {
    const x = W, w = PANEL_W, h = PLAY_H;
    ctx.fillStyle = '#08090c'; ctx.fillRect(x, 0, w, h);
    ctx.strokeStyle = DASH_ON; ctx.lineWidth = 1;
    ctx.strokeRect(x + 2.5, 2.5, w - 5, h - 5);
    ctx.fillStyle = '#121418'; ctx.fillRect(x + 5, 5, w - 10, h - 10);

    // Speedometer: quarter arc (left → top), centre bottom-right, 20 segments.
    const n = 20, cx = x + w - 7, cy = 54, r0 = 26, r1 = 35, frac = player.speed / MAX_SPEED;
    T('SPEED', x + 8, 9, '#8a8f99');
    ctx.lineWidth = 1.6;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, a = Math.PI + (Math.PI / 2) * f, lit = f <= frac;
      ctx.strokeStyle = lit ? gaugeColor(f) : DASH_DIM;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Needle: a tapered arrow from the hub that swings up as speed rises and drops as it falls.
    const na = Math.PI + (Math.PI / 2) * clamp(frac, 0, 1), nx = Math.cos(na), ny = Math.sin(na);
    ctx.fillStyle = '#ff3030';
    ctx.beginPath();
    ctx.moveTo(cx + nx * (r0 - 1), cy + ny * (r0 - 1));
    ctx.lineTo(cx - ny * 2, cy + nx * 2);
    ctx.lineTo(cx + ny * 2, cy - nx * 2);
    ctx.fill();
    ctx.fillStyle = '#c8ccd4';
    ctx.fillRect(cx - 2, cy - 2, 4, 4);

    // Digital speed readout box.
    ctx.strokeStyle = '#6a6420'; ctx.lineWidth = 1;
    ctx.strokeRect(x + 6.5, 60.5, w - 13, 21);
    T(String(Math.round(player.speed)), x + w / 2, 63, DASH_TXT, 2, 'center');
    T('KM/H', x + w / 2, 75, '#b8a840', 1, 'center');

    // Fuel: 10 stacked bars filling from the bottom, F/E marks on the right.
    const bars = 10, bx = x + 10, bw = 18, bh = 4, gap = 2, top = 97;
    const low = fuel < 25, blinkOff = low && (frame >> 4) & 1;
    T('FUEL', x + w / 2, 89, '#8a8f99', 1, 'center');
    for (let i = 0; i < bars; i++) {
      const by = top + (bars - 1 - i) * (bh + gap), lit = fuel / 100 * bars > i;
      ctx.fillStyle = lit && !blinkOff ? (low ? '#ff3030' : DASH_TXT) : DASH_DIM;
      ctx.fillRect(bx, by, bw, bh);
    }
    const bottom = top + bars * (bh + gap) - gap;
    ctx.fillStyle = '#3ccf4e';
    ctx.fillRect(bx + bw + 2, top + 2, 3, 1); ctx.fillRect(bx + bw + 2, bottom - 3, 3, 1);
    T('F', bx + bw + 7, top, '#c8ccd4');
    T('E', bx + bw + 7, bottom - 5, '#ff6b6b');

    // Damage: three little cars, one greys out per hard hit, right to left
    // (the third means totalled).
    T('CAR', x + 7, bottom + 5, '#8a8f99');
    for (let i = 0; i < TOTALLED; i++) {
      drawCarIcon(x + 20 + i * 8, bottom + 4, i >= TOTALLED - player.damage);
    }

    // Gear indicator.
    const gy = 170;
    ctx.strokeStyle = '#2f5a24'; ctx.strokeRect(x + 6.5, gy + 0.5, w - 13, 22);
    T('GEAR', x + w / 2, gy + 3, '#8a8f99', 1, 'center');
    T(player.speed >= SHIFT_SPEED ? '2' : '1', x + w / 2, gy + 10, DASH_ON, 2, 'center');

    // Sound toggle (click): SOUND, then speaker + ON, or crossed speaker + OFF.
    ctx.strokeStyle = '#2f5a24'; ctx.strokeRect(x + 6.5, SOUND_Y + 0.5, w - 13, SOUND_H - 1);
    T('SOUND', x + w / 2, SOUND_Y + 2, '#8a8f99', 1, 'center');
    drawSpeaker(x + 9, SOUND_Y + 9, Sound.muted);
    T(Sound.muted ? 'OFF' : 'ON', x + 24, SOUND_Y + 10, Sound.muted ? '#ff6b6b' : '#3ccf4e');
  }

  function drawOverlay() {
    if (state === 'title') drawTitle();
    else if (state === 'pause') drawPause();
    else if (state === 'over') drawOver();
    else {
      if (banner && (banner.t > 30 || (frame >> 3) & 1)) {
        T('ZONE', 128 + 1, 51, P.a, 1, 'center');
        T('ZONE', 128, 50, P.f, 1, 'center');
        T(banner.text, 128 + 2, 60 + 2, P.a, 2, 'center');
        T(banner.text, 128, 60, P.e, 2, 'center');
      }
      if (fuel > 0 && fuel < 25 && (frame >> 4) & 1) {
        T('LOW FUEL', 128 + 2, 96 + 2, P.a, 3, 'center');
        T('LOW FUEL', 128, 96, P.l, 3, 'center');
        T('BUMP A FUEL TRUCK', 128 + 1, 116 + 1, P.a, 1, 'center');
        T('BUMP A FUEL TRUCK', 128, 116, P.f, 1, 'center');
      }
    }
  }

  function drawWorld(camR) {
    for (let sy = 0; sy < PLAY_H; sy++) {
      const wy = camR + (PLAYER_SY - sy), rd = roadAt(wy);
      if (sandEdge(wy, 0) < 0) {
        drawRow(sy, wy, rd, featureZone(wy, Math.floor(wy / 32)), groundAt(wy));
        continue;
      }
      // Near a desert edge: draw the row as the non-desert zone, then the desert over the
      // stretches of the row the sand front has reached.
      let sand = -1, other = -1;
      const runs = [];
      for (let x = 0; x < W; x += 2) {
        const z = sandEdge(wy, x);
        if (z === DESERT) { sand = z; if (runs.length && runs[runs.length - 1][1] === x) runs[runs.length - 1][1] = x + 2; else runs.push([x, x + 2]); }
        else other = z;
      }
      if (other >= 0) drawRow(sy, wy, rd, other, ZONES[other].ground);
      if (sand < 0) continue;
      ctx.save();
      ctx.beginPath();
      runs.forEach(([a, b]) => ctx.rect(a, sy, b - a, 1));
      ctx.clip();
      drawRow(sy, wy, rd, DESERT, ZONES[DESERT].ground);
      ctx.restore();
    }
  }

  function drawRow(sy, wy, rd, z, ground) {
    const zone = ZONES[z], l = Math.round(rd.l), r = Math.round(rd.r);
    ctx.fillStyle = ground;
    ctx.fillRect(0, sy, W, 1);
    const hx = Math.imul(wy, 2654435761) >>> 24;
    if (zone.speck && hx < 60) { ctx.fillStyle = zone.speck; ctx.fillRect((hx * 7) % W, sy, 2, 1); }
    if ((z === GREEN || z === TOWN) && hx < 5) { ctx.fillStyle = P.m; ctx.fillRect((hx * 53) % W, sy, 1, 1); }
    if (z === TOWN) {
      // Sidewalks along both curbs, with paving joints.
      ctx.fillStyle = wy % 8 === 0 ? '#a8a49a' : '#c8c4b8';
      ctx.fillRect(l - 4 - SIDEWALK, sy, SIDEWALK, 1); ctx.fillRect(r + 4, sy, SIDEWALK, 1);
    }
    const ty = ((-Math.floor(wy)) % 256 + 256) % 256;
    if (z === CANYON) {
      // Wind-swept sand contours and pebbles on the canyon floor.
      ctx.drawImage(S.canyonFloor, 0, ty, W, 1, 0, sy, W, 1);
    }

    if (z === DESERT) {
      // Rippled dunes, dark gravel shoulders with an orange sand edge, cracked asphalt, orange dashes.
      ctx.drawImage(S.duneSand, 0, ty, W, 1, 0, sy, W, 1);
      const sw = GRAVEL + 4, gl = l - sw;
      ctx.fillStyle = '#3a2e2a';
      ctx.fillRect(gl, sy, sw, 1); ctx.fillRect(r, sy, sw, 1);
      ctx.fillStyle = hx & 1 ? '#b0703a' : '#6e5446';
      ctx.fillRect(gl + hx % sw, sy, 1, 1); ctx.fillRect(r + (hx >> 3) % sw, sy, 1, 1);
      ctx.fillStyle = '#d8742a';
      ctx.fillRect(gl - 1 - (hx & 1), sy, 2, 1); ctx.fillRect(r + sw - 1 + (hx >> 1 & 1), sy, 2, 1);
      ctx.fillStyle = '#4a4244';
      ctx.fillRect(l, sy, r - l, 1);
      ctx.drawImage(S.roadCracks, 0, ty, r - l, 1, l, sy, r - l, 1);
      ctx.fillStyle = '#e0a040';
      if (Math.floor(wy / 14) % 2 === 0) ctx.fillRect(Math.round(rd.c) - 1, sy, 3, 1);
    } else {
      ctx.fillStyle = CURB[Math.floor(wy / 8) & 1];
      ctx.fillRect(l - 4, sy, 4, 1); ctx.fillRect(r, sy, 4, 1);
      ctx.fillStyle = ROAD;
      ctx.fillRect(l, sy, r - l, 1);
      ctx.fillStyle = LINE;
      ctx.fillRect(l + 2, sy, 1, 1); ctx.fillRect(r - 3, sy, 1, 1);
      if (Math.floor(wy / 14) % 2 === 0) ctx.fillRect(Math.round(rd.c) - 1, sy, 2, 1);
    }
    if (wy >= START_Y && wy < START_Y + 12) {
      // Checkered start line just ahead of the car's spawn point.
      const odd = Math.floor(wy / 4) & 1;
      for (let x = l; x < r; x += 4) {
        ctx.fillStyle = ((Math.floor(x / 4) + odd) & 1) ? '#f4f1e8' : '#161a2e';
        ctx.fillRect(x, sy, Math.min(4, r - x), 1);
      }
    }
  }

  function drawScenery(camR) {
    const k0 = Math.floor((camR - (PLAY_H - PLAYER_SY) - 10) / CHUNK);
    const k1 = Math.floor((camR + PLAYER_SY + 40) / CHUNK);
    // Far (top of screen) first so nearer objects overlap them.
    for (let k = k1; k >= k0; k--) {
      const wy = k * CHUNK, sy = PLAYER_SY - (wy - camR);
      const rd = roadAt(wy), zk = featureZone(wy, k), r = rngFor(k + 7000000);
      for (let side = -1; side <= 1; side += 2) {
        const roll = r(), pos = r(), kind = r();
        const ze = sandEdge(wy, side < 0 ? rd.l - 20 : rd.r + 20), z = ze >= 0 ? ze : zk;
        const pad = z === TOWN ? 5 + SIDEWALK : z === DESERT ? 7 + GRAVEL : 5;
        const edge = side < 0 ? rd.l - pad : rd.r + pad;
        const outer = side < 0 ? edge : W - edge;
        if (z === TOWN) {
          // Houses every third block (the two sides offset), on the sidewalk with a tree or two
          // behind; the blocks between are a bunch of trees at mixed depths. Items may run off the
          // screen edge as long as half of them shows; higher ones are drawn first.
          const items = [];
          const add = (spr, off, dy) => { if (off + spr.width / 2 <= outer) items.push({ spr, off, dy }); };
          const tree = () => S.trees[Math.floor(r() * S.trees.length)];
          if ((k + (side > 0 ? 1 : 0)) % 3 === 0) {
            const set = side < 0 ? S.houseL : S.houseR, spr = set[Math.floor(kind * set.length)];
            if (spr.width + 1 <= outer) items.push({ spr, off: -1, dy: 0 });
            if (r() < 0.6) add(tree(), spr.width + 2 + r() * 8, Math.round(r() * 10) - 8);
          } else {
            for (let t = 0; t < 4; t++) {
              if (r() > (t < 2 ? 0.85 : 0.5)) continue;
              add(tree(), 2 + t * 13 + r() * 6, Math.round(r() * 16) - 8);
            }
          }
          items.sort((a, b) => a.dy - b.dy);
          for (const it of items) {
            const sx = Math.round(side < 0 ? edge - it.off - it.spr.width : edge + it.off);
            ctx.drawImage(it.spr, sx, sy - it.spr.height + it.dy);
          }
          continue;
        }
        if (roll > (z === GREEN ? 0.75 : z === CANYON ? 0.6 : 0.55)) continue;
        const pick = arr => arr[Math.floor(kind * 1000) % arr.length];
        let spr;
        if (z === GREEN) {
          spr = kind < 0.15 ? pick(side < 0 ? S.houseL : S.houseR) : pick(S.trees);
        } else if (z === CANYON) {
          // Red-rock mesas and buttes, boulders and loose rocks — no plants.
          spr = kind < 0.5 ? pick(S.mesa) : kind < 0.8 ? S.boulder : S.rock;
        } else {
          spr = kind < 0.7 ? pick(S.cactus) : S.rock;
        }
        const limit = outer - 2;
        if (limit < spr.width + 2) continue;
        // Scenery scatters across the verge.
        const off = 2 + pos * (limit - spr.width - 2);
        const sx = Math.round(side < 0 ? edge - off - spr.width : edge + off);
        if (ze >= 0 && sandEdge(wy, sx + spr.width / 2) !== z) continue; // other side of the sand front
        ctx.drawImage(spr, sx, sy - spr.height);
      }
    }
  }

  // Soft drop shadows for every vehicle, tucked 1px down-right (light from the top-left, like the
  // scenery). All drawn before any vehicle, so a shadow never lands on top of another car.
  const shadowCache = new Map();
  function shadowOf(spr) {
    let c = shadowCache.get(spr);
    if (!c) {
      c = document.createElement('canvas');
      c.width = spr.width; c.height = spr.height;
      const g = c.getContext('2d');
      g.drawImage(spr, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = 'rgba(10,8,20,0.35)';
      g.fillRect(0, 0, c.width, c.height);
      shadowCache.set(spr, c);
    }
    return c;
  }
  function drawShadows(sy) {
    if (state !== 'title') {
      for (const r of rivals) {
        if (r.fade) continue;
        const spr = spriteFor(r);
        ctx.drawImage(shadowOf(spr), Math.round(r.x - spr.width / 2) + 1, Math.round(sy(r.y)) - (spr.height >> 1) + 1);
      }
    }
    const p = player;
    if (!p || p.state === 'boom' || playerBlinkOff()) return;
    ctx.save();
    ctx.translate(Math.round(p.x) + 1, PLAYER_SY + 1);
    if (p.yaw) ctx.rotate(p.yaw);
    ctx.drawImage(shadowOf(carSprite()), -7, -11);
    ctx.restore();
  }

  const playerBlinkOff = () => player.inv > 0 && (frame >> 2) & 1;

  function drawPlayer() {
    const p = player;
    if (p.state === 'boom' || playerBlinkOff()) return;
    ctx.save();
    ctx.translate(Math.round(p.x), PLAYER_SY);
    if (p.yaw) ctx.rotate(p.yaw);
    ctx.drawImage(carSprite(), -7, -11);
    if (p.damage >= 1) {
      // Dents and scrapes.
      ctx.fillStyle = '#16233f';
      ctx.fillRect(-5, -6, 2, 1); ctx.fillRect(3, 3, 2, 2); ctx.fillRect(-4, 6, 2, 1);
      ctx.fillStyle = '#b8c8e0';
      ctx.fillRect(-4, 1, 3, 1); ctx.fillRect(2, -2, 2, 1);
    }
    if (p.damage >= 2) {
      // Crumpled nose and a cracked windshield.
      ctx.fillStyle = '#16233f';
      ctx.fillRect(-5, -10, 3, 2); ctx.fillRect(2, -9, 3, 2); ctx.fillRect(-1, -11, 2, 1);
      ctx.fillStyle = '#e8eef8';
      ctx.fillRect(-2, -5, 1, 1); ctx.fillRect(-1, -4, 1, 1); ctx.fillRect(0, -5, 1, 1); ctx.fillRect(1, -3, 2, 1);
    }
    ctx.restore();
  }

  function drawHUD() {
    const y1 = 3, y2 = 11;
    ctx.fillStyle = P.a; ctx.fillRect(0, 0, CW, HUD_H);
    ctx.fillStyle = P.k; ctx.fillRect(0, HUD_H - 2, CW, 1);
    ctx.fillStyle = P.d; ctx.fillRect(0, HUD_H - 1, CW, 1);

    // Logo on the left, score block right-aligned.
    T('RETRO RUSH', 5, 4, LOGO, 2);

    // Each line is laid out from the right edge leftwards; gap = space before the next piece.
    const line = (y, ...pieces) => {
      let x = CW - 4;
      for (const [text, color, gap] of pieces) x -= T(text, x, y, color, 1, 'right') + gap;
    };
    line(y1,
      [String(Math.max(hi, Math.floor(score))).padStart(7, '0'), P.f, 4], ['HI', P.p, 9],
      [String(Math.floor(score)).padStart(7, '0'), P.f, 3], ['SCORE', P.p, 0]);
    line(y2, [(player.y * M_PER_PX / 1000).toFixed(1) + ' KM', P.f, 6], ['DISTANCE', P.p, 0]);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(26,16,48,0.8)'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = P.d; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillStyle = P.e; ctx.fillRect(x, y + 2, w, 1); ctx.fillRect(x, y + h - 3, w, 1);
  }

  function drawTitle() {
    panel(24, 22, 208, 170);
    T('RETRO', 128, 34, LOGO, 4, 'center');
    T('RUSH', 128, 58, LOGO, 4, 'center');
    T('- LIFE IS A HIGHWAY -', 128, 84, P.e, 1, 'center');
    // Car picker: the chosen car framed at full brightness, the others dimmed.
    S.playerCars.forEach((c, i) => {
      const cx = 128 + (i - carIdx) * 40, sel = i === carIdx;
      if (Math.abs(cx - 128) > 80) return;
      if (sel) { ctx.fillStyle = P.e; ctx.fillRect(cx - 13, 95, 26, 1); ctx.fillRect(cx - 13, 140, 26, 1); ctx.fillRect(cx - 13, 95, 1, 46); ctx.fillRect(cx + 12, 95, 1, 46); }
      ctx.globalAlpha = sel ? 1 : 0.4;
      ctx.drawImage(c.spr, cx - (sel ? 14 : 7), sel ? 96 : 107, sel ? 28 : 14, sel ? 44 : 22);
      ctx.globalAlpha = 1;
    });
    ctx.fillStyle = P.f;
    for (let i = 0; i < 4; i++) { ctx.fillRect(101 + i, 117 - i, 1, 1 + i * 2); ctx.fillRect(155 - i, 117 - i, 1, 1 + i * 2); }
    T(S.playerCars[carIdx].name, 128, 146, P.m, 1, 'center');
    if ((frame >> 5) & 1) T('LEFT/RIGHT CAR - ENTER START', 128, 158, P.f, 1, 'center');
    T('UP GAS  DOWN BRAKE  L/R STEER', 128, 172, P.p, 1, 'center');
    T('P PAUSE  M MUTE', 128, 181, P.p, 1, 'center');
  }

  function drawPause() {
    panel(64, 80, 128, 50);
    T('PAUSED', 128, 92, P.e, 2, 'center');
    T('P TO RESUME', 128, 112, P.f, 1, 'center');
  }

  function drawOver() {
    panel(36, 50, 184, 110);
    T('OUT OF FUEL', 129, 63, P.a, 2, 'center');
    T('OUT OF FUEL', 128, 62, P.l, 2, 'center');
    T('SCORE ' + Math.floor(score), 128, 84, P.f, 1, 'center');
    T('DISTANCE ' + (player.y * M_PER_PX / 1000).toFixed(1) + ' KM', 128, 96, P.f, 1, 'center');
    T('HI ' + hi, 128, 108, P.p, 1, 'center');
    if (newHi && (frame >> 3) & 1) T('NEW HIGH SCORE!', 128, 122, P.m, 1, 'center');
    if (overT > 40 && (frame >> 5) & 1) T('PRESS ENTER OR UP', 128, 142, P.e, 1, 'center');
  }

  // ---------- loop ----------
  newRun();
  let last = performance.now(), acc = 0;
  const DT = 1000 / 60;
  function loop(now) {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= DT) { update(); acc -= DT; }
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
