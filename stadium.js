// All signage, pitch artwork and stands are generated locally.
const artCache = new Map();
function surface(id, w, h, paint) {
  if (artCache.has(id)) return artCache.get(id);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const z = c.getContext("2d", { willReadFrequently: true });
  z.imageSmoothingEnabled = false;
  paint(z, (x, y, a, b, color) => {
    z.fillStyle = color;
    z.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
  });
  z.getImageData(0, 0, 1, 1);
  artCache.set(id, c);
  return c;
}
function shade(col, v) {
  let n = parseInt(col.slice(1), 16);
  return (
    "#" +
    [16, 8, 0]
      .map((k) => {
        let x = (n >> k) & 255;
        return Math.round(v > 0 ? x + (255 - x) * v : x * (1 + v))
          .toString(16)
          .padStart(2, "0");
      })
      .join("")
  );
}
function seedStream(n) {
  return () =>
    ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) >>> 8) / 16777216;
}
function badge(c, x, y, w) {
  c.save();
  c.translate(x, y);
  c.scale(w / 100, w / 100);
  c.transform(1, 0, -0.19, 1, 0, 0);
  const glyph = [
    "11111011111011000",
    "11001011000011000",
    "11110011110011000",
    "11001011000011000",
    "11111011000011111",
  ];
  for (const [h, col] of [
    [4, "#031424"],
    [2, "#13b9ae"],
    [0, "#fffbe6"],
  ]) {
    c.fillStyle = col;
    c.beginPath();
    glyph.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v === "1") c.rect(-42 + i * 5, -12 + j * 5 + h, 5, 5);
      }),
    );
    c.fill();
  }
  c.restore();
}
function print(c, s, x, y, size, col, align = "center") {
  c.font = fontAt(size * 0.72);
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = col;
  c.fillText(s, x, y, s.length > 2 ? 275 : 36);
}
function helmetArt(i) {
  return surface("lid" + i, 80, 80, (c, r) => {
    const [shell, accent, , , , stripe] = teams[i].uniforms[0];
    const trim = accent.toLowerCase() === shell.toLowerCase() ? stripe : accent;
    for (let j = 3; j < 67; j++) {
      const a = Math.sqrt(Math.max(0, 1 - ((j - 34) / 32) ** 2)),
        l = Math.floor(34 - 32 * a),
        end = Math.round(34 + 32 * a);
      const right =
        j < 32
          ? end
          : j < 42
            ? 47 - (j - 32)
            : j < 62
              ? 38 + Math.floor((j - 42) * 0.42)
              : 45;
      if (l >= right) continue;
      r(l - 2, j, right - l + 4, 1, "#061423");
      r(
        l,
        j,
        right - l,
        1,
        j < 9
          ? shade(shell, 0.4)
          : j > 54
            ? shade(shell, -0.5)
            : j > 45
              ? shade(shell, -0.26)
              : shell,
      );
      if (j < 32) {
        r(end - 8, j, 5, 1, trim);
        r(end - 10, j, 1, 1, "#fff8da");
      }
      if (j > 7 && j < 29) r(l + 4, j, 3, 1, shade(shell, 0.45));
      if (j > 34 && j < 42) r(4, j, 22 - (j - 34) * 2, 1, shade(shell, -0.19));
    }

    // Stepped reflections, vents and recessed eye shield.
    for (let j = 0; j < 12; j++) {
      r(15 + j * 2, 11 - Math.floor(Math.min(j, 5) / 2), 2, 2, "#ffffff8c");
      if (j < 8) r(6 + j * 2, 42 - j, 2, 2, "#06142832");
    }
    for (let x of [38, 43]) {
      r(x, 16, 3, 2, "#061326");
      r(x, 18, 3, 1, "#ffffff97");
    }
    for (let j = 0; j < 15; j++) {
      let start = Math.max(38, 47 - j);
      r(start, 33 + j, 65 - start, 1, j < 9 ? "#091528" : "#15293a");
      if (j < 6) r(47 - j, 34 + j, 15, 1, j < 2 ? "#9bd8ec" : "#305678");
    }
    r(28, 56, 9, 3, "#071e30");
    r(29, 56, 6, 1, "#ffffffe0");
    crest(r, i, trim, shell);
    r(39, 32, 28, 4, "#071722");
    r(42, 31, 23, 2, "#dde9ef");
    for (const [u, v, l, b] of [
      [42, 41, 32, 3],
      [37, 49, 40, 3],
      [43, 60, 33, 3],
      [47, 67, 24, 3],
      [67, 42, 3, 27],
      [74, 49, 3, 14],
      [54, 49, 3, 19],
      [36, 48, 3, 13],
    ]) {
      r(u - 1, v - 1, l + 2, b + 2, "#081724");
      r(u, v, l, b, "#809baa");
      r(u, v, b > 3 ? 1 : l, b > 3 ? b : 1, "#dceaf0");
    }
    r(25, 44, 9, 9, "#081523");
    r(26, 45, 7, 7, shade(shell, -0.36));
    r(28, 47, 3, 3, "#081523");
    r(36, 49, 3, 3, white);
    r(40, 58, 6, 4, trim);
  });
}
function helmet(i, x, y, w, flip = false) {
  const h = helmetArt(i);
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(h, -w / 2, 0, w, w);
  ctx.restore();
}
let arenaKey = "";
function arena() {
  const key = selected.join("/");
  if (key !== arenaKey) {
    for (const k of artCache.keys())
      if (!k.startsWith("lid")) artCache.delete(k);
    arenaKey = key;
    // Prepare one cached surface at a time between frames during selection.
    const jobs = [
      () => pitch(),
      ...Array.from({ length: 4 }, (_, i) => () => crowdFrame(i)),
    ];
    function warm() {
      if (
        key !== arenaKey ||
        !jobs.length ||
        !["menu", "list", "call", "ready", "kick"].includes(mode)
      )
        return;
      jobs.shift()();
      if (jobs.length) setTimeout(warm, 24);
    }
    setTimeout(warm, 65);
  }
}
function crowdFrame(phase) {
  return surface("fans" + phase, 640, 104, (c, r) => {
    const rand = seedStream(4832),
      home = club(0).uniforms[0],
      away = club(1).uniforms[0];
    r(0, 0, 640, 104, "#061425");
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 64; i++) {
        const x = i * 10 + (j % 2) * 4,
          y = 13 * j,
          seed = Math.floor(rand() * 40);
        const type = rand(),
          color =
            type < 0.67
              ? home[2]
              : type < 0.79
                ? home[5]
                : type < 0.88
                  ? away[2]
                  : type < 0.95
                    ? "#d5e8ea"
                    : "#42516c";
        const face = ["#f6b783", "#aa613d", "#763c2c", "#df905d"][seed % 4];
        const cheer = seed % 4 === 0 && (phase + Math.floor(seed / 4)) % 4 < 2,
          bob = seed % 3 === 1 && (phase + seed) % 4 === 1 ? -1 : 0;
        if (i % 16 === 15) {
          r(x, y, 8, 13, "#263648");
          r(x, y + 7, 8, 2, "#526174");
          continue;
        }
        const top = y + bob - (seed % 3);
        r(x + 1, top + 7, 8, 9, shade(color, -0.35));
        r(x + 2, top + 7, 6, 7, color);
        r(x + 2, top + 7, 6, 1, shade(color, 0.4));
        r(x + 3, top + 2, 5, 5, face);
        r(x + 3, top + 1, 5, 2, seed % 2 ? color : "#241e23");
        r(x + 2, top + 2, 6, 1, seed % 2 ? shade(color, 0.2) : "#241e23");
        r(x + 4, top + 4, 1, 1, "#171627");
        r(x + 7, top + 4, 1, 1, "#171627");
        if (seed % 3 === 0) r(x + 4, top + 9, 2, 3, "#e2e4cb");
        if (cheer) {
          r(x, top + 2, 2, 8, color);
          r(x + 8, top + 2, 2, 8, color);
          r(x, top - 1, 2, 3, face);
          r(x + 8, top - 1, 2, 3, face);
          if (seed % 8 === 0) r(x, top - 1, 10, 2, home[5]);
        } else {
          r(x + 1, top + 10, 2, 2, face);
          r(x + 7, top + 10, 2, 2, face);
        }
      }
    }
  });
}
function stands(x, y, w, h, offset = 0, scale = 1) {
  const img = crowdFrame((ticks >> 3) & 3),
    tw = 320 * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let u = x - (((offset % tw) + tw) % tw); u < x + w; u += tw)
    ctx.drawImage(img, Math.floor(u), y + h - 52 * scale, tw, 52 * scale);
  ctx.restore();
}
function skyline() {
  return surface("dusk", 816, 300, (c, r) => {
    const rand = seedStream(482);
    for (let j = 0; j < 25; j++)
      r(
        0,
        j * 12,
        816,
        12,
        [
          "#091528",
          "#0a1a31",
          "#102343",
          "#142d52",
          "#1d3b67",
          "#274d79",
          "#375b86",
          "#546692",
          "#826b96",
          "#af7190",
          "#d98081",
          "#e89173",
          "#ffa968",
          "#ffc875",
        ][Math.min(13, j)],
      );
    for (let n = 0; n < 90; n++)
      r(rand() * 815, rand() * 93, 2, 2, "#dae6f17f");
    for (let z = 0; z < 2; z++)
      for (let i = 0; i < 816;) {
        const w = 10 + Math.floor(rand() * 38),
          y = 80 + Math.floor(rand() * 70) + z * 34;
        r(i, y, w, 200, z ? "#0c1c31" : "#29304e");
        r(i + w / 3, y - 6, w / 2, 7, "#232f49");
        if (w > 32) {
          r(i + w / 2, y - 22, 2, 20, "#14273d");
          r(i + w / 2, y - 23, 2, 2, "#f7625a");
        }
        for (let a = 3; a < w - 3; a += 6)
          for (let b = y + 6; b < 200; b += 8)
            if (rand() < 0.37)
              r(i + a, b, 3, 4, rand() < 0.5 ? "#ffbd6da1" : "#8ad0fa73");
        i += w + 2;
      }
    for (let x of [58, 684]) {
      r(x + 31, 58, 7, 180, "#091424");
      r(x - 4, 38, 80, 34, "#192b42");
      for (let a = 0; a < 9; a++)
        for (let b = 0; b < 3; b++) r(x + a * 8, 42 + b * 9, 6, 6, "#fffdc7");
      const glow = c.createRadialGradient(x + 36, 53, 5, x + 36, 53, 74);
      glow.addColorStop(0, "#ffe2a777");
      glow.addColorStop(1, "#a2d7ff00");
      r(x - 43, -21, 155, 155, glow);
    }
  });
}
function lobby() {
  arena();
  ctx.drawImage(skyline(), 0, 0, 352, 132);
  rect(0, 50, 352, 16, "#07172dd9");
  stands(0, 100, 352, 29);
  rect(0, 100, 352, 29, "#06142862");
  rect(0, 128, 352, 3, sky);
  rect(0, 131, 352, 40, "#117354");
  for (let i = -10; i < 11; i++)
    for (let y = 0; y < 39; y++)
      rect(176 + i * (22 + y * 0.32), 131 + y, 1, 1, "#52b891");
  arenaDeck();
  for (let i = 0; i < 3; i++)
    for (let d of [-1, 1])
      rect(
        d < 0 ? 71 + i * 7 : 245,
        11 + 5 * i,
        36 - 7 * i,
        3,
        i === 1 ? "#ff7842" : sky,
      );
  badge(ctx, 176, 17, 107);
  center("BROWSER FOOTBALL LEAGUE", 176, 38, white);
  for (let j = -1; j <= 1; j++) star(173 + j * 12, 64, j === 0 ? yellow : sky);
}
function pitch() {
  return surface("pitch", 4480, 680, (c, r) => {
    c.scale(2, 2);
    const rand = seedStream(904);
    c.translate(320, 6);
    r(-320, -6, 2240, 340, "#092f30");
    for (let i = 0; i < 20; i++)
      r(80 * i, 0, 80, 320, i % 2 ? "#117651" : "#15865a");

    for (let j = 0; j < 32; j++) {
      r(0, j * 10, 1600, 10, j % 2 ? "#06342e09" : "#c6fca006");
      for (let d of [0, 1])
        r(
          0,
          d ? 319 - j : j,
          1600,
          1,
          "rgba(0,22,34," + (0.22 - j * 0.0068) + ")",
        );
    }
    for (let j = 0; j < 12500; j++)
      r(
        rand() * 1600,
        rand() * 320,
        rand() * 3 + 1,
        1,
        j % 2 ? "#b9fa8711" : "#032d2c1d",
      );
    for (let i = 0; i < 2; i++) {
      const x = i ? 1600 : -160,
        cl = club(i),
        base = cl.uniforms[0][2];
      r(x, 0, 160, 320, base);
      for (let k = 0; k < 320; k++)
        for (let j = 0; j < 5; j++)
          r(x + ((k + 40 * j) % 160), k, 8, 1, "#05192e26");
      c.save();
      c.translate(x + 80, 160);
      c.rotate(i ? Math.PI / 2 : -Math.PI / 2);
      zone(c, i);
      c.restore();
      for (const y of [0, 310]) r(x + (i ? 2 : 151), y, 7, 10, "#ff7622");
    }
    for (let n = 0; n <= 100; n++) {
      const x = 16 * n;
      if (n % 5 === 0)
        r(x - 1, 0, n === 0 || n === 100 ? 4 : 2, 320, "#e0ffe5bc");
      for (let y of [4, 127, 186, 304]) r(x, y, 2, 10, "#ceffe3bf");
      if (n > 0 && n < 100 && n % 10 === 0) {
        for (const top of [true, false]) {
          c.save();
          c.translate(x, top ? 55 : 265);
          if (top) c.rotate(Math.PI);
          for (let d of [-1, 1]) {
            const digit = d < 0 ? Math.min(n, 100 - n) / 10 : 0;
            c.font = '31px "Jersey 10"';
            c.textAlign = "center";
            c.textBaseline = "middle";
            c.fillStyle = "#07423388";
            c.fillText(digit, 9 * d, 2);
            c.fillStyle = "#def6df";
            c.fillText(digit, 9 * d, 0);
          }
          if (n !== 50) {
            const d = (n < 50 ? -1 : 1) * (top ? -1 : 1);
            for (let a = 0; a < 6; a++)
              r(d * (19 + a), a - 5, 1, 11 - 2 * a, "#c8efdb");
          }
          c.restore();
        }
      }
    }
    r(-160, -3, 1920, 5, white);
    r(-160, 318, 1920, 5, white);
    r(-161, 0, 4, 320, white);
    r(1758, 0, 4, 320, white);
    for (const x of [-160, 1760]) {
      r(x - 4, 105, 8, 110, "#ffc451");
      r(x - 12, 145, 24, 32, "#122239");
      r(x - 8, 145, 16, 5, sky);
    }
    c.save();
    c.translate(800, 160);
    for (let j = 0; j < 3; j++) {
      const w = 69 - j * 4;
      c.fillStyle = [white, "#0ed8bf", "#0a2036"][j];
      c.beginPath();
      c.moveTo(-w, -33 + j * 3);
      c.lineTo(w, -33 + j * 3);
      c.lineTo(w - 10, 17 - j);
      c.lineTo(0, 42 - j * 3);
      c.lineTo(-w + 10, 17 - j);
      c.closePath();
      c.fill();
    }
    for (let k = 0; k < 6; k++) r(-52 + k * 18, -25, 8, 37, "#599bbe16");
    badge(c, 0, -3, 114);
    for (let i = -1; i <= 1; i++) r(i * 10 - 3, 20, 6, 4, "#ff9850");
    c.restore();
  });
}
function paintField(cam) {
  arena();
  const pad = fieldPad(),
    w = viewWidth();
  rect(-pad, 0, w, 224, navy);
  stands(-pad, 17, w, 25, cam - pad);
  ctx.drawImage(pitch(), -cam - 160, 44, 1120, 170);
  rect(-pad, 41, w, 3, "#081a2b");
  rect(-pad, 43, w, 1, sky);
  const wall = surface("rail", 400, 12, (c, r) => {
    r(0, 0, 400, 12, "#081829");
    r(0, 0, 400, 1, "#8bbaca");
    for (let k = 0; k < 2; k++) {
      const x = k * 200;
      for (let j = 0; j < 8; j++)
        r(x + 6 + j * 9, 4, 6, 3, shade(club(k).uniforms[0][2], 0.33));
      badge(c, x + 99, 6, 24);
      for (let j = 0; j < 8; j++)
        r(x + 124 + j * 9, 4, 6, 3, shade(club(k).uniforms[0][2], 0.33));
    }
  });
  for (let x = -pad - (((cam % 200) + 200) % 200); x < 256 + pad; x += 200)
    ctx.drawImage(wall, Math.round(x), 38, 200, 6);
  for (const x of [g.snapX, g.line]) {
    if (g.returning || mode === "airKick" || mode === "kick") break;
    const target = x === g.line;
    rect(x - cam - 1, 48, 3, 157, "#06203430");
    rect(x - cam, 48, 1, 157, target ? "#ffdb52c9" : "#62c5ffac");
    for (let y of [47, 204])
      rect(x - cam - 2, y, 5, 2, target ? yellow : "#62c5ff");
  }
}
function bowl() {
  arena();
  const w = viewWidth(),
    x = -fieldPad();
  rect(x, 0, w, 224, navy);
  ctx.drawImage(skyline(), x, 0, w, 145);
  stands(x, 101, w, 45);
  rect(x, 144, w, 14, black);
  rect(x, 144, w, 1, sky);
  rect(x, 157, w, 1, sky);
  badge(ctx, 128, 151, 25);
  if (mode !== "break" && mode !== "final")
    for (let i = -1; i <= 1; i++)
      center(
        i === 0 ? "" : nameOf(i > 0 ? 1 : 0),
        128 + i * 112,
        147,
        i ? white : sky,
      );
  stands(x, 158, w, 43, 32, 1.6);
  rect(x, 198, w, 4, shade(club(0).uniforms[0][2], 0.1));
  rect(x, 202, w, 22, "#158256");
  rect(x, 205, w, 2, white);
}
function throughPosts() {
  bowl();
  const t = g.age - postStart,
    s = dir(g.kicker),
    u = Math.min(1, t / 78);
  const error = g.goalAim - 0.5;
  const offset = g.good
    ? error * 92
    : Math.sign(error) * (48 + Math.abs(error) * 75);
  const x = 128 + s * offset * Math.min(1, u * 1.42),
    y =
      191 -
      143 * Math.sin(u * Math.PI * 0.79) +
      u * u * (g.short ? 154 : 18) +
      Math.max(0, t - 78) * 6;
  const bar = 137;
  const post = (a, b, w, h) => {
    rect(a - 1, b - 1, w + 2, h + 2, "#342d23");
    rect(a, b, w, h, "#ffb51b");
    rect(a, b, w > h ? w : 1, w > h ? 1 : h, "#fff684");
  };
  function posts() {
    post(126, bar, 5, 66);
    post(85, bar, 87, 4);
    for (const px of [85, 168]) {
      post(px, 36, 4, 104);
      rect(px, 32, 4, 7, "#ff552b");
      rect(px + 4, 33, 5 + ((ticks >> 3) % 3), 2, "#ff7640");
    }
    rect(113, 201, 30, 3, "#07352b98");
    rect(120, 171, 17, 33, navy);
    rect(135, 172, 2, 30, "#34526c");
    for (let j = 0; j < 3; j++)
      rect(125, 192 + j * 3, 10, 1, shade(club(0).uniforms[0][2], 0.28));
    rect(121, 172, 3, 31, sky);
    badge(ctx, 129, 183, 14);
  }
  const draw = () => {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    const z = t < 17 ? 2.5 : t < 35 ? 2 : t < 55 ? 1.5 : 1;
    ctx.scale(z, z);
    spinningBall(0, 0, kickPose(s));
    ctx.restore();
  };
  if (g.short || t < 55) {
    posts();
    draw();
  } else {
    draw();
    posts();
  }
  rect(-fieldPad(), 0, viewWidth(), 20, black);
  center(
    "BFL   " + (g.kind === "pat" ? "EXTRA POINT" : "FIELD GOAL"),
    128,
    6,
    white,
  );
}
function zone(c, i) {
  const t = club(i),
    u = t.uniforms[0],
    gold = u[3],
    ink = "#06182a";
  c.fillStyle = "#00163330";
  c.fillRect(-157, -78, 314, 156);
  for (const side of [-1, 1]) {
    c.fillStyle = gold;
    c.fillRect(-152, side * 71 - 2, 304, 4);
    for (let a = 0; a < 3; a++) {
      c.save();
      c.translate(side * (54 + a * 27), -34);
      c.scale(side, 1);
      for (let j = -16; j <= 16; j++) {
        c.fillStyle = a === 0 ? white : gold;
        c.fillRect(-Math.abs(j), j, 14, 1);
      }
      c.restore();
    }
  }
  const lid = helmetArt(selected[i]);
  c.save();
  c.translate(0, -34);
  c.rotate(i ? -Math.PI / 2 : Math.PI / 2);
  if (i) c.scale(-1, 1);
  c.drawImage(lid, -31, -29, 62, 62);
  c.restore();
  c.font = '82px "Jersey 10"';
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.lineJoin = "round";
  const scale = Math.min(1, 286 / c.measureText(t.name).width);
  c.scale(scale, 1);
  c.strokeStyle = ink;
  c.lineWidth = 6 / scale;
  c.strokeText(t.name, 0, 54);
  c.fillStyle = white;
  c.fillText(t.name, 0, 52);
}
function official(x, y, d, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(d * 2, 2);
  const n = "#081522",
    w = "#fffbee",
    s = "#dc9161",
    light = "#ffc88a",
    gray = "#a6bdd0";
  const r = (x, y, a, b, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, a, b);
  };
  // Trousers, black belt and striped shirt
  r(-13, 40, 27, 36, n);
  r(-11, 45, 2, 31, gray);
  r(9, 45, 2, 31, gray);
  r(-15, 15, 31, 30, n);
  r(-11, 13, 22, 4, n);
  for (let k = -12; k < 14; k += 6) {
    r(k, 17, 3, 25, w);
    r(k, 36, 3, 6, gray);
  }
  r(-3, 43, 6, 3, gray);
  r(-2, 44, 4, 1, n);
  r(-6, 13, 13, 5, n);
  r(-3, 12, 7, 5, s);
  r(-1, 17, 3, 2, s);
  // Bent hand at hip
  r(-19, 17, 6, 11, n);
  r(-22, 24, 8, 12, n);
  r(-20, 33, 7, 6, n);
  r(-18, 36, 9, 5, n);
  r(-17, 18, 2, 9, w);
  r(-20, 27, 5, 7, s);
  r(-18, 32, 5, 4, light);
  r(-16, 36, 6, 3, light);
  r(-17, 35, 7, 5, n);
  r(-17, 35, 4, 4, s);
  r(-16, 35, 5, 1, light);
  r(-15, 37, 5, 1, light);
  r(-15, 39, 4, 1, s);
  r(-18, 33, 4, 2, light);
  r(-15, 34, 3, 1, s);
  // Profile, cap and whistle
  r(-8, -2, 17, 15, n);
  r(-4, 11, 13, 4, n);
  r(7, 5, 5, 4, n);
  r(-5, 1, 13, 10, s);
  r(0, 2, 8, 9, light);
  r(6, 6, 5, 2, light);
  r(1, 11, 7, 2, s);
  r(-7, 5, 4, 4, s);
  r(-5, 2, 4, 5, n);
  r(5, 4, 2, 2, n);
  r(6, 9, 6, 2, n);
  r(11, 9, 4, 4, gray);
  r(12, 10, 2, 1, n);
  r(-10, -6, 20, 9, n);
  r(-7, -9, 14, 4, n);
  r(5, -1, 9, 4, n);
  r(-8, -5, 16, 5, w);
  r(-6, -7, 12, 3, w);
  r(-8, -3, 4, 3, gray);
  r(3, 0, 10, 1, w);
  // Raise the arm in discrete steps, holding the point
  const a = (1 - Math.min(1, t / 9)) ** 2 * 1.22 - 0.14;
  ctx.translate(12, 20);
  for (let j = 0; j < 2; j++) {
    for (let k = 0; k <= 28; k++) {
      const u = Math.round(k * Math.cos(a)),
        v = Math.round(k * Math.sin(a)),
        h = (k < 10 ? 5 : k < 24 ? 4 : 3) + (1 - j);
      r(
        u - 1,
        v - h,
        3,
        h * 2 + 1,
        !j ? n : k < 11 ? (k % 6 < 3 ? w : n) : k < 14 ? n : light,
      );
      if (j && k >= 14) r(u, v + h - 1, 1, 2, s);
    }
  }
  signalHand(28 * Math.cos(a), 28 * Math.sin(a), a, true);
  ctx.restore();
}
function yardText(text, x, y, size, color, width) {
  ctx.font = size + 'px "Jersey 10"';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y, width);
}
function firstDownScreen(i, t) {
  const d = dir(i),
    team = club(i),
    base = team.uniforms[0][2],
    nav = "#061528";
  ctx.drawImage(skyline(), 0, -27, 398, 147);
  stands(0, 81, 398, 68, 0, 1.45);
  stadiumLights(t);
  rect(0, 145, 398, 79, "#12815a");
  rect(0, 145, 398, 3, white);
  for (let j = 0; j < 14; j++) rect(j * 30, 154, 15, 2, "#9ddab3");
  const shift = Math.round(65 * Math.pow(Math.max(0, 1 - t / 7), 2));
  official(199 - d * (125 + shift), 52, d, t);
  const cx = 199 + d * 84;
  for (let j = -1; j <= 1; j += 2)
    for (let k = 0; k < 3; k++) {
      const x = cx + j * (56 + k * 15);
      for (let m = -15; m <= 15; m++)
        rect(
          x - d * Math.abs(m),
          89 + m,
          10,
          1,
          (Math.floor(t / 3) + 6 - d * j * k) % 3 === 0 ? yellow : "#ebf6ff99",
        );
    }
  helmet(selected[i], cx + d * shift, 42, 92, !!i);
  rect(0, 150, 398, 74, nav);
  ribbon(0, 155, 398, 46, shade(base, -0.39));
  rect(0, 150, 398, 3, base);
  rect(0, 153, 398, 1, white);
  const slide = Math.round(Math.max(0, 1 - t / 8) ** 3 * 390);
  ctx.save();
  ctx.translate(199 - d * slide, 0);
  rect(-156, 158, 312, 43, shade(base, -0.22));
  for (let j = 0; j < 2; j++)
    for (let a = -21; a <= 21; a++)
      rect(
        d * (169 + j * 19 - Math.abs(a)) - 7,
        179 + a,
        14,
        1,
        j === 0 ? white : yellow,
      );
  yardText("FIRST DOWN", 0, 183, 53, nav, 270);
  yardText("FIRST DOWN", 0, 181, 53, white, 270);
  ctx.restore();
  yardText(
    team.name +
      "   /   " +
      (g.firstDown.goal ? "1ST & GOAL" : "1ST & 10") +
      "   /   +" +
      g.firstDown.gain +
      " YD",
    199,
    213,
    23,
    yellow,
    342,
  );
  if (g.firstDown.gain >= 25) burstLabel(199, 18);
  else badge(ctx, 199, 17, 46);
}
