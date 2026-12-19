// Cache the two blimp messages for the current portrait matchup.
function matchupRoof(h) {
  return Math.round(Math.round(h * 0.71) - Math.min(h * 0.19, 44));
}
const updateMatchupArt = (() => {
  const host = document.getElementById("matchup-art"),
    image = host.querySelector("img");
  let height = 0,
    previous = "", images = [], shown = -1;
  new ResizeObserver(
    ([
      {
        contentRect: { width, height: h },
      },
    ]) => {
      height = width && h >= 100 ? Math.round((256 * h) / width) : 0;
      image.hidden = !height;
      update();
    },
  ).observe(host);
  function update() {
    if ((mode !== "menu" && mode !== "list") || !height) return;
    const key = [...selected, reverseKits, height].join("/");
    if (previous !== key) {
      previous = key;
      images = [];
      shown = -1;
    }
    const frame = matchupRoof(height) > 64 && blimpRocks() ? 1 : 0;
    if (frame === shown) return;
    image.src = images[frame] ??= paintMatchup(height, frame === 1);
    shown = frame;
  }
  return update;
})();
function paintMatchup(h, rocks = false) {
  const sheet = document.createElement("canvas");
  sheet.width = 256;
  sheet.height = h;
  const c = sheet.getContext("2d"),
    rand = seedStream(7331);
  c.imageSmoothingEnabled = false;
  const R = Math.round,
    dark = "#061326",
    white = "#fffbe5",
    mint = "#56edcc";
  function r(x, y, w, b, col) {
    c.fillStyle = col;
    c.fillRect(R(x), R(y), R(w), R(b));
  }
  function glow(x, y, size, ink) {
    const grad = c.createRadialGradient(x, y, 0, x, y, size);
    grad.addColorStop(0, ink + "88");
    grad.addColorStop(1, ink + "00");
    r(x - size, y - size, size * 2, size * 2, grad);
  }
  function star(x, y, w) {
    r(x - w, y, 2 * w + 1, 1, "#ffe9b3");
    r(x, y - w, 1, w * 2 + 1, white);
    r(x - 1, y - 1, 3, 3, white);
  }
  function oval(x, y, w, b, ink) {
    for (let i = -b; i <= b; i++) {
      const half = R(w * Math.sqrt(1 - (i / (b + 0.2)) ** 2));
      r(x - half, y + i, 2 * half + 1, 1, ink);
    }
  }
  const turf = R(h * 0.71),
    roof = matchupRoof(h),
    sun = R(Math.min(44, h * 0.16)),
    cx = 155;
  // Banded dusk with broken cloud edges above the stadium.
  const sky = [
    "#0c1f31",
    "#0d2138",
    "#12294a",
    "#1a305b",
    "#2b386c",
    "#46417a",
    "#6c467e",
    "#974b80",
    "#c5557c",
    "#ed6c70",
    "#ff9069",
    "#ffb665",
    "#ffc570",
  ];
  for (let y = 0; y <= roof + 1; y++)
    r(0, y, 256, 1, sky[Math.min(12, Math.floor((y / roof) ** 1.5 * 13))]);
  for (let j = 0; j < 90; j++) {
    const x = R(rand() * 255),
      y = R(rand() * roof * 0.6);
    r(x, y, 1, 1, j % 4 ? "#5e7896" : "#ffefc8");
  }
  glow(cx, roof - 10, sun * 2, "#ff7551");
  for (let y = -sun; y < sun; y++) {
    const hw = R(Math.sqrt(sun * sun - y * y));
    if (y > 0 && y % 5 === 1) continue;
    r(
      cx - hw,
      roof - sun * 0.73 + y,
      hw * 2,
      1,
      y < -sun * 0.5 ? white : y < 0 ? "#ffed95" : "#ffbc67",
    );
  }
  for (let j = 0; j < 18; j++) {
    const left = j % 2 === 0,
      x = left ? rand() * 100 : 256 - rand() * 65,
      y = roof * (0.46 + rand() * 0.48);
    const w = 8 + rand() * 48;
    r(x - w, y, 2 * w, 2, "#fda08888");
    for (let k = 0; k < 7; k++)
      r(
        x - rand() * w,
        y - 1 - rand() * 5,
        w * 0.7 + rand() * w,
        1 + rand() * 2,
        k % 2 ? "#653c7799" : "#9b477188",
      );
  }
  // A distant skyline and stadium tiers.
  for (let x = 0; x < 256;) {
    const w = 4 + R(rand() * 10),
      y = roof - R((0.02 + rand() * 0.17) * roof);
    r(x, y, w, roof - y + 2, "#392f56");
    r(x + 2, y - 2, w - 4, 3, "#392f56");
    if (w > 10) r(x + 4, y - 7, 1, 7, "#392f56");
    for (let j = x + 2; j < x + w - 1; j += 3)
      for (let k = y + 3; k < roof; k += 4)
        if (rand() < 0.5) r(j, k, 1, 2, "#ff947799");
    x += w + 1;
  }
  const home = club(0).uniforms[uniformSide(0)],
    away = club(1).uniforms[uniformSide(1)];
  const fans = [
    home[2],
    away[2],
    home[5],
    away[5],
    "#b8cee1",
    "#54749e",
    "#ffc76b",
  ];
  for (let x = 0; x < 256; x++) {
    const y = roof - R(((x - 128) ** 2 / 16384) * Math.min(24, h * 0.1));
    r(x, y, 1, turf - y, dark);
    r(x, y, 1, 2, "#536585");
    r(x, y + 2, 1, 3, "#102545");
    r(x, y + 6, 1, 1, "#f69268");
    for (let j = y + 9; j < turf - 6; j += 3)
      if (rand() < 0.56)
        r(
          x,
          j + rand(),
          1 + rand(),
          1 + rand(),
          fans[Math.floor(rand() * fans.length)] + "a5",
        );
    r(x, y + 15, 1, 4, "#162949");
    r(x, y + 16, 1, 1, "#557e9c");
  }
  r(0, turf - 7, 256, 7, "#132746");
  r(0, turf - 7, 256, 1, mint);
  for (let x = 0; x < 256; x += 36) {
    r(x, turf - 4, 27, 1, "#507c96");
    r(x, turf - 3, 18, 1, "#304766");
  }
  for (const side of [-1, 1]) {
    const x = 128 + side * 101,
      y = R(roof * 0.58);
    r(x - 3, y, 6, roof - y - 3, dark);
    r(x - 1, y, 1, roof - y - 3, "#435773");
    r(x - 19, y - 8, 39, 17, dark);
    r(x - 18, y - 7, 37, 15, "#435b78");
    for (let k = 0; k < 9; k++)
      for (let n = 0; n < 3; n++) r(x - 17 + k * 4, y - 6 + n * 5, 3, 4, white);
    glow(x, y, 38, "#ffc779");
    star(x + side * 7, y - 2, 6);
  }
  if (roof > 64) {
    const x = 92,
      y = R(roof * 0.31);
    // Blimp with a pixel wordmark.
    c.save();
    c.translate(x, y);
    c.rotate(-0.12);
    for (let j = 0; j < 12; j++) {
      r(-35 + j, -13 + j, 7 + j * 0.75, 1, dark);
      r(-35 + j, 13 - j, 7 + j * 0.75, 1, dark);
      if (j > 1) {
        r(-33 + j, -13 + j, 4 + j * 0.6, 1, mint);
        r(-33 + j, 13 - j, 4 + j * 0.6, 1, "#128898");
      }
    }
    r(-6, 9, 17, 7, dark);
    r(-5, 12, 14, 2, "#ddae71");
    oval(0, 0, 31, 13, dark);
    oval(0, 0, 29, 12, "#446283");
    oval(1, -2, 28, 10, "#abcddd");
    oval(2, -5, 24, 6, white);
    r(-24, -5, 49, 12, dark);
    r(-20, -6, 40, 1, "#426985");
    badge(c, 0, 0, 34, rocks);
    r(0, -14, 2, 2, "#ff684a");
    c.restore();
  }
  // Perspective turf. Hash marks and yard stripes fan out towards the viewer.
  const depth = h - turf;
  for (let i = 0; i < depth; i++) {
    const v = i / depth,
      span = 30 + v * 73;
    r(
      0,
      turf + i,
      256,
      1,
      v < 0.2 ? "#198269" : v < 0.58 ? "#106254" : "#094343",
    );
    for (let k = -5; k <= 5; k++) {
      const x = R(128 + span * (k + 0.28));
      if (k % 2) r(x, turf + i, R(span), 1, "#07193632");
      r(x, turf + i, 1 + v * 4, 1, "#a2eed1af");
    }
  }
  r(0, turf, 256, 2, white);
  for (let k = 0; k < 320; k++)
    r(
      rand() * 256,
      turf + rand() * depth,
      rand() * 6 + 1,
      1,
      k % 2 ? "#93fdb738" : "#04141c45",
    );
  for (let j = 0; j < 14; j++)
    r(j * 20, turf + depth * 0.76, 3, depth * 0.09, "#a3e5be");
  for (let j = 0; j < 16; j++)
    r(j * 16, turf + depth * 0.32, 2, depth * 0.045, "#a3e5be");
  const size = Math.min(3.35, h / 79);
  const foot = R(turf + depth * 0.62);
  function athlete(x, y, s, team, slot, frame) {
    const player = person(team, slot);
    oval(x, y + 1, R(15 * s), Math.max(2, R(s * 2.6)), "#0323308c");
    oval(x, y, R(10 * s), R(s * 1.4), "#051827b0");
    for (let j = 0; j < 25; j++) {
      const dust = rand() * rand() * 12;
      r(
        x - s * (8 + rand() * 19),
        y - s * dust,
        1 + rand() * s,
        1 + rand() * s * 0.5,
        ["#0a242b", "#197856", "#95d65a", "#dbad66"][j % 4],
      );
    }
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.drawImage(uniformSprite(frame, team, player.num), -24, -35);
    if (frame === 6) {
      c.translate(1, -3);
      c.scale(0.8, 0.8);
      r(3, -16, 11, 4, "#2b1621");
      r(5, -18, 7, 8, "#2b1621");
      r(4, -16, 9, 4, "#994123");
      r(5, -17, 7, 4, "#d5672d");
      r(6, -17, 4, 1, "#ffb051");
      r(6, -15, 5, 1, white);
      r(7, -16, 1, 3, white);
      r(9, -16, 1, 3, white);
    }
    c.restore();
  }
  athlete(75, foot - 8, size * 0.92, 1, 24, 46);
  athlete(174, foot, size, 0, 2, 6);
  return sheet.toDataURL();
}
