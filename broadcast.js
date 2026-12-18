// Pixel silhouettes are painted at twice the field resolution.
function leather(pose) {
  return surface("leather" + pose, 16, 16, (c, r) => {
    const a = (pose * Math.PI) / 4,
      co = Math.cos(a),
      si = Math.sin(a);
    for (let j = 0; j < 16; j++)
      for (let k = 0; k < 16; k++) {
        const u = (k - 7.5) * co - (j - 7.5) * si,
          v = (j - 7.5) * co + (k - 7.5) * si;
        const edge = 4.85 - 0.071 * v * v;
        if (Math.abs(u) > edge) continue;
        let color =
          Math.abs(u) > edge - 1.15 || Math.abs(v) > 6.6
            ? "#27131b"
            : Math.abs(v) > 4.3
              ? "#ffde97"
              : u > 1
                ? "#782817"
                : u < -2
                  ? "#ef9251"
                  : "#b94d25";
        if (
          Math.abs(v) < 3 &&
          (Math.abs(u + 0.6) < 0.57 ||
            (Math.abs(u + 0.6) < 1.7 &&
              Math.abs(v - Math.round(v / 2) * 2) < 0.51))
        )
          color = "#fffcec";
        r(k, j, 1, 1, color);
      }
  });
}
function spinningBall(x, y, pose) {
  ctx.drawImage(leather(pose), Math.floor(x) - 4, Math.floor(y) - 4, 8, 8);
}
function ball(x, y, z, carried = false, pose = null) {
  if (carried) {
    ctx.save();
    ctx.translate(Math.floor(x) + 0.5, Math.floor(y - z) + 0.5);
    ctx.scale(0.5, 0.5);
    rect(-5, -1, 10, 2, "#30141a");
    rect(-4, -3, 8, 6, "#441918");
    rect(-3, -2, 6, 4, "#ba5226");
    rect(-2, -2, 4, 1, "#ffb467");
    rect(-1, -1, 3, 1, white);
    rect(0, -2, 1, 3, white);
    ctx.restore();
    return;
  }
  rect(x - 3, y + 3, 6, 2, "#062e29");
  rect(x - 2, y + 2, 4, 1, "#07272899");
  if (mobileField && (g.flight || (mode === "airKick" && z > 0))) {
    // Even a high throw to the far sideline must clear the score bar.
    ctx.drawImage(leather(pose ?? 2), Math.floor(x) - 5, Math.max(36, Math.floor(y - z) - 5), 10, 10);
    return;
  }
  if (pose === null)
    ctx.drawImage(leather(2), Math.floor(x) - 4, Math.floor(y - z) - 4, 8, 8);
  else spinningBall(x, y - z, pose);
}
function marker(x, y, col) {
  const pad = fieldPad(),
    px = clamp(x, 8 - pad, 248 + pad),
    py = clamp(y, 48, 205);
  pointerTriangle(px, py - 17, col);
}
const ballInk = "#ff4857";
// Keep the two pointers separate at the tackle and below the scoreboard.
function ballPointer(x, tip, cam) {
  const pad = fieldPad(),
    left = 8 - pad,
    right = 248 + pad;
  x = clamp(x, left, right);
  tip = Math.max(30, tip);
  const d = defenders()[g.chosen];
  if (d && playing(d.i)) {
    const dx = clamp(d.x - cam, left, right),
      dy = clamp(47 + d.y, 48, 205) - 17;
    if (Math.abs(x - dx) < 14 && Math.abs(tip - dy) < 9) {
      if (dy >= 39) tip = dy - 9;
      else x = dx + 14 <= right ? dx + 14 : dx - 14;
    }
  }
  pointerTriangle(x, tip, ballInk);
}
function pointerTriangle(px, tip, col) {
  // Grow away from the tip so the pointer stays anchored to the player.
  const pulse = quietMotion.matches
    ? 0
    : (1 - Math.cos((ticks * Math.PI) / 36)) / 2;
  const scale = mobileField ? 1.18 + 0.12 * pulse : 1 + 0.15 * pulse;
  if (mobileField) {
    col = col === sky ? "#48ffed" : col === yellow ? "#ffda32" : "#ff3748";
    tip = Math.max(32, tip);
  }
  ctx.save();
  ctx.translate(Math.round(px) + 0.5, Math.round(tip));
  ctx.scale(scale, scale);
  ctx.translate(-0.5, -5);
  if (mobileField)
    for (let k = 0; k < 7; k++) rect(k - 6, k - 1.75, 13 - 2 * k, 1.75, "#02152a");
  for (let k = 0; k < 6; k++) rect(k - 5, k - 1, 11 - 2 * k, 1, black);
  for (let k = 0; k < 4; k++) rect(k - 4, k, 9 - 2 * k, 1, col);
  rect(-2, 0, 5, 1, white);
  ctx.globalAlpha *= 0.12 * pulse;
  for (let k = 0; k < 4; k++) rect(k - 4, k, 9 - 2 * k, 1, white);
  ctx.restore();
}
const receiverInk = "#ff91d4";
// Read assigned breaks without advancing the play.
function fieldRoute(a, cam) {
  let { x, y } = a;
  const points = [[x - cam, y + 47]];
  const edge = cam + 256 + fieldPad() - 7;
  for (const [cmd, u, v, ref] of a.route) {
    if (!g.pass && (cmd === "give" || cmd === "pitch")) break;
    // Go routes repeat their last straight run downfield.
    const deep = cmd === "repeat" && u === "last";
    if (!deep && cmd !== "move" && cmd !== "drop") continue;
    const [tx, ty] = deep
      ? [870, y]
      : routeGoal(a.i, x, y, u, v, ref);
    if (tx === x && ty === y) continue;
    if (tx >= edge) {
      // End at the visible boundary without changing the angle of a deep cut.
      points.push([edge - cam, 47 + y + ((ty - y) * (edge - x)) / (tx - x)]);
      return points;
    }
    points.push([tx - cam, ty + 47]);
    x = tx;
    y = ty;
  }
  // Extend the designed run through the gap, just as on the play card.
  if (!g.pass && a === g.runner)
    points.push([Math.min(edge, runEndpoint(x, g.snapX)) - cam, y + 47]);
  return points;
}
function drawFieldRoute(a, cam, highlight) {
  const points = fieldRoute(a, cam);
  if (points.length < 2) return;
  const highlighted = !!highlight,
    ink = highlight || "#d2f1ff";
  ctx.save();
  if (!highlighted) ctx.globalAlpha *= 0.52;
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let j = 1; j < points.length; j++) ctx.lineTo(...points[j]);
  ctx.lineWidth = highlighted ? 4 : 2.6;
  ctx.strokeStyle = "#081522d9";
  ctx.stroke();
  ctx.lineWidth = highlighted ? 2.2 : 1.4;
  ctx.strokeStyle = ink;
  ctx.stroke();

  const [x, y] = points.at(-1),
    [px, py] = points.at(-2);
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(y - py, x - px));
  if (!highlighted) ctx.scale(0.8, 0.8);
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(-4, -4);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.strokeStyle = "#081522";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.fill();
  ctx.restore();
}
function drawPlayRoutes(cam) {
  if (g.pass) {
    // Keep the selected route on top wherever paths cross.
    const target = g.targets[g.target];
    for (const a of g.targets)
      if (a !== target) drawFieldRoute(a, cam);
    drawFieldRoute(target, cam, receiverInk);
  } else {
    // On reverses the first back gives or pitches to the final runner.
    const exchange = g.snapTo.route.find(
      ([cmd]) => cmd === "give" || cmd === "pitch",
    );
    const back = exchange && g.actors[exchange[1]];
    if (back && back !== g.runner) drawFieldRoute(back, cam);
    drawFieldRoute(g.runner, cam, runInk);
  }
}
function routePointer(a, cam, color = receiverInk) {
  // Leave the glove and ball unobstructed during the catch.
  if (g.highCatch?.a === a) return;
  const pad = fieldPad(),
    x = Math.round(a.x) - cam,
    y = 47 + Math.round(a.y) - jumpHeight(a),
    left = x < 12 - pad,
    out = left || x > 244 + pad,
    px = clamp(x, 14 - pad, 242 + pad);
  const locked = g.flight || g.pending || g.release,
    pulse = quietMotion.matches
      ? 0
      : (1 - Math.cos((ticks * Math.PI) / 36)) / 2,
    ink = shade(color, pulse * 0.36);
  const gap = (locked ? 9 : 10) + Math.round(pulse * 1.5);
  if (!out)
    for (const s of [-1, 1])
      for (const v of [-1, 1]) {
        const u = px + s * gap,
          h = y - 8 + v * gap;
        for (let b = 1; b >= 0; b--) {
          rect(
            u - (s > 0 ? 4 : 0) - b,
            h - b,
            5 + 2 * b,
            1 + 2 * b,
            b ? black : ink,
          );
          rect(
            u - b,
            h - (v > 0 ? 4 : 0) - b,
            1 + 2 * b,
            5 + 2 * b,
            b ? black : ink,
          );
        }
      }
  const cy = out ? clamp(y - 8, 49, 198) : y < 70 ? y + 12 : y - 27;
  const half = 12 + Math.round(pulse);
  panel(px - half, cy - 4.6, half * 2, 11, 2, black);
  panel(px - half, cy - 5.6, half * 2, 11, 2, ink, black);
  rect(px - 9, cy - 5, 18, 1, "#ffffff70");
  lettering(last(a.p), px, cy, 7, black, "center", 20);
  if (out) arrow(px + (left ? 12 : -12), cy, left ? -1 : 1, black, 4);
}
function gameBar() {
  const w = viewWidth(),
    l = -fieldPad(),
    wide = w > 340,
    sw = wide ? 100 : 71;
  rect(l, 0, w, 21, black);
  for (let i = 0; i < 2; i++) {
    const team = club(i),
      d = dir(i),
      edge = l + w * i,
      end = edge + d * sw;
    const color = team.uniforms[0][2];
    const plate = surface("score" + i + "-" + sw, sw * 2, 40, (c, r) => {
      if (i) {
        c.translate(sw * 2, 0);
        c.scale(-1, 1);
      }
      r(0, 0, sw * 2, 40, shade(color, -0.33));
      for (let j = 0; j < sw * 2; j += 5)
        r(j, 0, 5, 40, "rgba(0,8,27," + j / (sw * 4) + ")");
      for (let j = 0; j < 40; j++) {
        r(sw * 2 - 50 - j * 0.19, j, 58, 1, "#02061269");
        r(sw * 2 - 51 - j * 0.19, j, 1, 1, "#ffffff45");
        if (sw === 100)
          for (let k = 0; k < 3; k++)
            r(110 + k * 11 - j * 0.34, j, 5, 1, "#ffffff15");
      }
      r(0, 0, sw * 2, 2, "#ffffff37");
      r(0, 29, sw * 2, 10, "#0004191e");
    });
    ctx.drawImage(plate, i ? end : edge, 0, sw, 20);
    rect(
      i ? end : edge,
      19,
      sw,
      1.5,
      i === g.off ? yellow : shade(color, 0.25),
    );
    if (mobileField) {
      ctx.save();
      ctx.scale(1, 1 / scoreScale);
      helmet(selected[i], edge + d * 12, 0.6, 15, !!i);
      ctx.restore();
    } else helmet(selected[i], edge + d * 12, 1, 19, !!i);
    lettering(
      team.abbr,
      edge + d * 24,
      i && g.rival ? 6.5 : 10,
      8.5,
      white,
      i ? "right" : "left",
      sw - 51,
    );
    if (i && g.rival)
      lettering(g.rival.handle, edge + d * 24, 15, 5, white, "right", sw - 47);
    lettering(g.score[i], end - d * 13, 10, mobileField ? 12 : 11, white, "center", 20);
    if (i === g.off) arrow(end + d * 2, 10, d, yellow, 3);
  }
  const kick =
    ["kick", "airKick"].includes(mode) ||
    (mode === "dead" && !g.carrier && goalKick());
  const msg = g.loose
    ? "FUMBLE"
    : g.fumbleReturn
      ? "FUMBLE RET"
      : kick
        ? { kickoff: "KICKOFF", punt: "PUNT", fg: "FIELD GOAL", pat: "PAT" }[
            g.kind
          ]
        : g.returning
          ? g.pickReturn
            ? "INT RETURN"
            : g.kind === "punt"
              ? "PUNT RET"
              : "KICK RET"
          : ["", "1ST", "2ND", "3RD", "4TH"][g.down] +
            " & " +
            ([0, 800].includes(g.line)
              ? "GOAL"
              : Math.round(Math.abs(g.line - g.spot) / 8));
  const dist = yard(g.spot, g.off);
  const m = wide ? 1 : 0.77;
  rect(128 - 88 * m, 3, 22 * m, 14, "#153844");
  rect(128 - 24 * m, 2, 69 * m, 16, "#10263a");
  lettering(g.q === 5 ? "OT" : "Q" + g.q, 128 - 77 * m, 10, 7, sky, "center");
  lettering(clock(), 128 - 48 * m, 10, 9.3, white, "center", 32 * m);
  rect(128 - 25 * m, 4, 1, 12, "#35546e");
  lettering(msg, 128 + 10 * m, 10, 8.5, yellow, "center", 60 * m);
  rect(128 + 45 * m, 4, 1, 12, "#35546e");
  lettering(
    dist === 50
      ? "MIDFIELD"
      : (dist > 50 ? "OPP " : "OWN ") + Math.round(Math.min(dist, 100 - dist)),
    128 + 68 * m,
    10,
    6.8,
    white,
    "center",
    35 * m,
  );
}
function kickGauge(aim) {
  const i = g.kicker,
    v = g.meter,
    half = aim
      ? g.kind === "pat"
        ? 0.29
        : clamp(0.37 - fieldGoalYards(i) / 235, 0.09, 0.34)
      : 0;
  const caption = aim
    ? "ACCURACY"
    : club(i).abbr +
      (g.kind === "punt" ? " PUNTS TO " : " KICKS TO ") +
      club(1 - i).abbr;
  const punt = g.kind === "punt";
  const y = aim ? 15 : punt ? 10 : 160;
  const tooFar = aim && !inKickRange(i);
  ctx.save();
  if (mobileField && (aim || punt)) {
    // Fit the gauge between the scoreboard and the wide players' helmets.
    ctx.translate(0, 36);
    ctx.scale(1, 0.55);
    ctx.translate(0, -22);
  }
  if (aim) {
    panel(6, 22, 244, 20, 2, navy, "#618698");
    lettering(
      tooFar ? "OUT OF RANGE" : "AIM CENTER",
      216,
      32,
      mobileField ? 10 : 7,
      tooFar ? yellow : sky,
      "center",
      57,
    );
    ctx.save();
    ctx.translate(-29, -6);
  } else if (punt) {
    panel(-9, 22, 274, 20, 3, navy, "#63879b");
    lettering(caption, -3, 32, mobileField ? 10 : 6.5, white, "left", 59);
    lettering(Math.round(v * 100) + "%", 259, 32, mobileField ? 10 : 7.3, sky, "right", 23);
    ctx.save();
    ctx.translate(17, 0);
  } else {
    panel(34, y, 188, 34, 3, navy, "#63879b");
    ribbon(36, y + 1, 184, 14, "#16364d");
    rect(36, y + 1, 2, 14, sky);
    lettering(
      g.kind === "kickoff" && playing(i) ? kickoffStyle(v) + " KICK" : caption,
      42,
      y + 9,
      7.4,
      white,
      "left",
      110,
    );
    lettering(
      aim ? "AIM CENTER" : Math.round(v * 100) + "%",
      214,
      y + 9,
      7.3,
      sky,
      "right",
      53,
    );
  }
  rect(42, y + 17, 172, 10, black);
  for (let j = 0; j < 43; j++) {
    const p = (j + 0.5) / 43;
    const hot = tooFar ? false : aim ? Math.abs(p - 0.5) < half : p > 0.83;
    rect(
      42 + j * 4,
      y + 18,
      3,
      8,
      g.kind === "kickoff" && p < 0.4
        ? p < 0.2
          ? "#fa8253"
          : "#57c887"
        : hot
          ? sky
          : aim
            ? "#b84c44"
            : p > 0.63
              ? yellow
              : "#4179ab",
    );
  }
  rect(42, y + 18, 172, 1, "#ffffff59");
  rect(42, y + 24, 172, 2, "#02102448");
  if (aim) rect(127, y + 16, 2, 12, yellow);
  const x = 42 + Math.round(v * 171);
  rect(x - 2, y + 15, 5, 15, black);
  rect(x - 1, y + 15, 3, 15, white);
  rect(x - 2, y + 15, 5, 2, white);
  rect(x - 2, y + 28, 5, 2, white);
  if (aim || punt) ctx.restore();
  ctx.restore();
}

function actionButton(label, x, y, w, h, act, primary = false) {
  const hot = hit(x, y, w, h, act);
  panel(
    x,
    y,
    w,
    h,
    2,
    hot ? white : primary ? yellow : "#173247",
    hot ? white : primary ? yellow : "#47657a",
  );
  lettering(
    label,
    x + w / 2,
    y + h / 2,
    7.4,
    hot || primary ? black : white,
    "center",
    w - 8,
  );
}
function modal() {
  hits = [];
  const w = viewWidth(),
    h = viewHeight(),
    x = w / 2,
    y = h / 2;
  rect(0, 0, w, h, "#030c1ace");
  if (overlay === "help") {
    panel(x - 137, y - 104, 274, 208, 5, navy, "#39647c");
    ribbon(x - 134, y - 101, 268, 25, "#14354c");
    badge(ctx, x - 112, y - 88, 33);
    lettering("CONTROLS", x - 88, y - 88, 10, white);
    const touch = touchLayout.matches;
    lettering(touch ? "TOUCH" : "KEYBOARD", x + 85, y - 88, 7, sky, "center");
    const rows = [
      ["MOVE", touch ? "THUMBSTICK" : "ARROW KEYS"],
      ["SNAP / THROW / KICK / TRUCK", "X"],
      ["CYCLE RECEIVER / RUNNER DIVE", "Z"],
      ["SWITCH BEFORE SNAP", "X OR Z"],
      ["KICK IN AIR   CYCLE / NEAREST", "X / Z"],
      ["DEFENSE   HIT STICK / DIVE", "X / Z"],
      ["BREAK FREE / SHED / TACKLE", "TAP X"],
      touch
        ? ["RUN / PASS DEFENSE", "TAP CARD"]
        : ["TOP / BOTTOM ROW", "DIR + X / Z"],
    ];
    rows.forEach(([label, key], j) => {
      const v = y - 65 + j * 14;
      rect(x - 129, v - 6, 258, 13, j % 2 ? "#102840" : "#142f45");
      lettering(label, x - 120, v, 6.7, white, "left", 151);
      lettering(key, x + 85, v, 7, yellow, "center", 78);
    });
    lettering(
      touch
        ? "STICK + X   TOP ROW      STICK + Z   BOTTOM ROW"
        : "X  RUN      Z  PASS      3  KICKS      1–8  PLAY      ESC  BACK",
      x,
      y + 51,
      7,
      sky,
      "center",
      250,
    );
    lettering(
      touch
        ? "TAP THE GEAR TO PAUSE OR WATCH A REPLAY"
        : "ESC   PAUSE       R   REPLAY       H   HELP",
      x,
      y + 65,
      6.5,
      white,
      "center",
      239,
    );
    actionButton(
      "BACK",
      x - 44,
      y + 79,
      88,
      18,
      () => (overlay = helpBack),
      true,
    );
  } else {
    const exit = overlay === "end",
      saved = replay.available();
    const height = exit ? 130 : saved ? 180 : 147,
      top = y - height / 2;
    panel(x - 103, top, 206, height, 5, navy, "#39647c");
    ribbon(x - 100, top + 3, 200, 31, "#14354c");
    badge(ctx, x - 76, top + 18, 33);
    lettering(
      exit ? (g.road ? "EXIT TO SEASON?" : "END THIS GAME?") : "GAME PAUSED",
      x + 12,
      top + 18,
      10,
      white,
      "center",
    );
    actionButton("RESUME", x - 92, top + 41, 184, 32, pause, true);
    if (exit) {
      actionButton("CONFIRM EXIT", x - 92, top + 81, 184, 32, g.road ? () => leaveRoad(false) : goMenu);
      return;
    }
    actionButton("CONTROLS", x - 92, top + 79, 89, 28, help);
    actionButton(
      sound ? "SOUND ON" : "SOUND OFF",
      x + 3,
      top + 79,
      89,
      28,
      toggleSound,
    );
    if (saved) actionButton("REPLAY", x - 92, top + 113, 184, 27, replay.open);
    actionButton(
      g.road ? "SAVE & EXIT" : "TEAM SELECT",
      x - 92,
      top + (saved ? 146 : 113),
      184,
      27,
      () => (overlay = "end"),
    );
  }
}
function matchReport(final) {
  bowl();
  const w = viewWidth(),
    l = -fieldPad(),
    win = Number(g.score[1] > g.score[0]),
    tie = g.score[0] === g.score[1];
  const title = final
    ? nameOf(win) + " WINS"
    : g.q === 3
      ? "HALFTIME"
      : g.q === 5
        ? "SUDDEN DEATH OT"
        : "END OF Q" + (g.q - 1);
  const col = final && !tie ? club(win).uniforms[0][2] : blue;
  rect(l, 0, w, 224, "#05142480");
  ribbon(l, 0, w, 26, shade(col, -0.37));
  rect(l, 25, w, 1, sky);
  badge(ctx, l + 24, 13, 34);
  yardText(title, 128, 14, 23, white, w - 99);
  lettering(
    final ? (g.q === 5 ? "FINAL  OT" : "FINAL") : "BFL",
    256 - l - 9,
    13,
    7,
    yellow,
    "right",
    36,
  );
  if (final && !tie)
    for (let j = 0; j < 46; j++) {
      const v = 27 + ((j * 71 + Math.floor(g.age * 0.7)) % 61);
      rect(
        l + ((j * 127 + Math.floor(g.age / 3)) % w),
        v,
        2,
        (j % 3) + 1,
        [yellow, white, col][j % 3],
      );
    }
  for (let i = 0; i < 2; i++) {
    const d = dir(i),
      edge = l + w * i;
    helmet(selected[i], edge + 32 * d, 32, 51, !!i);
    lettering(
      nameOf(i),
      edge + d * 62,
      54,
      8,
      white,
      i ? "right" : "left",
      w / 2 - 109,
    );
    lettering(club(i).abbr, edge + d * 62, 69, 6.5, sky, i ? "right" : "left");
    lettering(
      g.score[i],
      128 - d * 25,
      56,
      19,
      !tie && win === i ? yellow : white,
      "center",
      36,
    );
  }
  rect(127, 44, 2, 24, "#aac8db");
  rect(l, 87, w, 137, navy);
  const rows = [
    ["YARDS", (s) => s.yards],
    ["PASSING", (s) => s.completions + " / " + s.passes],
    ["FIRST DOWNS", (s) => s.downs],
    ["LONGEST PLAY", (s) => s.longest],
    ["TURNOVERS", (s) => s.turnovers],
  ];
  if (final && g.road) rows.unshift(["SEASON WINS", (_, i) => i ? "—" : (g.road.wins + Number(!win)) + " / 31"]);
  else if (final) rows.unshift(["SERIES WINS", (_, i) => g.series[i]]);
  else
    rows.unshift([
      "SCORING",
      (_, i) => g.points[i].slice(0, g.q - 1).join("   "),
    ]);
  rows.forEach(([label, fn], j) => {
    const y = 97 + j * 15;
    rect(l + 9, y - 7, w - 18, 14, j % 2 ? "#11283c" : "#183249");
    lettering(
      !final && !j ? "BY QUARTER" : label,
      128,
      y,
      6.8,
      !j ? yellow : "#b6cedc",
      "center",
    );
    for (let i = 0; i < 2; i++)
      lettering(
        fn(g.stats[i], i),
        128 - dir(i) * w * 0.31,
        y,
        7.5,
        white,
        "center",
        w * 0.27,
      );
  });
  if (final) {
    if (g.rival)
      lettering(
        g.rival.handle +
          " WANTS A REMATCH    /    SIM RECORD  " +
          simRecord.join("-"),
        128,
        182,
        6.2,
        sky,
        "center",
        w - 30,
      );
    if (g.road) {
      const won = g.score[0] > g.score[1];
      const champ = won && g.road.wins === 30;
      lettering(champ ? "BFL CHAMPIONS" : won ? "OPPONENT DEFEATED" : "REMATCH REQUIRED", 128, 182, 7, sky, "center");
      actionButton(champ ? "LIFT TROPHY" : "SEASON BOARD", 12, 190, 139, 25, () => leaveRoad(false), true);
      actionButton("HOME", 157, 190, 87, 25, () => leaveRoad(true));
      return;
    }
    actionButton("REMATCH", 6, 190, 78, 25, rematch, true);
    actionButton("NEXT RIVAL", 89, 190, 92, 25, nextOpponent);
    actionButton("MENU", 186, 190, 64, 25, goMenu);
  } else
    actionButton(
      g.q === 5 ? "YOU RECEIVE" : "CONTINUE",
      63,
      190,
      130,
      25,
      () => g.next(),
      true,
    );
}

function burstLabel(x, y) {
  panel(x - 39, y - 8, 78, 16, 2, yellow, black);
  yardText("BIG PLAY", x, y + 1, 17, black, 57);
  for (let s of [-1, 1])
    for (let j = 0; j < 3; j++)
      rect(
        x + s * (45 + j * 6) - 1,
        y - 3,
        3,
        6,
        (Math.floor(g.age / 4) + j) % 3 ? white : yellow,
      );
}
