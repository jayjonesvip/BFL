// BFL Originals. Sixteenth-note bass lines, syncopated lead, brushed noise
// percussion and short brass-like pulse chords. No samples or external files.
const musicRate = 22050,
  musicHz = 60;
const bflScore = { songs: {}, effects: {} };
function song(id, name, bpm, roots, lead, loop = true) {
  const step = Math.round((musicRate * 15) / bpm);
  bflScore.songs[id] = {
    name,
    step,
    roots,
    lead,
    loop: loop ? 0 : -1,
    frames: ((step * 16 * roots.length) / musicRate) * musicHz,
  };
}
// Suspense cues share a D minor motif. Each row of absolute MIDI notes
// follows one bar of bass, with a raised C# over the dominant.
song(59, "Opening Drive", 120, [38, 34, 29, 36, 38, 34, 29, 36], [
  69, 74, 72, 69, 65, 69, 72, 77,
  65, 69, 70, 69, 67, 64, 62, 60,
  69, 74, 77, 76, 75, 74, 70, 67,
  65, 69, 74, 70, 69, 70, 64, 61,
]);
song(44, "Sideline", 95, [41, 36, 38, 34], [19, 14, 12, 7, 15, 10, 19, 17]);
song(
  45,
  "Halftime Lights",
  120,
  [38, 34, 38, 34, 29, 36, 38, 34, 29],
  [12, 19, 24, 12, 19, 24, 28, 19],
  false,
);
song(
  47,
  "The Final Whistle",
  120,
  [34, 36, 38, 29],
  [12, 16, 19, 24, 21, 19, 16, 14], false,
);
song(60, "Floodlights I", 94, [38, 38, 34, 33], [
  69, 74, 64, 65, 65, 69, 70, 69,
]);
song(61, "Floodlights II", 94, [38, 39, 38, 33], [
  62, 69, 70, 67, 65, 64, 62, 61,
]);
song(62, "Overtime I", 164, [38, 39, 34, 33], [
  74, 69, 74, 76, 75, 74, 70, 67,
  65, 69, 74, 70, 69, 70, 73, 76,
]);
song(63, "Overtime II", 164, [38, 34, 31, 33], [
  69, 65, 64, 62, 65, 62, 65, 69,
  70, 67, 69, 70, 73, 76, 73, 69,
]);
song(64, "Red Zone I", 150, [38, 38, 39, 33], [
  62, 69, 70, 69, 74, 72, 69, 65,
  67, 70, 75, 74, 73, 69, 64, 61,
]);
song(65, "Red Zone II", 150, [38, 36, 34, 33], [
  69, 74, 77, 76, 72, 67, 64, 62,
  65, 70, 74, 77, 76, 73, 70, 69,
]);
song(66, "Breakaway I", 132, [38, 34, 31, 33], [
  69, 74, 72, 69, 65, 62, 65, 69,
  67, 70, 69, 67, 64, 61, 64, 69,
]);
song(67, "Breakaway II", 132, [38, 36, 34, 33], [
  62, 65, 69, 64, 67, 64, 62, 60,
  62, 65, 70, 69, 73, 70, 69, 64,
]);
// Continuous chase cue with a double-time bass and offbeat pulse lead.
song(
  36,
  "Picked Off • Return",
  172,
  [38, 38, 34, 36],
  [
    24, 19, 15, 12, 19, 24, 27, 26, 19, 15, 12, 19, 22, 24, 19, 15, 17, 12, 15,
    19, 24, 22, 19, 17,
  ],
);
for (const [id, name, base, notes] of [
  [32, "Kickoff", 38, [7, 12, 14, 19, 24]],
  [33, "Ground Game", 41, [12, 19, 21, 24, 28]],
  [53, "Air Show", 43, [7, 14, 19, 23, 26]],
  [38, "Chains I", 36, [12, 16, 19, 24]],
  [39, "Chains II", 41, [7, 12, 16, 19]],
  [40, "Through the Pipes", 38, [12, 19, 24, 28]],
  [41, "Wide", 37, [15, 14, 10, 7]],
  [54, "Backfield", 36, [19, 12, 7, 3]],
  [55, "Loose Ball", 35, [18, 17, 11, 6]],
  [34, "Safety", 41, [12, 10, 7, 3]],
  [35, "Deep", 36, [7, 14, 10, 12]],
  [37, "Changeover", 39, [19, 15, 10, 12]],
])
  song(id, name, 150, [base], notes, false);
for (const name of "clockTick bounce flyover popcorn tap start select ready hike snap kick catch interception throw ground tip hit whistle dive touchdown".split(
  " ",
))
  bflScore.effects[name] = {};
// Hit Lab presets. Gain and semitones apply at playback, after sample generation.
bflScore.effects.tackle = { preset: 2, rms: 0.145 };
bflScore.effects.bigHit = { preset: 4, rms: 0.118 };
bflScore.effects.monsterHit = { preset: 8, rms: 0.225, gain: 0.75, semitones: 5 };
const waves = Array.from({ length: 4 }, (_, j) =>
  Float32Array.from({ length: 1024 }, (_, i) => {
    const f = i / 1024,
      s = Math.sin(2 * Math.PI * f);
    return [
      s,
      1 - 4 * Math.abs(f - 0.5),
      0.62 * s + 0.38 * (f < 0.36 ? 1 : -0.56),
      s * 0.73 + 0.27 * Math.sin(4 * Math.PI * f),
    ][j];
  }),
);
function synth(pcm, offset, duration, hz, vol, wave, end = hz, attack = 65) {
  const start = Math.round(offset),
    n = Math.min(Math.round(duration), pcm.length - start);
  const slope = (end - hz) / n,
    rate = 1024 / musicRate;
  let state = 501 + start,
    phase = 0,
    prev = 0;
  for (let i = 0; i < n; i++) {
    const env = Math.min(1, i / attack) * (1 - i / n);
    let value;
    if (wave >= 4) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      const noise = state / 2147483648 - 1;
      prev += (noise - prev) * (wave === 4 ? 0.16 : 0.035);
      value = wave === 5 ? noise - prev : prev * 2.2;
    } else {
      phase += (hz + i * slope) * rate;
      value = waves[wave][phase & 1023];
    }
    pcm[start + i] += value * env * vol;
  }
}
// A paired heartbeat under the huddle, then a syncopated drum line.
// Render the layers once per cue so the game loop only plays a buffer.
function suspenseScore(pcm, song, id) {
  const { roots, lead, step } = song,
    huddle = id === 60 || id === 61,
    overtime = id === 62 || id === 63,
    pressure = overtime || id === 64 || id === 65,
    title = id === 59;
  const pitch = (m) => 440 * 2 ** ((m - 69) / 12);
  roots.forEach((root, bar) => {
    function hit(t, len, freq, vol, wave, end = freq, attack = 65) {
      synth(pcm, (bar * 16 + t) * step, len * step, freq, vol, wave, end, attack);
    }
    function key(t, len, m, vol, wave) {
      hit(t, len, pitch(m), vol, wave);
    }
    const third = root === 38 || root === 31 ? 3 : 4;
    // Slow, slightly detuned swells. Keep the fifth audible on phone speakers.
    for (const n of [12, 19, 24 + third]) {
      const hz = pitch(root + n);
      hit(0, 16, hz, 0.093, 1, hz, step * 3);
      hit(0, 16, hz * 1.004, 0.066, 0, hz * 1.004, step * 5);
    }
    for (const t of huddle ? [0, 1.5, 8, 9.5] : [0, 3, 6, 8, 11, 14]) {
      const strong = t % 8 === 0;
      key(t, strong ? 4 : 1.9, root, strong ? 0.26 : 0.17, 3);
      key(t, 1.7, root + 12, strong ? 0.093 : 0.062, 1);
      if (strong || huddle || (pressure && t === 6)) {
        hit(t, 1.6, 158, strong ? 0.29 : 0.145, 0, 42);
        hit(t, 0.37, 0, 0.063, 4);
      }
    }
    // Repeated high A over the changing bass leaves the harmony hanging.
    for (const t of [0, 4, 8, 12]) {
      const hz = pitch(81);
      hit(t, 4, hz, 0.036 + t * 0.003, 1, hz, step * 1.6);
      if (huddle) hit(t, 0.3, 0, 0.04, 5);
    }
    if (!huddle) {
      for (const t of [4, 12]) {
        hit(t, 1.7, 0, 0.119, 4);
        hit(t, 1.1, 260, 0.115, 1, 128);
      }
      // Offbeat octave plucks lift the groove without crowding the faster cues.
      if (!pressure) {
        for (const t of [2, 6, 10, 14]) {
          key(t, 1.6, root + (t === 14 ? 31 : 24 + third), 0.094, 3);
          hit(t, 0.9, 0, 0.035, 5);
        }
      }
      const pattern = [12, 19, 24, 19, 12, 19, 24 + third, 24];
      for (let t = 0; t < 16; t++) {
        if (t % 2 === 0 || (pressure && t > 9)) {
          hit(t, 0.44, 0, t % 4 === 2 ? 0.056 : 0.029, 5);
          key(t, 1.45, root + pattern[((t >> 1) + t % 2) % 8], 0.128, 1);
        }
        if (overtime && t % 2) key(t, 0.82, root + 12, 0.11, 3);
      }
      if (bar % 2 || pressure)
        [11, 13, 14, 15].forEach((t, i) =>
          hit(t, 1.6, 205 - i * 25, 0.13 + i * 0.022, 3, 76),
        );
    }
    // A distant two-note call becomes a four-note brass answer at the snap.
    const beats = huddle ? [2, 10] : pressure ? [0, 3, 6, 10] : [0, 6, 9, 12];
    beats.forEach((t, i) => {
      const m = lead[bar * beats.length + i],
        length = huddle ? 5.8 : i === 0 && !pressure ? 5.7 : 3.4,
        volume = huddle ? 0.059 : title || pressure ? 0.121 : 0.102;
      const hz = pitch(m);
      hit(t, length, hz, volume, huddle ? 0 : 2, hz, step * 0.28);
      key(t + 0.08, length, m - 12, volume * 0.85, 1);
      key(t + 2.5, 2.6, m, volume * 0.44, 3);
    });
  });
}
function renderSong(score, id) {
  const { step, roots, lead, loop } = score.songs[id],
    pcm = new Float32Array(roots.length * 16 * step);
  if (id >= 60 && id <= 67) {
    suspenseScore(pcm, score.songs[id], id);
    return { pcm, loop };
  }
  if (id === 45 || id === 47 || id === 59) {
    const victory = id === 47;
    const melody = victory ? [[70,74,77,82,81],[72,76,79,84,82],[74,77,81,86,84],[81,79,77,72,77]]
      : [[69,72,74,77,74],[70,74,77,79,77],[69,72,77,81,79],[76,74,72,67,72]];
    roots.forEach((root, bar) => {
      const b = bar * 16, drone = id === 45 && bar >= 1 && bar < 6;
      const chord = [root+24,root+(root===38?27:28),root+31,root+38];
      for(const n of chord) note(b,16,n,0.06,3);
      for(const i of [0,3,6,8,11,14]) note(b+i,2.65,root+(i===11?12:0),0.22,1);
      for(const i of drone?[0,8]:[0,6,8,11]) synth(pcm,(b+i)*step,step*1.45,145,.38,0,38);
      for(const i of [4,12]) synth(pcm,(b+i)*step,step*1.25,0,.14,4);
      for(let i=1;i<16;i+=2) synth(pcm,(b+i)*step,step*.51,0,.047,5);
      if(drone){
        for(let i=0;i<16;i++)note(b+i,1.3,chord[[0,2,1,3,2,1,3,1][i%8]]+12,.07+.012*bar,2);
      } else {
        melody[bar%4].forEach((n,i)=>{
          const t=b+[0,3,6,10,12][i];
          note(t,[2.5,2.5,3.5,1.6,4][i],n,.14,2);
          if(victory)note(t,2.8,n-12,.1,3);
          note(t+3,1.8,n,.025,1);
        });
      }
    });
    for(let i=0;i<pcm.length;i++) pcm[i]=Math.tanh(pcm[i]);
    return {pcm,loop};
  }
  function note(t, d, m, v, w) {
    synth(pcm, t * step, d * step, 440 * 2 ** ((m - 69) / 12), v, w);
  }
  roots.forEach((r, bar) => {
    const b = bar * 16;
    for (const i of [0, 4, 8, 11])
      synth(pcm, (b + i) * step, step * 1.5, 148, 0.27, 0, 39);
    for (const i of [4, 12]) {
      synth(pcm, (b + i) * step, step * 1.6, 0, 0.19, 4);
      note(b + i, 0.9, 52, 0.13, 1);
    }
    for (let i = 0; i < 16; i += 2)
      synth(pcm, (b + i) * step, step * 0.48, 0, i % 4 ? 0.049 : 0.027, 5);
    for (const i of [0, 3, 6, 8, 10, 14])
      note(
        b + i,
        i % 4 ? 1.65 : 2.8,
        r + ([6, 14].includes(i) ? 7 : 0),
        0.24,
        3,
      );
    for (const i of [2, 7, 12])
      for (const chord of [12, 19, 27]) note(b + i, 2.8, r + chord, 0.065, 1);
    if (id === 36) {
      for (const i of [1, 3, 5, 7, 9, 11, 13, 15]) {
        note(b + i, 0.76, r + (i % 4 === 1 ? 12 : 7), 0.14, 1);
        synth(pcm, (b + i) * step, step * 0.32, 0, 0.036, 5);
      }
      [0, 2, 5, 7, 10, 13].forEach((i, j) => {
        const m = r + 12 + lead[bar * 6 + j];
        note(b + i, 2.3, m, 0.17, 2);
        note(b + i + 0.12, 1.9, m - 12, 0.12, 3);
      });
      return;
    }
    const beats = loop < 0 ? [0, 2, 4, 7, 10] : [0, 3, 6, 10, 12];
    beats.forEach((i, j) => {
      if (loop < 0 && j >= lead.length) return;
      const pitch = r + 12 + lead[(bar * 5 + j) % lead.length];
      note(b + i, loop < 0 ? 5 : 2.9, pitch, 0.149, 2);
      note(b + i + 0.08, 3.2, pitch - 12, 0.098, 1);
      if (loop === 0) note(b + i + 2, 1.8, pitch, 0.039, 3);
    });
  });
  return { pcm, loop };
}
// Hike Lab #06, 8-bit. Synthesize at the game's native rate, then
// quantize the waveform and hold each value for three samples.
function renderHike(pcm) {
  const ramp = x => Math.max(0, Math.min(1, x));
  const formants = [95, 155, 220, 290, 480].map(band => {
    const r = Math.exp(-Math.PI * band / musicRate);
    let a = 0, b = 0;
    return (input, hz) => {
      const out = input + 2 * r * Math.cos(2 * Math.PI * hz / musicRate) * a - r * r * b;
      b = a;
      a = out;
      return out;
    };
  });
  const labGain = 0.44473438;
  let seed = 928, phase = 0, low = 0, body = 0, heldSample = 0;
  for (let i = 0; i < musicRate * 0.44; i++) {
    const t = i / musicRate / 0.91;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    const pitch = 198 + 24 * Math.sin(Math.PI / 2 * ramp(t / 0.076)) - 111 * ramp((t - 0.076) / 0.11);
    phase = (phase + pitch * (1 + 0.065 * noise) / musicRate) % 2;
    const voice = ramp((t - 0.037) / 0.026) * ramp((0.189 - t) / 0.036);
    const breath = ramp(t / 0.012) * ramp((0.083 - t) / 0.045);
    const pulse = (Math.exp(-(phase % 1) * 14) - 1 / 14) * (phase < 1 ? 1.091 : 0.909);
    const source = voice * (pulse + 0.065 * 0.39 * noise) + 0.11 * noise * breath;
    const u = ramp((t - 0.082) / 0.068);
    const glide = u * u * (3 - 2 * u);
    const high = formants[2](source, (2540 + 315 * glide) * 1.02) +
      0.55 * formants[3](source, 3470 * 1.02);
    const vowel = formants[0](source, (805 - 415 * glide) * 1.02) +
      1.1 * formants[1](source, (1280 + 940 * glide) * 1.02) + 0.54 * high;
    const burst = t < 0.205 ? 0 : Math.exp(-65 * (t - 0.205));
    const mouth = Math.tanh(vowel * 0.45) + 0.37 * burst * (formants[4](noise, 1940 * 1.02) + 0.6 * noise);
    low += 0.49 * (mouth - low);
    body += 0.1 * (low - body);
    if (i % 3 === 0) {
      const crushed = Math.round((low - 0.74 * body) * 9) / 9;
      heldSample = Math.round(crushed * labGain * 32767) / 32768;
    }
    pcm[i] = heldSample;
  }
}
function renderTackle({ preset, rms }) {
  const rate = musicRate;
  const pcm = new Float32Array(Math.round(rate * 0.68));
  let seed = 6143 + (preset - 1) * 3327;
  function noise() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  }
  // Local time in milliseconds. Shape noisy transients separately from the body.
  function layer(start, duration, f) {
    const offset = Math.round((rate * start) / 1000);
    for (let n = 0; n < (duration * rate) / 1000 && offset + n < pcm.length; n++) {
      const t = (n * 1000) / rate;
      pcm[offset + n] += f(t, n) * Math.min(1, (duration - t) / 4);
    }
  }
  function thud(at, amp, hi, lo, drop, decay, dirt = 0) {
    let phase = 0;
    layer(at, decay * 5, (t) => {
      phase += (2 * Math.PI * (lo + (hi - lo) * Math.exp(-t / drop)) * (1 + dirt * noise())) / rate;
      return (
        amp *
        Math.exp(-t / decay) *
        (Math.sin(phase) + 0.17 * Math.sin(2.04 * phase)) *
        Math.min(t / 1.2, 1)
      );
    });
  }
  function crack(at, amplitude, center, width, decay, attack = 0.42) {
    const r = Math.exp((-Math.PI * width) / rate),
      c = 2 * r * Math.cos((2 * Math.PI * center) / rate);
    let a = 0,
      b = 0;
    layer(at, decay * 5, (t) => {
      const y = noise() + c * a - r * r * b;
      const band = (y - b) * Math.sqrt(1 - r);
      b = a;
      a = y;
      return amplitude * band * Math.exp(-t / decay) * Math.min(t / attack, 1);
    });
  }
  function scuff(at, power, dur) {
    for (let n = 0; n < 25; n++) {
      const k = n / 25;
      crack(
        at + dur * (k + 0.019 * noise()),
        power * (0.9 + 0.5 * noise()) * (1 - k),
        1550 - 920 * k,
        1020,
        6 + 9 * k,
        2,
      );
    }
  }
  function pad(at, power, k = 1) {
    crack(at, 0.62 * power, 2830 * k, 2400, 5);
    thud(at + 1, 0.55 * power, 575 * k, 310 * k, 4, 12, 0.18);
    crack(at + 2, 0.44 * power, 840 * k, 690, 14);
    crack(at + 9, 0.33 * power, 1590 * k, 1230, 11);
    thud(at + 3, 0.76 * power, 240 * k, 89 * k, 9, 34, 0.085);
  }
  function body(at, power, k = 1) {
    crack(at, 0.54 * power, 312 * k, 315, 22, 1.1);
    thud(at + 1, 0.98 * power, 164 * k, 60 * k, 20, 69, 0.075);
    thud(at + 3, 0.35 * power, 251 * k, 110 * k, 18, 36, 0.22);
    crack(at + 6, 0.36 * power, 130 * k, 165, 54, 4);
  }
  function echo(ms, level) {
    const offset = Math.round((rate * ms) / 1000);
    let lp = 0;
    for (let i = offset; i < pcm.length; i++) {
      lp += 0.45 * (pcm[i - offset] - lp);
      pcm[i] += lp * level;
    }
  }
  switch (preset) {
    case 2: // Wrap up
      crack(0, 0.32, 1540, 1350, 17);
      thud(3, 0.55, 223, 125, 6, 31, 0.11);
      body(9, 0.5, 1.12);
      scuff(9, 0.25, 151);
      body(140, 0.29, 0.91);
      break;
    case 4: {
      // 8-bit
      let phase = 0,
        last = 0;
      layer(0, 185, (t, n) => {
        phase += (t < 33 ? 408 - 9 * t : 142 * Math.pow(0.989, t - 33)) / rate;
        if (n % 5 === 0) last = noise();
        const buzzer = phase % 1 < 0.34 ? 0.81 : -0.43;
        const value = buzzer * 0.69 + last * (t < 14 ? 0.95 : 0.44);
        return Math.round(value * 10 * Math.exp(-t / 72)) / 10;
      });
      thud(7, 0.77, 200, 63, 19, 55);
      crack(119, 0.32, 840, 900, 15);
      break;
    }
    case 8: // Thunder
      pad(0, 0.84, 0.9);
      crack(0, 0.41, 4180, 4800, 19);
      thud(7, 0.61, 340, 93, 15, 52, 0.12);
      body(15, 0.9, 0.8);
      crack(16, 0.36, 290, 260, 81);
      thud(31, 0.8, 127, 45, 24, 122, 0.075);
      echo(56, 0.26);
      echo(104, 0.21);
      echo(149, 0.16);
      break;
  }
  // Match the lab's loudness calibration, fade and 16-bit preview samples.
  let energy = 0;
  for (let i = 0; i < pcm.length; i++) {
    pcm[i] = Math.tanh(pcm[i] * 1.46);
    energy += pcm[i] * pcm[i];
  }
  const gain = rms / Math.sqrt(energy / (rate * 0.3));
  for (let i = 0; i < pcm.length; i++) {
    pcm[i] = pcm[i] * gain * Math.min(1, (pcm.length - i) / 400);
    pcm[i] = Math.round(pcm[i] * 32767) / 32768;
  }
  return pcm;
}
function renderEffect(score, name) {
  if (score.effects[name]?.preset) return renderTackle(score.effects[name]);
  const seconds = name === "flyover" ? 1.95 : name === "popcorn" ? 0.9 : 0.56;
  const pcm = new Float32Array(Math.floor(musicRate * seconds));
  function sound(t, len, f, end, amp, w) {
    synth(pcm, t * musicRate, len * musicRate, f, amp, w, end);
  }
  if (name === "clockTick") {
    // Short escapement click with a quieter resonant tail.
    sound(0, 0.016, 0, 0, 0.22, 5);
    sound(0, 0.038, 2200, 1460, 0.34, 1);
    sound(0.003, 0.072, 935, 880, 0.22, 0);
  } else if (name === "bounce") {
    sound(0, 0.075, 191, 75, 0.19, 0);
    sound(0, 0.055, 0, 0, 0.085, 4);
  } else if (name === "flyover") {
    for (let j = 0; j < 22; j++) {
      let t = j * 0.065,
        amp = 0.26 * Math.sin((Math.PI * j) / 22) ** 2;
      sound(t, 0.5, 0, 0, amp, 6);
      sound(t, 0.44, 0, 0, amp * 0.34, 4);
      sound(t, 0.42, 125 - j * 2, 105 - j * 2, amp * 0.12, 0);
    }
  } else if (name === "popcorn") {
    for (let i = 0; i < 12; i++)
      sound(i * 0.062, 0.105, 300 + i * 42, 950 + i * 20, 0.09, 0);
  } else if (name === "interception") {
    sound(0, 0.19, 210, 47, 0.5, 0);
    sound(0, 0.11, 0, 0, 0.21, 4);
    // Three rising arcade hits resolve into the return theme in D minor.
    [587, 880, 1175].forEach((hz, j) => {
      sound(0.025 + j * 0.076, j === 2 ? 0.32 : 0.13, hz * 0.93, hz, 0.31, 2);
      sound(0.03 + j * 0.076, 0.16, hz / 2, hz / 2, 0.19, 1);
    });
  } else if (name === "whistle") {
    for (let j = 0; j < 2; j++) sound(j * 0.16, 0.16, 1960, 2210, 0.27, 3);
  } else if (["kick", "hit", "ground", "catch", "snap"].includes(name)) {
    const power = name === "hit" || name === "kick";
    sound(0, power ? 0.33 : 0.15, power ? 155 : 256, 42, 0.58, 0);
    sound(0, 0.18, 0, 0, 0.28, 4);
    sound(0.01, 0.07, 0, 0, 0.14, 5);
  } else if (name === "dive" || name === "throw") {
    sound(0, 0.25, 0, 0, 0.14, 4);
    sound(0, 0.18, 300, 840, 0.12, 0);
  } else if (name === "hike") {
    renderHike(pcm);
  } else {
    const notes = {
      tap: [600],
      select: [512, 768],
      ready: [320, 480],
      start: [330, 495, 660],
      tip: [950, 415],
      touchdown: [392, 494, 587, 784],
    }[name] || [420];
    notes.forEach((f, j) =>
      sound(0.066 * j, name === "tap" ? 0.06 : 0.21, f, f * 0.99, 0.28, 2),
    );
  }
  return pcm;
}
