// Render at the broadcast's native aspect ratio in both field layouts.
function drawHalftime(game) {
  const droneAge=game.age-halfShots[0]-extraFrames;
  if(droneAge>=0 && droneAge<halfShots[1]+extraFrames)return broadcastScene("drone",droneAge/60);
  const paint = ctx,
    home = club(0),
    away = club(1);
  const g = paint,
    N = "#09152d",
    W = "#fff6dd",
    Y = "#ffcf45",
    B = hostClub().uniforms[0][2],
    R = "#ec403e",
    T = "#59e3d0",
    L = "#9adfff",
    S = Math.sin,
    F = Math.floor;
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
    panorama(0, 0, 480, 195, t * 18);
  }
  function flyoverStands() {
    const deck = currentCrowd();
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
      g.drawImage(deck, x % 300, 0, 3, 88, x, y - 12, 3, 64);
      r(x, y + 52, 3, 2, L);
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
    g.rotate(-0.21 + (quietMotion.matches ? 0 : .026 * S(t * 4 + s * 5)));
    g.scale(s, s);
    const pulse = quietMotion.matches ? 0 : S(t * 53 + s * 19);
    for (let i = 0; i < 95; i++) {
      g.globalAlpha = Math.max(.08, 1-i/86);
      let a = -39 - i * 6,
        b = 2 + S(i * 0.18 - t * 4) * i * 0.045;
      r(a, b - 2 - i * 0.04, 7, 5 + i * 0.08, col);
      r(a, b - 2 - i * 0.04, 7, 1 + i * 0.018, "#ffffff65");
    }
    g.globalAlpha = 1;
    // Two thin wing vortices spread away from the colored smoke.
    for (const side of [-1, 1]) {
      for (let i=0; i<26; i++) {
        const curl = S(i*.42 - t*13 + s*4);
        g.globalAlpha = .65*(1-i/26);
        r(-19-4*i, side*(15+i*.18+curl*i*.08), 5, 1+i*.065, W);
      }
    }
    g.globalAlpha = 1;
    p("#ff6936",-41,-4,-69-6*pulse,1,-41,6);
    p(Y,-41,-3,-61-4*pulse,1,-41,5);
    p("#fffbe4",-41,-2,-53-3*pulse,1,-41,3);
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
    p("#214774",12,-7,18,-12,24,-12,33,-6);
    p(L,16,-8,19,-11,23,-11,29,-8);
    r(19,-11,4,1,W);
    r(-40,-2,2,5,Y);
    r(-31,-3,15,2,"#51638b");
    r(-7,-2,10,2,N);
    r(-3,-4,2,6,N);
    p(col,-21,9,-9,9,-13,13,-23,13);
    if (quietMotion.matches || (t*3+s)%1 < .35) r(-24,15,4,2,"#ff6656");
    g.restore();
  }
  function fly(t) {
    sky(t);
    flyoverStands();
    let x = -65 + 390 * t;
    jet(x - 111, 92 - x * 0.115, 0.92, R, t);
    jet(x, 139 - x * 0.115, 1.21, W, t);
    jet(x - 151, 171 - x * 0.115, 1.31, "#4daaff", t);
  }
  function face(x, y, skin, hair, t, talk, fan = false) {
    g.save();
    g.translate(F(x), F(y));
    let dark = skin === "#ffb378" ? "#c36a48" : "#703b36";
    const motion = quietMotion.matches ? 0 : 1;
    const emphasis = talk ? Math.max(0,S(t*10))*motion : 0;
    g.rotate(motion * (fan ? .09*S(t*10) : .045*S(t*6)));
    frame(-34, -12, 68, 22, skin);
    frame(-29, -32, 58, 63, dark);
    r(-24, -24, 46, 45, skin);
    r(-18, 20, 34, 6, skin);
    r(-24, -29, 45, 10, hair);
    r(-25, -26, 6, 17, hair);
    r(18, -26, 7, 14, hair);
    r(-23,-14,4,29,dark);
    r(-17,18,6,5,dark);
    r(13,-16,6,4,"#ffffff36");
    if (fan) {
      r(-32, -35, 62, 17, N);
      r(-29, -36, 56, 14, B);
      r(-23, -40, 43, 7, B);
      r(-5, -44, 9, 5, R);
      r(-32, -25, 63, 4, W);
      r(-18, -21, 56, 5, R);
      txt(hostClub().abbr, 0, -30, 16, W);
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
      const brow = -12 - 3*emphasis;
      r(a - 6, brow, 12, 3, hair);
      r(a - d*6 - 1, brow+1, 3, 3, hair);
      if ((t + (skin === "#ffb378" ? 0 : 0.6)) % 2.2 < 0.12)
        r(a - 5, -3, 10, 2, N);
      else {
        r(a - 5, -6, 10, 8, W);
        const glance = fan || talk ? 0 : (skin === "#ffb378" ? -2 : 2);
        r(a - 2 + glance, -6, 5, 8, N);
        r(a - 2 + glance, -5, 2, 2, W);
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
          a = [B, shade(B,-0.32), "#e6e4db", B, club(1-homeSide()).uniforms[0][2], B][(i * 5 + j * 7) % 6],
          b = ["#be6942", "#ffb378", "#884c34"][(i + j * 7) % 3];
        frame(x - 17, y + 4, 36, 36, a);
        r(x - 9, y - 10, 19, 19, b);
        r(x - 11, y - 15, 22, 8, N);
        r(x - 6, y - 3, 3, 3, N);
        r(x + 4, y - 3, 3, 3, N);
        r(x - 3, y + 3, 6, 3, W);
        if (i % 3 == j % 3) {
          for (const d of [-1,1]) {
            const lift = quietMotion.matches ? 0 : F(6*S(t*12+i+j+d));
            r(x+d*16-3,y-20+lift,6,30-lift,b);
            r(x+d*16-4,y-23+lift,8,7,b);
            r(x+d*16-3,y-16+lift,6,3,W);
          }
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
    txt(hostClub().players[0].num, 0, 68, 55, W);
    for (let d of [-1, 1]) {
      let h = 30 + (d === 1 ? a * 45 : 24 + 10 * S(t * 10));
      frame(d * 56 - 11, 39 - h, 23, h + 13, "#ffb378");
      frame(d * 56 - 14, 23 - h, 29, 26, "#ffb378");
      r(d*56-9, 28-h, 18, 4, "#ffe0a0");
      for (let k=-1;k<=1;k++) r(d*56+k*6,31-h,2,7,"#c36a48");
      r(d*56-10,40-h,20,4,"#c36a48");
      r(d*56-9,50-h,18,6,W);
      r(d*56-9,52-h,18,2,B);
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
      const emphasis = quietMotion.matches ? 0 : Math.max(0, S(t * 7 + i));
      g.translate(x, 144 + (talk ? 0 : 3*emphasis));
      g.scale(1.28, 1.28);
      frame(-54, 27, 108, 46, i ? "#485675" : "#193154");
      p(W, -24, 29, 24, 29, 0, 70);
      r(-4, 34, 9, 30, i ? R : T);
      const jacket = i ? "#485675" : "#193154";
      for (const side of [-1,1]) p(N,side*22,27,side*35,28,side*22,35,side*28,37,side*9,50);
      if (talk) {
        // The active analyst punctuates the call with an open palm.
        const side = i ? -1 : 1, hand = i ? "#ffb378" : "#ad603e";
        const lift = 22 - 16*emphasis;
        g.save();
        g.scale(side,1);
        frame(37,lift,17,43-lift,jacket);
        r(40,lift+1,11,5,W);
        frame(37,lift-12,16,14,hand);
        r(34,lift-7,5,6,hand);
        for(let j=0;j<3;j++)r(39+j*4,lift-16+j,3,8,hand);
        r(39,lift-9,10,2,"#ffffff44");
        g.restore();
      }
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
  function draw(age) {
    let shot = 0;
    while (shot < halfShots.length - 1 && age >= halfShots[shot] + extraFrames)
      age -= halfShots[shot++] + extraFrames;
    const frames = halfShots[shot];
    const u = (age * frames) / ((frames + extraFrames) * 60);
    g.save();
    [fly, null, fan, studio][shot](u);
    if (shot !== 3) {
      let x = 15;
      frame(x, 222, 196, 34, N);
      r(x + 1, 225, 4, 28, T);
      logo(x + 38, 239, 0.94);
      r(x + 67, 228, 2, 21, "#506580");
      txt(
        ["HALFTIME", "SKY CAM", "FAN CAM"][shot],
        x + 131,
        239,
        22,
        W,
      );
      r(401, 15, 62, 20, N);
      e(413, 25, 3, 3, F(game.age / 20) % 2 ? R : "#ff8877");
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

  const w = viewWidth(),
    h = Math.round((w * 270) / 480);
  ctx.save();
  ctx.translate(-fieldPad(), Math.floor((224 - h) / 2));
  ctx.scale(w / 480, h / 270);
  ctx.beginPath();
  ctx.rect(0, 0, 480, 270);
  ctx.clip();
  draw(game.age);
  ctx.restore();
}
