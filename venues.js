// City, park, sky palette, terrain, landmark, foreground.
const parks = {
  HFD: ["Charter Oak Field", 0, "river", "dome", "oak"],
  ALB: ["Empire Plaza", 2, "river", "plaza", "town"],
  ROC: ["High Falls Park", 4, "falls", "mill", "bridge"],
  SYR: ["Orange Hill Bowl", 1, "hills", "tower", "maple"],
  PVD: ["College Hill Field", 3, "river", "spire", "bridge"],
  PWM: ["Harbor Park", 3, "sea", "beacon", "sail"],
  SCR: ["Electric City Bowl", 4, "hills", "furnace", "rail"],
  ALL: ["Valley Forge Field", 1, "river", "stacks", "bridge"],
  AKR: ["Airship Field", 2, "hills", "blimp", "mill"],
  DAY: ["Flight Park", 0, "river", "biplane", "town"],
  TOL: ["Glass City Field", 3, "lake", "cable", "sail"],
  GRR: ["Grand River Park", 5, "river", "mill", "truss"],
  FWA: ["Three Rivers Field", 1, "river", "fort", "oak"],
  MAD: ["Isthmus Field", 5, "lake", "dome", "sail"],
  DSM: ["Golden Dome Park", 0, "plains", "dome", "farm"],
  BRN: ["Ozark Lights", 4, "lake", "wheel", "pine"],
  AUS: ["Violet Crown Field", 4, "river", "spire", "arch"],
  BHM: ["Ironworks Bowl", 1, "hills", "stacks", "rail"],
  MEM: ["Bluff City Park", 0, "river", "pyramid", "truss"],
  LOU: ["Derby Grounds", 2, "hills", "twin", "oak"],
  KNX: ["Sun Tower Field", 5, "hills", "sphere", "bridge"],
  CHS: ["Palmetto Park", 2, "sea", "cable", "palm"],
  SAV: ["River Street Field", 0, "river", "steamer", "oak"],
  LIT: ["Rock Bluff Bowl", 5, "river", "bluff", "arch"],
  BOI: ["Foothills Field", 2, "peaks", "dome", "pine"],
  RNO: ["Silver Strip Stadium", 4, "peaks", "casino", "town"],
  SPO: ["Cascade Field", 5, "falls", "tower", "pine"],
  FRE: ["Orchard Park", 0, "peaks", "barn", "orchard"],
  TUC: ["Saguaro Field", 1, "desert", "mesa", "cactus"],
  ABQ: ["Balloon Fiesta Bowl", 0, "desert", "balloons", "adobe"],
  COS: ["Summit Stadium", 2, "snow", "summit", "pine"],
  SLC: ["Great Salt Bowl", 3, "snow", "spire", "lake"],
};
const homeSide = () => (g?.host === 1 ? 1 : 0);
const hostClub = () => club(homeSide());
const parkName = (team) => parks[team.abbr][0].toUpperCase();
const parkSkies = [
  ["#3b316e", "#f87362", "#ffe19c"],
  ["#33225a", "#e05a63", "#ffba60"],
  ["#214395", "#719edd", "#ffc48d"],
  ["#061332", "#294a82", "#f39790"],
  ["#140f39", "#512b80", "#ff6692"],
  ["#123968", "#4a9aa6", "#ffc697"],
];

// Paint once per venue. Three seamless planes scroll at independent speeds.
function parkLayer(team, layer, compact) {
  const [, palette, terrain, landmark, front] = parks[team.abbr];
  const rocks = layer === 2 && landmark === "blimp" && blimpRocks();
  const [top, mid, base] = parkSkies[palette];
  const dark = "#101832",
    light = "#ffedb2",
    glow = "#ffba69",
    night = palette === 3 || palette === 4;
  const rand = seedStream(team.order * 541 + 991 + layer);
  return surface(
    "park-" + team.abbr + "-" + layer + "-" + compact + (rocks ? "-rocks" : ""),
    400,
    104,
    (c) => {
      const r = (x, y, w, h, color) => {
        c.fillStyle = color;
        c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      };
      function disc(x, y, a, col) {
        for (let b = -a; b <= a; b++) {
          const u = Math.round(Math.sqrt(a * a - b * b));
          r(x - u, y + b, u * 2 + 1, 1, col);
        }
      }
      function line(x, y, X, Y, col, size = 1) {
        const d = Math.max(1, Math.abs(x - X), Math.abs(y - Y));
        for (let k = 0; k <= d; k++)
          r(x + ((X - x) * k) / d, y + ((Y - y) * k) / d, size, size, col);
      }
      function block(x, y, w, h, col = dark) {
        r(x, y, w, h, col);
        r(x, y, 2, h, shade(col, 0.17));
        for (let a = x + 3; a < x + w - 2; a += 4)
          for (let b = y + 3; b < y + h - 2; b += 5)
            if (rand() < 0.53) r(a, b, 2, 2, rand() < 0.3 ? glow : "#779cc0");
      }
      function ridge(points, col, ice = false) {
        for (let x = 0; x < 400; x++) {
          const k = points.findIndex(([a]) => a > x),
            [u, y] = points[k - 1],
            [v, z] = points[k];
          const h = Math.round(
            y +
              ((z - y) * (x - u)) / (v - u) +
              rand() * 1.7 +
              Math.sin(x * 0.62),
          );
          r(x, h, 1, 104 - h, col);
          if (ice && h < 61)
            r(
              x,
              h,
              1,
              1 + (61 - h) * (0.36 + 0.19 * Math.sin(x * 0.29) + rand() * 0.22),
              y < z ? "#a8c9ec" : "#fff5ed",
            );
        }
      }
      if (layer === 0) {
        const fade = c.createLinearGradient(0, 0, 0, 104);
        fade.addColorStop(0, top);
        fade.addColorStop(0.65, mid);
        fade.addColorStop(1, base);
        r(0, 0, 400, 104, fade);
        for (let i = 0; i < 110; i++)
          r(rand() * 400, rand() * 56, 1, 1, "#ffffee88");
        const x =
            landmark === "beacon"
              ? 77
              : terrain === "desert"
                ? 291
                : 75 + Math.round(rand() * 52),
          y = night ? 31 : 56;
        if (!compact)
          disc(x, y, night ? 12 : 22, night ? "#fffae4" : "#fff3b4");
        if (!compact && !night)
          for (let n = 0; n < 5; n++)
            r(x - 23, y + n * 5, 46, 1 + Math.floor(n / 2), shade(mid, 0.28));
        for (let n = 0; n < 54; n++) {
          let a = rand() * 400,
            b = rand() * 61 + 15;
          r(a, b, rand() * 51, 1, "#ffecc13e");
          r(a + 5, b - 2, rand() * 24, 1, "#ffbb9224");
        }
        return;
      }
      if (layer === 1) {
        const snow = terrain === "snow",
          high = snow || terrain === "peaks",
          sand = terrain === "desert";
        for (let i = 0; i < 2; i++) {
          const points = [[0, 72 + i * 10]];
          for (let a = 1; a < 16; a++)
            points.push([
              a * 25,
              (high ? 28 : sand ? 40 : terrain === "hills" ? 54 : 68) +
                rand() * 24 +
                i * 12,
            ]);
          points.push([400, 72 + i * 10]);
          ridge(points, shade(mid, i ? -0.54 : -0.29), snow);
        }
        if (landmark === "summit")
          ridge(
            [
              [0, 95],
              [126, 79],
              [196, 22],
              [218, 39],
              [229, 37],
              [301, 83],
              [400, 95],
            ],
            "#314878",
            true,
          );
        if (!sand && landmark !== "summit")
          for (let i = 0; i < 28; i++) {
            const x = rand() * 392,
              h = rand() * (terrain === "sea" ? 13 : 32);
            block(x, 91 - h, 9 + rand() * 12, h, shade(top, 0.08));
          }
        if (
          ["sea", "river", "lake", "falls"].includes(terrain) ||
          front === "lake"
        ) {
          r(0, 83, 400, 21, "#214466");
          for (let k = 0; k < 175; k++)
            r(
              rand() * 400,
              84 + rand() * 20,
              rand() * 9,
              1,
              k % 4 ? "#4787a5" : "#ffbe87",
            );
        }
        if (terrain === "falls") {
          r(0, 76, 400, 28, dark);
          for (let x = 63; x < 161; x++)
            r(x, 76, 1, 20 + rand() * 8, rand() < 0.42 ? "#d4fff8" : "#57a7bc");
          r(0, 99, 400, 5, "#92dada");
        }
        return;
      }
      if (layer === 2) {
        const x = landmark === "beacon" ? 304 : landmark === "mesa" ? 133 : 252;
        c.translate(x, 0);
        switch (landmark) {
          case "mesa":
            ridge(
              [
                [0, 68],
                [14, 68],
                [21, 53],
                [48, 53],
                [57, 67],
                [105, 94],
                [400, 97],
              ],
              "#76304c",
            );
            break;
          case "summit":
            break;
          case "beacon":
            for (let j = 0; j < 38; j++) {
              let a = 5 + Math.floor(j / 10);
              r(-a, 49 + j, a * 2, 1, j > 11 && j < 21 ? "#cf2747" : "#ffe6ca");
              r(a - 4, 49 + j, 4, 1, "#a08289");
            }
            r(-10, 46, 20, 4, dark);
            r(-6, 37, 12, 9, dark);
            r(-4, 38, 8, 7, light);
            for (let i = 0; i < 7; i++)
              r(-8 + i, 36 - i, 16 - i * 2, 1, "#b72843");
            r(11, 74, 23, 13, light);
            r(9, 70, 27, 5, "#a93349");
            break;
          case "dome":
          case "spire":
          case "twin":
          case "tower":
          case "fort":
            block(-31, 69, 62, 19);
            for (const a of landmark === "twin" || landmark === "fort"
              ? [-21, 21]
              : [0]) {
              block(a - 8, 46, 16, 35);
              if (landmark === "dome") {
                disc(a, 45, 11, team.abbr === "DSM" ? glow : "#d6dfd6");
                r(-13, 47, 26, 4, light);
                r(0, 26, 1, 10, glow);
              } else if (landmark === "fort") {
                for (let v = -9; v < 10; v += 6) r(a + v, 41, 4, 6, dark);
              } else {
                for (let v = 0; v < 21; v++)
                  r(a - v / 2, 25 + v, 1 + v, 1, dark);
                r(a, 19, 1, 9, light);
                if (landmark === "tower") disc(a, 54, 5, light);
              }
            }
            break;
          case "plaza":
          case "casino":
            for (let j = 0; j < 5; j++) {
              const a = j * 19 - 33,
                h = landmark === "plaza" ? 43 : 30 + rand() * 37;
              block(a, 85 - h, 14, h);
              r(a, 85 - h, 14, 3, j % 2 ? "#fc5485" : "#65fff1");
              r(a, 85 - h, 2, h, light);
            }
            break;
          case "mill":
          case "furnace":
          case "stacks":
            block(-34, 66, 78, 22, "#512947");
            for (let j = 0; j < (landmark === "mill" ? 2 : 5); j++) {
              let a = 15 * j - 29,
                h = 24 + rand() * 18;
              r(a, h, 7, 70 - h, dark);
              r(a - 1, h, 9, 3, "#e96956");
              r(a + 2, h - 2, 2, 2, glow);
              if (landmark === "furnace")
                for (let k = 1; k < 7; k++)
                  disc(a + k * 3, h - k * 3, 2 + k, "#edb89038");
            }
            break;
          case "balloons":
            for (const [a, y, s, col] of [
              [-68, 32, 13, "#ffc552"],
              [-22, 46, 10, "#62e3db"],
              [25, 20, 7, "#ff7644"],
            ]) {
              disc(a, y, s, col);
              r(a - 2, y - s, 4, s * 2, "#c52a43");
              line(a - s, y, a, y + s + 5, col, 2);
              line(a + s, y, a, y + s + 5, col, 2);
              r(a - 2, y + s + 6, 5, 4, dark);
            }
            break;
          case "blimp":
            for (let v = -29; v <= 29; v++) {
              let h = Math.sqrt(841 - v * v) * 0.39;
              r(v, 36 - h, 1, 2 * h, "#e7edf3");
              r(v, 38, 1, h * 0.68, "#869db5");
            }
            r(20, 23, 9, 20, dark);
            r(-7, 46, 14, 4, dark);
            badge(c, 0, 35, 19, rocks);
            break;
          case "biplane":
            r(-23, 43, 48, 5, dark);
            r(-25, 36, 6, 10, dark);
            r(-9, 33, 30, 3, dark);
            r(-10, 50, 27, 3, dark);
            for (let v of [-5, 12, 24]) r(v, 34, 2, 17, dark);
            r(-19, 43, 23, 2, glow);
            break;
          case "cable":
            for (let a of [-40, 36]) {
              r(a, 29, 4, 62, dark);
              for (let j = -4; j <= 4; j++)
                line(a + 1, 30, a + j * 10, 77, light);
            }
            r(-83, 77, 165, 4, dark);
            break;
          case "wheel":
          case "sphere":
            for (let a of [-1, 1]) line(0, 54, 16 * a, 96, dark, 3);
            if (landmark === "sphere") {
              r(-4, 34, 8, 56, dark);
              disc(0, 36, 15, "#ef922b");
              disc(-3, 32, 10, glow);
              disc(-7, 28, 4, light);
            } else
              for (let n = 0; n < 28; n++) {
                let a = (n * Math.PI) / 14,
                  u = 31 * Math.cos(a),
                  v = 31 * Math.sin(a);
                line(0, 54, u, 54 + v, "#84548a");
                disc(
                  Math.round(u),
                  54 + Math.round(v),
                  2,
                  n % 2 ? light : "#fe5498",
                );
              }
            break;
          case "pyramid":
            for (let j = 0; j < 54; j++) {
              r(-j, 29 + j, 2 * j + 1, 1, "#79b2c6");
              r(0, 29 + j, j + 1, 1, "#2a4975");
              if (j % 6 === 0) r(-j, 29 + j, j, 1, light);
            }
            break;
          case "barn":
            block(-25, 63, 45, 26, "#a6393a");
            for (let k = 0; k < 16; k++) r(-k * 1.6, 47 + k, k * 3.2, 1, dark);
            r(24, 47, 12, 42, light);
            break;
          case "steamer":
            r(-43, 79, 82, 8, dark);
            for (let j = 0; j < 3; j++) {
              r(-33 + j * 6, 70 - j * 8, 62 - j * 10, 7, light);
              for (let a = -29 + j * 6; a < 27 - j * 4; a += 6)
                r(a, 71 - j * 8, 3, 4, dark);
            }
            r(9, 32, 6, 22, dark);
            disc(-31, 78, 11, "#db4951");
            break;
          case "bluff":
            for (let a = -60; a < 53; a++) {
              let h = 44 + Math.floor(Math.abs(a) / 14) * 7 + rand() * 5;
              r(a, h, 1, 84 - h, "#713f5d");
            }
            break;
        }
        return;
      }
      // The front edge moves faster than the horizon.
      if (["bridge", "arch", "truss", "rail"].includes(front)) {
        for (let a = 0; a < 400; a += 100) {
          r(a, 86, 6, 18, dark);
          for (let v = 0; v < 100; v++) {
            let d = Math.sin((v * Math.PI) / 100);
            r(a + v, 86 - d * (front === "rail" ? 5 : 19), 1, 3, dark);
            if (v % 10 === 0) r(a + v, 86 - d * 19, 1, d * 19, dark);
          }
        }
        r(0, 86, 400, 4, dark);
        if (front === "rail")
          for (let j = 0; j < 6; j++) block(37 + j * 21, 76, 19, 10);
        return;
      }
      if (front === "sail" || front === "lake") {
        for (let a of [46, 130, 211]) {
          r(a, 95, 17, 2, dark);
          for (let v = 0; v < 14; v++)
            r(a + 9 - v * 0.55, 80 + v, v * 0.55, 1, light);
        }
        return;
      }
      ridge(
        [
          [0, 83],
          [64, 97],
          [124, 91],
          [204, 100],
          [279, 93],
          [350, 97],
          [400, 83],
        ],
        dark,
      );
      for (
        let a = 6;
        a < 395;
        a += front === "pine" ? 4 : front === "cactus" ? 46 : 19
      ) {
        let h = 10 + Math.round(rand() * (front === "cactus" ? 37 : 22)),
          y = 97 - h;
        if (front === "pine") {
          for (let k = 0; k < h; k++) {
            let v = Math.floor(k / 7);
            r(a - v, y + k, 2 * v + 1, 1, dark);
          }
        } else if (front === "cactus") {
          r(a, y, 5, h, dark);
          r(a + 1, y - 1, 3, 1, dark);
          for (let d of [-1, 1]) {
            let b = y + h * (d === 1 ? 0.62 : 0.47);
            r(a + (d < 0 ? -6 : 4), b, 7, 4, dark);
            r(a + (d < 0 ? -8 : 9), b - h * 0.27, 4, h * 0.27 + 2, dark);
          }
        } else if (front === "palm") {
          r(a, y, 3, h, dark);
          for (let d of [-1, 1])
            for (let j = 0; j < 3; j++)
              line(a, y, a + d * (13 - j * 4), y + 6 - j * 6, dark, 2);
        } else if (["oak", "maple", "orchard"].includes(front)) {
          r(a, 80, 4, 22, dark);
          disc(a, 82, 10, front === "maple" ? "#8d3741" : dark);
          disc(a + 6, 86, 8, dark);
        } else if (front === "farm") {
          r(a, 83, 2, 14, dark);
          line(a - 9, 74, a + 9, 92, dark, 2);
          line(a + 9, 74, a - 9, 92, dark, 2);
        } else block(a, y, 17, h, front === "adobe" ? "#873d44" : dark);
      }
    },
  );
}

function panorama(x, y, w, h, scroll = 0, compact = false) {
  const team = hostClub(),
    feature = parks[team.abbr][3];
  const offset = quietMotion.matches ? 0 : scroll;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.translate(x, y);
  const phase = quietMotion.matches ? 0 : ticks / 60;
  for (let layer = 0; layer < 4; layer++) {
    const img = parkLayer(team, layer, compact);
    let drift = 0;
    if (layer === 2) {
      if (feature === "blimp") drift = 22 * Math.sin(phase * 0.19);
      if (feature === "biplane") drift = 90 * Math.sin(phase * 0.28);
      if (feature === "balloons") drift = 8 * Math.sin(phase * 0.43);
    }
    const dx = Math.round(
      ((drift - offset * [0, 0.085, 0.16, 0.32][layer]) * w) / 400,
    );
    const rise =
      feature === "balloons" && layer === 2
        ? Math.round(Math.sin(phase) * h * 0.025)
        : 0;
    ctx.drawImage(img, dx, rise, w, h);
    if (dx) ctx.drawImage(img, dx + (dx < 0 ? w : -w), rise, w, h);
    if (compact && layer === 0) {
      const moon = [3, 4].includes(parks[team.abbr][1]);
      const radius = Math.round(h * (moon ? 0.22 : 0.39)),
        sx = Math.round(
          w * (feature === "mesa" ? 0.72 : 0.27) - offset * 0.018,
        );
      for (let j = -radius; j <= radius; j++) {
        const size = Math.round(Math.sqrt(radius * radius - j * j));
        if (moon || j < 0 || j % 3 !== 2)
          rect(
            sx - size,
            Math.round(h * (moon ? 0.35 : 0.48)) + j,
            2 * size + 1,
            1,
            moon ? "#fffae4" : "#fff1b7",
          );
      }
    }
    if (layer === 2 && feature === "beacon") {
      const beam = w * 0.41 * Math.cos(phase * 0.85);
      ctx.fillStyle = "#ffefbe38";
      ctx.beginPath();
      ctx.moveTo(dx + w * 0.76, h * 0.39);
      ctx.lineTo(dx + w * 0.76 + beam, h * 0.29);
      ctx.lineTo(dx + w * 0.76 + beam, h * 0.55);
      ctx.fill();
    }
  }
  if (compact) {
    for (let i = 0; i < 2; i++) {
      let a = Math.round(((i ? 0.95 : 0.2) * w - offset * 0.32 + w) % w);
      rect(a, h * 0.36, 1, h, navy);
      rect(a - 6, 2, 13, 6, navy);
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 2; k++)
          rect(a - 5 + j * 3, 3 + k * 2, 2, 1, "#fff9cd");
    }
  }
  ctx.restore();
}
function stadiumIntro() {
  const left = -fieldPad(),
    w = viewWidth(),
    team = hostClub(),
    t = (180 - g.intro) / 180;
  arena();
  panorama(left, 0, w, 112, t * 78);
  stands(left, 109, w, 53, Math.round(t * 36), 1.25);
  rect(left, 161, w, 63, "#116c51");
  for (let n = -6; n <= 6; n++) {
    ctx.beginPath();
    ctx.moveTo(128 + n * 30, 161);
    ctx.lineTo(128 + n * 56, 224);
    ctx.strokeStyle = "#a1ffda66";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (let x of [left + 25, left + w - 25]) {
    rect(x - 2, 48, 5, 62, navy);
    rect(x - 18, 30, 36, 19, navy);
    for (let k = 0; k < 32; k++)
      rect(x - 15 + (k % 8) * 4, 32 + Math.floor(k / 8) * 4, 3, 3, "#fff6cc");
  }
  rect(left, 151, w, 11, navy);
  rect(left, 161, w, 2, sky);
  for (let j = -3; j <= 3; j++) badge(ctx, 128 + j * 66, 156, 21);
  ctx.save();
  // One lower third leaves the host city's landmark visible throughout the intro.
  const reveal = quietMotion.matches ? 1 : 1 - Math.max(0, 1 - t * 7) ** 3;
  ctx.translate(0, Math.round((1 - reveal) * 95));
  broadcastPlate(6, 130, 244, 78, "#02091880", 12);
  broadcastPlate(6, 127, 244, 78, "#071322", 12);
  broadcastPlate(18, 127, 232, 2, sky, 0.4);
  badge(ctx, 43, 150, 37);
  rect(69, 138, 1, 25, "#34526c");
  lettering(parkName(team), 78, 144, 13, white, "left", 154);
  lettering(team.name + ", " + team.state, 78, 160, 7.5, sky, "left", 152);
  for (let i = 0; i < 2; i++) {
    const x = i ? 132 : 13;
    teamPlate(i, x, 172, 100, 29);
    helmet(selected[i], x + 20, 172, 29, !!i);
    lettering(club(i).abbr, x + 50, 186, 12, white, "center", 28);
    lettering(i ? "CPU" : "YOU", x + 79, 181, 7, i ? white : yellow, "center");
    lettering(i === homeSide() ? "HOME" : "AWAY", x + 79, 192, 6, white, "center");
  }
  lettering("VS", 122.5, 186, 8, "#bdd9ea", "center");
  ctx.restore();
  rect(left, 222, w * t, 2, yellow);
  hit(left, 0, w, 224, () => {
    g.intro = 0;
  });
}
