// Bake two seamless stadium layers at build time. No external audio or
// per-frame synthesis. All voices, applause and reflections are generated here.
const rate = 16000,
  tau = 2 * Math.PI;
const sine = Float32Array.from({ length: 2048 }, (_, i) =>
  Math.sin((i * tau) / 2048),
);
function stands(roaring) {
  let seed = roaring ? 98249 : 40421;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const n = roaring ? rate * 6 : rate * 9,
    mix = new Float32Array(n);
  const wave = (phase) => sine[phase & 2047];
  // Stagger voices and bend the pitch of each call. Wrap the ends into the
  // start of the buffer so that the stands never fall silent at a loop point.
  function call(hz, rise, seconds, volume, whoop = false) {
    const start = Math.floor(rand() * n),
      len = Math.floor(seconds * rate),
      speed = (2048 * hz) / rate,
      vibrato = (2048 * (3 + rand() * 5)) / rate;
    let phase = rand() * 2048;
    for (let j = 0; j < len; j++) {
      const t = j / len,
        arch = wave(1024 * t),
        envelope = Math.min(1, t * 10, (1 - t) * 4);
      phase += speed * (1 + rise * arch - 0.09 * t + 0.018 * wave(j * vibrato));
      mix[(start + j) % n] +=
        envelope *
        volume *
        (wave(phase) +
          (whoop ? 0.19 : 0.76) * wave(phase * 2) +
          0.35 * wave(phase * 3) +
          0.16 * wave(phase * 4) +
          0.1 * wave(phase * 5));
    }
  }
  for (let i = 0; i < (roaring ? 1700 : 2600); i++) {
    const hz = roaring ? 175 + rand() * 245 : 95 + rand() * 138;
    call(
      hz,
      rand() * (roaring ? 0.55 : 0.27),
      0.13 + rand() * (roaring ? 1.15 : 0.54),
      0.12 + rand() * 0.68,
    );
  }
  for (let i = 0; i < (roaring ? 22 : 14); i++)
    call(
      301 + rand() * 260,
      0.34 + rand() * 0.63,
      0.35 + rand() * 0.71,
      roaring ? 2.1 : 0.96,
      true,
    );
  for (let i = 0; i < (roaring ? 5 : 2); i++)
    call(
      1210 + rand() * 970,
      0.08 + rand() * 0.22,
      0.21 + rand() * 0.41,
      roaring ? 0.74 : 0.19,
      true,
    );
  // Applause in uneven clusters, with a diffuse noise floor.
  for (let i = 0; i < (roaring ? 85 : 29); i++) {
    const start = Math.floor(rand() * n),
      spacing = rate * (0.19 + rand() * 0.22),
      amp = 0.5 + rand() ** 2 * (roaring ? 16 : 8);
    for (let clap = 0; clap < 6; clap++) {
      const offset = start + Math.floor(spacing * clap + rand() * 350);
      for (let j = 0; j < 600; j++)
        mix[(offset + j) % n] += (rand() - 0.5) * amp * (1 - j / 600) ** 3;
    }
  }
  let bass = 0,
    air = 0;
  for (let i = 0; i < n; i++) {
    const noise = rand() - 0.5;
    bass += 0.078 * (noise - bass);
    air += 0.55 * (noise - air);
    mix[i] += bass * 12 + air * (roaring ? 7 : 4) + noise * (roaring ? 2 : 1);
  }
  // Reflections from the opposite bleachers. Vary the level slowly.
  const pcm = new Float32Array(n);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const x =
      (mix[i] +
        0.43 * mix[(i + n - 1337) % n] +
        0.27 * mix[(i + n - 2735) % n] +
        0.19 * mix[(i + n - 4113) % n]) *
      (1 + 0.105 * wave((4096 * i) / n) + 0.068 * wave((6144 * i) / n));
    pcm[i] = x;
    peak = Math.max(peak, Math.abs(x));
  }
  // Signed square root companding keeps quiet textures in one byte per sample.
  const bytes = Buffer.alloc(n);
  for (let i = 0; i < n; i++)
    bytes[i] =
      128 +
      Math.round(119 * Math.sign(pcm[i]) * Math.sqrt(Math.abs(pcm[i]) / peak));
  return bytes.toString("base64");
}
module.exports = { rate, stands: stands(false), cheers: stands(true), ...require('./crowd-reactions.json') };
