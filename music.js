// =====================================================================
//  Music, played live by the browser: no recordings, nothing to download.
//  "Slow canon" is Pachelbel's Canon in D (public domain) in a new
//  arrangement; everything else was written for this site.
//
//  A tune is a function: bar number -> { beats, notes }, where a note is
//  [beat, instrument, pitch (60 = middle C), length in beats, loudness 0-1].
// =====================================================================
const Music = (() => {
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);

  // ---------- Tunes ----------
  function lofi(n) {
    const [bass, ...chord] = [
      [38, 53, 57, 60, 64], [43, 53, 57, 59, 64], [36, 52, 55, 59, 62], [45, 55, 59, 60, 64],
      [41, 57, 60, 64, 67], [40, 55, 59, 62, 64], [38, 53, 57, 60, 64], [43, 53, 57, 60, 62],
    ][n % 8];
    const phrases = [
      [[0.5, 76, 0.5], [1, 74, 0.5], [1.5, 72, 1], [3, 69, 0.5], [3.5, 72, 0.5], [4.5, 71, 1], [6, 69, 1.5]],
      [[0.5, 67, 0.5], [1, 71, 0.5], [1.5, 74, 1.5], [4, 72, 0.5], [4.5, 71, 0.5], [5, 67, 1], [6.5, 64, 1]],
      [[0, 72, 0.5], [0.5, 76, 1], [2, 79, 1], [3, 76, 0.5], [4, 74, 1.5], [6, 71, 1.5]],
      [[0.5, 69, 0.5], [1, 72, 0.5], [1.5, 77, 1], [3, 76, 1], [4.5, 74, 0.5], [5, 72, 0.5], [5.5, 69, 2]],
    ];
    const round = Math.floor(n / 8), notes = [];
    const swing = (b) => (b % 1 ? b + 0.09 : b);
    chord.forEach((p, i) => {
      notes.push([i * 0.02, "keys", p, 1.9, 0.5]);
      notes.push([(n % 2 ? 1.59 : 2.59) + i * 0.02, "keys", p, 1.2, 0.34]);
    });
    notes.push([0, "bass", bass, 1.5, 0.8], [2.59, "bass", bass + (n % 2 ? 7 : 0), 1.1, 0.6]);
    if (n >= 2) {
      notes.push([0, "kick", 0, 1, 0.8], [2.59, "kick", 0, 1, 0.6], [1, "snare", 0, 1, 0.5], [3, "snare", 0, 1, 0.55]);
      if (n % 4 === 3) notes.push([3.59, "snare", 0, 1, 0.2]);
      for (let b = 0; b < 4; b += 0.5) notes.push([swing(b), "hat", 0, 1, b % 1 ? 0.22 : 0.34]);
    }
    // the melody rests now and then, so it never wears out
    const k = Math.floor((n % 8) / 2);
    if (round % 3 !== 0 || k > 1) phrases[k].forEach(([b, p, l]) => {
      if (Math.floor(b / 4) === n % 2) notes.push([swing(b % 4), "box", p, l, 0.34]);
    });
    return { beats: 4, notes };
  }

  function chip(n) {
    const roots = [48, 45, 41, 43, 48, 45, 50, 43, 41, 43, 40, 45, 50, 43, 48, 48];
    const minor = new Set([1, 5, 6, 10, 11, 12]);
    const tune = [
      [72, 0, 76, 0, 79, 0, 76, 72], [69, 0, 72, 0, 76, 0, 72, 69], [69, 72, 77, 0, 76, 0, 72, 0], [74, 0, 71, 0, 67, 0, 0, 0],
      [72, 0, 76, 0, 79, 0, 84, 0], [81, 0, 79, 0, 76, 0, 72, 0], [74, 77, 76, 0, 74, 0, 72, 0], [71, 0, 74, 0, 79, 0, 0, 0],
      [81, 0, 79, 81, 0, 77, 0, 0], [79, 0, 77, 79, 0, 74, 0, 0], [76, 0, 74, 76, 0, 71, 0, 0], [72, 0, 71, 72, 0, 69, 0, 0],
      [74, 0, 76, 0, 77, 0, 81, 0], [79, 0, 77, 0, 74, 0, 71, 0], [72, 0, 76, 0, 72, 0, 0, 0], [0, 0, 0, 0, 67, 69, 71, 0],
    ];
    const i = n % 16, root = roots[i], third = minor.has(i) ? 3 : 4, notes = [];
    if (n >= 2) tune[i].forEach((p, k) => {
      if (!p) return;
      let hold = 1;
      while (hold < 3 && tune[i][k + hold] === 0) hold++;
      notes.push([k / 2, "square", p, hold / 2 - 0.08, 0.5]);
    });
    for (let k = 0; k < 8; k++) {
      notes.push([k / 2, "triangle", root + (k % 2 ? 12 : 0), 0.4, 0.8]);
      notes.push([k / 2 + 0.25, "square", root + 12 + [0, third, 7, 12][k % 4], 0.2, 0.16]);
      if (n >= 4) notes.push([k / 2, "hat", 0, 1, k % 4 === 2 ? 0.4 : 0.16]);
    }
    return { beats: 4, notes };
  }

  // eight chords, two beats each and two to a bar; every round the right hand does something new
  function canon(n) {
    const roots = [38, 45, 47, 42, 43, 38, 43, 45], minor = [0, 0, 1, 1, 0, 0, 0, 0];
    const high = [78, 76, 74, 73, 71, 69, 71, 73], low = [74, 73, 71, 69, 67, 66, 67, 69];
    const strings = [[57, 62, 66], [57, 61, 64], [59, 62, 66], [57, 61, 66], [59, 62, 67], [57, 62, 66], [55, 59, 62], [57, 61, 64]];
    const pairs = [[74, 78], [81, 79], [78, 74], [78, 76], [74, 71], [74, 81], [79, 83], [81, 79]];
    const wide = [[78, 74], [76, 73], [74, 78], [81, 69], [71, 67], [69, 66], [62, 74], [74, 73]];
    const flow = [[81, 78, 79], [81, 76, 78], [78, 74, 76], [78, 73, 74], [74, 71, 73], [74, 69, 71], [71, 74, 71], [73, 76, 73]];
    const v = Math.floor(n / 4) % 8, notes = [];
    [0, 1].forEach((half) => {
      const i = (n % 4) * 2 + half, r = roots[i], at = half * 2, soft = v === 0 ? 0.4 : 0.34;
      [r, r + 7, r + 12, r + (minor[i] ? 15 : 16)].forEach((p, k) => notes.push([at + k / 2, "piano", p, 2.2 - k / 2, k ? soft * 0.8 : soft]));
      if (v > 1) strings[i].forEach((p) => notes.push([at, "strings", p, 2, v > 4 ? 0.5 : 0.36]));
      if (v === 1 || v === 7) notes.push([at, "piano", high[i], 2.3, 0.56]);
      if (v === 2) notes.push([at, "piano", high[i], 2.3, 0.58], [at, "piano", low[i], 2.3, 0.4]);
      if (v === 3) pairs[i].forEach((p, k) => notes.push([at + k, "piano", p, 1.3, 0.55]));
      if (v === 4) wide[i].forEach((p, k) => notes.push([at + k, "piano", p, 1.3, 0.58]));
      if (v === 5) flow[i].forEach((p, k) => notes.push([at + [0, 1, 1.5][k], "piano", p, 1.1, k ? 0.46 : 0.6]));
      if (v === 6) notes.push([at, "box", high[i] + 12, 2, 0.4], [at + 1, "box", low[i] + 12, 1.5, 0.26]);
      if (v === 7) notes.push([at + 1, "box", low[i] + 12, 1.5, 0.2]);
    });
    return { beats: 4, notes };
  }

  // a slow song in F
  function ballad(n) {
    const chords = [[46, 58, 62, 65, 69], [48, 60, 64, 67, 70], [45, 57, 60, 64, 67], [50, 57, 62, 65, 69], [43, 58, 62, 65, 67], [48, 58, 60, 64, 67], [41, 57, 60, 65, 69], [41, 57, 60, 65, 67]];
    const song = [
      [[0, 74, 1.5], [1.5, 72, 0.5], [2, 69, 1], [3, 72, 1]], [[0, 72, 0.5], [0.5, 74, 0.5], [1, 76, 1], [2, 67, 2]],
      [[0, 72, 1.5], [1.5, 69, 0.5], [2, 64, 1], [3, 67, 1]], [[0, 69, 3], [3, 65, 0.5], [3.5, 67, 0.5]],
      [[0, 70, 1.5], [1.5, 69, 0.5], [2, 67, 1], [3, 74, 1]], [[0, 72, 1.5], [1.5, 70, 0.5], [2, 67, 1], [3, 64, 1]],
      [[0, 65, 0.5], [0.5, 67, 0.5], [1, 69, 1], [2, 72, 2]], [[0, 69, 3], [3, 72, 1]],
      [[0, 77, 1.5], [1.5, 76, 0.5], [2, 74, 1], [3, 72, 1]], [[0, 76, 1.5], [1.5, 74, 0.5], [2, 72, 1], [3, 67, 1]],
      [[0, 72, 0.5], [0.5, 74, 0.5], [1, 76, 1], [2, 79, 1], [3, 76, 1]], [[0, 77, 2], [2, 74, 1], [3, 69, 1]],
      [[0, 70, 1], [1, 74, 1], [2, 77, 1.5], [3.5, 76, 0.5]], [[0, 76, 1], [1, 74, 0.5], [1.5, 72, 0.5], [2, 70, 1], [3, 67, 1]],
      [[0, 69, 1.5], [1.5, 67, 0.5], [2, 65, 2]], [],
    ];
    const [bass, ...chord] = chords[n % 8], notes = [];
    notes.push([0, "piano", bass, 4, 0.42]);
    [0, 1, 2, 3, 2, 1, 2].forEach((c, k) => notes.push([0.5 + k / 2, "piano", chord[c], 1.6, 0.24]));
    if (n > 1) chord.slice(0, 3).forEach((p) => notes.push([0, "strings", p, 4, n > 7 ? 0.46 : 0.32]));
    song[n % 16].forEach(([b, p, l]) => {
      notes.push([b, "piano", p, l + 0.4, 0.58]);
      if (n > 7 && l >= 1) notes.push([b, "box", p + 12, l, 0.14]);
    });
    return { beats: 4, notes };
  }

  const TUNES = {
    lofi: { name: "Rooftop lo-fi", bpm: 74, room: 0.16, gain: 0.5, bar: lofi },
    chip: { name: "8-bit stroll", bpm: 108, room: 0.08, gain: 1, bar: chip },
    canon: { name: "Slow canon", bpm: 66, room: 0.4, gain: 1, bar: canon },
    evening: { name: "Evening", bpm: 66, room: 0.45, gain: 1, bar: (n) => (n % 48 < 16 ? ballad(n % 48) : canon(n % 48 - 16)) },
  };

  // ---------- Instruments ----------
  // [partial, loudness, how long it rings]
  const BODY = {
    piano: { ring: 3.4, touch: 0.006, parts: [[1, 1, 1], [2.001, 0.42, 0.7], [3.004, 0.2, 0.5], [4.01, 0.1, 0.38], [5.02, 0.05, 0.3], [6.03, 0.025, 0.22], [1.0012, 0.4, 1.3]] },
    keys: { ring: 2.4, touch: 0.004, parts: [[1, 1, 1], [2, 0.16, 0.8], [3, 0.1, 0.4], [7.1, 0.035, 0.08], [1.002, 0.3, 1]] },
    box: { ring: 2, touch: 0.002, parts: [[1, 1, 1], [2.76, 0.14, 0.35], [5.4, 0.05, 0.12], [1.0015, 0.3, 1]] },
  };

  function engine(ctx) {
    const rate = ctx.sampleRate, made = new Map();
    const master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), room = ctx.createConvolver();
    limit.threshold.value = -10;
    limit.ratio.value = 6;
    room.connect(limit).connect(master).connect(ctx.destination);

    // the room: noise that fades and gets darker
    const echo = ctx.createBuffer(2, rate * 2.6, rate);
    for (let c = 0; c < 2; c++) {
      const d = echo.getChannelData(c);
      let y = 0;
      for (let i = 0; i < d.length; i++) {
        const s = i / d.length;
        y += ((Math.random() * 2 - 1) - y) * (0.45 - 0.38 * s);
        d[i] = y * Math.exp(-5.5 * s) * Math.min(i / 300, 1);
      }
    }
    room.buffer = echo;
    const noise = ctx.createBuffer(1, rate, rate), nd = noise.getChannelData(0);
    for (let i = 0; i < rate; i++) nd[i] = Math.random() * 2 - 1;

    // one struck string, worked out once for each pitch
    function struck(kind, midi) {
      const id = kind + midi;
      if (made.has(id)) return made.get(id);
      const { ring, touch, parts } = BODY[kind], base = ring * 2 ** ((60 - midi) / 26);
      const len = Math.floor(rate * Math.min(base * 2.2, 6)), buf = ctx.createBuffer(1, len, rate), d = buf.getChannelData(0);
      for (const [k, loud, last] of parts) {
        const w = 2 * Math.PI * hz(midi) * k / rate;
        if (w > 2.4) continue;
        const r = Math.exp(-2.5 / (base * last * rate)), a = 2 * r * Math.cos(w), b = r * r;
        let y1 = 0, y0 = loud * Math.sin(w);
        for (let i = 1; i < len; i++) { d[i] += y0; const y = a * y0 - b * y1; y1 = y0; y0 = y; }
      }
      const up = touch * rate, end = Math.min(rate * 0.2, len / 2);
      for (let i = 0; i < len; i++) d[i] *= 0.6 * Math.min(i / up, 1, (len - i) / end);
      made.set(id, buf);
      return buf;
    }

    const source = (buffer, t, stop, out) => {
      const s = ctx.createBufferSource();
      s.buffer = buffer;
      s.connect(out);
      s.start(t);
      s.stop(stop);
    };
    const tone = (type, f, t, stop, out) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.connect(out);
      o.start(t);
      o.stop(stop);
      return o;
    };
    const level = (out, t, points) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(points[0][1], t);
      points.slice(1).forEach(([at, v]) => g.gain.linearRampToValueAtTime(v, t + at));
      g.connect(out);
      return g;
    };
    const filter = (type, f, out) => {
      const q = ctx.createBiquadFilter();
      q.type = type;
      q.frequency.value = f;
      q.connect(out);
      return q;
    };

    const hit = (kind) => (out, t, p, len, v) => {
      const side = ctx.createStereoPanner();
      side.pan.value = Math.max(-0.5, Math.min(0.5, (p - 64) / 45));
      side.connect(out);
      source(struck(kind, p), t, t + len + 0.5, level(side, t, [[0, v * 0.5], [len, v * 0.5], [len + 0.45, 0]]));
    };
    const play = {
      piano: hit("piano"), keys: hit("keys"), box: hit("box"),
      strings(out, t, p, len, v) {
        const g = filter("lowpass", 700 + 500 * v, level(out, t, [[0, 0], [Math.min(1, len * 0.4), v * 0.05], [len, v * 0.045], [len + 1.4, 0]]));
        for (const off of [-0.07, 0.01, 0.08]) tone("sawtooth", hz(p + off), t, t + len + 1.5, g);
      },
      bass(out, t, p, len, v) {
        const g = level(out, t, [[0, 0], [0.02, v * 0.3], [len * 0.7, v * 0.2], [len, 0]]);
        tone("sine", hz(p), t, t + len, g);
        tone("triangle", hz(p), t, t + len, filter("lowpass", 300, g));
      },
      square(out, t, p, len, v) { tone("square", hz(p), t, t + len + 0.05, filter("lowpass", 3200, level(out, t, [[0, 0], [0.006, v * 0.13], [len * 0.8, v * 0.09], [len + 0.04, 0]]))); },
      triangle(out, t, p, len, v) { tone("triangle", hz(p), t, t + len + 0.05, level(out, t, [[0, 0], [0.005, v * 0.22], [len, v * 0.14], [len + 0.04, 0]])); },
      kick(out, t, p, len, v) {
        const o = tone("sine", 110, t, t + 0.3, level(out, t, [[0, 0], [0.004, v * 0.55], [0.12, v * 0.25], [0.28, 0]]));
        o.frequency.exponentialRampToValueAtTime(44, t + 0.1);
      },
      snare(out, t, p, len, v) {
        source(noise, t, t + 0.2, filter("bandpass", 1700, level(out, t, [[0, 0], [0.003, v * 0.4], [0.05, v * 0.14], [0.18, 0]])));
        tone("sine", 190, t, t + 0.1, level(out, t, [[0, v * 0.12], [0.09, 0]]));
      },
      hat(out, t, p, len, v) { source(noise, t, t + 0.07, filter("highpass", 7000, level(out, t, [[0, v * 0.14], [0.015, v * 0.05], [0.06, 0]]))); },
    };

    return {
      master,
      // a place for one tune to play into, so it can fade out on its own
      bus(tune, fade) {
        const g = ctx.createGain(), send = ctx.createGain(), t = ctx.currentTime;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(tune.gain, t + fade);
        send.gain.value = tune.room;
        g.connect(limit);
        g.connect(send).connect(room);
        return g;
      },
      // write one bar into the future; answers how long it lasts
      bar(tune, n, t, out) {
        const { beats, notes } = tune.bar(n), beat = 60 / tune.bpm;
        for (const [b, ins, p, len, v] of notes) {
          const human = ins === "square" || ins === "triangle" ? 0 : Math.random() * 0.014;
          play[ins](out, t + b * beat + human, p, len * beat, v * (0.92 + Math.random() * 0.16));
        }
        return beats * beat;
      },
    };
  }

  // ---------- The player ----------
  let ctx = null, eng = null, tune = null, out = null, n = 0, next = 0, timer = 0, loud = 0.6, fadeIn = 1.5;
  const m = { TUNES, engine, changed() {} };
  const running = () => !!ctx && ctx.state === "running";

  function ready() {
    if (!ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      ctx = new Ctx({ latencyHint: "playback" });
      ctx.addEventListener("statechange", () => { if (running() && tune && !out) begin(); m.changed(); });
    }
    if (!running()) ctx.resume().catch(() => {});
    return true;
  }
  // a film with sound comes first
  const film = () => [...document.querySelectorAll("video")].some((v) => !v.paused && !v.muted && v.volume > 0);

  function begin() {
    eng = eng || engine(ctx);
    out = eng.bus(tune, fadeIn);
    n = 0;
    next = ctx.currentTime + 0.15;
    clearInterval(timer);
    timer = setInterval(tick, 400);
    tick();
  }
  function tick() {
    if (!running() || !out) return;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.1; // the computer slept
    while (next < ctx.currentTime + 2.5) next += eng.bar(tune, n++, next, out);
    eng.master.gain.setTargetAtTime(film() ? 0 : loud * loud * 1.6, ctx.currentTime, 0.25);
  }
  function hush() {
    clearInterval(timer);
    if (!out) return;
    const old = out;
    out = null;
    old.gain.cancelScheduledValues(ctx.currentTime);
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    setTimeout(() => { old.disconnect(); if (!tune) ctx.suspend(); }, 900);
  }

  m.ready = ready; // call it from a click when the tune comes a moment later
  m.play = (id, fade = 1.5) => {
    hush();
    tune = TUNES[id];
    fadeIn = fade;
    if (ready() && running()) begin();
    m.changed();
  };
  m.stop = () => { tune = null; hush(); m.changed(); };
  m.volume = (v) => { loud = v; tick(); };
  // "off", "waiting" (browsers keep quiet until the visitor clicks something) or "on"
  m.state = () => (!tune ? "off" : running() ? "on" : "waiting");

  const nudge = (e) => { if (tune && !running() && !e.target.closest?.("[data-quiet]")) ready(); };
  for (const how of ["pointerup", "click", "keydown"]) addEventListener(how, nudge, true);
  // a phone put away should be quiet
  document.addEventListener("visibilitychange", () => {
    if (!ctx || !tune || !matchMedia("(hover: none)").matches) return;
    if (document.hidden) ctx.suspend(); else ctx.resume().catch(() => {});
  });
  return m;
})();
