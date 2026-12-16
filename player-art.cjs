// Player 07, adapted for a separately rendered football and roster numbers.
const { PNG } = require("pngjs");
const colors = {
  k: "0b1024",
  d: "172743",
  a: "2c4560",
  b: "567692",
  c: "92adc6",
  w: "d9ecf5",
  W: "fffdf0",
  r: "912b23",
  o: "e5541b",
  O: "ff9022",
  Y: "ffca55",
  y: "ffeb98",
  t: "023c51",
  u: "006673",
  v: "009a97",
  x: "15cdb2",
  X: "6af1cf",
  m: "64352f",
  n: "ad6040",
  N: "ec9a60",
  f: "70321d",
  F: "bb5729",
  G: "f19146",
};
const width = 48,
  height = 40,
  cols = 6;
const rows = [
  "Sprint",
  "Carry",
  "Upfield",
  "Downfield",
  "Away",
  "Toward",
  "Block",
  "Actions",
  "Warmup",
];
const moves = ["Ready", "Set", "Throw", "Catch", "Dive", "Down"];
const atlas = new PNG({ width: width * cols, height: height * rows.length }),
  frames = [];
const p = Array.from({ length: height }, () => Array(width).fill(" "));
const mask = new PNG({ width: atlas.width, height: atlas.height }),
  regions = p.map((r) => r.slice());

atlas.data.fill(0);
mask.data.fill(0);
let area = 0,
  numberPos;
function region(c) {
  if (!area || c === "k") return [0, 0];
  if (area === 1) {
    if ("roOYy".includes(c))
      return [1, [40, 80, 128, 175, 213]["roOYy".indexOf(c)]];
    if ("wW".includes(c)) return [2, c === "W" ? 128 : 90];
    return [0, 0];
  }
  if (area === 5) return [5, c === "W" ? 128 : 90];
  if ("oOY".includes(c)) return [6, c === "o" ? 94 : 145];
  if ("tuvxX".includes(c))
    return [area === 7 ? 7 : 3, [50, 87, 128, 162, 195]["tuvxX".indexOf(c)]];
  if ("dabcwW".includes(c))
    return [area, [38, 55, 80, 102, 120, 144]["dabcwW".indexOf(c)]];
  return [0, 0];
}
let minX, minY, maxX, maxY;
function put(x, y, col) {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 1 || y < 1 || x >= width - 1 || y >= height - 1)
    throw Error([x, y, col]);
  p[y][x] = col;
  regions[y][x] = region(col);
}
function box(x, y, w, h, col) {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) put(x + i, y + j, col);
}
function stamp(x, y, lines, flip = false) {
  lines.forEach((str, j) =>
    [...str].forEach((v, i) => {
      if (v !== ".") put(x + (flip ? str.length - 1 - i : i), y + j, v);
    }),
  );
}
function line(x, y, X, Y, col, size = 1) {
  const steps = Math.max(1, Math.abs(x - X), Math.abs(y - Y));
  for (let j = 0; j <= steps; j++) {
    let cx = Math.round(x + ((X - x) * j) / steps),
      cy = Math.round(y + ((Y - y) * j) / steps);
    for (let i = -size; i <= size; i++)
      for (let k = -size; k <= size; k++)
        if (i * i + k * k <= (size / 2) ** 2 + 0.27) put(cx + i, cy + k, col);
  }
}
function bar(x, y, X, Y, sz, base, mid, lit) {
  line(x, y, X, Y, "k", sz + 2);
  line(x, y, X, Y, base, sz);
  line(x, y - 1, X, Y - 1, mid, sz - 2);
  line(x - 1, y - 1, X - 1, Y - 1, lit);
}
// Side shell, inset ear guard, tinted visor and a two-bar cage.
const side = [
  "....kkkkkk.....",
  "..kkYYyyYWkk...",
  ".kOYyyYYOWWOk..",
  ".kOYYOOOOWWOk..",
  "kYOOOOOOWWOOOk.",
  "kOOOWWOookkkkkk",
  "kOoOOWookbXWXXk",
  "koooWWokkaddkk.",
  "kroWookckNnnNkk",
  ".krrokoakccccck",
  "..krrrkkakmdkck",
  "...kkkk.kcwwwck",
  ".........kkkkk.",
];
const quarterBack = [
  "...kkkkkk....",
  "..kOOWWYYkk..",
  ".kYOOWWOYOk..",
  ".kOOOWWOOOOk.",
  "kOOOOWWOOOOOk",
  "kOoooWWWWook.",
  "kooooWWwooOk.",
  "krooooWWoork.",
  "krooorWWorrk.",
  ".krrrroorrk..",
  "..kkkWWWkk...",
  "....kkkkk....",
];
const quarterFront = [
  "...kkkkkk....",
  "..kOYYYWYkk..",
  ".kYOOWWOYOk..",
  ".kOOOWWOOOOk.",
  "kOOOOWWOOOOOk",
  "kOoookkkkkkkk",
  "kooOkbXWkkXWk",
  "kroOkdddkddkk",
  "krrkkNnnkNnNk",
  ".krkbccccccck",
  "..kkakakkkck.",
  "....kccccck..",
  ".....kkkkk...",
];
const ahead = [
  "....kkkkk....",
  "..kkYYWWYkk..",
  ".kOYYOWWOYOk.",
  ".kYOOOWWOOOk.",
  "kOOOOOWWOOOOk",
  "kOoookkkooook",
  "kokkkabbkkkkk",
  "krkbXWkXWbkOk",
  "korkddkddkrok",
  ".kocNNnNNcok.",
  ".kkbcccccbkk.",
  "...kakckak...",
  "....kccck....",
];
const back = [
  "....kkkkk....",
  "..kkYYWWYkk..",
  ".kOYYOWWOYOk.",
  ".kYOOOWWOOOk.",
  "kYOOOOWWOOOOk",
  "kOOOoOWWOOOOk",
  "koOOoOWWOOook",
  "kooooowwoorok",
  "kroooowwoorrk",
  ".krrrroorrrk.",
  "..kkkWWWkkk..",
  "....kkkkk....",
];
function helmet(x, y, dir) {
  area = 1;
  const shell =
    dir === -2
      ? quarterBack
      : dir === 2
        ? quarterFront
        : dir === 1
          ? ahead
          : dir === -1
            ? back
            : side;
  stamp(x - 6, y - 6, shell);
}
function leg(x, y, k, l, u, v, far, face = 0) {
  area = 7;
  bar(k, l, u, v, 3, far ? "d" : "t", far ? "a" : "u", far ? "b" : "v");
  line(k, l + 2, Math.round((k + u) / 2), Math.round((l + v) / 2), "o", 2);
  area = 4;
  bar(x, y, k, l, 5, far ? "a" : "b", far ? "b" : "w", far ? "c" : "W");
  line(x - 1, y - 1, k - 1, l - 1, far ? "u" : "v");
  put(x - 2, y, "o");
  area = 0;
  const flip = face < 0;
  stamp(
    u - (flip ? 4 : 2),
    v - 1,
    far
      ? [".kkkk...", "kbadakk.", "kddabbak", ".kakkak."]
      : [".kkkk...", "kbwackk.", "kddabcwk", ".kckkck."],
    flip,
  );
}
function glove(a, b, far) {
  area = 0;
  stamp(
    a - 2, b - 2,
    far
      ? [".kkk.", "kcwck", "kbbak", ".kdk.", ".kkk."]
      : [".kkk.", "kwWWk", "kcwwk", "kdbk.", ".kk.."],
  );
}
function arm(x, y, u, v, a, b, far) {
  area = 0;
  // Outline both segments together to avoid a black seam at the elbow.
  line(x, y, u, v, "k", 5);
  line(u, v, a, b, "k", 5);
  line(x, y, u, v, "m", 3);
  line(u, v, a, b, "m", 3);
  line(x, y, u, v, "n", 2);
  line(u, v, a, b, "n", 2);
  if (!far) {
    line(x, y - 1, u, v - 1, "N");
    line(u, v - 1, a, b - 1, "N");
  }
  glove(a, b, far);
  area = 3;
  stamp(
    x - 3,
    y - 3,
    far
      ? [
          "..kkk..",
          ".kvuuk.",
          "kvuuutk",
          "kuuuutk",
          "ktttttk",
          ".koook.",
          "..kkk..",
        ]
      : [
          "..kkk..",
          ".kXXxk.",
          "kxxvvvk",
          "kvvvvuk",
          "kuuuutk",
          "kYYYYYk",
          ".kkkkk.",
        ],
  );
}
function chest(x, y, dir) {
  area = 4;
  stamp(x - 6, y - 5, [
    "..kkkkkkkkk..",
    ".kxxXXXXxxxk.",
    "kxxvvvvvvvvvk",
    "kvvvvuuuvvvuk",
    "kuvvvvuuvvuuk",
    ".kuvvvvvvvuk.",
    ".kuuvvvvuutk.",
    "..kuuuuuttk..",
    "..ktttttttk..",
    "..kkkoYokkk..",
    "..kbccwcwbk..",
    "..kcwwwwwck..",
    "...kbbccbk...",
  ]);
  numberPos = [x - 3 + (dir === 0 ? 1 : 0), y - 3];
}

function pose(r, i) {
  const act = r === 8 ? "Ready" : r === 7 ? moves[i] : "",
    dir = [0, 0, -2, 2, -1, 1, 0, 0, 0][r];
  const block = r === 6,
    run = r < 6,
    straight = r === 4 || r === 5;
  const t = (i * Math.PI) / 3,
    swing = Math.cos(t),
    lift = Math.sin(t);
  const bob = [-1, 1, 0, -1, 1, 0][i];
  let x = 23,
    y = run
      ? 23 + bob
      : block
        ? 25 + [0, 1, 0, -1, 0, 1][i]
        : act === "Set"
          ? 27
          : act === "Catch"
            ? 19
            : 23;
  const lean = straight
    ? 0
    : block
      ? 5
      : act === "Set"
        ? 6
        : act === "Throw"
          ? -1
          : act === "Ready"
            ? 1
            : 3;
  if (block) x += [-1, 0, 1, 2, 1, 0][i];
  const top = x + lean,
    cy = y - 5;
  if (act === "Dive" || act === "Down") {
    const down = act === "Down",
      yy = down ? 32 : 25;
    leg(17, yy, 12, yy - 2, 7, yy - (down ? 1 : 7), true, -1);
    arm(26, yy - 3, 32, yy - 2, 38, yy - (down ? 0 : 5), true);
    area = 3;
    bar(17, yy - 1, 25, yy - 1, 7, "t", "v", "x");
    leg(18, yy + 1, 12, yy + 1, 6, yy + (down ? 1 : 3), false, -1);
    helmet(32, yy - (down ? 2 : 5), 0);
    arm(25, yy, 31, yy + 2, 37, yy + (down ? 2 : 0), false);
    return;
  }
  function limb(far) {
    let s = far ? -1 : 1,
      h = swing * s,
      offset = straight ? s * 3 : r === 2 || r === 3 ? s * 2 : 0;
    if (r === 8 && i === 5) {
      if (far) leg(x, y, x + 7, y + 1, x + 16, y - 4, true);
      else leg(x, y, x - 1, 29, x - 3, 34, false);
    } else if (run) {
      const sx = straight ? 0 : r >= 2 ? 0.72 : 1;
      const dep = straight ? dir : 0;
      // Contact, weight transfer, push-off, extension, heel lift, knee drive.
      const phase = (i + (far ? 3 : 0)) % 6;
      const fy = [32, 35, 34, 31, 25, 28][phase] + Math.round(dep * h * 2);
      const ankle = Math.round(x + offset + sx * [9, 3, -5, -11, -9, 2][phase]);
      const knee = Math.round(x + offset + sx * [7, 5, 1, -4, -1, 6][phase]);
      leg(
        x + offset,
        y,
        knee,
        Math.round(y + [3, 4, 5, 5, 4, 2][phase] + dep * h),
        ankle,
        fy,
        far,
        straight ? s : 1,
      );
    } else {
      let a = block ? (far ? 3 : -8) : s * 5,
        b = act === "Catch" ? s * 4 : a;
      if (act === "Set") a = far ? 3 : -10;
      if (act === "Throw") a = far ? 8 : -6;
      if (block) a += Math.round(Math.cos(t) * 2) * s;
      leg(
        x + s * 2,
        y,
        x + Math.round(a / 2) + 3,
        y + 4,
        x + a,
        act === "Catch" ? (far ? 26 : 29) : 34,
        far,
      );
    }
  }
  let frontGlove;
  function arms(far) {
    const s = far ? 1 : -1;
    const sx = top + s * (straight ? 6 : block || act === "Catch" ? (far ? 5 : 3) : 5),
      sy = cy - 2;
    let elbowX, elbowY, handX, handY;
    if (r === 8) {
      // Reach to the helmet, lift both arms, or follow through on a punt.
      const gestures = [
        [
          [33, 20, 34, 17],
          [15, 21, 20, 18],
        ],
        [
          [33, 20, 34, 17],
          [14, 15, 19, 10],
        ],
        [
          [33, 21, 34, 18],
          [14, 13, 19, 9],
        ],
        [
          [35, 17, 40, 14],
          [13, 17, 8, 14],
        ],
        [
          [33, 12, 33, 6],
          [15, 12, 15, 6],
        ],
        [
          [33, 19, 38, 20],
          [14, 16, 9, 14],
        ],
      ];
      [elbowX, elbowY, handX, handY] = gestures[i][far ? 0 : 1];
    } else if (block) {
      const drive = Math.round(swing);
      elbowX = sx + (far ? 5 : 4) + drive;
      elbowY = sy + (far ? 3 : 6) - drive;
      handX = elbowX + (far ? 5 : 6);
      handY = elbowY - (far ? 4 : 3) + Math.round(lift);
    } else if (act === "Throw") {
      [elbowX, elbowY, handX, handY] = far ? [32, 19, 36, 15] : [12, 15, 12, 9];
    } else if (act === "Ready") {
      [elbowX, elbowY, handX, handY] = far
        ? [34, 21, 32, 17]
        : [21, 23, 27, 22];
    } else if (act === "Set") {
      [elbowX, elbowY, handX, handY] = far
        ? [36, 26, 35, 32]
        : [23, 26, 27, 31];
    } else if (act === "Catch") {
      [elbowX, elbowY, handX, handY] = far ? [35, 10, 38, 5] : [28, 15, 34, 11];
    } else if (r === 1 && !far) {
      [elbowX, elbowY, handX, handY] = [sx + 2, sy + 7, top + 3, sy + 5];
    } else if (straight) {
      const reach = dir * s * swing;
      elbowX = sx + s * 2;
      elbowY = sy + 5;
      handX = sx - s * Math.round(1 - reach);
      handY = Math.round(sy + 5 + 4 * reach);
    } else {
      // Opposite arm leads the planted foot. Keep the fist clear of the hip.
      const phase = (i + (far ? 3 : 0)) % 6;
      elbowX = sx + [-5, -4, 0, 3, 1, -3][phase];
      elbowY = sy + [2, 4, 6, 5, 6, 5][phase];
      handX = elbowX + [2, 5, 5, 5, 5, 5][phase];
      handY = elbowY + [5, 3, -2, -4, -3, 1][phase];
    }
    if (!far && (act === "Catch" || (r === 8 && (i === 1 || i === 2))))
      frontGlove = [handX, handY];
    arm(sx, sy, elbowX, elbowY, handX, handY, far);
  }
  limb(true);
  arms(true);
  limb(false);
  chest(top, cy, dir);
  const hx = top + (straight ? 0 : act === "Set" ? 6 : block ? 4 : 2),
    hy = cy - (act === "Set" ? 4 : block ? 7 : act === "Catch" ? 7 : 9);

  arms(false);
  helmet(hx, hy + (r === 8 && i === 2 ? 1 : 0), dir);
  if (frontGlove) glove(...frontGlove, false);
}
for (let r = 0; r < rows.length; r++)
  for (let i = 0; i < cols; i++) {
    p.forEach((row) => row.fill(" "));
    try {
      numberPos = null;
      pose(r, i);
    } catch (e) {
      console.error(r, i);
      throw e;
    }
    minX = width;
    minY = height;
    maxX = maxY = 0;
    for (let j = 0; j < height; j++)
      for (let k = 0; k < width; k++) {
        const v = p[j][k];
        if (v === " ") continue;
        if (!colors[v]) throw Error(v);
        const addr = ((r * height + j) * atlas.width + i * width + k) * 4;
        const [role, shade] = regions[j][k];
        mask.data[addr] = role;
        mask.data[addr + 1] = shade;
        if (role === 3 && numberPos) {
          const u = k - numberPos[0],
            v = j - numberPos[1];
          if (u >= 0 && u < 7 && v >= 0 && v < 5)
            mask.data[addr + 2] = 1 + v * 7 + u;
        }
        atlas.data.writeUInt32BE(parseInt(colors[v] + "ff", 16), addr);
        minX = Math.min(minX, k);
        maxX = Math.max(maxX, k);
        minY = Math.min(minY, j);
        maxY = Math.max(maxY, j);
      }
    frames.push({
      name: r === 7 ? moves[i] : rows[r] + "-" + (i + 1),
      x: i * width,
      y: r * height,
      w: width,
      h: height,
      bounds: [minX, minY, maxX, maxY],
    });
  }

const palette = [null],
  tiles = Buffer.alloc(width * height * frames.length),
  keys = new Map();
for (let n = 0; n < frames.length; n++)
  for (let j = 0; j < 1920; j++) {
    const offset =
      4 *
      ((Math.floor(n / 6) * 40 + Math.floor(j / 48)) * 288 +
        (n % 6) * 48 +
        (j % 48));
    if (!atlas.data[offset + 3]) continue;
    const [role, shade, num] = mask.data.subarray(offset, offset + 3);
    const entry = role
      ? [role, shade, num]
      : [0, ...atlas.data.subarray(offset, offset + 3)];
    const key = entry.join();
    if (!keys.has(key)) keys.set(key, palette.push(entry) - 1);
    tiles[n * 1920 + j] = keys.get(key);
  }
if (palette.length > 256) throw Error("Palette limit");
module.exports = { palette, tiles: tiles.toString("base64") };
