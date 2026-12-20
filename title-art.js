// Share the same pixel stadium across the title, Exhibition and season board.
function stadiumBackdrop(w, h) {
  return stadiumCanvas(w, h).toDataURL();
}
function stadiumCanvas(w, h, seasonBoard = false) {
  const rnd = seedStream(8315),
    px = Math.max(1.7, Math.min(w / 200, h / 296));
  const W = Math.round(w / px),
    H = Math.round(h / px),
    cx = W / 2,
    portrait = W < H;
  const pic = document.createElement("canvas");
  pic.width = W;
  pic.height = H;
  const c = pic.getContext("2d"),
    R = Math.round,
    dark = "#07162b",
    mint = "#6fe8d6",
    snow = "#fffce4";
  function box(x, y, b, d, color) {
    c.fillStyle = color;
    c.fillRect(R(x), R(y), R(b), R(d));
  }
  function glow(x, y, n, ink) {
    let f = c.createRadialGradient(x, y, 0, x, y, n);
    f.addColorStop(0, ink + "9a");
    f.addColorStop(0.3, ink + "4f");
    f.addColorStop(1, ink + "00");
    box(x - n, y - n, n * 2, n * 2, f);
  }
  function star(x, y, n) {
    box(x - n, y, 2 * n + 1, 1, "#fff2c3");
    box(x, y - n, 1, 2 * n + 1, snow);
    box(x - 1, y - 1, 3, 3, snow);
  }
  const grass = R(H * (portrait ? 0.774 : 0.746)),
    // On the season board, frame the skyline behind the title and the crowd behind the tiles.
    horizon = R(H * (seasonBoard ? 0.165 : 0.575)),
    sun = R(Math.min(H * (seasonBoard ? 0.046 : 0.094), W * 0.089)),
    sx = R(W * (portrait ? 0.84 : 0.749)),
    sy = horizon - sun * (portrait ? 1.55 : 1.07);
  const sky = c.createLinearGradient(0, 0, 0, horizon);
  [
    "#031126",
    "#0b2140",
    "#173365",
    "#46437f",
    "#ae5077",
    "#f17563",
    "#ffb766",
  ].forEach((col, i) =>
    sky.addColorStop([0, 0.29, 0.49, 0.66, 0.8, 0.9, 1][i], col),
  );
  box(0, 0, W, H, sky);
  for (let i = 0; i < W * 0.51; i++) {
    const x = rnd() * W,
      y = rnd() * horizon * 0.65;
    box(
      x,
      y,
      1,
      1,
      ["#89aec8", "#406489", "#234564", "#518aae", "#ffedb9"][i % 5],
    );
    if (i % 41 === 0 && (y < H * 0.12 || Math.abs(x - cx) > W * 0.27))
      star(x, y, 2);
  }
  glow(sx, sy, sun * 2.55, "#ff9360");
  for (let j = -sun; j < sun; j++) {
    const width = R(Math.sqrt(sun * sun - j * j));
    if (j > -sun * 0.15 && j % 4 === 1) continue;
    box(
      sx - width,
      sy + j,
      2 * width,
      1,
      j < -sun * 0.47 ? snow : j < 0 ? "#ffeb97" : "#ffbf61",
    );
  }
  for (let i = 0; i < 30; i++) {
    const y = horizon * (0.54 + rnd() * 0.43),
      x = rnd() * W;
    const size = rnd() * W * 0.14 + 7;
    box(
      x - size,
      y,
      2 * size,
      1,
      y > horizon * 0.74 ? "#ffc08077" : "#9962956a",
    );
    for (let k = 0; k < 7; k++)
      box(
        x - size + rnd() * size,
        y - 1 - rnd() * 6,
        rnd() * size,
        1 + rnd() * 3,
        y > horizon * 0.7 ? "#8b406666" : "#543c7366",
      );
  }
  // Lit windows and radio masts on three skyline planes
  for (let plane = 0; plane < 3; plane++) {
    for (let x = 0; x < W;) {
      const width = 3 + R(rnd() * 10),
        roof =
          horizon -
          R(
            (0.015 + rnd() * (seasonBoard ? 0.038 : 0.1)) *
              H *
              (Math.abs(x - cx) < W * 0.155 ? 0.6 : 1),
          ) +
          plane * 8;
      const stone = ["#663e66", "#372e56", "#14213e"][plane];
      box(x, roof, width, horizon - roof + 14, stone);
      if (width > 6) {
        box(x + 1, roof - 2, width - 3, 3, stone);
        if (rnd() < 0.45) {
          box(x + 3, roof - 9, 1, 9, stone);
          box(x + 3, roof - 10, 1, 1, "#ff8763");
        }
      }
      for (let a = x + 1; a < x + width - 1; a += 3)
        for (let b = roof + 2; b < horizon; b += 4)
          if (rnd() < 0.48)
            box(a, b, 1, 2, rnd() < 0.3 ? "#ffd278ae" : "#e1806578");
      x += width + R(rnd() * 2);
    }
  }
  // Stadium floodlights
  for (const side of [-1, 1]) {
    const far = portrait ? 0.43 : 0.39;
    for (const rear of [true, false]) {
      const x = R(cx + side * W * (far - (rear ? 0.052 : 0))),
        y = R(H * (seasonBoard ? (rear ? 0.115 : 0.042) : rear ? 0.48 : portrait ? 0.32 : 0.298));
      const cell = rear ? 2 : portrait ? 3 : 5,
        cols = rear ? 7 : portrait ? 8 : 11,
        rows = rear ? 3 : 4;
      const w = cols * cell,
        hh = rows * cell,
        l = R(x - w / 2);
      box(x - 4, y, 8, horizon - y + 9, dark);
      box(x - 2, y, 1, horizon - y + 5, "#475775");
      box(l - 3, y - 3, w + 6, hh + 6, dark);
      box(l - 2, y - 2, w + 4, hh + 4, "#334763");
      for (let a = 0; a < cols; a++)
        for (let b = 0; b < rows; b++)
          box(
            l + a * cell,
            y + b * cell,
            cell - 1,
            cell - 1,
            rnd() < 0.33 ? "#ffe399" : "#fffef9",
          );
      glow(x, y + hh / 2, w * 1.13, "#ffe7a1");
      star(x + side * w * 0.23, y + 3, cell + 2);
    }
  }
  const crowd = [
    "#47738f",
    "#729abc",
    "#e76b50",
    "#a05268",
    "#ffc676",
    "#f5d6ad",
    "#264772",
    "#35617e",
    "#142a4d",
    "#68bacc",
    "#47b9aa",
  ];
  const edge = (x) => R(horizon + 9 - ((x - cx) / cx) ** 2 * H * (seasonBoard ? 0.065 : 0.139));
  for (let x = 0; x < W; x++) {
    const top = edge(x),
      split = R((top + grass) * 0.51);
    box(x, top, 1, grass - top, dark);
    for (let y = top + 4; y < grass - 4; y += 2) {
      if (rnd() < 0.49) box(x, y + R(rnd()), 1, 1, crowd[R(rnd() * 10)]);
    }
    box(x, top, 1, 3, "#172e52");
    box(x, top, 1, 1, "#fc986b");
    box(x, split, 1, 9, "#051427");
    box(x, split, 1, 1, "#426483");
    box(x, split + 6, 1, 1, "#294866");
    if (x % 24 < 17) box(x, split + 3, 1, 1, x % 48 < 24 ? mint : "#ffa05b");
  }
  for (let x = 7; x < W; x += R(W / 14)) {
    const y = edge(x);
    box(x, y - 9, 1, 9, dark);
    for (let j = 0; j < 7; j++)
      box(x + 1 + j, y - 9, 1, 5 - j * 0.65, x % 3 ? "#0a2c49" : "#0f6874");
  }
  box(0, grass - 7, W, 7, "#061630");
  box(0, grass - 7, W, 1, "#477997");
  box(0, grass - 1, W, 1, "#e2eee5");
  for (let j = 0; j < W; j += 37) {
    box(j, grass - 5, 25, 2, j % 2 ? "#50b4b5" : "#f6b459");
  }
  // Painted lines and turf in perspective
  const depth = H - grass;
  for (let y = 0; y < depth; y++) {
    let v = y / depth,
      step = W * (0.073 + v * 0.161);
    box(
      0,
      grass + y,
      W,
      1,
      v < 0.19
        ? "#197362"
        : v < 0.45
          ? "#116858"
          : v < 0.75
            ? "#095346"
            : "#094638",
    );
    for (let i = -8; i <= 8; i++) {
      const x = cx + i * step;
      if (i % 2 === 0) box(x, grass + y, step + 1, 1, "#021d3526");
      box(x - v * 1.5, grass + y, 1 + v * 3.5, 1, "#bcf2d5b3");
      if (
        [0.13, 0.7].some(
          (a) => y >= R(a * depth) && y < R(a * depth) + 2 + v * 3,
        )
      )
        for (let j = 1; j <= 4; j++)
          box(x + (j * step) / 5, grass + y, 1 + v, 1, "#dafdeb9b");
    }
    for (let j = 0; j < W * 0.032; j++)
      box(
        rnd() * W,
        grass + y,
        1 + rnd() * 3,
        1,
        rnd() < 0.6 ? "#05132636" : "#a6f6bb29",
      );
  }
  for (let i = 0; i < 55; i++) {
    const x = rnd() * W,
      y = edge(x) + 7 + rnd() * (grass - edge(x) - 15);
    box(x, y, 1, 1, "#ffe8b4");
    if (i % 11 === 0) {
      star(x, y, 2);
      glow(x, y, 6, "#a1d4ed");
    }
  }
  return pic;
}
