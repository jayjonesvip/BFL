// BFL double-resolution cutaway character layer
const cutCast = (() => {
  const make = (w, h) =>
    Object.assign(document.createElement("canvas"), { width: w, height: h });
  const hi = make(796, 300),
    lo = make(398, 150),
    q = hi.getContext("2d"),
    b = lo.getContext("2d");
  const K = "#061225",
    D = "#14253b",
    A = "#304761",
    B = "#627f9b",
    C = "#abc3d6",
    W = "#e5f2f6",
    F = "#fffef0",
    M = "#71362c",
    S = "#b4603d",
    L = "#ec935f",
    H = "#ffc985",
    P = "#ffdfa5",
    ice = "#86edf2";
  const smooth = (a) => {
    a = Math.max(0, Math.min(1, a));
    return a * a * (3 - 2 * a);
  };
  const wave = (t, a, b) =>
    Math.sin(Math.PI * Math.max(0, Math.min(1, (t - a) / (b - a))));
  function place(x, y, dir, angle, fn) {
    q.save();
    q.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2);
    q.scale(dir, 1);
    if (angle) q.rotate(angle);
    fn();
    q.restore();
  }
  function draw(x, y, dir, fn) {
    q.setTransform(2, 0, 0, 2, 0, 0);
    q.clearRect(0, 0, 398, 150);
    // The broadcast stretches a 398-wide scene into the classic viewport.
    // Compensate here, anchoring the figures to the top of the score ribbon.
    if (viewWidth() === 298) {
      const scale = 0.81;
      q.translate(x, 150);
      q.scale((scale * 398) / 298, scale);
      place(0, y - 150, dir, 0, fn);
    } else place(x, y, dir, 0, fn);
    b.clearRect(0, 0, 398, 150);
    b.drawImage(hi, 0, 0, 398, 150);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(lo, 0, 0);
    ctx.restore();
  }
  function path(c, n, ...v) {
    q.beginPath();
    q.moveTo(v[0], v[1]);
    for (let i = 2; i < v.length; i += 2) q.lineTo(v[i], v[i + 1]);
    if (n) {
      q.lineCap = "round";
      q.lineJoin = "round";
      q.strokeStyle = c;
      q.lineWidth = n;
      q.stroke();
    } else {
      q.closePath();
      q.fillStyle = c;
      q.fill();
    }
  }
  const poly = (c, ...v) => path(c, 0, ...v);
  function oval(c, x, y, w, h = w) {
    q.fillStyle = c;
    q.beginPath();
    q.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    q.fill();
  }
  function box(c, x, y, w, h) {
    q.fillStyle = c;
    q.fillRect(x, y, w, h);
  }
  function sides(fn) {
    for (const s of [-1, 1]) place(0, 0, s, 0, () => fn(s));
  }
  function hand(x, y, angle, point) {
    place(x, y, 1, angle + Math.PI / 2, () => {
      if (point) {
        poly(
          K,
          -7,
          4,
          -9,
          -5,
          -7,
          -11,
          -6,
          -21,
          -4,
          -23,
          -1,
          -23,
          1,
          -20,
          1,
          -11,
          6,
          -10,
          9,
          -6,
          9,
          0,
          5,
          6,
        );
        path(H, 3.8, -4, -7, -3, -20);
        path(P, 1.4, -5, -11, -4, -19);
        poly(L, -6, 4, -7, -6, -4, -10, 2, -8, 5, -3, 4, 4);
        for (let m = 0; m < 3; m++) {
          const y = -8 + 4 * m;
          path(M, 5, 2, y, 6, y + 1);
          path(H, 3, 2, y - 1, 6, y);
        }
        path(S, 5, -5, -7, 0, -4);
        path(P, 3, -5, -8, 0, -5);
      } else {
        poly(K, -6, 4, -9, -6, -8, -13, 7, -13, 8, -3, 5, 5);
        poly(L, -4, 4, -7, -6, -6, -12, 5, -11, 6, -3, 3, 4);
        poly(H, -4, 0, -6, -6, -5, -10, 3, -9, 4, -4, 0, 0);
        for (let j = 0; j < 4; j++) {
          const x = -5.4 + j * 3.5,
            y = [-17, -19, -18, -15][j];
          path(K, 5.4, x, -10, x, y);
          path(j === 3 ? S : L, 3.1, x, -9, x, y);
          path(H, 1.7, x - 0.4, -11, x - 0.5, y);
          box(S, x - 1, y + 3, 2, 1);
        }
        path(K, 6, -5, -1, -10, -8);
        path(H, 3.4, -5, -1, -10, -8);
        path(S, 1.3, -3, -3, -5, -7);
        path(S, 1.1, -2, -7, 4, -8);
        path(S, 1, 3, -3, 5, -6);
      }
    });
  }
  function sleeve(ex, ey, hx, hy, angle, point, rest) {
    path(K, 17, 22, 7, ex, ey, hx, hy);
    path(S, 13, ex, ey, hx, hy);
    path(L, 10, ex - 1, ey - 1, hx - 1, hy);
    path(H, 4, ex - 3, ey - 2, hx - 2, hy - 1);
    const dx = ex - 22,
      dy = ey - 7,
      len = Math.hypot(dx, dy);
    place(22, 7, 1, Math.atan2(dy, dx), () => {
      path(K, 21, 0, 0, len - 8, 0);
      box(K, 0, -10, len - 2, 20);
      for (const n of [-7, 0, 7]) {
        box(C, 0, n - 1.8, len - 5, 3.6);
        box(F, 0, n - 1.8, len - 10, 3);
      }
      box(D, len - 5, -9, 2, 18);
    });
    place(hx, hy, 1, angle, () => {
      box(K, -6, -7, 6, 14);
      box(A, -5, -6, 2, 8);
    });
    if (!rest) hand(hx, hy, angle, point);
  }
  function refBody() {
    poly(
      K,
      -25,
      -3,
      23,
      -3,
      30,
      6,
      26,
      33,
      22,
      46,
      21,
      86,
      -23,
      86,
      -23,
      45,
      -28,
      29,
      -31,
      7,
    );
    box(D, -19, 54, 38, 28);
    path(A, 2, -1, 58, -1, 84);
    for (let j = -3; j <= 3; j++) {
      const x = j * 7;
      poly(
        C,
        x - 2,
        0,
        x + 2,
        0,
        x * 0.89 + 2,
        27,
        x * 0.91 + 2,
        44,
        x * 0.91 - 2,
        44,
        x * 0.89 - 2,
        27,
      );
      poly(F, x - 2, 0, x + 2, 0, x * 0.89 + 2, 26, x * 0.89 - 1, 33);
      poly(
        W,
        x * 0.94 - 2,
        35,
        x * 0.94 + 1,
        33,
        x * 0.9 + 2,
        41,
        x * 0.9 - 2,
        40,
      );
    }
    path(K, 5, -11, -1, 0, 9, 11, -1);
    path(K, 2, -8, 0, -6, 15, 3, 23, 9, 14, 10, 2);
    box(K, -22, 44, 44, 9);
    box(B, -6, 45, 12, 6);
    box(F, -5, 45, 10, 2);
    box(K, -3, 47, 7, 2);
    box(D, -19, 45, 5, 6);
    box(D, 14, 45, 5, 6);
    // Chest patch
    poly(K, 10, 9, 20, 9, 20, 18, 15, 22, 10, 18);
    box("#ed5356", 11, 10, 8, 3);
    box(W, 12, 14, 6, 2);
    box(W, 14, 16, 2, 3);
    poly(K, -10, -10, 10, -10, 10, 1, 0, 9, -10, 1);
    poly(S, -7, -10, 7, -10, 7, 0, 1, 5, -7, 0);
    poly(L, -5, -5, 7, -6, 7, -1, 2, 2);
  }
  function refHead(profile, t) {
    const x = profile ? 7 : 0;
    for (const s of [-1, 1]) {
      oval(K, s * 14, -17, 4, 6);
      oval(L, s * 14, -17, 2.3, 4);
    }
    poly(
      K,
      -16,
      -28,
      15,
      -29,
      16,
      -15,
      12,
      -6,
      6 + x,
      -2,
      -6 + x,
      -2,
      -15,
      -11,
    );
    poly(S, -13, -26, 13, -26, 13, -13, 6 + x, -5, -5 + x, -5, -12, -13);
    poly(L, -8 + x, -24, 13, -25, 13, -13, 6 + x, -6, -3 + x, -6, -9 + x, -12);
    poly(H, 2 + x, -23, 13, -24, 13, -15, 8 + x, -12, 4 + x, -13);
    if (profile) {
      poly(K, 12, -22, 21, -14, 20, -12, 13, -11);
      poly(H, 12, -21, 18, -14, 12, -14);
      box(D, -14, -26, 9, 10);
      box(D, -11, -19, 5, 6);
      oval(L, -7, -15, 3, 4);
      box(S, -7, -17, 2, 3);
    }
    for (const s of profile ? [1] : [-1, 1]) {
      const u = profile ? 10 : s * 6;
      path(D, 2.4, u - 3, -21 - s, u + 3, -21 + s);
      if (t > 23 && t < 25) box(M, u - 3, -18, 6, 1);
      else {
        box(F, u - 3, -19, 6, 3);
        box(K, u + (profile ? 0 : -1.5), -19, 3, 3.6);
      }
      box(S, u - 2, -15, 4, 1);
    }
    if (!profile) {
      poly(S, 0, -19, 3, -13, 0, -12, -2, -13);
      box(H, -1, -17, 2, 3);
    }
    path(M, 2.4, x - 3, -10, x + 4, -10);
    path(K, 3.5, x + 1, -10, x + 8, -8);
    box(K, x + 5, -11, 9, 8);
    box(C, x + 6, -10, 7, 5);
    box(F, x + 6, -10, 7, 2);
    box(D, x + 8, -8, 3, 2);
    // White cap, piping and badge
    poly(
      K,
      -19,
      -24,
      -18,
      -33,
      -11,
      -40,
      -3,
      -42,
      6,
      -42,
      16,
      -37,
      19,
      -29,
      19,
      -24,
    );
    poly(C, -16, -26, -15, -33, -9, -38, 4, -40, 13, -36, 16, -27);
    poly(F, -11, -28, -9, -36, -2, -40, 6, -39, 13, -35, 15, -28);
    path(B, 1, -10 + x, -27, -8 + x, -36, -5 + x, -39);
    box(K, x - 4, -36, 8, 8);
    box(F, x - 2, -34, 4, 1);
    box(F, x - 1, -32, 2, 2);
    poly(K, -19, -28, 18, -28, 22 + x, -25, 21 + x, -22, -18 + x, -22);
    poly(W, -17, -27, 17, -27, 19 + x, -25, -16 + x, -25);
    box(B, -15 + x, -25, 34, 1.5);
  }
  function referee(x, y, dir, t, signal) {
    const profile = signal === "point",
      miss = signal === "miss";
    if (profile && viewWidth() === 298) x -= dir * 8;
    const lift = smooth(profile ? t / 9 : (t - 3) / 13);
    draw(x, y, dir, () => {
      for (const s of [-1, 1])
        place(0, 0, s, 0, () => {
          if (profile && s < 0) {
            sleeve(37, 26, 22, 40, 2.4, false, true);
            return;
          }
          const a = profile
            ? 1.22 - 1.36 * lift
            : miss
              ? 1.32 - lift * (0.9 + 0.46 * Math.cos(t * 0.53))
              : 1.28 - 2.73 * lift;
          const bend = a - (profile ? 0.45 : 0.6) * Math.sin(lift * Math.PI);
          const ex = 22 + Math.cos(a) * 26,
            ey = 7 + Math.sin(a) * 26;
          sleeve(
            ex,
            ey,
            ex + Math.cos(bend) * 29,
            ey + Math.sin(bend) * 29,
            bend,
            profile,
            false,
          );
        });
      refBody();
      if (profile)
        place(-22, 39, 1, 0, () => {
          oval(K, 0, 1, 9, 7);
          oval(S, 0, 0, 7, 5);
          for (let j = 0; j < 3; j++)
            path(H, 2, -3, j * 3 - 3, 6 - j, j * 3 - 3);
          path(L, 3, -6, -4, -1, -6);
        });
      place(profile ? 3 : 0, Math.round(1.6 * Math.sin(t * 0.21)), 1, 0, () =>
        refHead(profile, t),
      );
    });
  }

  function ballGrip() {
    place(1, -12, 1, 0.49, () => {
      oval(K, 0, 0, 13.5, 20);
      oval("#79301e", 0, 0, 11, 18);
      oval("#b94c25", -2, -1, 9, 16);
      path("#f18740", 3, -3, -14, -7, -9, -9, -1, -8, 5);
      for (const y of [-12, 12]) path(F, 2.8, -7, y, 0, y + Math.sign(y), 7, y);
      path(M, 2, 0, -15, 2, 0, 0, 15);
      path(W, 2, 1, -8, 1, 8);
      for (let j = -6; j <= 6; j += 3) path(F, 1.6, -2, j, 4, j);
    });
  }
  function glove(ball) {
    if (ball) ballGrip();
    poly(K, -12, -6, -6, -11, 7, -11, 12, -6, 10, 6, 6, 10, -8, 10, -12, 4);
    poly(C, -10, -5, -4, -9, 7, -8, 10, -5, 7, 6, -6, 8, -10, 4);
    for (let i = 0; i < 4; i++) {
      const x = -8 + 4.8 * i,
        y = [-8, -10, -10, -8][i] + (ball && i < 2 ? 4 : 0);
      path(A, 5.8, x, 0, x, y);
      path(F, 4, x, 0, x, y);
      path(C, 1.4, x - 1.4, y + 3, x + 1.4, y + 3);
    }
    path(A, 8, -8, 1, 0, -3);
    path(W, 5, -8, 1, 0, -3);
    path(F, 2, -9, 0, 0, -4);
    box(B, -6, 6, 12, 3);
    box(K, -5, 6, 10, 2);
  }
  function shell(kit, t) {
    const [hat, stripe] = kit,
      sh = shade(hat, -0.3),
      deep = shade(hat, -0.58),
      light = shade(hat, 0.48);
    oval(K, 0, -20, 25, 26);
    box(K, -25, -23, 50, 25);
    oval(sh, 0, -20, 22.5, 23);
    oval(hat, -2, -23, 20.5, 20);
    box(sh, -22, -22, 44, 19);
    box(hat, -21, -23, 36, 12);
    path(light, 4, -18, -26, -15, -33, -10, -37, -6, -39);
    path(F, 2, -16, -32, -12, -36, -10, -37);
    poly(W, -4, -43, 4, -43, 6, -20, -6, -20);
    poly(stripe, -2.5, -43, 2.5, -43, 4, -21, -4, -21);
    for (const s of [-1, 1])
      place(0, 0, s, 0, () => {
        path(deep, 2, 8, -36, 11, -33, 12, -30);
        path(K, 2, 8, -33, 9, -31);
        oval(K, 21, -10, 4, 6);
        oval(B, 21, -10, 2, 3);
        box(F, 20, -12, 2, 2);
      });
    poly(
      K,
      -20,
      -23,
      -13,
      -26,
      13,
      -26,
      20,
      -23,
      19,
      -2,
      11,
      10,
      -11,
      10,
      -19,
      -2,
    );
    poly(
      "#1d4761",
      -17,
      -21,
      17,
      -21,
      16,
      -12,
      7,
      -10,
      0,
      -13,
      -8,
      -10,
      -16,
      -12,
    );
    path("#3882a0", 3, -15, -19, -5, -20, 14, -19);
    path(ice, 2, -14, -19, -6, -19);
    path(ice, 2, 9, -19, 15, -19);
    const g = Math.round(-13 + 27 * smooth((t - 12) / 15));
    poly("#c1ffff", g - 2, -20, g + 1, -20, g - 2, -15, g - 5, -15);
    box(W, -5, -26, 10, 3);
    poly(S, -14, -9, 14, -9, 10, 3, -10, 3);
    poly(L, -5, -10, 5, -10, 3, -6, -3, -6);
    box(K, -6, -5, 12, 5);
    box(F, -4, -5, 8, 2);
    for (const s of [-1, 1])
      place(0, 0, s, 0, () => {
        path(K, 6, 20, -12, 17, 1, 10, 6);
        path(B, 3.6, 20, -12, 17, 1, 10, 6);
        path(W, 1.6, 19, -12, 16, 0, 10, 5);
        path(K, 5, 12, -10, 10, 5);
        path(C, 2.5, 12, -10, 10, 5);
      });
    for (const y of [-10, 0]) {
      path(K, 5, -18, y, 0, y + 1, 18, y);
      path(C, 3, -18, y, 0, y + 1, 18, y);
      box(F, -14, y - 1, 15, 1.5);
    }
    poly(K, -10, 2, 10, 2, 7, 11, -7, 11);
    poly(C, -8, 3, 8, 3, 5, 9, -5, 9);
    box(F, -6, 3, 12, 4);
  }
  function player(t, kit, num, td) {
    const rise = smooth((t - 6) / 14),
      jump = wave(t, 9, 26),
      pump = wave(t, 27, 38) + wave(t, 40, 51);
    const j = kit[2],
      p = kit[3],
      n = kit[4],
      trim = kit[5],
      dark = shade(j, -0.43),
      mid = shade(j, -0.19),
      lit = shade(j, 0.35);
    draw(
      viewWidth() === 298 ? 302 : 282,
      82 + 5 * wave(t, 0, 9) - 12 * jump + 4 * wave(t, 26, 31) - 3 * pump,
      1,
      () => {
        sides((s) => {
          const ball = s === 1 && td;
          const ex = 42 + 9 * Math.sin(Math.PI * rise),
            ey = 38 - 34 * rise + (ball ? 0 : 4 * pump);
          const angle = -1.03 - 0.35 * rise + (ball ? 0.22 : -0.3 * pump);
          const hx = ex + 31 * Math.cos(angle),
            hy = ey + 31 * Math.sin(angle);
          path(K, 25, 24, 8, ex, ey);
          path(K, 21, ex, ey, hx, hy);
          path(M, 19, 24, 8, ex, ey);
          path(S, 14, 24, 7, ex + 2, ey - 2);
          path(S, 16, ex, ey, hx, hy);
          path(L, 10, ex + 2, ey - 3, hx + 2, hy);
          path(H, 3, ex + 5, ey - 7, hx + 5, hy + 2);
          path(K, 19, hx - 3, hy + 12, hx, hy);
          path(C, 15, hx - 3, hy + 12, hx, hy);
          path(F, 9, hx - 2, hy + 10, hx, hy);
          place(hx, hy, 1, ball ? 0.05 : -0.14, () => glove(ball));
        });
        poly(
          K,
          -36,
          0,
          -23,
          -8,
          23,
          -8,
          36,
          0,
          32,
          30,
          28,
          58,
          32,
          92,
          -32,
          92,
          -28,
          58,
          -32,
          30,
        );
        box(p, -27, 66, 54, 24);
        box(A, -28, 64, 56, 5);
        box(W, -7, 64, 14, 5);
        poly(dark, -31, 1, 31, 1, 26, 32, 25, 61, -25, 61, -26, 32);
        poly(mid, -28, 0, 25, 0, 22, 31, 18, 56, -19, 56, -23, 30);
        poly(j, -24, 1, 25, 1, 19, 26, 16, 51, -15, 52, -23, 33);
        sides(() => {
          poly(K, 17, -5, 33, -5, 42, 0, 46, 15, 40, 24, 29, 27, 23, 22);
          poly(dark, 18, -3, 32, -3, 40, 2, 43, 15, 37, 22, 28, 23, 22, 18);
          poly(j, 16, -3, 32, -3, 39, 2, 41, 13, 24, 17, 16, 11);
          path(lit, 3, 19, -2, 31, -2, 37, 1);
          poly(trim, 26, 7, 40, 4, 41, 9, 26, 12);
          path(n, 2, 28, 15, 41, 12);
          path(dark, 2, 10, 14, 18, 11);
          path(lit, 1.5, 12, 15, 18, 13);
          path(dark, 3, 23, 48, 15, 52);
          path(dark, 2, 25, 51, 19, 54);
          box(j, 20, 69, 4, 23);
        });
        poly(K, -14, 0, 14, 0, 0, 16);
        poly(lit, -5, 10, 5, 10, 0, 14);
        const nums = [
          "6999996",
          "2622227",
          "e11e88f",
          "e11611e",
          "99ff111",
          "f88e11e",
          "688e996",
          "f112244",
          "6996996",
          "6997116",
        ];
        for (let pass = 0; pass < 2; pass++)
          [...num].forEach((digit, index) => {
            const bits = nums[+digit];
            for (let row = 0; row < 7; row++)
              for (let col = 0; col < 4; col++) {
                const mask = parseInt(bits[row], 16);
                if (mask & (8 >> col))
                  box(
                    pass ? n : dark,
                    (num.length === 1 ? -8 : -18) + 20 * index + 4 * col,
                    17 + 4 * row + (pass ? 0 : 2),
                    4,
                    4,
                  );
              }
          });
        place(
          0,
          Math.round(3 * wave(t, 0, 9) - 3 * jump + 2 * pump),
          1,
          0,
          () => shell(kit, t),
        );
      },
    );
  }
  return { player, referee };
})();
