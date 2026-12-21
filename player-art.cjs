// Draw at 96 x 80. Compile each 2 x 2 group into a palette recipe once,
// so the game only needs a cached table lookup for each 48 x 40 pixel.
const inks = [null];
function ink(...values) {
  return inks.push(values) - 1;
}
const color = (hex) => ink(0, parseInt(hex.slice(1), 16));
const tint = (role, amount = 0) => ink(role, amount);
const [hat, stripe, jersey, pants, trim, socks] = [1, 2, 3, 4, 6, 7];
const k = color("#080f23"),
  d = color("#17263e"),
  a = color("#3c526e"),
  b = color("#7190af"),
  c = color("#b2c9dc"),
  w = color("#e0eff9"),
  W = color("#fffef2"),
  M = color("#6d332a"),
  S = color("#b45d39"),
  L = color("#eb9458"),
  H = color("#ffc07c"),
  j = tint(jersey),
  jl = tint(jersey, 0.33),
  js = tint(jersey, -0.36),
  jd = tint(jersey, -0.65),
  jt = tint(jersey, 0.63),
  t = tint(trim),
  ts = tint(trim, -0.34),
  p = tint(pants),
  ps = tint(pants, -0.2),
  pd = tint(pants, -0.48),
  pn = tint(pants, -0.65),
  sk = tint(socks),
  sd = tint(socks, -0.47),
  h = tint(hat),
  hs = tint(hat, -0.19),
  hd = tint(hat, -0.44),
  st = tint(stripe);

const glass = color("#6addec");
const leather = {
  k, w, d: color("#502020"), m: color("#90391f"),
  r: color("#c4622e"), l: color("#ffac60"),
};
function draw(pose, i, card) {
  const tucked = card === "run";
  const buf = new Uint8Array(96 * 80);
  // Separate number mask lets gloves and the cage obscure the jersey naturally.
  const label = new Uint8Array(buf.length);
  function dot(x, y, v) {
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      x < 0 ||
      x >= 96 ||
      y < 0 ||
      y >= 80
    )
      throw Error([pose, i, x, y]);
    const index = x + 96 * y;
    buf[index] = v;
    label[index] = 0;
  }
  function box(x, y, l, r, v) {
    for (let f = y; f < y + r; f++)
      for (let e = x; e < x + l; e++) dot(e, f, v);
  }
  // Menu football art uses the same pixel grid and outline as the uniform.
  // Paint it behind the fingers or cleat before the layers are flattened.
  function cardPixels(x, y, rows, colors = leather) {
    rows.forEach((row, v) => [...row].forEach((pixel, u) => {
      if (pixel !== ".") box(x + u * 2, y + v * 2, 2, 2, colors[pixel]);
    }));
  }
  function path(v, width, ...pts) {
    let rad = width / 2;
    for (let m = 2; m < pts.length; m += 2) {
      const x = pts[m - 2],
        y = pts[m - 1],
        u = pts[m],
        q = pts[m + 1],
        dx = u - x,
        dy = q - y;
      for (
        let e = Math.floor(Math.min(x, u) - rad);
        e <= Math.max(x, u) + rad;
        e++
      )
        for (
          let f = Math.floor(Math.min(y, q) - rad);
          f <= Math.max(y, q) + rad;
          f++
        ) {
          let r = Math.min(
            1,
            Math.max(
              0,
              ((e - x) * dx + (f - y) * dy) / (dx * dx + dy * dy || 1),
            ),
          );
          if ((e - x - dx * r) ** 2 + (f - y - dy * r) ** 2 <= rad * rad)
            dot(e, f, v);
        }
    }
  }
  function stamp(x, y, rows, keys) {
    rows.forEach((row, f) =>
      [...row].forEach((z, e) => {
        if (z !== ".") {
          if (!keys[z]) throw Error(z);
          dot(x + e, y + f, keys[z]);
        }
      }),
    );
  }

  const run = pose < 6,
    block = pose === 6,
    carry = pose === 1;
  const straight = pose === 4 || pose === 5,
    diagonal = pose === 2 || pose === 3;
  const action = pose === 7 ? i : -1,
    warm = pose === 8,
    leap = pose === 9,
    flex = pose === 10,
    victory = pose === 11,
    stagger = pose === 12 || pose === 13;
  const set = action === 1,
    throwing = action === 2,
    catching = action === 3;
  const prone = action >= 4,
    down = action === 5;
  const bob = block
    ? [0, 2, 0, -2, 0, 2][i]
    : run
      ? [-2, 2, 0, -2, 2, 0][i]
      : 0;
  const hip = block ? 46 + [-2, 0, 2, 2, 2, 0][i] : 46;
  // Plant, drive, reach, secure, tuck and absorb the landing.
  const base = stagger ? [51,46,49,51,59,64][i] : victory ? [51,48,47,47,48,48,47,47,49,54,52,48,50,52,48,49,48,49,47][i] : flex ? [54, 48, 47, 48, 48, 50][i] : leap
    ? [53, 46, 47, 47, 47, 53][i]
    : (block ? 51 : set ? 55 : catching ? 41 : warm || action === 0 ? 48 : 46) + bob;
  const x =
      hip +
      (stagger ? [2,-3,-5,-6,-8,-10][i] : victory ? [6,2,2,3,2,-1,-2,1,6,12,7,1,4,8,1,4,3,0,-2][i] : block
        ? 10
        : set
          ? 12
          : throwing
            ? -2
            : straight
              ? 0
              : run || catching
                ? 6
                : 2),
    y = base - 11;
  const floor = down ? 64 : 50;
  function leg(far) {
    let r = (i + (far ? 3 : 0)) % 6;
    let X = hip + (far ? -2 : 2),
      Y = base,
      U = X + [13, 9, 2, -8, -2, 11][r],
      V = Y + [6, 9, 11, 8, 7, 3][r],
      A = X + [18, 6, -10, -22, -18, 2][r],
      B = [64, 70, 68, 62, 50, 56][r];
    if (diagonal) {
      // Foreshorten the lead foot on the far sideline cut and the trailing
      // foot on the near cut. Keep the same ground contact beats on both.
      const side = far ? -1 : 1,
        away = pose === 2;
      X = hip + side * (away ? 5 : -3);
      U = X + [10, 6, 1, -5, -2, 8][r];
      V = Y + (away ? [3, 8, 11, 10, 8, 3] : [7, 10, 11, 7, 6, 5])[r] + side;
      A = X + [12, 4, -7, -15, -13, 1][r];
      B =
        (away ? [60, 68, 70, 66, 54, 54] : [66, 70, 67, 59, 48, 58])[r] + side;
    } else if (straight) {
      X += far ? -6 : 6;
      U = X + Math.round((U - hip) * 0.12);
      A = X + Math.round((A - hip) * 0.06);
      B += (pose === 4 ? -1 : 1) * [3, 1, -1, -3, -1, 1][r];
    } else if (prone) {
      [X, Y, U, V, A, B] = far
        ? [34, floor, 24, floor - 4, 14, floor - (down ? 2 : 14)]
        : [36, floor + 2, 24, floor + 2, 12, floor + (down ? 2 : 6)];
    } else if (leap) {
      // One knee drives up while the trail foot flicks back, then comes under the hips.
      [U, V, A, B] = [
        [[43, 61, 31, 68], [61, 57, 56, 68]],
        [[42, 56, 37, 68], [61, 46, 57, 58]],
        [[43, 58, 33, 67], [60, 46, 56, 59]],
        [[42, 57, 31, 64], [60, 48, 54, 60]],
        [[42, 57, 32, 65], [59, 54, 56, 66]],
        [[44, 62, 33, 67], [62, 57, 58, 68]],
      ][i][far ? 0 : 1];
    } else if (!run && !block) {
      const side = far ? -1 : 1;
      const offset = catching
        ? side * 8
        : set
          ? far
            ? 6
            : -20
          : throwing
            ? far
              ? 16
              : -12
            : side * 10;
      X = hip + side * 4;
      U = hip + offset / 2 + 6;
      V = Y + 8;
      A = hip + offset;
      B = catching ? (far ? 52 : 58) : 68;
      if (victory) { const side=far?1:-1;U=hip+side*12+4;V=base+9;A=hip+side*13;B=68;if(i===6&&far)[U,V,A,B]=[62,48,60,58]; }
      if (victory && !far && i >= 16) {
        [U,V,A,B] = [[38,54,24,59],[45,57,44,68],[57,54,69,62]][i-16];
      }
      if (flex) {
        const side = far ? 1 : -1;
        U = hip + side * 14; V = i === 0 ? 61 : 58;
        A = hip + side * 13; B = 68;
        if (i === 2 && far) [U,V,A,B] = [63,48,59,59];
      }
      if (warm && i === 5)
        [U, V, A, B] = far ? [60, 48, 78, 38] : [44, 58, 40, 68];
      if (far && card === "goal") [U, V, A, B] = [60, 52, 74, 60];
      if (far && card === "punt") [U, V, A, B] = [60, 46, 74, 42];
    }
    if (block) {
      U = X + (far ? 11 : -5);
      V = Y + 8;
      A = far ? 59 : 27;
      B = 69 - (far ? Math.max(0, bob) : 0);
    }
    // Absorb contact, backpedal twice, buckle and land on the hips.
    if (stagger) [U,V,A,B] = (far ? [
      [43,59,32,69],[40,54,28,61],[40,58,32,69],
      [54,57,52,66],[58,57,64,69],[59,56,71,66],
    ] : [
      [59,58,62,69],[59,55,63,69],[59,55,62,63],
      [45,60,37,69],[54,62,52,69],[61,63,75,69],
    ])[i];
    path(k, 11, U, V, A, B);
    path(sd, 7, U, V, A, B);
    path(far ? sd : sk, 4, U + 1, V, A + 1, B);
    const ax = Math.round(A * 0.68 + U * 0.32),
      ay = Math.round(B * 0.68 + V * 0.32);
    path(far ? b : w, 6, ax, ay, A, B);
    path(k, 14, X, Y, U, V);
    path(far ? pn : pd, 10, X, Y, U, V);
    path(far ? pd : ps, 8, X, Y - 1, U, V - 1);
    path(far ? ps : p, 5, X + 1, Y - 2, U + 1, V - 2);
    path(far ? ts : t, 2, X - 1, Y - 1, U - 1, V - 1);
    path(far ? pn : b, 2, U - 2, V + 3, U + 1, V + 3);
    let toe = (run && r === 4) || (leap && far && i > 0 && i < 5);
    if (straight) {
      stamp(
        A - 5,
        B - 3,
        [
          "..kkkkkkk..",
          ".kbwwwbbbk.",
          "kacbbbaaaak",
          "kabbwcccbak",
          "kdabbbbbadk",
          "kkkddddkkk.",
          "..kkkkkk...",
        ],
        {
          k,
          a: far ? d : a,
          b: far ? a : b,
          c: far ? b : c,
          w: far ? c : W,
          d,
        },
      );
      return;
    }
    stamp(
      A - 5,
      B - 3,
      toe
        ? [
            "...kkkkkk....",
            "..kcccbbkk...",
            ".kwbdaaaak...",
            ".kbakdddakk..",
            "..kkkbcdack..",
            "....kkacwwk..",
            "......kkkk...",
          ]
        : [
            "..kkkkkkk......",
            ".kbwwbcckk.....",
            "kbacdabackkk...",
            "kaadddaccwwkk..",
            "kddddaaabcwwkkk",
            "kkkaaaabbbbbbbk",
            ".kkkkkkkkkkkkk.",
            "..kwk..kwk.kw..",
          ],
      { k, a: far ? d : a, b: far ? a : b, c: far ? b : c, w: far ? c : W, d },
    );
  }
  function glove(X, Y, far, open = false) {
    stamp(
      X - 4,
      Y - 4,
      open
        ? [
            "....kk..kk.",
            "..kkwwkkwk.",
            ".kwkwwkwkk.",
            ".kwcwcwwkkk",
            "..kwwwccwwk",
            "kkcwwccckk.",
            "kwbccbbkk..",
            ".kkbbakk...",
            "..kkkkk....",
          ]
        : [
            "...kkkkk..",
            "..kwwwwwk.",
            ".kwccwwwkk",
            ".kwbbcccwk",
            "kawwwbbcck",
            "kbbccwwbk.",
            ".kabbcckk.",
            "..kkkkk...",
          ],
      { k, w: far ? c : W, c: far ? b : w, b: far ? a : b, a: far ? d : a },
    );
  }
  let front;
  function arm(far) {
    const r = (i + (far ? 3 : 0)) % 6;
    let X = x + (far ? 9 : -10),
      Y = y - 3;
    let U = X + [-10, -6, 2, 7, 3, -4][r],
      V = Y + [6, 10, 12, 10, 12, 11][r],
      A = U + [5, 10, 11, 8, 10, 11][r],
      B = V + [10, 5, -4, -10, -7, 1][r];
    if (diagonal) {
      const side = (far ? -1 : 1) * (pose === 2 ? 1 : -1);
      X = x + side * 14 + (pose === 2 ? -2 : 0);
      Y = y - 4 + (far ? -2 : 2);
      U = X + [-9, -6, 0, 6, 3, -4][r] + side * 3;
      V = Y + [8, 11, 12, 9, 11, 11][r];
      A = U + [3, 7, 9, 6, 8, 8][r];
      B = V + [9, 5, -5, -11, -9, 0][r];
      if (pose === 3 && !far) {
        // Keep the pumping glove just outside the center of the chest.
        U -= [0, 0, 1, 4, 3, 1][r];
        A -= [0, 0, 2, 5, 5, 2][r];
      }
    } else if (straight) {
      const side = far ? 1 : -1;
      const reach = (pose === 4 ? -1 : 1) * side * [2, 1, -1, -2, -1, 1][i];
      X = x + side * 14;
      U = X + side * 4;
      V = Y + 10;
      A = X - side * (2 - reach);
      B = Y + 10 + 4 * reach;
    } else if (prone) {
      [X, Y, U, V, A, B] = far
        ? [52, floor - 6, 64, floor - 4, 76, floor - (down ? 0 : 10)]
        : [50, floor, 62, floor + 4, 74, floor + (down ? 4 : 0)];
    } else if (stagger) {
      [U,V,A,B] = (far ? [
        [66,42,71,30],[66,35,76,25],[65,43,77,38],
        [65,38,73,27],[62,48,72,41],[54,56,67,51],
      ] : [
        [30,46,43,44],[20,40,14,29],[20,45,12,41],
        [18,46,10,35],[17,54,10,60],[20,60,13,68],
      ])[i];
    } else if(victory) {
      [U,V,A,B]=[
        [[68,49,66,44],[30,49,46,44]],
        [[67,38,75,32],[26,44,34,49]],
        [[71,32,80,29],[24,41,30,47]],
        [[73,31,86,30],[24,41,30,47]],
        [[66,41,72,37],[34,46,50,40]],
        [[66,40,72,49],[25,36,26,24]],
        [[66,42,72,50],[29,24,32,11]],
        [[68,42,70,49],[37,23,47,10]],
        [[67,45,74,51],[53,32,68,26]],
        [[68,49,74,55],[56,50,70,59]],
        [[71,49,74,56],[37,51,45,62]],
        // Droop, helmet tap and turf scuff.
        [[66,45,65,56],[30,45,32,56]],
        [[68,47,68,58],[34,48,37,59]],
        [[71,51,72,62],[39,51,42,63]],
        [[66,45,65,56],[23,30,27,17]],
        [[68,47,68,58],[29,32,41,21]],
        [[68,44,72,53],[29,43,35,52]],
        [[66,45,65,56],[29,44,31,55]],
        [[65,44,62,52],[25,39,20,48]]
      ][i][far?0:1];
      if(far && i===3){path(k,6,84,29,92,28);path(W,3,84,29,92,28)}
    } else if (flex) {
      // Rise, cock the fist, punch upward, beat the chest, flex, stomp.
      [U,V,A,B] = [
        [[67,51,72,61],[29,52,36,63]],
        [[69,42,73,32],[25,39,27,29]],
        [[68,41,73,48],[28,23,25,9]],
        [[68,43,73,35],[33,48,48,38]],
        [[72,32,73,19],[23,32,22,19]],
        [[68,42,76,51],[26,44,20,53]],
      ][i][far ? 0 : 1];
    } else if (warm) {
      const gestures = [
        [
          [66, 40, 68, 34],
          [30, 42, 40, 36],
        ],
        [
          [66, 40, 68, 34],
          [28, 30, 38, 20],
        ],
        [
          [66, 42, 68, 36],
          [28, 26, 38, 18],
        ],
        [
          [70, 34, 80, 28],
          [26, 34, 16, 28],
        ],
        [
          [66, 24, 66, 12],
          [30, 24, 30, 12],
        ],
        [
          [66, 38, 76, 40],
          [28, 32, 18, 28],
        ],
      ];
      [U, V, A, B] = gestures[i][far ? 0 : 1];
      // Leave daylight between the balancing arm and the kicking leg.
      if (far && card === "goal") [U, V, A, B] = [68, 34, 76, 26];
      if (far && card === "punt") [U, V, A, B] = [69, 25, 80, 16];
    } else if (leap) {
      [U, V, A, B] = [
        [[68, 43, 76, 34], [44, 49, 55, 47]],
        [[69, 28, 76, 17], [51, 32, 64, 25]],
        [[69, 21, 74, 6], [48, 19, 60, 8]],
        [[69, 23, 74, 10], [49, 22, 62, 14]],
        [[71, 34, 72, 28], [49, 41, 63, 35]],
        [[68, 47, 66, 42], [46, 50, 59, 46]],
      ][i][far ? 0 : 1];
    } else if (throwing) {
      [U, V, A, B] = far ? [64, 38, 72, 30] : [24, 30, 24, 18];
      if (!far && card === "pass") [U, V, A, B] = [20, 30, 16, 17];
    } else if (set) {
      [U, V, A, B] = far ? [72, 52, 70, 65] : [46, 54, 54, 66];
    } else if (catching) {
      if (!far) X += 4;
      [U, V, A, B] = far ? [70, 20, 76, 10] : [56, 30, 68, 22];
    } else if (action === 0) {
      [U, V, A, B] = far ? [68, 42, 64, 34] : [42, 48, 54, 47];
    }
    if (pose === 13 && !far) {
      // Keep the near arm wrapped around the ball through the backward steps.
      [U,V,A,B] = [x-10, y+10, x+9, y+6];
    }
    if (carry && !far) {
      U = X + (tucked ? 0 : 3);
      V = Y + (tucked ? 17 : 13);
      A = tucked ? 68 : 59;
      B = tucked ? 43 : 45 + bob;
    }
    if (block) {
      const drive = [-2, 0, 2, 3, 1, 0][i];
      X += far ? 0 : 4;
      U = X + (far ? 8 : 10) + drive;
      V = Y + (far ? 6 : 12) - drive;
      A = U + (far ? 9 : 13);
      B = V - (far ? 6 : 5);
    }
    path(k, 11, X, Y, U, V, A, B);
    path(M, 7, X, Y, U, V, A, B);
    path(far ? M : S, 5, X, Y - 1, U, V - 1, A, B - 1);
    path(far ? S : L, 3, X, Y - 2, U, V - 2, A, B - 2);
    path(
      far ? S : H,
      1,
      U,
      V - 3,
      Math.round((U + A) / 2),
      Math.round((V + B) / 2) - 3,
    );
    let wx = Math.round(0.43 * U + 0.57 * A),
      wy = Math.round(0.43 * V + 0.57 * B);
    path(far ? a : b, 7, wx, wy, wx, wy);
    path(far ? b : w, 5, wx, wy - 1, wx, wy - 1);
    if (!far && card === "pass") {
      cardPixels(4, 4, [
        ".......kkkkk..",
        "....kkklrrrmk.",
        "..kklrrwrwrmk.",
        ".klrrwwwwwmmk.",
        "krrrwrmrmmmdk.",
        "krmmmmmmmmdk..",
        "kmddmmdddkk...",
        ".kkkkkkkk.....",
      ]);
      // Fingers wrap across the near seam, with the thumb under the nose.
      cardPixels(8, 12, [
        "...c.c..",
        ".w.w.c..",
        ".cwcwck.",
        "..bccwb.",
        "...bbb..",
      ], { k, w: W, c: w, b });
    } else glove(A, B, far, block || catching || (leap && i < 3) || (tucked && !far));
    if (!far && (catching || (warm && (i === 1 || i === 2)))) front = [A, B];
    stamp(
      X - 7,
      Y - 6,
      [
        "....kkkkkkk....",
        "..kkLLLLLLLkk..",
        ".kLLHHLLLLLLLk.",
        ".kHLLLJJJJJJLk.",
        "kLLJJJJJJJJJJSK",
        "kLJJJJJJJJJJSSK",
        "kJJJJJJJJJSSSSK",
        "kJJJJJJJSSSSSDK",
        "kSSSSSSSSSSDDDK",
        "kwwwwwwwwwwwwk.",
        "kTTTTTTTTTTTTk.",
        ".kTTTTTTTTTtk..",
        "..kDDDDDDDDk...",
        "...kkkkkkkk....",
      ],
      {
        k,
        K: k,
        L: far ? j : jl,
        H: far ? jl : jt,
        J: far ? js : j,
        S: far ? jd : js,
        D: jd,
        w: far ? b : w,
        T: far ? ts : t,
        t: ts,
      },
    );
  }

  function backQuarter() {
    const turn = [0, 0, -2, -2, -2, 0][i],
      x0 = x - 4 + turn;
    path(k, 20, x - 9, y - 3, x + 5, y);
    path(js, 17, x - 9, y - 3, x + 5, y);
    path(k, 24, x - 4, y - 1, hip, base - 7);
    path(jd, 21, x - 4, y - 2, hip, base - 7);
    path(js, 18, x - 5, y - 3, hip - 1, base - 8);
    path(j, 16, x - 6, y - 4, hip - 1, base - 9);
    path(jl, 4, x - 13, y - 9, x - 4, y - 9, x + 4, y - 6);
    path(jt, 2, x - 13, y - 9, x - 8, y - 10);
    box(x - 19, y - 3, 5, 2, w);
    box(x - 19, y - 1, 5, 2, ts);
    path(jd, 3, x - 6, y - 8, x, y - 6, x + 6, y - 6);
    box(x - 12, y - 6, 12, 10, j);
    box(hip - 8, base - 3, 17, 5, k);
    box(hip - 8, base - 2, 16, 2, a);
    box(hip - 4, base - 2, 5, 2, w);
    box(hip - 5, base + 2, 10, 2, pd);
    for (let v = 0; v < 10; v++)
      for (let u = 0; u < 14; u++) {
        const z = x0 - 8 + u + 96 * (y - 5 + v);
        label[z] = 1 + (u >> 1) + (v >> 1) * 7;
      }
  }
  // Each cell here is one finished pixel. The team crest is added when
  // the colored sprite is cached. Its anchor follows the helmet's bob.
  let crest;
  function diagonalHelmet(X, Y) {
    const colors = {
      k,
      h,
      W,
      s: st,
      p: hs,
      q: hd,
      d,
      a,
      b,
      c,
      x: glass,
      L,
      S,
      M,
    };
    const away = pose === 2;
    crest = [X / 2 - 8 + (away ? 7 : 1), Y / 2 - 2];
    const rows = away
      ? [
          ".....kkkkkk......",
          "...kkhhsshhkk....",
          "..khhWsshhhhhk...",
          ".khWWsshhhhhhhk..",
          ".khhsshhhhhhhhk..",
          "khhhsshhhhhhhhhk.",
          "khhsshhhhhhhhhhk.",
          "kphsshhhhhhhhkkk.",
          "kppssppphhpkpkdk.",
          ".kqssppppqpqkccck",
          ".kaWWWbqqqqkdk.bk",
          "..kkddkkkqkkbbbbk",
          "....kkkkkk..kkkk.",
        ]
      : [
          ".....kkkkkk......",
          "...kkhhhsshhk....",
          "..khWWWhhsshhk...",
          ".khWWhhhhhsshhk..",
          "khhhhhhhhhhsshhk.",
          "khhhhhhhhkkkkkkk.",
          "khhhhhhhkaxWxbdk.",
          "khhhhhhhkddddddk.",
          "kppppkphkSLLSLkk.",
          ".kqqphqkcccccccck",
          "..kqqqkbkMkkkakbk",
          "...kkkkakbbbbbbbk",
          "......kkkakkkakk.",
          "........kbbbbbk..",
          ".........kkkkk...",
        ];
    rows.forEach((row, v) =>
      [...row].forEach((z, u) => {
        if (z !== ".") box(X - 16 + 2 * u, Y - 12 + 2 * v, 2, 2, colors[z]);
      }),
    );
  }
  function torso() {
    if (pose === 2) return backQuarter();
    if (pose === 3) {
      path(k, 18, x - 10, y - 1, x + 9, y - 3);
      path(js, 15, x - 10, y - 1, x + 9, y - 3);
    }
    path(k, 26, x + 1, y, hip, base - 7);
    path(jd, 22, x + 1, y, hip, base - 7);
    path(js, 20, x + 1, y - 1, hip + 1, base - 9);
    path(j, 18, x, y - 1, hip + 4, base - 10);
    path(jl, 4, x - 5, y - 8, x + 4, y - 8);
    box(hip - 8, base - 3, 17, 5, k);
    box(hip - 8, base - 2, 16, 2, a);
    box(hip, base - 2, 5, 2, w);
    box(hip - 5, base + 2, 10, 2, pd);
    const left = x - (straight ? 6 : diagonal || tucked ? 4 : 2),
      top = 2 * Math.round((y - 5) / 2) - (tucked ? 2 : 0);
    for (let r = 0; r < 10; r++)
      for (let u = 0; u < 14; u++) {
        const z = left + u + 96 * (top + r);
        if ([j, js, jd, jl].includes(buf[z]))
          label[z] = 1 + (u >> 1) + (r >> 1) * 7;
      }
  }
  function head(X, Y) {
    stamp(
      X - 14,
      Y - 12,
      [
        ".........kkkkkkkkkk..........",
        "......kkkhhhhhhhhhkkk........",
        "....kkhhWWWWWWWhhsshhkk......",
        "...khhWWWWWhhhhhhhsshhhk.....",
        "..khhWWWWhhhhhhhhhssshhhk....",
        ".khhWWWhhhhhhhhhhhhssshhhk...",
        ".khhWhhhhhhhhhhhhhhssshhhk...",
        "khhWhhhhhhhhhhhhhhhhssshhhk..",
        "khhhhhhhhhhhhhhhhhhhssshhhk..",
        "khhhhhhhhhhhhhhhhhhhhhhhhhkk.",
        "khhhhhhhhhhhhhhhkkkkkkkkkkkkk",
        "khhhhhhhsshhhhhkdaaaaxWWxxxkk",
        "kpphhhhhsssphhkdaaaaxWWxxxxk.",
        "kppphhpsssspphkddaaxWWxxxbbk.",
        "kpppphsssppppkkdddddddddk....",
        "kppppppppppkkbkkkkkkkkkkk....",
        ".kpppppppkkbcakSLHLLSSLLk....",
        ".kqqppppkbbdakSSLSLLLSSLkkk..",
        "..kqqqpkbcdakkMMkbbbbbbbbbbkk",
        "...kqqqkbaakacccccccccccccckk",
        "....kkqkddkbkkkbbkkkkkkkbbkk.",
        "......kkkkkbkMMbbkk....kbbkk.",
        "...........kcbkbbkk....kbbkk.",
        "............kbkbbkkkkkkkbbkk.",
        ".............kkccccccccccck..",
        "..............kbbbbbbbbbbbk..",
        "...............kkkkkkkkkkk...",
      ],
      { k, h, W, s: st, p: hs, q: hd, d, a, b, c, x: glass, S, L, H, M },
    );
  }

  function straightHelmet(X, Y) {
    path(k, 26, X - 1, Y, X + 1, Y);
    path(hd, 22, X - 1, Y, X + 1, Y);
    path(hs, 21, X - 1, Y - 1, X + 1, Y - 1);
    path(h, 18, X - 2, Y - 3, X + 2, Y - 3);
    path(W, 2, X - 8, Y - 6, X - 5, Y - 9, X, Y - 10);
    path(st, 4, X, Y - 10, X, Y + 9);
    if (pose === 4) {
      box(X - 5, Y + 7, 10, 3, hd);
      box(X - 4, Y + 7, 8, 2, w);
      return;
    }
    const cx = X;
    path(k, 8, cx - 7, Y + 1, cx + 7, Y + 1);
    path(a, 3, cx - 7, Y, cx + 7, Y);
    for (const m of [-7, 2]) {
      box(cx + m, Y - 1, 6, 2, glass);
      box(cx + m + 2, Y - 1, 2, 2, W);
    }
    box(cx - 9, Y + 4, 18, 9, k);
    box(cx - 7, Y + 4, 14, 2, L);
    box(cx - 9, Y + 6, 18, 2, c);
    box(cx - 7, Y + 10, 14, 2, b);
    for (const m of [-8, 0, 6]) box(cx + m, Y + 8, 2, 2, b);
  }
  if (card === "punt") cardPixels(72, 20, [
    ".......kkk.",
    ".....kklrmk",
    "...kklrrrmk",
    "..klrrwwrmk",
    ".klrrwrwmdk",
    ".krrwrmmdk.",
    "krmwmrrmdk.",
    "krmrmmmdk..",
    "krmmmddk...",
    "kmmddkk....",
    ".kkkk......",
  ]);
  if (card === "goal") cardPixels(76, 36, [
    ".....kk..",
    "....klrk.",
    "...klrrk.",
    "..klrrrmk",
    ".klrrwrmk",
    ".klrwwrmk",
    "klrrwrmdk",
    "krrwwrmdk",
    "krrwrmdk.",
    "krrmmmdk.",
    "kmmmdkk..",
    ".kddk....",
    "..kk.....",
  ]);
  leg(true);
  arm(true);
  if (prone) {
    path(k, 19, 34, floor - 2, 50, floor - 2);
    path(js, 15, 34, floor - 2, 50, floor - 2);
    path(j, 9, 34, floor - 4, 50, floor - 4);
    path(jl, 2, 34, floor - 8, 50, floor - 8);
    leg(false);
    head(64, floor - (down ? 4 : 10));
    arm(false);
  } else {
    leg(false);
    torso();
    // Menu art only. The ball lies under the forearm and the glove
    // closes around the tip. Gameplay still draws a separate live ball.
    if (tucked) cardPixels(48, 30, [
      "........kkkkk.",
      ".....kkkllrrmk",
      "....krrrwrwrmk",
      "..kkrrwwwwrmk.",
      ".krmrwrwrmmmk.",
      "krrmmmmmmmdk..",
      "kmmdmddddkk...",
      ".kkkkkkkk.....",
    ]);
    if (card === "pick") cardPixels(56, 0, [
      "....kkkkkk...",
      "..kklrrrrmkk.",
      ".klrrwrwrmmmk",
      "klrrwwwwrrmdk",
      "krrrwrwrmmdk.",
      ".kmmmmmddkk..",
      "..kkkkkkk....",
    ]);
    if (!leap) arm(false);
    if (leap) {
      head(x + [7, 3, 0, 0, 3, 7][i], y - [17, 19, 18, 18, 19, 17][i]);
      arm(false);
    } else if (diagonal) diagonalHelmet(x + 6, y - (pose === 2 ? 19 : 21));
    else if (straight) straightHelmet(x, y - 19);
    else if (set) head(x + 12, y - 9);
    else if (block) head(x + 8, 2 * Math.round((y - 16) / 2));
    else if (victory && i >= 11) head(x + (i===13?10:5), y - [20,16,12,20,16,18,16,16][i-11]);
    else if(victory) head(x+4, y-(i===9?16:19));else head(x + 4, y - (catching ? 17 : warm && i === 2 ? 17 : 21));
    if (front) glove(...front, false, catching);
  }
  return { buf, label, crest };
}
// Deduplicate color combinations across the poses. Omit cells with less
// than half coverage and retain the lower-left sample for sharp diagonals.
const crests = {},
  recipes = [null],
  keys = new Map(),
  cardFrames = [[1, 0, "run"], [7, 2, "pass"], [8, 5, "punt"], [8, 5, "goal"], [9, 3, "pick"]],
  frameCount = 60 + cardFrames.length + 25 + 12,
  tiles = Buffer.alloc(frameCount * 48 * 40 * 2);
for (let frame = 0; frame < frameCount; frame++) {
  const { buf, label, crest } = frame >= 90 ? draw(frame >= 96 ? 13 : 12, frame % 6) : frame >= 71 ? draw(11, frame-71) : frame >= 60 + cardFrames.length
    ? draw(10, frame - 60 - cardFrames.length)
    : frame >= 60
    ? draw(...cardFrames[frame - 60])
    : draw(Math.floor(frame / 6), frame % 6);
  if (crest) crests[frame] = crest;
  for (let pixel = 0; pixel < 1920; pixel++) {
    const start = Math.floor(pixel / 48) * 192 + 2 * (pixel % 48);
    const indices = [start, start + 1, start + 96, start + 97];
    const samples = indices.map((q) => buf[q]).filter(Boolean);
    if (samples.length < 2) continue;
    const dominant = samples.find(
      (v) => samples.filter((q) => q === v).length > samples.length / 2,
    );
    const number = indices.map((q) => label[q]).filter(Boolean);
    const entry = [
      number.length >= 3 ? number[0] : 0,
      ...(dominant ? [dominant] : samples),
    ];
    const key = entry.join();
    if (!keys.has(key)) keys.set(key, recipes.push(entry) - 1);
    tiles.writeUInt16LE(keys.get(key), 2 * (frame * 1920 + pixel));
  }
}
module.exports = { inks, recipes, crests, tiles: tiles.toString("base64") };
