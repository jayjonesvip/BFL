// Offline art build. Run node anicraft.cjs <path to anicraft-cli 0.3.0>.
// The checked-in atlas keeps AniCraft out of the normal build and browser.
const fs = require("node:fs"),
  path = require("node:path"),
  cp = require("node:child_process");
const { PNG } = require("pngjs"),
  poseAt = require("./player-poses.cjs");
const cli = process.argv[2] ? path.resolve(process.argv[2]) : "anicraft-cli";
const commands = [],
  cmd = (cmd, params) => commands.push({ cmd, params });
const inks = [null],
  recipes = [null],
  crests = {};
function material(role, shade = 0, label = 0) {
  const id = inks.push([role, shade]) - 1;
  recipes.push([label, id]);
  return id;
}
const solid = (hex) => material(0, hex);
const ink = solid(0x071328),
  white = solid(0xfffef6),
  shade = solid(0xa8bfd0),
  steel = solid(0x506987),
  skin = solid(0xbd7354),
  visor = solid(0x39e0d7),
  leather = solid(0x8b3824),
  grain = solid(0xd76534),
  shell = material(1),
  rim = material(1, -0.26),
  stripe = material(2),
  shirt = material(3),
  deep = material(3, -0.45),
  light = material(3, 0.34),
  pants = material(4),
  fold = material(4, -0.25),
  dark = material(4, -0.52),
  trim = material(6),
  sock = material(7),
  shadow = material(7, -0.4);
const labels = Array.from({ length: 35 }, (_, i) => material(3, 0, i + 1));
// Effect cells share the uniform atlas, but all their inks are fixed.
const earth = [0x75442f, 0xe7a758, 0x83c838, 0xc8ee63, 0x266332].map(solid);
const sparks = [0xff722c, 0xffcd39, 0xfffee1].map(solid);
// A flat material pass avoids baking one team's colors into the animation.
const colors = inks.map(
  (_, id) =>
    "#" +
    [id % 4, (id >> 2) % 4, id >> 4]
      .map((n) => (n * 80 + 8).toString(16).padStart(2, "0"))
      .join(""),
);
function shape(fill, d, stroke = fill, width = 0) {
  cmd("draw.path", {
    d,
    fill: colors[fill],
    stroke: colors[stroke],
    stroke_width: width || 0.01,
    object: true,
  });
}
function poly(fill, ...points) {
  shape(fill, "M" + points.join(" ") + " Z");
}
function oval(fill, x, y, w, h) {
  cmd("draw.ellipse", {
    x: x - w,
    y: y - h,
    w: w * 2,
    h: h * 2,
    fill: colors[fill],
    stroke: colors[fill],
    stroke_width: 0.01,
    object: true,
  });
}
function limb(c, [x, y], [u, v], w, l = w) {
  const length = Math.hypot(u - x, v - y) || 1,
    m = (v - y) / length,
    n = (x - u) / length;
  poly(
    c,
    x + m * w,
    y + n * w,
    u + m * l,
    v + n * l,
    u - m * l,
    v - n * l,
    x - m * w,
    y - n * w,
  );
  oval(c, x, y, w, w);
  oval(c, u, v, l, l);
}
function ball(x, y, vertical = false) {
  const w = vertical ? 7 : 12,
    h = vertical ? 12 : 7;
  oval(ink, x, y, w, h);
  oval(leather, x, y, w - 2, h - 2);
  oval(grain, x, y - 1, w - 3, h - 4);
  oval(white, x, y - 2, vertical ? 1 : 4, vertical ? 4 : 1);
  oval(white, x, y - 2, vertical ? 2 : 1, vertical ? 1 : 2);
}
function leg([x, y, u, v, p, q], far, facing, prone) {
  const a = [x, y],
    b = [u, v],
    c = [p, q];
  limb(ink, b, c, 6, 5);
  limb(far ? shadow : sock, b, c, 4, 3);
  limb(far ? steel : white, [(u + p) / 2, (v + q) / 2], c, 3);
  limb(ink, a, b, 9, 6);
  limb(far ? dark : fold, a, b, 7, 4);
  limb(far ? fold : pants, [x, y - 2], [u, v - 2], 5, 3);
  limb(trim, [x - 3, y - 3], [u - 2, v - 2], 2, 1);
  const toe = prone
    ? [p - 5, q + 3]
    : facing
      ? [p + Math.sign(p - 46) * 2, q + 3]
      : q < 63 && p < 35
        ? [p + 3, q + 7]
        : [p + 8, q + 2];
  limb(ink, c, toe, 5, 4);
  limb(far ? steel : shade, [p, q - 1], [toe[0], toe[1] - 1], 3, 2);
  oval(ink, p, q, 3, 2);
  oval(far ? steel : white, toe[0], toe[1], 2, 1);
}
function arm([x, y, u, v, p, q], far, open) {
  limb(ink, [x, y], [u, v], 7, 5);
  limb(ink, [u, v], [p, q], 5, 4);
  limb(far ? deep : skin, [x, y], [u, v], 5, 3);
  limb(skin, [u, v], [p, q], 3, 2);
  oval(ink, x, y, 8, 7);
  oval(far ? deep : shirt, x, y - 1, 7, 5);
  limb(trim, [x - 5, y + 2], [x + 5, y + 3], 1.5);
  oval(ink, p, q, 6, 6);
  oval(shade, p, q, 4, 4);
  oval(white, p + 1, q - 1, 3, 2);
  if (open)
    for (const offset of [-3, 1, 4])
      limb(white, [p + offset, q], [p + offset + 1, q - 5], 1);
}
function helmet(index, [cx, cy], direction) {
  const x = Math.round(cx - 56),
    y = Math.max(2, Math.round(cy - 14));
  const draw = (c, d, s, w) =>
    shape(
      c,
      d.replace(/(\d+) (\d+)/g, (_, a, b) => +a + x + " " + (+b + y)),
      s,
      w,
    );
  if (direction === 4 || direction === 5) {
    oval(ink, cx, y + 13, 16, 14);
    oval(rim, cx, y + 13, 14, 12);
    oval(shell, cx, y + 11, 14, 10);
    limb(stripe, [cx, y + 2], [cx, y + 14], 2);
    if (direction === 5) {
      oval(ink, cx, y + 17, 12, 6);
      limb(visor, [cx - 7, y + 16], [cx + 7, y + 16], 1);
      limb(steel, [cx - 11, y + 20], [cx - 8, y + 27], 2);
      limb(steel, [cx + 11, y + 20], [cx + 8, y + 27], 2);
      limb(shade, [cx - 8, y + 26], [cx + 8, y + 26], 1.5);
    } else limb(ink, [cx - 5, y + 22], [cx + 5, y + 22], 1);
    return;
  }
  draw(rim, "M43 17 Q38 0 56 0 Q70 0 72 14 L67 15 L63 22 L49 24 Z", ink, 3);
  draw(shell, "M44 13 Q44 1 56 1 Q67 0 70 12 L60 12 L55 19 L47 19 Z");
  draw(trim, "M60 1 L64 2 L70 11 L67 11 Z");
  crests[index] = [Math.round((x + 45) / 2), Math.round((y + 7) / 2)];
  if (direction === 2) {
    draw(rim, "M44 16 L60 17 L69 11 L67 20 L56 24 L47 22 Z");
    draw(ink, "M67 12 L71 12 L71 21 L66 24 Z");
    draw(steel, "M65 20 L73 18 L73 24 L65 26 Z");
    return;
  }
  draw(ink, "M59 13 L72 12 L70 19 L62 21 Z");
  draw(visor, "M62 14 L71 13 L68 16 L63 17 Z");
  draw(skin, "M63 19 L69 17 L68 23 L63 24 Z");
  draw(steel, "M57 19 L60 17 L63 20 L76 20 L76 28 L64 28 Z", ink, 2);
  draw(ink, "M64 22 L74 22 L74 26 L66 26 Z");
  draw(white, "M59 18 L64 20 L75 20 L75 21 L62 21 Z");
  draw(shade, "M69 21 L71 21 L72 27 L70 27 Z");
}
function draw(index) {
  const id = index >= 102 && index < 144 ? index - 102 : index;
  const s = poseAt(index),
    { x, y, hip, base, legs, arms, head } = s;
  const direction = id < 36 ? Math.floor(id / 6) : 0,
    straight = direction === 4 || direction === 5;
  const prone = id === 46 || id === 47 || id >= 159;
  const carry = id === 60 || (id >= 6 && id < 12);
  const reach = id === 45 || id === 56 || id === 57 || id === 64;
  leg(legs[0], true, straight, prone);
  arm(arms[0], true, reach);
  leg(legs[1], false, straight, prone);
  if (prone) {
    const floor = id === 47 ? 64 : 50;
    limb(ink, [34, floor], [53, floor - 2], 11);
    limb(shirt, [34, floor], [53, floor - 2], 8);
    limb(light, [34, floor - 5], [50, floor - 7], 2);
    helmet(index, head, 0);
    arm(arms[1], false, false);
    return;
  }
  limb(ink, [hip, base - 6], [x, y - 2], 12, 14);
  limb(deep, [hip, base - 6], [x, y - 2], 10, 12);
  limb(shirt, [hip + 1, base - 9], [x, y - 5], 9, 10);
  limb(ink, [x - 11, y - 5], [x + 9, y - 5], 9);
  limb(shirt, [x - 11, y - 5], [x + 9, y - 5], 7);
  limb(light, [x - 13, y - 9], [x + 6, y - 10], 2);
  limb(ink, [hip - 8, base], [hip + 8, base], 2);
  oval(white, hip, base, 3, 1);
  const near = () => arm(arms[1], false, reach);
  const raised =
    (id >= 36 && id < 42) ||
    reach ||
    id === 44 ||
    id === 61 ||
    (id >= 48 && id <= 52) ||
    (id >= 65 && id <= 89);
  if (!raised) near();
  const left = Math.round((x - (direction === 2 ? 10 : 6)) / 2) * 2,
    top = Math.round((y - 5) / 2) * 2;
  for (let j = 0; j < 35; j++) {
    const u = left + (j % 7) * 2,
      v = top + Math.floor(j / 7) * 2;
    poly(labels[j], u, v, u + 2, v, u + 2, v + 2, u, v + 2);
  }
  if (id === 61) ball(17, 11);
  if (id === 62) ball(85, 45, true);
  if (id === 63) ball(83, 55, true);
  if (id === 64) ball(67, 7);
  if (carry) {
    ball(x + 8, base - 1);
    oval(ink, x + 1, base, 6, 5);
    oval(shade, x + 1, base, 4, 3);
    oval(white, x + 2, base - 1, 3, 2);
  }
  if (raised && !reach) near();
  helmet(index, head, direction);
  if (reach) near();
  if (id === 74) limb(white, [85, 29], [92, 28], 1.5);
}
function effect(id) {
  const kind = Math.floor(id / 8),
    t = (id % 8) / 8;
  if (!kind) {
    // Grass and earth peel back from the cleat and settle on separate arcs.
    for (let j = 0; j < 12; j++) {
      const z = ((j * 7) % 13) / 13,
        h = 4 * t * (1 - t) * (6 + z * 24);
      const x = 87 - (0.1 + t) * (14 + z * 61),
        y = 65 - h + Math.sin(j * 4) * 6;
      const w = (2 + (j % 3)) * (1 - 0.42 * t);
      poly(
        earth[j % 5],
        x - w,
        y,
        x - w * 0.6,
        y - w,
        x + w,
        y + w * 0.4,
        x,
        y + w,
      );
    }
    return;
  }
  const size = kind === 1 ? 0.7 : 1;
  for (let j = 0; j < 8 + kind * 3; j++) {
    const a = j * 2.4 + 0.18,
      dx = Math.cos(a) * size,
      dy = Math.sin(a) * size * 0.81;
    const r = 10 + 31 * t,
      tip = r + (9 + (j % 5) * 4) * (1 - t),
      w = (2.6 + 0.45 * kind) * (1 - t);
    const x = 48 + dx * r,
      y = 40 + dy * r;
    poly(
      sparks[j % 2],
      x - dy * w,
      y + dx * w,
      48 + dx * tip,
      40 + dy * tip,
      x + dy * w,
      y - dx * w,
    );
    limb(
      sparks[2],
      [x, y],
      [x + dx * (tip - r) * 0.52, y + dy * (tip - r) * 0.52],
      Math.max(0.5, w * 0.52),
      0.5,
    );
  }
  if (kind === 3)
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 8,
        r = 15 + 32 * Math.sqrt(t);
      const point = (u) => [48 + r * Math.cos(u), 40 + r * 0.67 * Math.sin(u)];
      limb(sparks[j % 3], point(a), point(a + 0.25), 2 - t * 1.5);
    }
}

const count = 192;
const dir = fs.mkdtempSync(
  path.join(
    path.resolve(process.argv[3] || require("node:os").tmpdir()),
    "bfl-art-",
  ),
);
const run = (...args) =>
  cp.execFileSync(cli, args, {
    cwd: dir,
    stdio: ["ignore", "ignore", "inherit"],
  });
cmd("doc.set_stage", { background: colors[0] });
for (let n = 0; n < count; n++) {
  if (n) {
    cmd("timeline.insert_blank_keyframe", { frame: n });
    cmd("timeline.goto", { frame: n });
  }
  if (n < 160) draw(n);
  else effect(n - 160);
}
fs.writeFileSync(path.join(dir, "poses.json"), JSON.stringify(commands));
run(
  "new",
  "--width",
  "96",
  "--height",
  "80",
  "--fps",
  "24",
  "--out",
  "empty.anicraft",
);
run("run", "empty.anicraft", "poses.json", "--save", "players.anicraft");
run("render-seq", "players.anicraft", "--scale", "4", "--out-dir", "renders");
// Vote across each pixel's 8x8 samples. Ignore antialiased edges between
// material IDs. Use center samples to break ties and preserve narrow lines.
const tiles = Buffer.alloc(count * 1920);
const palette = new Map(colors.map((s, id) => [parseInt(s.slice(1), 16), id]));
for (let n = 0; n < count; n++) {
  const file = "frame_" + String(n + 1).padStart(5, "0") + ".png";
  const { data, width } = PNG.sync.read(
    fs.readFileSync(path.join(dir, "renders", file)),
  );
  const votes = new Uint8Array(inks.length);
  for (let p = 0; p < 1920; p++) {
    votes.fill(0);
    let best = 0,
      high = 0;
    for (let v = 0; v < 8; v++)
      for (let u = 0; u < 8; u++) {
        const i = 4 * ((Math.floor(p / 48) * 8 + v) * width + (p % 48) * 8 + u);
        const id = palette.get(data.readUIntBE(i, 3));
        if (id === undefined) continue;
        votes[id] += u >= 2 && u < 6 && v >= 2 && v < 6 ? 2 : 1;
        if (votes[id] > high) {
          best = id;
          high = votes[id];
        }
      }
    tiles[n * 1920 + p] = best;
  }
}
for (let i = 0; i < count; i++) {
  const n = tiles.subarray(i * 1920, (i + 1) * 1920).filter(Boolean).length;
  if (n < (i < 160 ? 180 : 1)) throw Error("Incomplete AniCraft cell " + i);
}
const atlas = {
  inks,
  recipes,
  crests,
  tiles: require("node:zlib")
    .deflateSync(tiles, { level: 9 })
    .toString("base64"),
};
fs.writeFileSync("players.json", JSON.stringify(atlas) + "\n");
console.log(count, "poses exported from", path.join(dir, "players.anicraft"));
