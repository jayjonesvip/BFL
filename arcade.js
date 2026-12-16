function shuffleTeams() {
  const pool = teams.map((_, i) => i).filter((i) => !selected.includes(i));
  const first = pool.splice(pick(pool.length), 1)[0];
  selected = [first, pool[pick(pool.length)]];
  tone("tap");
}
function rematch() {
  newGame(g.series.slice(), g.rival);
}
function nextOpponent() {
  if (g.rival) return findRival();
  const pool = teams.map((_, i) => i).filter((i) => !selected.includes(i));
  selected[1] = pool[pick(pool.length)];
  newGame();
}
function arcadeMenu() {
  previewKits();
  if (!onlineSimEnabled) {
    const hot = hit(12, 199, 328, 27, () => newGame());
    rect(13, 201, 328, 27, "#9b411d");
    panel(12, 199, 328, 27, 3, hot ? white : yellow, white);
    panel(20, 205, 30, 15, 2, navy);
    lettering("ENTER", 35, 212.5, 6.2, yellow, "center", 24);
    lettering("KICK OFF", 176, 212.5, 12, black, "center", 108);
    for (const d of [-1, 1])
      for (let j = 0; j < 3; j++)
        arrow(
          176 + d * (48 + 9 * j),
          212,
          d,
          ["#091d32", "#805f30", "#c68c30"][j],
          6,
        );
  } else
    for (const sim of [false, true]) {
      const x = sim ? 179 : 12;
      const hot = hit(x, 199, 161, 27, sim ? findRival : () => newGame());
      const ink = hot ? white : sim ? sky : yellow;
      rect(x + 1, 201, 161, 27, sim ? "#146761" : "#9b411d");
      panel(x, 199, 161, 27, 3, ink, white);
      panel(x + 7, 205, 25, 15, 2, navy);
      lettering(sim ? "O" : "ENTER", x + 19.5, 212.5, 5.6, ink, "center", 21);
      lettering(
        sim ? "ONLINE SIM" : "VS CPU",
        x + 94,
        212.5,
        10.8,
        black,
        "center",
        105,
      );
      arrow(x + 148, 212, 1, black, 5);
    }
  button("SHUFFLE", 12, 231, 92, shuffleTeams, navy, sky, 19);
  button("SWAP JERSEYS", 108, 231, 116, swapKits, navy, sky, 19);
  button(quarters + " MIN QTR", 228, 231, 112, changeTime, navy, sky, 19);
  arrow(237, 240, -1, yellow, 3);
  arrow(330, 240, 1, yellow, 3);
}
function scoringBanner(t, event = "td") {
  const kick = event === "kick",
    stop = event === "stop",
    td = event === "td";
  const side = stop ? 1 - g.off : g.off;
  const sack = g.msg === "SACK!";
  const title = td
    ? "TOUCHDOWN"
    : kick
      ? g.good
        ? g.kind === "pat"
          ? "EXTRA POINT"
          : "FIELD GOAL!"
        : g.short
          ? "SHORT!"
          : "NO GOOD!"
      : sack
        ? "SACK!"
        : g.msg === "SAFETY!"
          ? "SAFETY!"
          : "TURNOVER ON DOWNS";
  const hero = td ? g.carrier.p : kick ? person(side, 28) : g.stopper;
  const big = td && Math.round(100 - yard(g.snapX, g.off)) >= 25;
  const ink = "#061528",
    snow = "#fffbea",
    silver = "#b3c8da",
    skin = "#bf7041",
    lit = "#eda468";
  const team = club(side),
    base = team.uniforms[0][2],
    kit = team.uniforms[uniformSide(side)],
    jersey = kit[2],
    shell = kit[0],
    dark = shade(jersey, -0.38),
    shine = shade(jersey, 0.28),
    num = String(hero?.num ?? "");
  const distance = td ? Math.max(1, Math.round(100 - yard(g.snapX, g.off))) : 0;
  const play = g.fumbleReturn
    ? "FUMBLE RETURN"
    : g.pickReturn
      ? "PICK SIX"
      : g.returning
        ? g.kind === "punt"
          ? "PUNT RETURN"
          : "KICK RETURN"
        : g.completed && g.thrown
          ? "PASS"
          : "RUN";
  const r = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const ease = (p) => {
    p = Math.min(1, Math.max(0, p));
    return p * p * (3 - 2 * p);
  };
  const pulse = (a, b) =>
    Math.sin(Math.PI * Math.min(1, Math.max(0, (t - a) / (b - a))));
  const mirror = (s, fn) => {
    ctx.save();
    ctx.scale(s, 1);
    fn();
    ctx.restore();
  };
  function arm(x, y, ex, ey, w, c, b) {
    const len = Math.ceil(Math.hypot(ex - x, ey - y));
    for (let j = 0; j <= len; j++) {
      const p = j / len;
      r(
        x + (ex - x) * p - w,
        y + (ey - y) * p - w,
        2 * w + 1,
        2 * w + 1,
        typeof c === "function" ? c(p) : c,
      );
    }
  }
  ctx.drawImage(skyline(), 0, -27, 398, 147);
  stands(0, 81, 398, 68, 0, 1.45);
  stadiumLights(t);
  r(0, 145, 398, 10, "#12815a");
  r(0, 145, 398, 3, snow);
  badge(ctx, 199, 17, 46);
  const seed = seedStream(271);
  for (
    let j = 0;
    j < (td ? (big ? 220 : 155) : kick && !g.good ? 0 : 72);
    j++
  ) {
    const u = t - 10 - seed() * 13,
      v = seed() * 6 + 2,
      dy = seed() * 6 + 5,
      x0 = seed() * 100,
      sign = j % 2 ? 1 : -1;
    const x = 199 + sign * (199 - x0 - u * v * 0.6),
      y = 135 - u * dy + 0.17 * u * u;
    if (u > 0 && y < 148)
      r(
        x,
        y,
        Math.abs(Math.sin(j + u * 0.34)) * 3 + 1,
        2,
        [shell, base, snow, yellow][j % 4],
      );
  }
  if (stop) {
    const offset = 66 * (1 - ease(t / 8));
    if (hero) helmet(selected[side], 96 - offset, 36, 113);
    else official(199 - dir(side) * (120 + offset), 52, dir(side), t);
  } else {
    // Front-facing official
    ctx.save();
    ctx.translate(kick && !g.good ? 103 : 94, 69);
    ctx.scale(1.85, 1.85);
    const lift = ease((t - 3) / 13);
    for (const s of [-1, 1])
      mirror(s, () => {
        const theta =
          kick && !g.good
            ? 1.29 - lift * (0.89 + 0.47 * Math.cos(t * 0.53))
            : 1.29 - 2.74 * lift;
        const x = 12 + Math.cos(theta) * 14,
          y = 6 + Math.sin(theta) * 14;
        const a = theta - 0.38 * Math.sin(Math.PI * lift),
          hx = x + Math.cos(a) * 17,
          hy = y + Math.sin(a) * 17;
        for (let k = 0; k < 2; k++) {
          arm(x, y, hx, hy, 4 - k, k ? lit : ink);
          arm(
            12,
            6,
            x,
            y,
            5 - k,
            k
              ? (p) => (p > 0.8 ? ink : p > 0.56 ? snow : p > 0.29 ? ink : snow)
              : ink,
          );
        }
        signalHand(hx, hy, a);
      });
    r(-14, 1, 28, 31, ink);
    r(-11, 30, 22, 17, ink);
    for (let x = -11; x <= 10; x += 5) {
      r(x, 3, 3, 24, snow);
      r(x, 22, 3, 5, silver);
    }
    r(-3, 28, 6, 3, silver);
    r(-2, 29, 4, 1, ink);
    r(-6, -2, 12, 7, ink);
    r(-3, -1, 6, 4, skin);
    r(-9, -15, 18, 13, ink);
    r(-6, -3, 12, 4, ink);
    r(-7, -12, 14, 9, lit);
    r(-5, -5, 10, 4, lit);
    r(-7, -11, 2, 8, skin);
    r(-5, -10, 3, 2, ink);
    r(2, -10, 3, 2, ink);
    r(-1, -8, 2, 2, skin);
    r(-2, -5, 4, 2, ink);
    r(1, -4, 4, 3, silver);
    r(2, -3, 2, 1, ink);
    r(-10, -18, 20, 7, ink);
    r(-7, -21, 14, 4, ink);
    r(-8, -17, 16, 4, snow);
    r(-6, -20, 12, 4, snow);
    r(-11, -14, 22, 2, silver);
    ctx.restore();
  }
  if ((kick && !g.good) || !hero) {
    const direction = kick ? 1 : dir(side);
    helmet(
      selected[side],
      199 + direction * (89 + 60 * (1 - ease(t / 8))),
      34,
      117,
      direction < 0 || kick,
    );
  } else {
    // Scorer dips, springs up and punches the air.
    const rise = ease((t - 6) / 14),
      jump = pulse(9, 26),
      pump = pulse(27, 38) + pulse(40, 51);
    ctx.save();
    ctx.translate(
      282,
      82 + 5 * pulse(0, 9) - 12 * jump + 4 * pulse(26, 31) - 3 * pump,
    );
    ctx.scale(2, 2);
    for (const s of [-1, 1])
      mirror(s, () => {
        const ballSide = s === 1 && td;
        const ex = 22 + 6 * Math.sin(Math.PI * rise),
          ey = 20 - 18 * rise + (ballSide ? 0 : 5 * pump);
        const hx = ballSide ? 30 : 24 - 4 * pump,
          hy = ballSide ? 11 - 26 * rise : 9 - 20 * rise - 8 * pump;
        for (let k = 0; k < 2; k++) {
          arm(ex, ey, hx, hy, 5 - k, k ? skin : ink);
          arm(
            13,
            6,
            ex,
            ey,
            6 - k,
            k
              ? (p) =>
                  p < 0.42
                    ? jersey
                    : p < 0.53
                      ? snow
                      : p < 0.65
                        ? jersey
                        : p < 0.79
                          ? snow
                          : dark
              : ink,
          );
        }
        arm(ex + 2, ey, hx + 2, hy, 1, lit);
        r(hx - 5, hy + 2, 10, 4, ink);
        r(hx - 4, hy + 2, 8, 3, snow);
        if (ballSide) {
          ctx.save();
          ctx.translate(hx + 1, hy - 6);
          ctx.rotate(0.45);
          for (let a = -10; a <= 10; a++) {
            const w = Math.round(7 - 0.056 * a * a);
            r(-w - 1, a, 2 * w + 3, 2, ink);
          }
          for (let a = -9; a <= 9; a++) {
            const w = Math.round(6 - 0.056 * a * a);
            r(-w, a, 2 * w, 1, a === -6 || a === 6 ? snow : "#994020");
            r(-w, a, 2, 1, "#e48037");
          }
          r(0, -4, 1, 9, snow);
          for (let a = -3; a <= 3; a += 2) r(-1, a, 4, 1, snow);
          ctx.restore();
        }
        r(hx - 5, hy - 5, 10, 8, ink);
        r(hx - 4, hy - 4, 8, 6, snow);
        r(hx - 4, hy, 8, 2, silver);
        r(hx - 5, hy - 2, 3, 3, silver);
      });
    r(-18, 1, 36, 16, ink);
    r(-15, 14, 30, 24, ink);
    r(-14, 37, 28, 16, kit[3]);
    r(-16, 2, 32, 13, jersey);
    r(-13, 10, 26, 24, jersey);
    r(-16, 2, 32, 2, shine);
    r(-13, 30, 26, 4, dark);
    for (let d of [-1, 1])
      mirror(d, () => {
        r(10, 4, 6, 2, kit[5]);
        r(12, 7, 4, 1, kit[4]);
        r(4, 26, 8, 2, dark);
        r(8, 24, 4, 2, dark);
        r(7, 10, 5, 1, shine);
      });
    r(-3, 7, 6, 2, dark);
    r(-1, 7, 2, 2, kit[4]);
    for (const s of [-1, 1])
      mirror(s, () => {
        r(11, 14, 2, 16, dark);
        r(10, 38, 2, 13, jersey);
        r(12, 38, 1, 13, snow);
      });
    r(-4, 35, 8, 2, silver);
    for (let j = 0; j < num.length; j++)
      for (let y = 0; y < 5; y++)
        for (let x = 0; x < 3; x++)
          if (Number(digits[num[j]][y]) & (4 >> x))
            r(
              (num.length === 1 ? -4 : -10) + j * 12 + x * 3,
              10 + 3 * y,
              3,
              3,
              kit[4],
            );

    const shineShell = shade(shell, 0.48);
    // Helmet shell, center stripe, shadowed visor and facemask
    ctx.save();
    ctx.translate(0, Math.round(2 * pulse(0, 9) - 2 * jump));
    r(-12, -15, 24, 18, ink);
    r(-10, -20, 20, 6, ink);
    r(-6, -23, 12, 4, ink);
    r(-10, -15, 20, 16, shell);
    r(-8, -19, 16, 5, shell);
    r(-5, -22, 10, 5, shell);
    r(-8, -16, 3, 5, shineShell);
    r(-6, -19, 3, 3, shineShell);
    r(-3, -22, 6, 12, snow);
    r(-2, -22, 4, 12, kit[1]);
    r(-9, -11, 18, 15, ink);
    r(-7, -9, 14, 4, "#19334a");
    r(-6, -9, 6, 1, "#6cb9ce");
    r(3, -9, 4, 1, "#6cb9ce");
    r(-6, -4, 12, 8, skin);
    r(-4, -4, 8, 2, ink);
    r(-9, 0, 18, 5, ink);
    r(-6, 4, 12, 3, ink);
    r(-9, -5, 18, 2, silver);
    r(-9, 0, 18, 2, silver);
    r(-8, -5, 2, 9, silver);
    r(6, -5, 2, 9, silver);
    r(-4, 3, 8, 3, snow);
    ctx.restore();
    ctx.restore();
  }
  r(0, 150, 398, 74, ink);
  r(0, 150, 398, 3, base);
  r(0, 153, 398, 1, snow);
  ctx.save();
  ctx.translate(199 - 400 * (1 - ease(t / 10)), 0);
  ribbon(-156, 158, 312, 43, shade(base, -0.3));
  for (let s of [-1, 1])
    mirror(s, () => {
      for (let j = 0; j < 2; j++)
        for (let a = -21; a <= 21; a++)
          r(
            162 + j * 19 - Math.abs(a),
            179 + a,
            14,
            1,
            (j + Math.floor(t / 6)) % 2 ? snow : yellow,
          );
    });
  yardText(title, 0, 183, 53, ink, 267);
  yardText(title, 0, 181, 53 + 4 * pulse(9, 17), snow, 267);
  ctx.restore();
  yardText(
    kick
      ? (g.kind === "fg"
          ? Math.round(117 - yard(g.spot, side)) + " YD   /   "
          : "") +
          club(0).abbr +
          " " +
          g.score[0] +
          "     " +
          club(1).abbr +
          " " +
          g.score[1]
      : stop
        ? team.name +
          (hero ? "   #" + num : "") +
          "   /   " +
          (sack
            ? Math.round(Math.abs(g.carrier.x - g.snapX) / 8) + " YD LOSS"
            : g.msg === "SAFETY!"
              ? "+2 POINTS"
              : "DEFENSIVE STOP")
        : team.name + "   /   #" + num + "   /   " + distance + " YD " + play,
    199,
    213,
    23,
    yellow,
    342,
  );
}

function interceptionToast() {
  const age =
    g.live - (g.recoveredAt ?? g.returnAt) + (mode === "dead" ? g.age : 0);
  if (age < 0 || age >= 90) return;
  const team = club(g.off);
  ctx.save();
  ctx.globalAlpha = Math.min(1, (90 - age) / 14);
  ctx.translate(128, Math.round(22 - 3 * Math.max(0, 1 - age / 6)));
  panel(-90, 0, 180, 21, 2, "#061528", yellow);
  rect(-89, 1, 25, 19, shade(team.uniforms[0][2], -0.28));
  helmet(selected[g.off], -77, 1, 20, !!g.off);
  yardText(
    g.fumbleReturn
      ? "TAKEAWAY!"
      : g.pickReturn
        ? "INTERCEPTION!"
        : "RECOVERED!",
    -19,
    11,
    17,
    yellow,
    84,
  );
  rect(27, 4, 1, 13, "#47647b");
  lettering(
    team.abbr + "  " + last(g.carrier.p),
    53,
    10,
    8,
    white,
    "center",
    43,
  );
  arrow(81, 10, dir(g.off), sky, 5);
  ctx.restore();
}
