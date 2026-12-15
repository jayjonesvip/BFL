// Original pixel insignia. The 11 x 9 masks are mirrored with the helmet.
const insignia = [
  [0x1fc, 0x3f8, 0x30, 0x7fe, 0x3fc, 0x70, 0xc0, 0x180, 0x100],
  [0x70, 0xd8, 0x18c, 0x306, 0x673, 0x306, 0x18c, 0xd8, 0x70],
  [0, 0x60, 0xf1, 0x19b, 0x30e, 0x63c, 0x78, 0x30, 0],
  [0x7ff, 0x3fe, 0x70, 0x70, 0x1fc, 0xf8, 0x70, 0x20, 0x20],
  [0x7ff, 0x3fe, 0x1c, 0x7f8, 0x3f0, 0x38, 0x1f0, 0xe0, 0x40],
  [0x73e, 0x39c, 0x18c, 0x18c, 0x318, 0x318, 0x630, 0x630, 0x420],
  [0x60, 0x70, 0x678, 0x33c, 0x19e, 0x33c, 0x678, 0x70, 0x60],
  [0x20, 0x32, 0x1b6, 0x1fc, 0x3fe, 0x38e, 0x1dc, 0xf8, 0x70],
  [0x222, 0x777, 0x3fe, 0x1fc, 0x1fc, 0, 0x1fc, 0xf8, 0x70],
  [0x20, 0x70, 0xf8, 0x1dc, 0x38e, 0x667, 0x20, 0x70, 0xf8],
  [0xf8, 0x1fc, 0x38e, 0x303, 0x63f, 0x303, 0x38e, 0x1fc, 0xf8],
  [0x660, 0x330, 0x198, 0xcc, 0x66, 0xcc, 0x198, 0x330, 0x660],
  [0x20, 0x70, 0xfa, 0x1df, 0x38e, 0x71c, 0x238, 0x70, 0x20],
  [0x7f0, 0x3fc, 0x1fe, 0x7, 0x3ff, 0x1fe, 0xce, 0x7c, 0x38],
  [0x707, 0x38e, 0x1dc, 0xf8, 0x70, 0xf8, 0x1dc, 0x38e, 0x707],
  [0x20, 0x70, 0x70, 0x1fc, 0x1fc, 0x70, 0x777, 0x3fe, 0x1fc],
  [0x7ff, 0x3fc, 0x1e0, 0x3fe, 0x1fc, 0xf0, 0x7c, 0x38, 0x10],
  [0x20, 0x124, 0x1fc, 0xf8, 0x7ff, 0xf8, 0x1fc, 0x124, 0x20],
  [0x222, 0x36c, 0x1fc, 0x1fc, 0x70, 0x70, 0xf8, 0x1dc, 0x38e],
  [0x199, 0x333, 0x666, 0x666, 0x666, 0x333, 0x199, 0xcc, 0x44],
  [0x1ff, 0x3fe, 0x380, 0x3fc, 0x1fe, 0xe, 0x70e, 0x7fc, 0x3f8],
  [0x20, 0x70, 0xf8, 0x1dc, 0x38e, 0x707, 0x20, 0x70, 0x20],
  [0x401, 0x603, 0x707, 0x38e, 0x1dc, 0xf8, 0x70, 0x20, 0x20],
  [0x20, 0x70, 0x3fe, 0x1fc, 0x70, 0x633, 0x367, 0x1fe, 0x78],
  [0x1c, 0x3e, 0x73, 0x3e0, 0x7ff, 0x3e0, 0x73, 0x3e, 0x1c],
  [0x33, 0x66, 0xcc, 0x198, 0x330, 0x198, 0xcc, 0x66, 0x33],
  [0x20, 0x70, 0x20, 0x1fc, 0x3fe, 0x222, 0x70, 0xf8, 0x20],
  [0x7ff, 0x3fe, 0x1c0, 0x3fc, 0x1f8, 0xe0, 0x70, 0x38, 0x1c],
  [0x38, 0xfc, 0x1ce, 0x380, 0x700, 0x380, 0x1ce, 0xfc, 0x38],
  [0x71c, 0x39e, 0x1cf, 0xe7, 0x73, 0x39, 0x1c, 0xe, 0x7],
  [0x777, 0x3fe, 0x1dc, 0xf8, 0x70, 0x20, 0x70, 0xf8, 0x20],
  [0x603, 0x707, 0x38e, 0x1dc, 0x1fc, 0xf8, 0x70, 0x70, 0x20],
];
function crest(r, i, trim, shell) {
  const luminance = (c) =>
    [1, 3, 5].reduce(
      (v, n, k) => v + [0.3, 0.6, 0.1][k] * parseInt(c.slice(n, n + 2), 16),
      0,
    );
  const light = luminance(shell) > 134;
  let color =
    Math.abs(luminance(trim) - luminance(shell)) > 78
      ? trim
      : light
        ? "#0c213a"
        : "#fff6d5";
  for (let pass = 0; pass < 2; pass++)
    insignia[i].forEach((row, y) => {
      for (let x = 0; x < 11; x++)
        if (row & (1024 >> x)) {
          const d = 1 - pass;
          r(
            13 + 2 * x - d,
            17 + 2 * y - d,
            2 + d * 2,
            2 + d * 2,
            pass ? color : light ? "#ffffffb0" : "#041427",
          );
        }
    });
}
function ribbon(x, y, w, h, color) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  rect(x, y, w, h, color);
  for (let j = 0; j < 5; j++)
    rect(
      x,
      y + (j * h) / 5,
      w,
      h / 5 + 1,
      ["#ffffff16", "#ffffff0b", "#00000004", "#00051b13", "#00051b27"][j],
    );
  for (let k = -h; k < w + h; k += 13) {
    ctx.fillStyle = "#ffffff08";
    ctx.beginPath();
    ctx.moveTo(x + k, y);
    ctx.lineTo(x + k + 4, y);
    ctx.lineTo(x + k + 4 - h * 0.55, y + h);
    ctx.lineTo(x + k - h * 0.55, y + h);
    ctx.fill();
  }
  ctx.restore();
}
function stadiumLights(t) {
  const beams = surface("beam", 796, 298, (c, r) => {
    for (let s of [-1, 1]) {
      c.save();
      c.translate(s < 0 ? 0 : 796, 0);
      c.scale(-s, 1);
      for (let y = 0; y < 290; y++) {
        r(65 + y * 0.55, y, 58 + y * 0.5, 1, "#b2dcff0e");
        r(70 + y * 0.16, y, 15 + y * 0.27, 1, "#ffe7b310");
      }
      c.restore();
    }
    for (let j = 0; j < 78; j++)
      r((j * 149) % 796, 166 + ((j * 137) % 121), 3, 2, "#ffffff78");
  });
  ctx.drawImage(beams, 0, 0, 398, 149);
  for (let j = 0; j < 6; j++) {
    let n = Math.floor(t / 5) * 6 + j,
      x = (n * 127 + 23) % 394,
      y = 88 + ((n * 37) % 53);
    rect(x - 2, y, 5, 1, "#ffffffbf");
    rect(x, y - 2, 1, 5, "#fffffff0");
  }
}
function arenaDeck() {
  const img = surface("deck", 704, 174, (c, r) => {
    r(0, 0, 704, 174, "#081729");
    for (let i = 0; i < 2; i++) {
      let col = club(i).uniforms[0][2];
      r(i * 352, 0, 352, 54, shade(col, -0.54));
      for (let j = 0; j < 54; j++)
        r(i * 352, j, 352, 1, "rgba(4,14,30," + j / 55 + ")");
      for (let j = 0; j < 9; j++)
        for (let k = 0; k < 42; k++)
          r(i ? 704 - j * 11 - k : 0 + j * 11 + k, k, 5, 1, "#ffffff0a");
    }
    r(351, 5, 2, 42, "#6fadc94f");
  });
  ctx.drawImage(img, 0, 169, 352, 87);
}
// Pixel hands pivot at the wrist with the official's forearm.
function signalHand(x, y, angle, point = false) {
  const rows = point
    ? [
        "....##########",
        "...#hhhhhhhhhl#",
        "..#hllllllssss#",
        ".#hllll#######",
        "#llllllssl#",
        "#lllllssll#",
        "#sssll####",
        ".##ssslss#",
        "...######",
      ]
    : [
        ".....##......",
        "...##hh###...",
        "..#hlhhlhh#..",
        "..#hlhhlhl##.",
        "..#hlhhlhlhh#",
        "..#llsllslhl#",
        "..#llsllslll#",
        "###llsllslsl#",
        "#hlhllllllsl#",
        "#hlhllllllls#",
        ".#hlhlllhlss#",
        "..#hllssllss#",
        "...#llllsss#.",
        "....#llsss#..",
        "....#lllls#..",
      ];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + (point ? 0 : Math.PI / 2));
  ctx.scale(0.8, 0.8);
  ctx.translate(point ? -2 : -7, point ? -5 : -13);
  const colors = { "#": "#081522", s: "#bd683f", l: "#f0a76a", h: "#ffd197" };
  for (let j = 0; j < rows.length; j++)
    for (let k = 0; k < rows[j].length; k++) {
      const col = colors[rows[j][k]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(k, j, 1.12, 1.12);
    }
  ctx.restore();
}
