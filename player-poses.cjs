// Coordinates use a 96 x 80 stage. Existing pose IDs remain stable for old highlights.
// A limb is [rootX, rootY, jointX, jointY, tipX, tipY].
const stride = [
  [58, 55, 62, 68],
  [54, 57, 50, 70],
  [48, 57, 38, 68],
  [40, 54, 25, 62],
  [37, 52, 21, 51],
  [39, 54, 24, 43],
  [42, 56, 30, 44],
  [48, 57, 36, 49],
  [55, 54, 43, 57],
  [59, 49, 52, 59],
  [62, 47, 61, 60],
  [62, 50, 66, 64],
];
const pump = [
  [39, 37, 30, 28],
  [43, 39, 35, 30],
  [49, 41, 48, 32],
  [56, 41, 62, 31],
  [62, 40, 72, 30],
  [66, 38, 75, 26],
  [70, 38, 77, 27],
  [66, 38, 75, 28],
  [59, 42, 68, 34],
  [50, 43, 56, 36],
  [45, 41, 39, 32],
  [40, 39, 32, 29],
];
const swing = [
  [49, 44, 65, 31],
  [42, 44, 56, 34],
  [33, 43, 49, 41],
  [22, 40, 30, 50],
  [16, 34, 17, 47],
  [17, 31, 12, 41],
  [17, 32, 12, 43],
  [20, 36, 18, 47],
  [27, 41, 33, 50],
  [35, 44, 48, 41],
  [44, 44, 57, 36],
  [50, 43, 64, 32],
];
function runner(frame, carry) {
  const base = [45, 47, 46, 43, 42, 43][frame % 6];
  const shift = Math.round(2 * Math.cos((frame * Math.PI) / 6));
  const dy = base - 45;
  const leg = (i) => [44, base, ...stride[i]];
  const [ex, ey, wx, wy] = pump[frame];
  const near = carry ? [39, 35, 38, 42, 56, 44] : [38, 33, ...swing[frame]];
  return {
    x: 52 + shift,
    y: 33 + dy,
    hip: 44,
    base,
    head: [56 + Math.round(shift / 2), 14 + dy],
    legs: [leg((frame + 6) % 12), leg(frame)],
    arms: [
      [53, 29 + dy, ex, ey + dy, wx + Math.round((wx - 50) * 0.22), wy + dy],
      near.map((v, i) => v + (i % 2 ? dy : shift)),
    ],
  };
}
function skeleton(pose, i, card) {
  const tucked = card === "run";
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
  const base = stagger
    ? [51, 46, 49, 51, 59, 64][i]
    : victory
      ? [
          51, 48, 47, 47, 48, 48, 47, 47, 49, 54, 52, 48, 50, 52, 48, 49, 48,
          49, 47,
        ][i]
      : flex
        ? [54, 48, 47, 48, 48, 50][i]
        : leap
          ? [53, 46, 47, 47, 47, 53][i]
          : (block
              ? 51
              : set
                ? 55
                : catching
                  ? 41
                  : warm || action === 0
                    ? 48
                    : 46) + bob;
  const x =
      hip +
      (stagger
        ? [2, -3, -5, -6, -8, -10][i]
        : victory
          ? [6, 2, 2, 3, 2, -1, -2, 1, 6, 12, 7, 1, 4, 8, 1, 4, 3, 0, -2][i]
          : block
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
        [
          [43, 61, 31, 68],
          [61, 57, 56, 68],
        ],
        [
          [42, 56, 37, 68],
          [61, 46, 57, 58],
        ],
        [
          [43, 58, 33, 67],
          [60, 46, 56, 59],
        ],
        [
          [42, 57, 31, 64],
          [60, 48, 54, 60],
        ],
        [
          [42, 57, 32, 65],
          [59, 54, 56, 66],
        ],
        [
          [44, 62, 33, 67],
          [62, 57, 58, 68],
        ],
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
      if (victory) {
        const side = far ? 1 : -1;
        U = hip + side * 12 + 4;
        V = base + 9;
        A = hip + side * 13;
        B = 68;
        if (i === 6 && far) [U, V, A, B] = [62, 48, 60, 58];
      }
      if (victory && !far && i >= 16) {
        [U, V, A, B] = [
          [38, 54, 24, 59],
          [45, 57, 44, 68],
          [57, 54, 69, 62],
        ][i - 16];
      }
      if (flex) {
        const side = far ? 1 : -1;
        U = hip + side * 14;
        V = i === 0 ? 61 : 58;
        A = hip + side * 13;
        B = 68;
        if (i === 2 && far) [U, V, A, B] = [63, 48, 59, 59];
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
    if (stagger)
      [U, V, A, B] = (
        far
          ? [
              [43, 59, 32, 69],
              [40, 54, 28, 61],
              [40, 58, 32, 69],
              [54, 57, 52, 66],
              [58, 57, 64, 69],
              [59, 56, 71, 66],
            ]
          : [
              [59, 58, 62, 69],
              [59, 55, 63, 69],
              [59, 55, 62, 63],
              [45, 60, 37, 69],
              [54, 62, 52, 69],
              [61, 63, 75, 69],
            ]
      )[i];
    return [X, Y, U, V, A, B];
  }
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
      [U, V, A, B] = (
        far
          ? [
              [66, 42, 71, 30],
              [66, 35, 76, 25],
              [65, 43, 77, 38],
              [65, 38, 73, 27],
              [62, 48, 72, 41],
              [54, 56, 67, 51],
            ]
          : [
              [30, 46, 43, 44],
              [20, 40, 14, 29],
              [20, 45, 12, 41],
              [18, 46, 10, 35],
              [17, 54, 10, 60],
              [20, 60, 13, 68],
            ]
      )[i];
    } else if (victory) {
      [U, V, A, B] = [
        [
          [68, 49, 66, 44],
          [30, 49, 46, 44],
        ],
        [
          [67, 38, 75, 32],
          [26, 44, 34, 49],
        ],
        [
          [71, 32, 80, 29],
          [24, 41, 30, 47],
        ],
        [
          [73, 31, 86, 30],
          [24, 41, 30, 47],
        ],
        [
          [66, 41, 72, 37],
          [34, 46, 50, 40],
        ],
        [
          [66, 40, 72, 49],
          [25, 36, 26, 24],
        ],
        [
          [66, 42, 72, 50],
          [29, 24, 32, 11],
        ],
        [
          [68, 42, 70, 49],
          [37, 23, 47, 10],
        ],
        [
          [67, 45, 74, 51],
          [53, 32, 68, 26],
        ],
        [
          [68, 49, 74, 55],
          [56, 50, 70, 59],
        ],
        [
          [71, 49, 74, 56],
          [37, 51, 45, 62],
        ],
        // Droop, helmet tap and turf scuff.
        [
          [66, 45, 65, 56],
          [30, 45, 32, 56],
        ],
        [
          [68, 47, 68, 58],
          [34, 48, 37, 59],
        ],
        [
          [71, 51, 72, 62],
          [39, 51, 42, 63],
        ],
        [
          [66, 45, 65, 56],
          [23, 30, 27, 17],
        ],
        [
          [68, 47, 68, 58],
          [29, 32, 41, 21],
        ],
        [
          [68, 44, 72, 53],
          [29, 43, 35, 52],
        ],
        [
          [66, 45, 65, 56],
          [29, 44, 31, 55],
        ],
        [
          [65, 44, 62, 52],
          [25, 39, 20, 48],
        ],
      ][i][far ? 0 : 1];
    } else if (flex) {
      // Rise, cock the fist, punch upward, beat the chest, flex, stomp.
      [U, V, A, B] = [
        [
          [67, 51, 72, 61],
          [29, 52, 36, 63],
        ],
        [
          [69, 42, 73, 32],
          [25, 39, 27, 29],
        ],
        [
          [68, 41, 73, 48],
          [28, 23, 25, 9],
        ],
        [
          [68, 43, 73, 35],
          [33, 48, 48, 38],
        ],
        [
          [72, 32, 73, 19],
          [23, 32, 22, 19],
        ],
        [
          [68, 42, 76, 51],
          [26, 44, 20, 53],
        ],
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
        [
          [68, 43, 76, 34],
          [44, 49, 55, 47],
        ],
        [
          [69, 28, 76, 17],
          [51, 32, 64, 25],
        ],
        [
          [69, 21, 74, 6],
          [48, 19, 60, 8],
        ],
        [
          [69, 23, 74, 10],
          [49, 22, 62, 14],
        ],
        [
          [71, 34, 72, 28],
          [49, 41, 63, 35],
        ],
        [
          [68, 47, 66, 42],
          [46, 50, 59, 46],
        ],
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
      [U, V, A, B] = [x - 10, y + 10, x + 9, y + 6];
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
      U = X + (far ? 6 : 14) + drive;
      V = Y + (far ? 6 : 12) - drive;
      A = (far ? 82 : 75) + drive;
      B = V - (far ? 4 : 8) + Math.floor(bob / 2);
    }
    return [X, Y, U, V, A, B];
  }
  const head = prone
    ? [64, floor - (down ? 4 : 10)]
    : leap
      ? [x + [7, 3, 0, 0, 3, 7][i], y - [17, 19, 18, 18, 19, 17][i]]
      : straight
        ? [x, y - 19]
        : diagonal
          ? [x + 6, y - (pose === 2 ? 19 : 21)]
          : set
            ? [x + 12, y - 9]
            : block
              ? [x + 8, y - 16]
              : victory && i >= 11
                ? [
                    x + (i === 13 ? 10 : 5),
                    y - [20, 16, 12, 20, 16, 18, 16, 16][i - 11],
                  ]
                : [
                    x + 4,
                    y -
                      (victory
                        ? i === 9
                          ? 16
                          : 19
                        : catching || (warm && i === 2)
                          ? 17
                          : 21),
                  ];
  return {
    x,
    y,
    hip,
    base,
    head,
    legs: [leg(true), leg(false)],
    arms: [arm(true), arm(false)],
  };
}
const cards = [
  [1, 0, "run"],
  [7, 2, "pass"],
  [8, 5, "punt"],
  [8, 5, "goal"],
  [9, 3, "pick"],
];
function key(id) {
  if (id >= 90) return skeleton(id >= 96 ? 13 : 12, id % 6);
  if (id >= 71) return skeleton(11, id - 71);
  if (id >= 65) return skeleton(10, id - 65);
  if (id >= 60) return skeleton(...cards[id - 60]);
  return skeleton(Math.floor(id / 6), id % 6);
}
function mix(a, b, t = 0.5) {
  if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], t));
  if (typeof a === "number") return Math.round(a + (b - a) * t);
  return Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], t)]));
}
module.exports = function poseAt(index) {
  const half = index >= 102 && index < 144;
  const id = half ? index - 102 : index;
  if (id < 12) return runner((id % 6) * 2 + Number(half), id >= 6);
  if (id >= 144 && id < 156) {
    const s = runner(id - 144, false);
    s.head[0] += 5;
    s.head[1] += 5;
    s.x += 4;
    s.arms = [
      [56, s.y, 66, s.y + 5, 72, s.y],
      [39, s.y, 46, s.y + 11, 60, s.y + 9],
    ];
    return s;
  }
  if (id >= 156) {
    const t = [0.22, 0.55, 0.82, 1][id - 156];
    const s = mix(key(43), key(46), t);
    s.head = mix([66, 35], [64, 40], t);
    s.hip = Math.round(46 - 12 * t);
    s.base = Math.round(55 - 5 * t);
    s.x = 54;
    s.y = Math.round(40 + 8 * t);
    return s;
  }
  return half ? mix(key(id), key(id % 6 === 5 ? id - 5 : id + 1)) : key(id);
};
