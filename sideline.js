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

function drawSideline() {
  const w = viewWidth(),
    l = -fieldPad(),
    team = hostClub();
  const squad = sidelineSquad(team);
  const step = Math.floor(g.age / 5);
  const row = (g.q === 2 ? [0, 1] : [2, 3])[step < 16 ? 0 : 1];
  const frame = quietMotion.matches ? 4 : step % 16;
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
      const shadow = row === 3 && frame >= 5 && frame <= 11 ? 12 : 19;
      rect(x - shadow, y - 2, 2 * shadow, 5, "#042e32");
      ctx.drawImage(
        squad[j],
        112 * frame,
        104 * row,
        112,
        104,
        Math.round(x - 56 * scale),
        Math.round(y - 97 * scale),
        Math.round(112 * scale),
        Math.round(104 * scale),
      );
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
