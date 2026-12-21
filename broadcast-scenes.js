// Select the strongest individual performance on the winning team.
function gameStar(i) {
  let best;
  for (const [num, row] of Object.entries(g.playerStats?.[i] || {})) {
    const {
      pos,
      passYards = 0,
      passTD = 0,
      picksThrown = 0,
      rushYards = 0,
      rushTD = 0,
      recYards = 0,
      recTD = 0,
      catches = 0,
      carries = 0,
      tackles = 0,
      sacks = 0,
      interceptions = 0,
      fieldGoals = 0,
      extraPoints = 0,
    } = row;
    const grade =
      passYards / 22 +
      passTD * 4 -
      picksThrown * 2 +
      (rushYards + recYards) / 10 +
      (rushTD + recTD) * 6 +
      catches * 0.35 +
      sacks * 3 +
      tackles * 1.3 +
      interceptions * 7 +
      fieldGoals * 3 +
      extraPoints;
    if (grade <= 0 || grade <= best?.grade) continue;
    const [labels, values] =
      fieldGoals || extraPoints
        ? [
            ["FG", "XP", "PTS"],
            [fieldGoals, extraPoints, 3 * fieldGoals + extraPoints],
          ]
        : tackles || interceptions
          ? [
              ["TACKLES", "INT", "SACKS"],
              [tackles, interceptions, sacks],
            ]
          : pos === "QB"
            ? [
                ["PASS YDS", "RUSH YDS", "TD"],
                [passYards, rushYards, passTD + rushTD],
              ]
            : carries && catches
              ? [
                  ["TOUCHES", "YARDS", "TD"],
                  [carries + catches, rushYards + recYards, rushTD + recTD],
                ]
              : carries
                ? [
                    ["CAR", "YARDS", "TD"],
                    [carries, rushYards, rushTD],
                  ]
                : [
                    ["REC", "YARDS", "TD"],
                    [catches, recYards, recTD],
                  ];
    best = { grade, num: Number(num.replace(/^(old-)+/, "")), name: row.name, pos, labels, values, title: "GAME MVP" };
  }
  return (
    best || {
      num: person(i, 0).num,
      name: person(i, 0).name,
      pos: "CAPTAIN",
      title: "TEAM WIN",
      labels: ["POINTS", "YARDS", "DOWNS"],
      values: [g.score[i], g.stats[i].yards, g.stats[i].downs],
    }
  );
}
function broadcastScene(kind, seconds) {
  const N = "#051426",
    W = "#fffbee",
    T = "#59efd8",
    G = "#ffca50",
    R = "#ff765f",
    C = ctx;
  const cap = (x) => Math.max(0, Math.min(1, x)),
    ease = (x) => cap(x) ** 2 * (3 - 2 * cap(x));
  function txt(s, x, y, h, col = W, align = "center", skew = 0) {
    C.save();
    C.translate(x, y);
    C.transform(1, 0, skew, 1, 0, 0);
    C.font = h + "px Anton";
    C.textBaseline = "middle";
    C.textAlign = align;
    C.fillStyle = col;
    C.fillText(s, 0, 0, h === 19 ? 102 : h === 17 ? 92 : h === 13 ? 184 : 398);
    C.restore();
  }
  function poly(col, ...q) {
    C.fillStyle = col;
    C.beginPath();
    for (let i = 0; i < q.length; i += 2) C.lineTo(q[i], q[i + 1]);
    C.closePath();
    C.fill();
  }
  function guy(id, x, y, i, num, left = false, sz = 1) {
    C.save();
    C.translate(x, y);
    C.scale(left ? -sz : sz, sz);
    rect(-8, 1, 16, 2, "#03243177");
    C.drawImage(
      uniformSprite(id, i, num, left, false),
      -13.8,
      -17.25,
      27.6,
      23,
    );
    C.restore();
  }
  function drone(t) {
    const primary = hostClub().uniforms[0][2];
    const fans = [primary, N, W, primary, hostClub().uniforms[0][5], N];
    const rise = ease((t - 3) / 4.8),
      z = t * 12 - 28,
      alt = 2 + rise * 21 + 12 * ease((t - 2.1) / 1.1),
      h = 108 - rise * 7,
      dx = 5 * Math.sin(t * 1.1) * ease((t - 3.3) / 2);
    C.save();
    C.translate(199, 112);
    C.rotate(0.045 * Math.sin(t * 1.6) * ease((t - 2) / 2));
    C.translate(-199, -112);
    panorama(-35, -10, 478, h + 8, 65 * t);
    stands(-28, h - 34 + rise * 19, 455, 36, Math.floor(t * 22));
    rect(-31, h + 2, 460, 220, "#0a654d");
    const project = (x, y, b) => [
      199 + ((x - dx) * 149) / (b - z),
      h + ((alt - y) * 149) / (b - z),
    ];
    const face = (col, x, y, b, X, Y, B) =>
      poly(
        col,
        ...project(x, y, b),
        ...project(X, y, b),
        ...project(X, Y, B),
        ...project(x, Y, B),
      );
    const backY = h + (alt * 149) / (120 - z);
    for (let base = backY; base > h - 14; base -= 42) {
      stands(
        -31,
        Math.max(h - 14, base - 42),
        460,
        Math.min(42, base - h + 14),
        Math.floor(t * 8),
      );
      rect(-31, base - 3, 460, 3, N);
    }
    rect(-31, backY - 4, 460, 5, N);
    for (let a = 0; a < 6; a++) badge(C, a * 80, backY - 2, 12);
    for (let m = 120; m >= 0; m -= 5) {
      if (m - z < 0.4) continue;
      let u = Math.max(z + 0.2, m - 5);
      face(
        m < 11 || m > 110
          ? hostClub().uniforms[0][2]
          : m % 10
            ? "#17805b"
            : "#127955",
        -27,
        0,
        u,
        27,
        0,
        m,
      );
      face("#ecffec", -27, 0.01, m - 0.23, 27, 0.01, m);
      for (let side of [-1, 1]) {
        let x = side * 27;
        face("#fbfff2", x, 0, u, x + side * 0.55, 0, m);
        face("#ffffff99", side * 7, 0, m - 0.18, side * 7 + 0.6, 0, m);
        if (m % 10 === 0 && m > 10 && m < 110) {
          let [xx, yy] = project(side * 19, 0, m);
          txt(Math.min(m - 10, 110 - m), xx, yy, 370 / (m - z), "#faffed");
        }
      }
    }
    for (const x of [-1, 1]) {
      const [xx, yy] = project(x * 29, 0, 119),
        [end, ey] = project(x * 29, 0, z + 1);
      const [outer, top] = project(x * 47, 19, 119),
        [near, nt] = project(x * 47, 19, z + 1);
      poly("#183349", xx, yy, outer, top, near, nt, end, ey);
      poly("#fdf3d4", xx, yy, xx, yy + 1, end, ey + 14, end, ey);
      for (let m = 118; m > z + 3; m -= 2) {
        const [px, py] = project(x * 29, 0, m);
        if (px < -45 || px > 444) continue;
        const v = 148 / (m - z);
        for (let row = 0; row < 20; row++)
          rect(
            px + x * row * v * 0.9,
            py - (row + 1) * v,
            v * 1.2,
            v * 0.86,
            row === 10 ? (m % 8 ? primary : G) : fans[(m + row * 3 + Math.floor((m * row) / 5)) % 6],
          );
      }
    }
    for (const b of [110, 10])
      if (b > z + 0.5) {
        const [xx, yy] = project(0, 0, b),
          v = 149 / (b - z);
        rect(xx - 0.14 * v, yy - 3 * v, 0.28 * v, 3 * v, G);
        rect(xx - 3 * v, yy - 3.25 * v, 6 * v, 0.25 * v, G);
        for (const x of [-3, 3])
          rect(xx + x * v, yy - 11 * v, 0.24 * v, 8 * v, G);
      }
    if (z < 0) {
      const [l, top] = project(-4, 5, 0),
        [r, bot] = project(4, 0, 0);
      rect(-40, -40, 500, top + 40, N);
      rect(-40, top, l + 40, bot - top, N);
      rect(r, top, 500, bot - top, N);
      rect(-40, bot, 500, 300, "#172d42");
      for (let b = 0; b > z + 0.1; b -= 3) {
        const [x, y] = project(-4, 5, b),
          [X, Y] = project(4, 0, b),
          v = 149 / (b - z);
        rect(x, y, X - x, 0.18 * v, "#274359");
        rect(199 - v, y, 2 * v, 0.1 * v, W);
        for (let s of [x, X]) {
          rect(s, y, 0.12 * v, Y - y, "#29435d");
          rect(s, y + 0.6 * v, 0.1 * v, 2.1 * v, T);
          rect(s, Y - 0.4 * v, 0.13 * v, 0.4 * v, G);
        }
        for (let side of [-1, 1])
          rect(199 + side * 2 * v, Y, v * 0.3, v * 0.07, "#7a9da6");
      }
    }
    C.restore();
    rect(12, 12, 95, 16, N);
    badge(C, 29, 20, 24);
    txt("DRONE CAM", 72, 20, 9, T);
    rect(334, 12, 51, 16, N);
    rect(341, 18, 4, 4, R);
    txt("LIVE", 364, 20, 9);
    if (t > 4) {
      let y = 196 + 48 * (1 - ease((t - 4) * 2));
      rect(14, y - 13, 158, 28, N);
      rect(14, y - 13, 3, 28, G);
      txt(hostClub().name.toUpperCase(), 24, y, 17, W, "left", -0.12);
      txt("HALFTIME", 123, y, 8, T, "left");
    }
  }
  function end(t) {
    const win = Number(g.score[1] > g.score[0]),
      lose = 1 - win,
      mvp = gameStar(win);
    const jersey = (i, n) => person(i, n).num,
      name = (i) => club(i).name.toUpperCase(),
      final = g.q === 5 ? "FINAL OT" : "FINAL";
    panorama(0, 0, 398, 97, t * 9);
    stands(0, 94, 398, 48);
    rect(0, 142, 398, 82, "#107351");
    rect(0, 145, 398, 3, W);
    rect(0, 207, 398, 2, "#90d6b5");
    for (let j = -4; j <= 4; j++)
      poly(
        "#ade3cc88",
        199 + j * 45,
        148,
        200 + j * 45,
        148,
        201 + j * 74,
        224,
        198 + j * 74,
        224,
      );
    for (let j = 0; j < 5; j++) {
      let u = (t + j * 0.19) % 1;
      guy(
        u < 0.25 ? 65 : u < 0.66 ? 69 : 70,
        60 + j * 35,
        176 + Math.sin(j * 3) * 7 - 10 * Math.sin(3.14 * cap((u - 0.16) * 2)),
        win,
        jersey(win, j * 2),
        j > 2,
        1.75,
      );
    }
    for (let j = 0; j < 4; j++)
      guy(
        t < 0.7 ? 84 : Math.floor(t * 6 + j) % 6,
        247 + j * 29 + Math.max(0, t - 0.7) * 22,
        182 + (j % 2) * 12,
        lose,
        jersey(lose, j * 2),
        false,
        1.65,
      );
    if (t < 4) {
      rect(0, 190, 398, 34, N);
      txt(name(win) + "   " + g.score[win], 112, 207, 19, W);
      txt(final, 199, 207, 13, T);
      txt(g.score[lose] + "   " + name(lose), 283, 207, 19, W);
      C.save();
      C.translate(71, 0);
      resultRibbon(
        name(win) + " WINS!",
        final + "   /   " + g.score[win] + " – " + g.score[lose],
        G,
        t * 60,
        240,
        75,
      );
      C.restore();
    } else {
      let u = ease((t - 4) * 2);
      rect(0, 0, 398, 224, "#031120c9");
      C.save();
      C.translate(410 * (1 - u), 0);
      rect(23, 24, 352, 176, N);
      rect(23, 24, 352, 2, T);
      rect(23, 198, 352, 2, G);
      rect(24, 27, 350, 38, "#102b40");
      badge(C, 55, 46, 41);
      txt(club(win).abbr + "   " + g.score[win], 143, 46, 19, W);
      txt(final, 217, 46, 11, T);
      txt(g.score[lose] + "   " + club(lose).abbr, 301, 46, 19, W);
      poly(
        club(win).uniforms[uniformSide(win)][2],
        24,
        66,
        182,
        66,
        146,
        198,
        24,
        198,
      );
      guy(
        t % 1 < 0.45 ? 69 : 67,
        93,
        168 - 6 * Math.sin(t * 6),
        win,
        mvp.num,
        false,
        4.75,
      );
      txt(mvp.title, 257, 92, 26, G, "center", -0.13);
      txt(
        (mvp.name?.toUpperCase() || club(win).abbr) + "  /  #" + mvp.num + "  /  " + mvp.pos,
        257,
        120,
        13,
        W,
      );
      rect(184, 136, 151, 1, "#345169");
      for (let j = 0; j < 3; j++) {
        txt(mvp.values[j], 206 + j * 52, 156, 20, T);
        txt(mvp.labels[j], 206 + j * 52, 178, 9, W);
      }
      C.restore();
    }
    for (let m = 0; m < 65; m++) {
      let x = (m * 173 + 13 * Math.sin(t * 3 + m)) % 408,
        y = ((m * 53 + t * (36 + (m % 28))) % 250) - 15;
      if (t > 4 && x > 35 && x < 363) continue;
      rect(x, y, Math.sin(t * 7 + m) * 3, 3, [T, G, W, R][m % 4]);
    }
  }

  C.save();
  const width = viewWidth(),
    scale = width / 398;
  C.translate(-fieldPad(), (224 - 224 * scale) / 2);
  C.scale(scale, scale);
  C.beginPath();
  C.rect(0, 0, 398, 224);
  C.clip();
  const t = quietMotion.matches
    ? kind === "drone"
      ? 6
      : seconds < 4
        ? 1
        : 5
    : seconds;
  if (kind === "drone") drone(t);
  else end(t);
  if (!quietMotion.matches) {
    const cut = kind === "final" && t > 3 ? 4 : 0;
    if (Math.abs(t - cut) < 0.26) {
      let x = 199 + (t - cut) * 1500;
      for (let [a, b, c] of [
        [-118, 236, N],
        [-119, 8, T],
        [110, 11, G],
      ])
        poly(
          c,
          x + a + 34,
          0,
          x + a + 34 + b,
          0,
          x + a - 34 + b,
          224,
          x + a - 34,
          224,
        );
      badge(C, x, 112, 98);
    }
  }
  C.restore();
}
function showFinal() {
  if (g.age >= 480) return matchReport(true);
  broadcastScene("final", g.age / 60);
  hit(-fieldPad(), 0, viewWidth(), 224, () => {
    g.age = 480;
  });
}
