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
song(
  59,
  "Opening Drive",
  118,
  [38, 34, 41, 36],
  [12, 19, 22, 21, 19, 15, 17, 12, 24, 22, 19, 15, 14, 17, 19, 10],
);
song(44, "Sideline", 95, [41, 36, 38, 34], [19, 14, 12, 7, 15, 10, 19, 17]);
song(
  45,
  "Halftime Lights",
  120,
  [38, 43, 40, 45, 38],
  [12, 19, 24, 12, 19, 24, 28, 19],
  false,
);
song(
  47,
  "The Final Whistle",
  125,
  [41, 43, 36, 36],
  [12, 16, 19, 24, 21, 19, 16, 14],
);
song(
  60,
  "Floodlights I",
  110,
  [40, 36, 43, 38],
  [12, 19, 24, 26, 22, 19, 15, 17],
);
song(
  61,
  "Floodlights II",
  110,
  [40, 38, 36, 35],
  [19, 17, 15, 12, 10, 7, 10, 12],
);
song(62, "Overtime I", 145, [38, 38, 34, 36], [24, 12, 22, 12, 19, 17, 15, 14]);
song(63, "Overtime II", 145, [38, 41, 36, 34], [7, 19, 17, 22, 12, 15, 19, 24]);
song(64, "Red Zone I", 126, [35, 38, 40, 42], [12, 12, 15, 17, 19, 15, 17, 10]);
song(
  65,
  "Red Zone II",
  126,
  [35, 33, 38, 40],
  [19, 24, 19, 17, 14, 10, 12, 15],
);
song(
  66,
  "Breakaway I",
  134,
  [36, 36, 32, 34],
  [12, 19, 17, 15, 22, 19, 24, 19, 15, 17, 19, 22, 26, 24, 22, 17],
);
song(
  67,
  "Breakaway II",
  134,
  [36, 39, 34, 41],
  [19, 19, 22, 24, 12, 10, 15, 17, 24, 22, 19, 17, 15, 14, 10, 12],
);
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
for (const name of "bounce monsterHit monsterCrowd bigHit tackle flyover popcorn tap start select ready down hut snap kick catch interception throw ground tip hit whistle dive touchdown runCrowd passCrowd goodCrowd".split(
  " ",
))
  bflScore.effects[name] = {};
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
function synth(pcm, offset, duration, hz, vol, wave, end = hz) {
  const start = Math.round(offset),
    n = Math.min(Math.round(duration), pcm.length - start);
  const slope = (end - hz) / n,
    rate = 1024 / musicRate;
  let state = 501 + start,
    phase = 0,
    prev = 0;
  for (let i = 0; i < n; i++) {
    const env = Math.min(1, i / 65) * (1 - i / n);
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
function renderSong(score, id) {
  const { step, roots, lead, loop } = score.songs[id],
    pcm = new Float32Array(roots.length * 16 * step);
  if (id === 45) {
    // Eight eighth notes per bar, five bars for the ten-second broadcast.
    for (let i = 0; i < 40; i++) {
      const bar = Math.floor(i / 8);
      const offset = Math.round((i * musicRate) / 4);
      const pitch = (m) => 440 * 2 ** ((m - 69) / 12);
      synth(pcm, offset, musicRate * 0.24, pitch(roots[bar]), 0.29, 1);
      if (i % 2 === 0) synth(pcm, offset, musicRate * 0.17, 144, 0.26, 0, 39);
      if (i % 4 === 2) synth(pcm, offset, musicRate * 0.1, 370, 0.1, 1, 110);
      if (i % 8 !== 3)
        synth(
          pcm,
          offset,
          musicRate * 0.21,
          pitch(roots[bar] + 12 + lead[i % 8]),
          0.109,
          2,
        );
    }
    return { pcm, loop };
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
function renderEffect(score, name) {
  const crowd = name.endsWith("Crowd"),
    pcm = new Float32Array(
      Math.floor(
        musicRate *
          (crowd || name === "flyover"
            ? 1.95
            : name === "popcorn"
              ? 0.9
              : 0.56),
      ),
    );
  function sound(t, len, f, end, amp, w) {
    synth(pcm, t * musicRate, len * musicRate, f, amp, w, end);
  }
  if (name === "bounce") {
    sound(0, 0.075, 191, 75, 0.19, 0);
    sound(0, 0.055, 0, 0, 0.085, 4);
  } else if (name === "monsterHit") {
    sound(0, 0.072, 0, 0, 0.23, 5);
    sound(0.004, 0.09, 630, 97, 0.26, 2);
    sound(0.018, 0.12, 0, 0, 0.2, 4);
    sound(0.034, 0.34, 152, 31, 0.47, 1);
    sound(0.066, 0.31, 80, 33, 0.26, 0);
    sound(0.165, 0.25, 0, 0, 0.29, 6);
    sound(0.17, 0.28, 106, 35, 0.35, 0);
  } else if (name === "monsterCrowd") {
    for (let j = 0; j < 15; j++) {
      sound(0.09 + j * 0.026, 0.62, 0, 0, 0.145, 6);
      sound(0.135 + j * 0.021, 0.48, 330 + j * 11, 190 + j * 8, 0.019, 0);
    }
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
  } else if (crowd) {
    for (let i = 0; i < 15; i++) sound(i * 0.058, 1.1, 0, 0, 0.24, 6);
    sound(0.08, 0.74, 1090, 1300, 0.054, 0);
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
  } else if (name === "tackle" || name === "bigHit") {
    const hard = name === "bigHit";
    // Pad crack, descending thump and a delayed turf landing.
    sound(0, 0.045, 0, 0, 0.19, 5);
    sound(0.003, 0.076, 386, 89, 0.21, 2);
    sound(0.006, 0.098, 0, 0, 0.17, 4);
    sound(
      0.016,
      hard ? 0.31 : 0.22,
      hard ? 117 : 148,
      39,
      hard ? 0.52 : 0.36,
      0,
    );
    if (hard) sound(0.039, 0.048, 0, 0, 0.13, 5);
    sound(0.16, 0.17, 92, 38, hard ? 0.24 : 0.15, 1);
    sound(0.16, 0.19, 0, 0, hard ? 0.15 : 0.09, 6);
  } else if (["kick", "hit", "ground", "catch", "snap"].includes(name)) {
    const power = name === "hit" || name === "kick";
    sound(0, power ? 0.33 : 0.15, power ? 155 : 256, 42, 0.58, 0);
    sound(0, 0.18, 0, 0, 0.28, 4);
    sound(0.01, 0.07, 0, 0, 0.14, 5);
  } else if (name === "dive" || name === "throw") {
    sound(0, 0.25, 0, 0, 0.14, 4);
    sound(0, 0.18, 300, 840, 0.12, 0);
  } else if (name === "hut" || name === "down") {
    sound(0, 0.15, name === "hut" ? 290 : 190, 98, 0.34, 2);
    sound(0, 0.09, 0, 0, 0.25, 4);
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
