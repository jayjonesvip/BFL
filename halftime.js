// Render at the broadcast's native aspect ratio in both field layouts.
let halfCanvas;
function drawHalftime(game) {
  if (!halfCanvas) {
    halfCanvas = document.createElement("canvas");
    halfCanvas.width = 480;
    halfCanvas.height = 270;
  }
  const paint = halfCanvas.getContext("2d"),
    home = club(0),
    away = club(1);
  const g = paint,
    N = "#09152d",
    W = "#fff6dd",
    Y = "#ffcf45",
    B = home.uniforms[0][2],
    R = "#ec403e",
    T = "#59e3d0",
    L = "#9adfff",
    S = Math.sin,
    F = Math.floor,
    D = 10;
  function r(x, y, w, h, a) {
    g.fillStyle = a;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function e(x, y, w, h, a) {
    for (let j = -h; j <= h; j++) {
      let k = Math.round(w * Math.sqrt(1 - (j * j) / h / h));
      r(x - k, y + j, 2 * k + 1, 1, a);
    }
  }
  function p(a, ...v) {
    g.fillStyle = a;
    g.beginPath();
    for (let i = 0; i < v.length; i += 2)
      g.lineTo(Math.round(v[i]), Math.round(v[i + 1]));
    g.closePath();
    g.fill();
  }
  function txt(s, x, y, size, col = W, max = 470) {
    g.font = size + 'px "Jersey 10"';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = col;
    g.fillText(s, x, y, max);
  }
  function frame(x, y, w, h, a) {
    r(x + 4, y, w - 8, h, N);
    r(x, y + 4, w, h - 8, N);
    r(x + 3, y + 3, w - 6, h - 6, a);
  }
  function logo(x, y, z = 1, ink = W) {
    g.save();
    g.translate(x, y);
    g.scale(z, z);
    g.transform(1, 0, -0.16, 1, 0, 0);
    txt("BFL", 0, 1, 29, ink);
    for (let i = 0; i < 3; i++) r(-28, -8 + i * 6, 11, 2, ink === W ? T : B);
    g.restore();
  }
  function sky(t) {
    for (let i = 0; i < 36; i++)
      r(
        0,
        i * 6,
        480,
        6,
        "hsl(" + (222 + i * 5) + " 71% " + (31 + i * 1.24) + "%)",
      );
    e(320, 127, 45, 45, "#ffe899");
    for (let j = 0; j < 7; j++) r(275, 122 + j * 6, 90, j * 0.65, "#ff9c6b");
    for (let i = 0; i < 17; i++) {
      let x = ((i * 171 + 600 - t * 6) % 610) - 88,
        y = 18 + ((i * 41) % 113);
      for (let k = 0; k < 4; k++)
        r(
          x + 10 * k,
          y + k * 3,
          18 + (((i + k) * 19) % 62),
          3,
          k == 3 ? "#ffcca666" : "#ffd0da35",
        );
    }
    for (let i = 0; i < 44; i++) {
      let x = i * 12 - 15,
        y = 143 + F(20 * S(7 * i) + 7 * S(i));
      r(x, y, 14, 60, "#513661");
      r(x, y, 3, 60, "#844978");
      for (let j = 0; j < 5; j++) r(x + 6, y + 4 + j * 6, 3, 2, "#ffad7a");
    }
  }
  function stands(t) {
    for (let i = 0; i < 4; i++) {
      let x = [9, 97, 350, 438][i],
        y = i === 0 || i === 3 ? 69 : 120;
      r(x + 15, y, 4, 100, N);
      r(x - 2, y - 2, 38, 21, N);
      for (let j = 0; j < 18; j++)
        r(x + (j % 6) * 6, y + F(j / 6) * 6, 5, 5, W);
    }
    for (let x = 0; x < 480; x += 3) {
      let y = F(183 - 77 * ((x - 240) / 240) ** 2);
      r(x, y, 3, 165, N);
      r(x, y, 3, 3, L);
      for (let i = 0; i < 14; i++) {
        let k = (x * 131 + i * 397) % 47;
        r(
          x,
          y + 6 + i * 4,
          3,
          3,
          [B, "#163375", "#386bea", N, W, R, "#102460"][k % 7],
        );
        if ((k + F(t * 6)) % 29 == 0) r(x, y + 6 + i * 4, 2, 2, W);
      }
      r(x, y + 32, 3, 5, N);
      r(x, y + 34, 3, 2, T);
    }
    p("#176352", -28, 270, 117, 215, 363, 215, 508, 270);
    for (let i = 0; i < 11; i++) {
      let x = 120 + i * 24;
      r(x, 215, 1, 1, W);
      p("#90ceb0", x, 215, x + 1, 215, 42 + 40 * i, 270, 40 + 40 * i, 270);
    }
    r(110, 216, 260, 2, W);
    logo(240, 238, 0.84);
  }
  function jet(x, y, s, col, t) {
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.rotate(-0.21);
    g.scale(s, s);
    for (let i = 0; i < 95; i++) {
      let a = -39 - i * 6,
        b = 2 + S(i * 0.18 - t * 4) * i * 0.045;
      r(a, b - 2 - i * 0.04, 7, 5 + i * 0.08, col);
      r(a, b - 2 - i * 0.04, 7, 1 + i * 0.018, "#ffffff65");
    }
    p(Y, -37, -3, -53 - 6 * S(t * 87), 1, -37, 4);
    p(
      N,
      -42,
      -5,
      -36,
      -6,
      -43,
      -24,
      -31,
      -24,
      -13,
      -8,
      7,
      -8,
      16,
      -13,
      24,
      -13,
      36,
      -7,
      58,
      -2,
      40,
      5,
      20,
      6,
      16,
      10,
      -12,
      10,
      -27,
      6,
      -42,
      6,
    );
    p(
      "#8aa3c2",
      -39,
      -4,
      -32,
      -4,
      -40,
      -22,
      -33,
      -22,
      -14,
      -6,
      10,
      -6,
      32,
      -5,
      53,
      -2,
      36,
      2,
      -39,
      2,
    );
    p(W, -36, -6, 30, -6, 49, -2, 10, -3);
    p(L, 11, -7, 17, -11, 23, -11, 31, -7);
    p("#445475", -25, 0, 16, 0, -11, 17, -24, 17, -15, 4);
    p("#bccbdd", -19, 1, 9, 1, -12, 14, -20, 14);
    r(-36, -19, 8, 3, R);
    r(-40, -3, 4, 7, "#405270");
    g.restore();
  }
  function fly(t) {
    sky(t);
    stands(t);
    let x = -65 + 390 * t;
    jet(x - 111, 92 - x * 0.115, 0.92, R, t);
    jet(x, 139 - x * 0.115, 1.21, W, t);
    jet(x - 151, 171 - x * 0.115, 1.31, "#4daaff", t);
  }
  function blimp(t) {
    sky(t + 3);
    let x = 165 + t * 76,
      y = 98 + 5 * S(3 * t);
    g.save();
    g.translate(F(x), F(y));
    for (let d of [-1, 1]) {
      p(N, -99, 0, -150, d * 69, -109, d * 69, -53, 0);
      p(R, -100, 0, -144, d * 65, -112, d * 65, -57, 0);
      r(-125, 51 * d - 4, 14, 6, W);
    }
    frame(-29, 46, 69, 26, "#909cb4");
    for (let i = 0; i < 6; i++) r(-23 + i * 10, 55, 7, 8, N);
    e(0, 0, 135, 57, N);
    e(0, 0, 131, 54, "#637cb0");
    e(0, -8, 129, 44, "#d5e0ed");
    e(0, -23, 111, 26, W);
    e(0, 0, 131, 26, B);
    frame(-98, -25, 196, 51, N);
    for (let j = -90; j <= 90; j += 6) {
      let a = (j + F(t * 14) * 6) % 24 === 0 ? W : "#51748a";
      r(j, -23, 3, 2, a);
      r(-j, 22, 3, 2, a);
    }
    txt(home.abbr, -72, 1, 25, L, 45);
    txt(game.score[0], -28, 1, 34, W, 40);
    txt(game.score[1], 28, 1, 34, W, 40);
    txt(away.abbr, 71, 1, 25, "#ff8973", 45);
    r(-2, -4, 5, 6, Y);
    logo(0, -37, 0.72, N);
    if (F(t * 6) % 2) e(0, -59, 3, 2, R);
    g.restore();
    stands(t);
  }

  function face(x, y, skin, hair, t, talk, fan = false) {
    g.save();
    g.translate(F(x), F(y));
    let dark = skin === "#ffb378" ? "#c36a48" : "#703b36";
    frame(-34, -12, 68, 22, skin);
    frame(-29, -32, 58, 63, dark);
    r(-24, -24, 46, 45, skin);
    r(-18, 20, 34, 6, skin);
    r(-24, -29, 45, 10, hair);
    r(-25, -26, 6, 17, hair);
    r(18, -26, 7, 14, hair);
    if (fan) {
      r(-32, -35, 62, 17, N);
      r(-29, -36, 56, 14, B);
      r(-23, -40, 43, 7, B);
      r(-5, -44, 9, 5, R);
      r(-32, -25, 63, 4, W);
      r(-18, -21, 56, 5, R);
      txt(home.abbr, 0, -30, 16, W);
    } else {
      for (let i = 0; i < 5; i++)
        r(-24 + i * 9, -34 - ((i * 3) % 5), 13, 13, hair);
      r(-19, -33, 26, 3, "#ffffff42");
      for (let d of [-1, 1]) {
        r(d * 30 - 4, -20, 8, 26, N);
        r(d * 31 - 2, -10, 5, 12, "#506687");
      }
      r(29, 3, 3, 13, N);
      r(15, 14, 16, 2, N);
      r(12, 12, 8, 6, N);
    }
    for (let d of [-1, 1]) {
      let a = d * 12;
      r(a - 6, -12, 12, 3, hair);
      if ((t + (skin === "#ffb378" ? 0 : 0.6)) % 2.2 < 0.12)
        r(a - 5, -3, 10, 2, N);
      else {
        r(a - 5, -6, 10, 8, W);
        r(a - 2, -6, 5, 8, N);
      }
      if (fan) {
        r(a - 8, 4, 13, 3, B);
        r(a - 8, 7, 13, 3, R);
      }
    }
    r(-2, 1, 5, 5, dark);
    let h = talk ? 6 + F(4 * S(t * 22)) : 2;
    r(-10, 11, 20, h, N);
    if (talk) {
      r(-9, 11, 18, 3, W);
      r(-6, 10 + h, 12, 2, R);
    } else {
      r(-12, 9, 3, 3, N);
      r(10, 9, 3, 3, N);
    }
    g.restore();
  }
  function crowd(t) {
    r(0, 0, 480, 270, "#17264c");
    for (let j = 0; j < 6; j++) {
      r(0, j * 51 + 27, 480, 6, N);
      for (let i = 0; i < 14; i++) {
        let x = 40 * i - 15 + (j % 2) * 19,
          y = j * 51 + 18 + F(5 * S(t * 7 + i + j * 21)),
          a = [B, "#0d388b", "#e6e4db", B, R, "#305aab"][(i * 5 + j * 7) % 6],
          b = ["#be6942", "#ffb378", "#884c34"][(i + j * 7) % 3];
        frame(x - 17, y + 4, 36, 36, a);
        r(x - 9, y - 10, 19, 19, b);
        r(x - 11, y - 15, 22, 8, N);
        r(x - 6, y - 3, 3, 3, N);
        r(x + 4, y - 3, 3, 3, N);
        r(x - 3, y + 3, 6, 3, W);
        if (i % 3 == j % 3) {
          r(x - 19, y - 21, 7, 30, b);
          r(x + 14, y - 21, 7, 30, b);
        }
      }
    }
    r(0, 0, 480, 270, "#101b435e");
  }
  function fan(t) {
    crowd(t);
    let y = 124 + 11 * S(t * 10),
      u = Math.max(0, t - 0.4),
      a = Math.min(1, u * 4);
    g.save();
    g.translate(230, F(y));
    g.scale(1.65, 1.65);
    frame(-55, 28, 110, 78, B);
    r(-49, 36, 97, 4, R);
    r(-49, 40, 97, 3, W);
    txt(home.players[0].num, 0, 68, 55, W);
    for (let d of [-1, 1]) {
      let h = 30 + (d === 1 ? a * 45 : 24 + 10 * S(t * 10));
      frame(d * 56 - 11, 39 - h, 23, h + 13, "#ffb378");
      frame(d * 56 - 14, 23 - h, 29, 26, "#ffb378");
      r(d * 56 - 9, 28 - h, 18, 4, "#ffe0a0");
    }
    face(0, 0, "#ffb378", "#542431", t, true, true);
    if (game.halfShow.confetti) {
      g.restore();
      for (let i = 0; i < 96; i++) {
        let k = i * 17 + t * 155;
        r(
          (i * 101 + 17 * S(k * 0.05) + 480) % 480,
          (k % 335) - 50,
          3,
          7,
          [T, Y, W, R][i % 4],
        );
      }
      return;
    }
    g.translate(70, 22 - a * 46);
    g.rotate(0.26 - a * 1.12);
    frame(-17, -15, 34, 43, W);
    for (let i = -12; i < 16; i += 10) r(i, -11, 5, 36, R);
    for (let i = 0; i < 17; i++)
      e(((i * 7) % 29) - 14, -15 - (i % 5) * 2, 4, 4, i % 2 ? W : Y);
    g.restore();
    if (u > 0)
      for (let i = 0; i < 49; i++) {
        let v = u - (i % 13) * 0.022;
        if (v < 0) continue;
        let x = 331 - v * (40 + ((i * 107) % 350)),
          yy = 80 - v * (120 + ((i * 31) % 210)) + 365 * v * v;
        e(x, yy, 5, 4, "#b67533");
        e(x, yy - 2, 4, 4, i % 2 ? Y : W);
        r(x - 2, yy - 6, 4, 4, W);
      }
  }
  function studio(t) {
    r(0, 0, 480, 270, "#111e40");
    for (let i = 0; i < 16; i++) {
      let x = i * 32;
      r(x, 6, 30, 190, i % 2 ? "#1e4576" : "#215285");
      r(x, 72, 31, 3, N);
      r(x, 143, 31, 3, N);
      r(x, 4, 29, 5, L);
    }
    for (let i = 0; i < 2; i++) {
      const bx = i ? 399 : 9;
      frame(bx, 97, 72, 72, N);
      r(bx + 3, 100, 66, 65, shade(club(i).uniforms[0][2], -0.45));
      for (let n = 0; n < 5; n++) r(bx + 5, 102 + 12 * n, 62, 3, "#ffffff12");
      g.save();
      g.translate(bx + 36, 104);
      if (i) g.scale(-1, 1);
      g.imageSmoothingEnabled = false;
      g.drawImage(helmetArt(selected[i]), -30, 1, 60, 60);
      g.restore();
      let x = 132 + i * 216,
        talk = i === 0 ? t < 1.95 : t >= 1.95;
      g.save();
      g.translate(x, 144);
      g.scale(1.28, 1.28);
      frame(-54, 27, 108, 46, i ? "#485675" : "#193154");
      p(W, -24, 29, 24, 29, 0, 70);
      r(-4, 34, 9, 30, i ? R : T);
      face(
        0,
        talk ? 2 * S(t * 9) : 0,
        i ? "#ffb378" : "#ad603e",
        i ? "#b1bed4" : "#231a2b",
        t,
        talk,
      );
      g.restore();
    }
    r(0, 194, 480, 76, N);
    r(0, 198, 480, 6, L);
    r(0, 204, 240, 62, shade(home.uniforms[0][2], -0.45));
    r(240, 204, 240, 62, shade(away.uniforms[0][2], -0.45));
    for (let i = 0; i < 5; i++) r(0, 210 + i * 10, 480, 2, N);
    p(N, 144, 199, 336, 199, 295, 270, 185, 270);
    logo(240, 227, 1.48);
    txt("HALFTIME", 240, 253, 18, T);
    for (let i = 0; i < 2; i++) {
      let x = 84 + 297 * i;
      frame(x - 18, 171, 36, 26, W);
      r(x - 11, 168, 22, 27, W);
      logo(x, 181, 0.49, N);
    }
    let right = t >= 1.95,
      X = right ? 99 : 22;
    frame(X + 3, 16, 359, 71, "#17243a");
    frame(X, 12, 359, 71, W);
    r(X + 5, 15, 349, 3, right ? "#ff9877" : T);
    let a = right ? 345 : 120;
    p(N, a - 16, 82, a + 9, 98, a + 15, 82);
    p(W, a - 14, 77, a + 6, 92, a + 14, 77);
    const line = game.halfShow.line,
      offset = right ? 2 : 0;
    txt(line[offset], X + 179, 35, 26, N, 335);
    txt(line[offset + 1], X + 179, 61, 26, N, 335);
    txt(home.abbr + "  " + game.score[0], 82, 234, 29, W, 120);
    txt(away.abbr + "  " + game.score[1], 398, 234, 29, W, 120);
  }
  function draw(t) {
    t %= D;
    let start = t < 2 ? 0 : t < 3.8 ? 2 : t < 5.8 ? 3.8 : 5.8,
      u = t - start;
    g.save();
    if (start === 0) fly(u);
    else if (start === 2) blimp(u);
    else if (start === 3.8) fan(u);
    else studio(u);
    if (start !== 5.8) {
      let x = 15;
      frame(x, 222, 196, 34, N);
      r(x + 1, 225, 4, 28, T);
      logo(x + 38, 239, 0.94);
      r(x + 67, 228, 2, 21, "#506580");
      txt(
        start === 0 ? "HALFTIME" : start === 2 ? "SKY CAM" : "FAN CAM",
        x + 131,
        239,
        22,
        W,
      );
      r(401, 15, 62, 20, N);
      e(413, 25, 3, 3, F(t * 3) % 2 ? R : "#ff8877");
      txt("LIVE", 440, 25, 16, W);
    }
    if (u < 0.16) {
      let x = F((580 * u) / 0.16);
      for (let i = 0; i < 3; i++)
        p(
          [T, W, N][i],
          x - 80 + i * 27,
          0,
          x - 54 + i * 27,
          0,
          x - 104 + i * 27,
          270,
          x - 130 + i * 27,
          270,
        );
    }
    g.restore();
  }

  draw(game.age / 60);
  const w = viewWidth(),
    h = Math.round((w * 270) / 480);
  ctx.drawImage(halfCanvas, -fieldPad(), Math.floor((224 - h) / 2), w, h);
}
