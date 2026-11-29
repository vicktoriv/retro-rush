// Retro Rush — all sound is synthesized with the Web Audio API (no audio files).
const Sound = (() => {
  let ac = null, master, music, sfx, eng, engGain, engFilt, noise;
  let muted = false, musicOn = false, step = 0, nextT = 0, timer = null;
  const VOL = 0.5;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  // Browsers only allow audio after a user gesture, so this runs on the first keypress.
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : VOL; master.connect(ac.destination);
    music = ac.createGain(); music.gain.value = 0.3; music.connect(master);
    sfx = ac.createGain(); sfx.gain.value = 0.9; sfx.connect(master);

    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    eng = ac.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 45;
    engFilt = ac.createBiquadFilter(); engFilt.type = 'lowpass'; engFilt.frequency.value = 400;
    engGain = ac.createGain(); engGain.gain.value = 0;
    eng.connect(engFilt).connect(engGain).connect(sfx);
    eng.start();
  }

  function tone(freq, t, dur, type, vol, dest, slideTo) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest || sfx);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function burst(t, dur, vol, filterType, freq, dest) {
    const s = ac.createBufferSource(); s.buffer = noise;
    const f = ac.createBiquadFilter(); f.type = filterType; f.frequency.value = freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(dest || sfx);
    s.start(t); s.stop(t + dur + 0.02);
  }

  // Panned bus for a pass-by, so a vehicle on your left sounds on the left.
  function sideBus(pan) {
    if (!ac.createStereoPanner) return sfx;
    const p = ac.createStereoPanner(); p.pan.value = pan; p.connect(sfx);
    return p;
  }

  // Pass-by envelope: starts faint and swells over `lead` seconds as the vehicle approaches, peaks as it draws
  // level, then fades over `tail` seconds as it drives off.
  function swell(param, t, lead, tail, vol) {
    param.setValueAtTime(vol * 0.06, t);
    param.exponentialRampToValueAtTime(vol, t + lead);
    param.exponentialRampToValueAtTime(0.0001, t + lead + tail);
  }

  // Siren cycling through `freqs` every `seg` seconds, stepped (hi-lo) or swept (yelp).
  function passSiren(freqs, seg, sweep, t, lead, tail, vol, dest) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(freqs[0] * 1.06, t);
    for (let i = 1, dt = seg; dt < lead + tail; i++, dt += seg) {
      const f = freqs[i % freqs.length] * (dt > lead ? 0.86 : 1.06);
      if (sweep) o.frequency.linearRampToValueAtTime(f, t + dt);
      else o.frequency.setValueAtTime(f, t + dt);
    }
    swell(g.gain, t, lead, tail, vol);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + lead + tail + 0.05);
  }

  // Vehicles near you each get one looping engine voice, kept alive for as long as they stay
  // close. diesel: low growl + road roar chugging with the firing pulse (trucks, buses, tankers);
  // racer: screaming high-rev engine with a buzzy pulse and air whoosh (speeders, rival racers).
  const VOICE = {
    diesel: { lp: 650, lfo: 12, depth: 0.35, oscs: [[55, 0.55], [110, 0.35], [165, 0.12]], nf: ['lowpass', 500], nv: 0.7 },
    racer: { lp: 3000, lfo: 34, depth: 0.2, oscs: [[260, 0.3], [390, 0.1]], nf: ['bandpass', 1600], nv: 1.0 },
  };
  const voices = new Map();
  function engineVoice(kind) {
    const k = VOICE[kind];
    const out = ac.createGain(); out.gain.value = 0.0001;
    const pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = k.lp;
    const chug = ac.createGain(); chug.gain.value = 1 - k.depth;
    const lfo = ac.createOscillator(), depth = ac.createGain();
    lfo.type = 'square'; lfo.frequency.value = k.lfo; depth.gain.value = k.depth;
    lfo.connect(depth).connect(chug.gain);
    lp.connect(chug).connect(out);
    if (pan) out.connect(pan).connect(sfx); else out.connect(sfx);
    const oscs = k.oscs.map(([f, v]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; o.base = f; g.gain.value = v;
      o.connect(g).connect(lp); o.start();
      return o;
    });
    const n = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain();
    n.buffer = noise; n.loop = true; nf.type = k.nf[0]; nf.frequency.value = k.nf[1]; ng.gain.value = k.nv;
    n.connect(nf).connect(ng).connect(lp); n.start(); lfo.start();
    return { out, pan, oscs, lfo, lfoBase: k.lfo, srcs: [...oscs, n, lfo] };
  }

  // A blast of a two-note air horn, dropping in pitch at the end.
  function airHorn(t, len, dest) {
    const lp = ac.createBiquadFilter(), g = ac.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 1800;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.32, t + 0.04);
    g.gain.setValueAtTime(0.32, t + len * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    lp.connect(g).connect(dest);
    for (const f of [155, 196]) {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t);
      o.frequency.setValueAtTime(f, t + len * 0.6);
      o.frequency.linearRampToValueAtTime(f * 0.9, t + len);
      o.connect(lp); o.start(t); o.stop(t + len + 0.05);
    }
  }

  // Dip the music while something loud goes by.
  function duck(t, len) {
    music.gain.setTargetAtTime(0.12, t, 0.1);
    music.gain.setTargetAtTime(0.3, t + len, 0.3);
  }

  // Original chiptune loop: i–VI–III–VII in A minor, 8th notes at 150 BPM.
  const STEP = 60 / 150 / 2;
  const BASS = [45, 41, 48, 43];
  const BASS_PAT = [0, 0, 12, 0, 0, 12, 0, 7];
  const LEAD = [
    69, 0, 72, 76, 74, 72, 69, 0,
    65, 0, 69, 72, 77, 76, 72, 0,
    67, 0, 72, 76, 79, 77, 76, 72,
    74, 0, 71, 67, 74, 76, 74, 0,
  ];

  function schedule() {
    while (nextT < ac.currentTime + 0.12) {
      const bar = Math.floor(step / 8) % 4, s = step % 8;
      tone(mtof(BASS[bar] + BASS_PAT[s]), nextT, STEP * 0.9, 'triangle', 0.5, music);
      const n = LEAD[step];
      if (n) tone(mtof(n), nextT, STEP * 0.8, 'square', 0.12, music);
      if (s % 4 === 0) tone(150, nextT, 0.12, 'sine', 0.6, music, 40);
      if (s % 2 === 1) burst(nextT, 0.04, 0.12, 'highpass', 7000, music);
      nextT += STEP;
      step = (step + 1) % LEAD.length;
    }
  }

  function seq(notes, gap, dur, type, vol) {
    if (!ac) return;
    const t = ac.currentTime;
    notes.forEach((n, i) => tone(mtof(n), t + i * gap, dur, type, vol));
  }

  return {
    init,
    startMusic() {
      if (!ac || musicOn) return;
      musicOn = true; step = 0; nextT = ac.currentTime + 0.05;
      timer = setInterval(schedule, 25);
    },
    stopMusic() { musicOn = false; clearInterval(timer); },
    engine(speed, on) {
      if (!ac) return;
      const t = ac.currentTime;
      engGain.gain.setTargetAtTime(on ? 0.05 + speed / 400 * 0.05 : 0, t, 0.05);
      eng.frequency.setTargetAtTime(40 + speed * 0.32, t, 0.05);
      engFilt.frequency.setTargetAtTime(300 + speed * 2, t, 0.05);
    },
    crash() {
      if (!ac) return;
      const t = ac.currentTime;
      burst(t, 0.7, 0.9, 'lowpass', 1000);
      tone(180, t, 0.5, 'square', 0.25, sfx, 30);
    },
    hit() {
      if (!ac) return;
      const t = ac.currentTime;
      burst(t, 0.3, 0.6, 'lowpass', 800);
      tone(140, t, 0.25, 'square', 0.15, sfx, 50);
    },
    // A vehicle about to draw level with you in `lead` seconds. pan: -1 left .. 1 right.
    // Trucks, buses, tankers, speeders and racers are handled by nearby() instead.
    passBy(type, pan, lead) {
      if (!ac) return;
      const t = ac.currentTime, d = sideBus(pan);
      if (type === 'ambulance') {
        passSiren([960, 770], 0.3, false, t, lead, 2.0, 0.2, d);
        duck(t, lead + 1.8);
      } else if (type === 'police') {
        passSiren([700, 1500], 0.2, true, t, lead, 2.0, 0.18, d);
        duck(t, lead + 1.8);
      } else if (type === 'repair') {
        // Tow truck: the hook chain rattling as it draws level (its engine is a nearby() voice).
        for (let i = 0; i < 10; i++) tone(1300 + (i % 2) * 400, t + lead * 0.6 + i * 0.1, 0.06, 'triangle', 0.25, d);
      } else if (type === 'bike' && Math.random() < 0.4) {
        // Moped: a quick little "meep meep" as it draws level, now and then.
        const b = t + Math.max(0, lead - 0.4);
        tone(1250, b, 0.09, 'square', 0.12, d);
        tone(1250, b + 0.14, 0.12, 'square', 0.12, d);
      }
    },
    // Sync the engine voices: list of { key, kind, vol, pan, pitch } for each vehicle in range.
    // Voices not in the list fade out and stop.
    nearby(list) {
      if (!ac) return;
      const t = ac.currentTime, seen = new Set();
      for (const v of list) {
        seen.add(v.key);
        let h = voices.get(v.key);
        if (!h) voices.set(v.key, h = engineVoice(v.kind));
        h.out.gain.setTargetAtTime(Math.max(0.0001, v.vol), t, 0.08);
        if (h.pan) h.pan.pan.setTargetAtTime(v.pan, t, 0.08);
        for (const o of h.oscs) o.frequency.setTargetAtTime(o.base * v.pitch, t, 0.15);
        h.lfo.frequency.setTargetAtTime(h.lfoBase * v.pitch, t, 0.15);
      }
      for (const [k, h] of voices) {
        if (seen.has(k)) continue;
        h.out.gain.setTargetAtTime(0.0001, t, 0.15);
        for (const s of h.srcs) s.stop(t + 1);
        voices.delete(k);
      }
    },
    // Fuel tanker's "honk-honk", so you know fuel is coming.
    fuelHorn(pan) {
      if (!ac) return;
      const t = ac.currentTime, d = sideBus(pan);
      airHorn(t, 0.35, d);
      airHorn(t + 0.5, 0.7, d);
    },
    // Wooden knock for a bump: a short hollow tok with a click on top.
    knock() {
      if (!ac) return;
      const t = ac.currentTime;
      tone(820, t, 0.09, 'sine', 0.6, sfx, 600);
      tone(1270, t, 0.05, 'triangle', 0.3, sfx);
      burst(t, 0.02, 0.5, 'bandpass', 2500);
    },
    skid() { if (ac) burst(ac.currentTime, 0.25, 0.35, 'bandpass', 2200); },
    pickup() { seq([72, 76, 79, 84], 0.05, 0.08, 'square', 0.18); },
    repair() { seq([60, 67, 72, 76, 79], 0.06, 0.1, 'triangle', 0.25); },
    pass() { seq([88], 0, 0.04, 'square', 0.05); },
    horn() { seq([64, 68], 0, 0.22, 'square', 0.07); },
    lowFuel() { seq([81], 0, 0.08, 'square', 0.08); },
    zone() { seq([67, 72, 79], 0.08, 0.12, 'square', 0.12); },
    start() { seq([60, 64, 67, 72], 0.07, 0.1, 'square', 0.15); },
    gameOver() { seq([67, 63, 60, 55], 0.18, 0.25, 'triangle', 0.4); },
    toggleMute() {
      muted = !muted;
      if (ac) master.gain.setValueAtTime(muted ? 0 : VOL, ac.currentTime);
      return muted;
    },
    get muted() { return muted; },
  };
})();
