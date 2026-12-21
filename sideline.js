// The sheet has four rows of sixteen 112 x 104 poses, anchored at (56, 97).
const sidelineArt = new Image();
sidelineArt.src = "data:image/png;base64," + cheerSheet;
let sidelineCache;
function sidelineSquad(team) {
  if (!sidelineArt.naturalWidth) return null;
  if (sidelineCache?.team === team) return sidelineCache.images;
  const kit = team.uniforms[0],
    primary = kit[2],
    accent = kit[3];
  const looks = [
    [],
    [
      "#aa543d",
      "#e99260",
      "#ffc593",
      "#ffe3bb",
      "#884322",
      "#e18a32",
      "#ffd364",
    ],
    [
      "#472435",
      "#82402e",
      "#b9663d",
      "#ec9960",
      "#101226",
      "#302239",
      "#553147",
    ],
  ];
  const original = [
    "#813c2e",
    "#d8754a",
    "#ffb37c",
    "#ffda99",
    "#351b2a",
    "#71342b",
    "#ac5633",
  ];
  // Recolor once per venue. Never alter the outlines or white trim.
  const images = looks.map((look) => {
    const image = document.createElement("canvas");
    image.width = sidelineArt.width;
    image.height = sidelineArt.height;
    const pen = image.getContext("2d");
    pen.drawImage(sidelineArt, 0, 0);
    const pixels = pen.getImageData(0, 0, image.width, image.height);
    const colors = new Map();
    const rgb = (c) => parseInt(c.slice(1), 16);
    function map(from, to) {
      colors.set(rgb(from), rgb(to));
    }
    look.forEach((color, i) => map(original[i], color));
    map("#086378", shade(primary, -0.24));
    map("#0ab7ac", primary);
    map("#43f2d1", shade(primary, 0.32));
    map("#de7230", shade(accent, -0.25));
    map("#ffcb4a", accent);
    map("#fff491", shade(accent, 0.35));
    const p = pixels.data;
    for (let j = 0; j < p.length; j += 4) {
      if (!p[j + 3]) continue;
      const color = colors.get((p[j] << 16) | (p[j + 1] << 8) | p[j + 2]);
      if (color === undefined) continue;
      p[j] = color >> 16;
      p[j + 1] = (color >> 8) & 255;
      p[j + 2] = color & 255;
    }
    pen.putImageData(pixels, 0, 0);
    return image;
  });
  sidelineCache = { team, images };
  return images;
}

function drawCheerleader(j, step, squad, scale, x, y) {
  const bar = Math.floor(step / 16) % 4,
    beat = step % 16;
  const frame =
    bar === 0
      ? (beat + 16 - j * 3) % 16
      : bar === 1
        ? (beat + 8 * (j === 1 ? 1 : 0)) % 16
        : beat;
  const left = j === 2 && bar >= 2;
  const a = (frame * Math.PI) / 8,
    wave = Math.sin(a),
    swing = Math.tanh(2.4 * wave);
  const jump = bar === 3 ? Math.max(0, 1 - ((frame - 8) / 4) ** 2) : 0;
  const slide = (j - 1) * (bar === 1 ? 6 * Math.sin((beat * Math.PI) / 15) : 0);
  const ground = y + (j === 1 ? 0 : 6 * Math.sin((Math.PI * beat) / 15));
  const shadow = 19 - jump * 8;
  rect(x + slide - shadow, ground - 2, shadow * 2, 5, "#032934");
  ctx.save();
  ctx.translate(Math.round(x + slide), Math.round(ground));
  ctx.scale(left ? -scale : scale, scale);
  ctx.drawImage(squad[j], frame * 112, bar * 104, 112, 104, -56, -97, 112, 104);
  const bob =
    bar === 3
      ? [0, 2, 5, 6, 2, 0, 0, 0, 0, 0, 0, 0, 2, 5, 3, 1][frame]
      : Math.round(2 * Math.sin(a * 2));
  const cy = -32 + bob - 16 * jump;
  const cx =
    Math.round(swing * (bar === 1 ? 5 : bar === 2 ? 3 : 1)) +
    Math.round(swing * (bar === 1 ? 3 : 1));
  for (const side of [-1, 1]) {
    const punch = (1 + side * swing) * 0.5,
      lift = (1 + swing) * 0.5;
    const u =
      cx + side * [8 + 18 * lift, 13 + 17 * punch, 34, 12 + 14 * jump][bar];
    const v =
      cy +
      [
        -9 - 29 * lift,
        -3 - 32 * punch,
        -19 + 3 * Math.sin(2 * a),
        -5 - 30 * jump,
      ][bar];
    const twinkle = (step + j * 3 + side + 2) % 5;
    for (let k = 0; k < 6; k++) {
      const angle = k * 1.047 + step * 0.5;
      rect(
        Math.round(u + Math.cos(angle) * 8),
        Math.round(v + Math.sin(angle) * 8),
        2,
        2,
        k % 2 ? "#ffbd4d" : "#ffefe0",
      );
    }
    if (twinkle < 3) {
      const size = twinkle === 1 ? 4 : 2;
      rect(u + side * 9 - size, v - 8, 2 * size + 1, 1, "#ffffe0");
      rect(u + side * 9, v - 8 - size, 1, 2 * size + 1, "#ffffe0");
    }
  }
  if (bar === 3 && frame >= 12)
    for (let k = 0; k < 2; k++) {
      ctx.scale(-1, 1);
      ctx.drawImage(uniformSprite(160 + (frame - 12) * 2, 0), -39, -21, 34, 25);
    }
  ctx.restore();
}

function drawSideline() {
  const w = viewWidth(),
    l = -fieldPad(),
    team = hostClub();
  const squad = sidelineSquad(team);
  const step =
    (g.q === 2 ? 0 : 32) +
    (quietMotion.matches ? 4 : Math.min(31, Math.floor(g.age / 5)));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  panorama(l, 0, w, 106);
  stands(l, 105, w, 43);
  rect(l, 105, w, 43, "#04132398");
  rect(l, 148, w, 14, navy);
  for (let j = -2; j <= 2; j++) badge(ctx, 128 + j * 90, 155, 24);
  rect(l, 162, w, 62, "#107459");
  for (let j = 0; j < 7; j++) rect(l, 163 + j * 10, w, 5, "#096954");
  rect(l, 170, w, 2, white);
  for (let j = -10; j <= 10; j++) rect(128 + j * 23, 199, 2, 6, "#9dd9bf");
  if (squad)
    for (const j of [0, 2, 1]) {
      const scale = Math.min(1.16, w / 321) * (j === 1 ? 1 : 0.92);
      const x = 128 + (j - 1) * Math.min(122, w * 0.308),
        y = j === 1 ? 198 : 186;
      drawCheerleader(j, step, squad, scale, x, y);
    }
  ribbon(l, 0, w, 27, navy);
  rect(l, 26, w, 1, sky);
  badge(ctx, l + 24, 13, 34);
  yardText("END OF Q" + (g.q - 1), 128, 14, 22, white, w - 110);
  lettering("STATS  ▶", l + w - 9, 13, 8, yellow, "right", 45);
  rect(l, 208, w, 16, navy);
  lettering(
    club(0).abbr + "   " + g.score[0],
    l + 10,
    216,
    9,
    white,
    "left",
    55,
  );
  lettering(
    nameOf(homeSide()) + "   •   SIDELINE",
    128,
    216,
    8,
    sky,
    "center",
    w - 126,
  );
  lettering(
    g.score[1] + "   " + club(1).abbr,
    l + w - 10,
    216,
    9,
    white,
    "right",
    55,
  );
  ctx.restore();
}
