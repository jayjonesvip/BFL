function shuffleTeams() {
  const pool = teams.map((_, i) => i).filter((i) => !selected.includes(i));
  const first = pool.splice(pick(pool.length), 1)[0];
  selected = [first, pool[pick(pool.length)]];
  tone("tap");
}
function rematch() {
  newGame(g.series.slice(), g.rival);
  g.intro = 180;
}
function nextOpponent() {
  if (g.rival) return findRival();
  const pool = teams.map((_, i) => i).filter((i) => !selected.includes(i));
  selected[1] = pool[pick(pool.length)];
  newGame();
  g.intro = 180;
}
function startExhibition() {
  newGame();
  g.intro = 180;
  expandGame();
}
function arcadeMenu() {
  previewKits();
  if (!onlineSimEnabled) {
    const hot = hit(12, 199, 328, 27, startExhibition);
    rect(13, 201, 328, 27, "#9b411d");
    panel(12, 199, 328, 27, 3, hot ? white : yellow, white);
    if (!touchLayout.matches) {
      panel(20, 205, 30, 15, 2, navy);
      lettering("ENTER", 35, 212.5, 6.2, yellow, "center", 24);
    }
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
      const hot = hit(x, 199, 161, 27, sim ? findRival : startExhibition);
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
    snow = "#fffbea";
  const team = club(side),
    base = team.uniforms[0][2],
    kit = team.uniforms[uniformSide(side)],
    shell = kit[0],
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
  panorama(0, 0, 398, 84);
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
    else
      cutCast.referee(
        199 - dir(side) * (120 + offset),
        71,
        dir(side),
        t,
        "point",
      );
  } else {
    const missed = kick && !g.good;
    const refX = viewWidth() === 298 ? 110 : missed ? 103 : 100;
    cutCast.referee(refX, 73, 1, t, missed ? "miss" : "score");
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
    cutCast.player(t, kit, num, td);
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
  const duration = 90 + extraFrames;
  if (age < 0 || age >= duration) return;
  const team = club(g.off);
  ctx.save();
  ctx.globalAlpha = Math.min(1, (duration - age) / 14);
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
