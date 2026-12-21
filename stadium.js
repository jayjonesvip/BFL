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
function blimpRocks() {
  return !quietMotion.matches && ticks % 240 >= 120;
}
function badge(c, x, y, w, rocks = false) {
  c.save();
  c.translate(x, y);
  c.scale(w / 100, w / 100);
  c.transform(1, 0, -0.19, 1, 0, 0);
  const glyph = rocks ? [
    "111001111011110100101111",
    "100101001010000101001000",
    "111001001010000110001111",
    "101001001010000101000001",
    "100101111011110100101111",
  ] : [
    "11111011111011000",
    "11001011000011000",
    "11110011110011000",
    "11001011000011000",
    "11111011000011111",
  ];
  for (const [h, col] of [
    [4, "#031424"],
    [2, rocks ? "#ed6434" : "#13b9ae"],
    [0, rocks ? "#ffce50" : "#fffbe6"],
  ]) {
    c.fillStyle = col;
    c.beginPath();
    glyph.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v === "1") c.rect((rocks ? -60 : -42) + i * 5, -12 + j * 5 + h, 5, 5);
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
        const team = teams[i].legacy;
        if (team === "PHI" || team === "CIN") {
          r(end - 8, j, 2, 1, trim);
          r(end - 4, j, 2, 1, trim);
        } else r(end - 8, j, 5, 1, team === "KC" ? stripe : trim);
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
  const key = selected.join("/") + "/" + homeSide();
  if (key !== arenaKey) {
    for (const k of artCache.keys())
      if (!k.startsWith("lid")) artCache.delete(k);
    arenaKey = key;
    // Prepare one cached surface at a time between frames during selection.
    const jobs = [
      () => pitch(),
      ...Array.from({ length: 12 }, (_, i) => () => crowdFrame(i)),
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
// One transparent flag strip above 71 pixels of seating. Build four idle
// and eight home-cheer frames once per matchup, shared by all cameras.
function crowdFrame(phaseIndex) {
  return surface("fans" + phaseIndex, 400, 88, (c, r) => {
    const host = hostClub(),
      team = host.uniforms[0][2],
      visitor = club(1 - homeSide()).uniforms[0][2];
    const gold = "#ffcb59",
      nav = "#061326",
      cream = "#fff6d7",
      panel = shade(team, -0.32);
    const cheer = phaseIndex >= 4,
      n = cheer ? phaseIndex - 4 : phaseIndex;
    const angle = (n * 2 * Math.PI) / (cheer ? 8 : 4);
    c.translate(0, -41);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "8px Anton, sans-serif";
    function label(value, x, y, color) {
      c.fillStyle = color;
      c.fillText(value, x, y, 46);
    }
    function flag(x, y, col) {
      r(x, y - 12, 1, 19, "#afc8d6");
      for (let i = 0; i < 15; i++) {
        let k = y - 12 + Math.round(Math.sin(i * 0.38 - angle) * i * 0.15);
        r(x + i + 1, k, 1, 9, col);
        r(x + i + 1, k + 7, 1, 1, cream);
        if (i >= 5 && i <= 9) r(x + i + 1, k + 2, 1, 3, cream);
      }
    }

    const rand = seedStream(117 + host.order * 997);
    r(0, 58, 400, 74, nav);
    for (let section = 0; section < 4; section++) {
      const left = section * 100;
      for (let j = 0; j < 5; j++) {
        let y = 58 + j * 5;
        r(left, y, 100, 5, j % 2 ? "#11243c" : "#142d44");
        for (let i = 0; i < 25; i++) {
          let x = left + i * 4 + 1,
            y0 = y + (rand() > 0.7 ? 1 : 0);
          const shirt =
            rand() < 0.65 ? team : rand() < 0.45 ? cream : "#526685";
          r(x, y0 + 2, 3, 3, shirt);
          r(x + 1, y0, 2, 2, rand() < 0.5 ? "#c68160" : "#ffe1b5");
        }
        r(left + 44, y, 10, 5, "#263b55");
        r(left + 44, y, 10, 1, "#637184");
      }
    }
    for (let i = 0; i < 8; i++) flag(10 + i * 51, 59, i % 2 ? team : "#162e48");
    r(0, 81, 400, 14, nav);
    r(0, 81, 400, 1, "#8aabba");
    r(0, 93, 400, 1, gold);
    for (let i = 0; i < 5; i++) {
      const x = i * 80;
      r(x + 1, 83, 78, 9, i % 2 ? panel : "#142f4e");
      label(
        i % 2 ? host.name : cheer ? "MAKE NOISE" : "BFL   ROCKS",
        x + 40,
        88,
        cream,
      );
      for (let j = 0; j < 3; j++)
        for (let side of [-1, 1]) {
          let u = x + 40 + side * (34 - 4 * j);
          for (let v = -2; v <= 2; v++)
            r(
              u + side * Math.abs(v),
              88 + v,
              2,
              1,
              (j + n) % 3 === 0 ? gold : "#fd924a",
            );
        }
    }
    for (let j = 0; j < 3; j++) {
      const y = 99 + 11 * j;
      for (let i = 0; i < 41; i++) {
        const x = i * 10 + (j % 2 ? 3 : -2);
        if (i % 10 === 0) {
          r(x, y, 9, 13, "#304055");
          for (let q = 0; q < 3; q++) r(x, y + q * 4, 9, 1, "#7a8da3");
          continue;
        }
        const seed = Math.floor(rand() * 61),
          home = rand() < 0.81,
          skin = ["#a26045", "#ea9963", "#ffce93", "#92513c"][seed % 4];
        const color = home
          ? seed % 5
            ? team
            : cream
          : seed % 2
            ? visitor
            : "#34547b";
        const phase = angle + i * 0.4 + j + (seed % 3),
          loud = home && cheer;
        let lift = loud
          ? Math.max(0, Math.round(4 * Math.sin(phase)))
          : Math.round(Math.sin(phase) * 0.55);
        const d = y - lift;
        r(x + 1, d + 6, 8, 8, shade(color, -0.3));
        r(x + 2, d + 6, 6, 6, color);
        r(x + 3, d + 1, 5, 5, skin);
        r(x + 3, d, 5, 2, seed % 3 ? color : "#33253a");
        r(x + 2, d + 1, 6, 1, seed % 3 ? shade(color, 0.4) : "#231e28");
        r(x + 3, d + 3, 1, 1, nav);
        r(x + 6, d + 3, 1, 1, nav);
        if (loud) r(x + 4, d + 5, 2, 1, nav);
        if (seed % 4 === 1) r(x + 3, d + 3, 5, 1, nav);
        if (seed % 3 !== 1)
          r(x + 4, d + 8, 2, 3, color === cream ? team : cream);
        for (let k of [0, 8]) {
          let up = loud || (home && seed % 9 === 0 && k > 0);
          r(x + k, d + (up ? 2 : 7), 2, up ? 7 : 4, color);
          r(x + k, d + (up ? 0 : 10), 2, 2, skin);
        }
        if (home && seed % 9 === 0 && j !== 0) {
          const sway = Math.round(2 * Math.sin(phase));
          r(x + 8, d - 4, 3, 5, gold);
          r(x + 8 + sway, d - 7, 2, 5, gold);
          r(x + 7, d - 3, 1, 2, gold);
        }
        if (loud && seed % 6 === 1 && j !== 0) {
          r(x, d - 3, 10, 3, cream);
          r(x + 2, d - 2, 6, 1, team);
        }
      }
    }
    // Brief camera flashes on the home crowd's loudest beats.
    if (cheer && n % 3 === 0) {
      const x = [22, 159, 373][n / 3], y = n === 3 ? 110 : 70;
      r(x - 3, y, 7, 1, cream);
      r(x, y - 3, 1, 7, cream);
      r(x - 1, y - 1, 3, 3, "#ffffff");
    }
  });
}
function currentCrowd() {
  return crowdFrame(
    quietMotion.matches ? 0 : crowdPhase(g, mode, ticks, homeSide()),
  );
}

function crowdPhase(game, state, frame, home) {
  const idle = (frame >> 3) & 3;
  if (game && state === "final" && homeCheer(game,state,home)) return 4 + ((frame >> 2) & 7);
  if (!game || (state !== "live" && state !== "dead")) return idle;
  // Use simulation time so muted games and replays get the same response.
  const score = state === "dead" && ["TOUCHDOWN!", "FIELD GOAL GOOD", "EXTRA POINT GOOD"].includes(game.msg);
  const bigReturn = state === "dead" && game.msg?.startsWith("RETURN") &&
    game.carrier && (game.carrier.x - game.snapX) * dir(game.off) >= 200;
  const surge = score && game.age < 108 + (game.offenseCelebration === 'spike' ? celebrationFrames : 0) ? 1 : bigReturn && game.age < 63 ? 0.68 : 0;
  const energy = homeCheer(game, state, home, surge);
  if (energy < 0.46 || (state === "dead" && !score && game.age >= 90)) return idle;
  return 4 + (Math.floor(frame / (energy >= 0.8 ? 4 : 6)) & 7);
}
function stands(x, y, w, h, offset = 0, scale = 1) {
  const img = currentCrowd(),
    tw = Math.round(320 * scale);
  const flags = Math.round((h * 17) / 71);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y - flags, w, h + flags);
  ctx.clip();
  for (let u = x - (((offset % tw) + tw) % tw); u < x + w; u += tw)
    ctx.drawImage(img, Math.floor(u), y - flags, tw, h + flags);
  ctx.restore();
}
// The field camera has room for just the front row and pennants. Keep
// their baseline fixed when the mobile camera follows a breakaway.
function fieldFans(x, w, offset) {
  const img = currentCrowd(),
    bottom = mobileField ? 41 : 38;
  for (let u = x - (((offset % 200) + 200) % 200); u < x + w; u += 200) {
    const left = Math.floor(u);
    ctx.drawImage(img, 0, 0, 400, 17, left, 23, 200, 7);
    ctx.drawImage(img, 0, 72, 400, 16, left, 30, 200, bottom - 30);
  }
}
// Keep the sunset independent of uniform and crowd cache changes.
let exhibitionStadium;
function exhibitionBackdrop(list = false) {
  exhibitionStadium ??= stadiumCanvas(960, 700);
  if (list) {
    ctx.drawImage(exhibitionStadium, 0, 0, 352, 256);
    rect(0, 0, 352, 256, "#04132abf");
    return;
  }
  // Frame the skyline between the logo and helmets, with turf at their feet.
  ctx.drawImage(exhibitionStadium, 0, -64, 352, 239);
  rect(0, 0, 352, 100, "#04132936");
}
function lobby() {
  arena();
  exhibitionBackdrop();
  rect(0, 50, 352, 16, "#07172dd9");
  stands(0, 100, 352, 29);
  rect(0, 100, 352, 29, "#06142862");
  rect(0, 128, 352, 3, sky);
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
  center("BIGTIME FOOTBALL LEAGUE", 176, 38, white);
  for (let j = -1; j <= 1; j++) star(173 + j * 12, 64, j === 0 ? yellow : sky);
}
function pitch() {
  const subdued = mobile.matches;
  return surface(subdued ? "pitch-touch" : "pitch", 4480, 680, (c, r) => {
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
    const host = selected[homeSide()];
    const base = teams[host].uniforms[0][2];
    for (let i = 0; i < 2; i++) {
      const x = i ? 1600 : -160;
      r(x, 0, 160, 320, base);
      for (let k = 0; k < 320; k++)
        for (let j = 0; j < 5; j++)
          r(x + ((k + 40 * j) % 160), k, 8, 1, "#05192e26");
      c.save();
      c.translate(x + 80, 160);
      c.rotate(i ? Math.PI / 2 : -Math.PI / 2);
      zone(c, host, i === 1);
      c.restore();
      for (const y of [0, 310]) r(x + (i ? 2 : 151), y, 7, 10, "#ff7622");
    }
    for (let n = 0; n <= 100; n++) {
      const x = 16 * n;
      if (n % 5 === 0)
        r(x - 1, 0, n === 0 || n === 100 ? 4 : 2, 320, subdued ? "#d9f8df6e" : "#e0ffe5bc");
      for (let y of [4, 127, 186, 304]) r(x, y, 2, 10, subdued ? "#d4fedc79" : "#ceffe3bf");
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
            c.fillStyle = subdued ? "#d0f4deb0" : "#def6df";
            c.fillText(digit, 9 * d, 0);
          }
          if (n !== 50) {
            const d = (n < 50 ? -1 : 1) * (top ? -1 : 1);
            for (let a = 0; a < 6; a++)
              r(d * (19 + a), a - 5, 1, 11 - 2 * a, subdued ? "#c8efdb99" : "#c8efdb");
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
    ctx.drawImage(wall, Math.round(x), mobileField ? 41 : 38, 200, mobileField ? 3 : 6);
  // Undo the carrier zoom for the skyline only. Players and the ball are
  // drawn afterwards, so even high passes stay in front of the mountains.
  ctx.save();
  const zoom = runZoom();
  if (zoom !== 1) {
    ctx.translate(runCamera.x, runCamera.y);
    ctx.scale(1/zoom, 1/zoom);
    ctx.translate(-runCamera.x, -runCamera.y);
  }
  const y = -fieldInset();
  panorama(-pad, y, w, 30-y, cam, true);
  fieldFans(-pad,w,cam-pad);
  ctx.restore();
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
  panorama(x, 0, w, 103);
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
  rect(x, 198, w, 4, shade(hostClub().uniforms[0][2], 0.1));
  rect(x, 202, w, 22, "#158256");
  rect(x, 205, w, 2, white);
}
function throughPosts(age = g.age) {
  bowl();
  const t = ((age - postStart) * 90) / postFrames,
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
      rect(125, 192 + j * 3, 10, 1, shade(hostClub().uniforms[0][2], 0.28));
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
function zone(c, host, right) {
  const t = teams[host],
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
  const lid = helmetArt(host);
  c.save();
  c.translate(0, -34);
  c.rotate(right ? -Math.PI / 2 : Math.PI / 2);
  if (right) c.scale(-1, 1);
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
function yardText(text, x, y, size, color, width) {
  ctx.font = size + 'px "Jersey 10"';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y, width);
}
