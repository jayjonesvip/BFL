// Pixel silhouettes are painted at twice the field resolution.
function leather(pose, roll = 0) {
  return surface("leather:" + pose + ":" + roll, 16, 16, (c, r) => {
    const phase = roll * Math.PI / 6,
      seam = 2.9 * Math.sin(phase) - 0.6,
      a = (pose * Math.PI) / 4,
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
          Math.cos(phase) > -0.1 && Math.abs(v) < 3 &&
          (Math.abs(u - seam) < 0.57 ||
            (Math.abs(u - seam) < 1.7 &&
              Math.abs(v - Math.round(v / 2) * 2) < 0.51))
        )
          color = "#fffcec";
        if (color === "#b94d25" && Math.abs(u - seam) < .55 && Math.abs(v) > 3) color = "#903520";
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
  // Use the recorded flight frame so highlights have exactly the same spin.
  const f = g?.flight;
  const wide = mobileField && (f || (mode === "airKick" && z > 0));
  const size = wide ? 10 : 8;
  const travel = f?.n ?? g?.live ?? 0;
  const roll = f && !quietMotion.matches ? (travel * 2) % 12 : 0;
  let angle = pose ?? 2;
  if (f && !quietMotion.matches) {
    const wobble = [0, 1, 1, 0, -1, -1][travel % 6];
    angle += wobble * (f.tip ? .36 : .085);
  }
  const bounce = !f && z < 2 && (g?.loose || (mode === "dead" && g?.passBounce));
  const squash = bounce && z > 0 && !quietMotion.matches ? 1 : 0;
  const top = Math.floor(y - z) - size / 2;
  if (pose !== null && !wide && !f && !squash) return spinningBall(x, y - z, angle);
  ctx.drawImage(leather(angle, roll), Math.floor(x) - size / 2,
    (wide ? Math.max(36, top) : top) + squash, size, size - squash);
}
const carrierInk = "#ffca4b", defenderInk = "#59efdc", ballInk = "#ff5463";
// The pointed end stays anchored while the crest expands on a change of possession.
function drawShield(x, y, color, num, pop = 0) {
  const bright = color === carrierInk ? "#fff2a1" : color === defenderInk ? "#c7fff5" : "#ffb8c2";
  const dark = color === carrierInk ? "#bf6711" : color === defenderInk ? "#05878a" : "#b62d49";
  const scale = (0.94 + pop * 0.14) * (mobileField ? 1.1 : 1) / 4;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  function crest(tip, w, h, fill) {
    const top = tip - h, side = tip - h * 0.35;
    ctx.beginPath();
    ctx.moveTo(0, tip);
    ctx.lineTo(-w, side);
    ctx.lineTo(-w, top + 5);
    ctx.lineTo(-w + 5, top);
    ctx.lineTo(w - 5, top);
    ctx.lineTo(w, top + 5);
    ctx.lineTo(w, side);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  crest(3, 33, 65, "#00101c84");
  crest(0, 33, 65, "#020b1a");
  crest(-4, 30, 58, dark);
  crest(-8, 30, 54, color);
  crest(-14, 25, 43, "#0c233c");
  rect(-20, -62, 40, 2, bright);
  ctx.fillStyle = "#183653";
  ctx.beginPath();
  ctx.moveTo(-24, -40);
  ctx.lineTo(-24, -52);
  ctx.lineTo(-20, -56);
  ctx.lineTo(20, -56);
  ctx.lineTo(24, -52);
  ctx.lineTo(24, -48);
  ctx.fill();
  ctx.font = "31px Anton";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillStyle = "#000b18";
  ctx.fillText(num, 0, -33, 44);
  ctx.fillStyle = white;
  ctx.fillText(num, 0, -35, 44);
  if (pop > 0.12) {
    ctx.globalAlpha *= pop;
    for (const s of [-1, 1]) {
      rect((39 + (1 - pop) * 12) * s - 5, -40, 10, 4, bright);
      rect(35 * s - 2, -57, 5, 5, color);
    }
  }
  ctx.restore();
}
function playerShields(cam, carrier, defender) {
  const pad = fieldPad(), size = mobileField ? 1.1 : 1;
  const zoom = runZoom(), inset = 1 - 1 / zoom;
  const left = -pad + (runCamera.x + pad) * inset + 10 * size;
  const right = left + viewWidth() / zoom - 20 * size;
  const top = (2 - fieldInset()) / zoom +
    runCamera.y * inset + 18 * size;
  const age = g.shieldAt == null ? -1 : g.frame - g.shieldAt;
  const pop = !quietMotion.matches && mode === "live" && age >= 0 && age < 16
    ? Math.sin(Math.PI * age / 16) : 0;
  function position(a, color) {
    const lift = g.highCatch?.a === a ? g.highCatch.lift : jumpHeight(a);
    const anchor = clamp(a.x - cam, left, right), tip = 47 + a.y - lift - 19;
    // A high catch on the top sideline can put a crest above the visible field.
    // Move it beside the helmet before testing for a collision with another crest.
    const offset = clamp((top - tip) * 3, 0, 16);
    const x = anchor < 128 ? anchor + offset : anchor - offset;
    return { x, y: Math.max(tip, top), color, num: a.p.num, anchor, tip };
  }
  const runner = carrier && position(carrier, playing(carrier.i) ? carrierInk : ballInk);
  const player = defender && playing(defender.i) && position(defender, defenderInk);
  if (runner && player) {
    // Spread the numbers at contact, keeping the links tied to the two helmets.
    const [a, b] = player.x <= runner.x ? [player, runner] : [runner, player];
    const spacing = 19 * size;
    const overlap = spacing - (b.x - a.x);
    const vertical = Math.abs(b.y - a.y) / size;
    if (overlap > 0 && vertical < 23) {
      const shift = overlap * 0.5 * clamp((23 - vertical) / 5, 0, 1);
      const gap = b.x - a.x + 2 * shift;
      a.x = clamp(a.x - shift, left, right - gap);
      b.x = a.x + gap;
      const lift = Math.min(4, shift * 0.8, a.y - top, b.y - top);
      a.y -= lift;
      b.y -= lift;
    }
  }
  for (const mark of [runner, player]) {
    if (!mark) continue;
    if (Math.abs(mark.x - mark.anchor) > 0.5) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(mark.anchor, mark.tip);
      ctx.lineTo(mark.x, mark.y - 1);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = black;
      ctx.stroke();
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = mark.color;
      ctx.stroke();
      ctx.restore();
    }
    drawShield(mark.x, mark.y, mark.color, mark.num, mark === runner ? pop : 0);
  }
}
// A loose ball and the field goal aim point have no player number.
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
function broadcastPlate(x, y, w, h, fill, lean = 5) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x + lean, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - lean, y + h);
  ctx.lineTo(x, y + h);
  ctx.fill();
}
function teamPlate(side, x, y, w, h) {
  const primary = club(side).uniforms[0][2];
  const fill = ctx.createLinearGradient(x, y, x + w, y + h);
  fill.addColorStop(0, shade(primary, -0.35));
  fill.addColorStop(0.6, shade(primary, 0.05));
  fill.addColorStop(1, shade(primary, -0.42));
  broadcastPlate(x, y, w, h, fill);
  for (let j = 0; j < 3; j++)
    broadcastPlate(x + w - 23 + j * 5, y, 8, h, "#ffffff16");
  rect(x + 5, y, w - 5, 1, "#ffffff44");
}
// Full-width broadcast strip. Coordinates use the wide field's 398-unit
// grid, with a shorter version for phones, classic view and recorded clips.
function gameBar(top = 212, h = scoreBarHeight()) {
  const w = viewWidth();
  // Keep helmets round even when a replay uses a shorter canvas.
  const artScale = (w / 398) / (h / 21);
  const centerY = 10.5 / artScale;
  const gold = "#ffce52", ink = "#071322", pale = "#bdd9ea";
  const kick = mode === "kick" || mode === "airKick";
  const msg = g.loose ? "FUMBLE"
    : g.fumbleReturn ? "FUMBLE RET"
    : kick ? { kickoff: "KICKOFF", punt: "PUNT", fg: "FIELD GOAL", pat: "PAT" }[g.kind]
    : g.returning ? (g.pickReturn ? "INT RETURN" : g.kind === "punt" ? "PUNT RET" : "KICK RET")
    : downAndDistance();
  const dist = yard(g.spot, g.off);
  const spot = dist === 50 ? "MIDFIELD"
    : (dist > 50 ? "OPP " : "OWN ") + Math.round(Math.min(dist, 100 - dist));

  function text(s, x, size, color, limit) {
    lettering(s, x, 10, size, color, "center", limit);
  }
  ctx.save();
  ctx.translate(128, top);
  ctx.scale(w / 398, h / 21);
  rect(-199, 0, 398, 21, ink);
  ctx.save();
  ctx.scale(1, artScale);
  badge(ctx, -179, centerY, 34);
  ctx.restore();
  for (let i = 0; i < 2; i++) {
    const x = -158 + i * 83, team = club(i);
    teamPlate(i, x, 0, 85, 21);
    ctx.save();
    ctx.scale(1, artScale);
    helmet(selected[i], x + 14, centerY - 11, 22);
    ctx.restore();
    if (i && g.rival) {
      lettering(team.abbr, x + 39, 6, 7, white, "center", 24);
      lettering(g.rival.handle, x + 39, 15, 5, white, "center", 28);
    } else text(team.abbr, x + 39, 9.2, white, 25);
    text(g.score[i], x + 67, 13, white, 21);
    if (i === g.off) {
      rect(x + 4, 19, 74, 1.5, gold);
      arrow(x + 26, 10, 1, gold, 2.3);
    }
  }
  text(g.q === 5 ? "OT" : "Q" + g.q, 25, 8, pale, 20);
  text(clock(), 57, 11.4, white, 34);
  rect(82, 4, 1, 13, "#315269");
  text(spot, 103, 7, pale, 33);
  broadcastPlate(123, 0, 76, 21, gold);
  text(msg, 161, 10, ink, 64);
  ctx.restore();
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
  if (overlay === "trickHelp") {
    panel(x - 115, y - 95, 230, 190, 5, navy, "#75588f");
    ribbon(x - 112, y - 92, 224, 26, "#35254e");
    badge(ctx, x - 90, y - 79, 32);
    lettering("UNLOCK TRICK PLAYS", x, y - 79, 11, white, "center");
    bookChevrons(x + 89, y - 79, trickInk);
    lettering("EARN ONE TRICK PLAY EACH TIME YOU", x, y - 54, 8, trickInk, "center");
    const ways = [
      "Sack the quarterback",
      "Intercept a pass",
      "Recover an opponent’s fumble",
      "Return a kickoff or punt for a TD",
    ];
    ways.forEach((label, i) => {
      const row = y - 34 + i * 18;
      rect(x - 105, row - 8, 210, 17, i % 2 ? "#102840" : "#142f45");
      lettering("+1", x - 90, row, 9, trickInk, "center");
      lettering(label, x - 74, row, 9, white);
    });
    lettering("Bank as many as you like this game.", x, y + 39, 7.5, sky, "center");
    lettering("Each trick play costs one at the snap.", x, y + 51, 7.5, white, "center");
    actionButton("GOT IT", x - 76, y + 62, 152, 25, () => (overlay = ""), true);
  } else if (overlay === "help") {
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
        : "X  RUN     Z  PASS     3  TRICKS     4  KICKS     1–8  PLAY     ESC  BACK",
      x,
      y + 51,
      7,
      sky,
      "center",
      250,
    );
    lettering(
      touch
        ? "REPLAY AND SOUND ARE ON THE PLAY SCREEN"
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
    panel(x - 93, y - 34, 186, 68, 5, navy, "#39647c");
    lettering("GAME PAUSED", x, y - 17, 10, white, "center");
    actionButton("RESUME", x - 81, y - 2, 162, 27, pause, true);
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
  yardText(title, 128, 14, 23, white, w - 150);
  actionButton("PLAYER STATS", l + w - 70, 3, 65, 20, showGamePlayers);
  if (final)
    lettering(g.q === 5 ? "FINAL  OT" : "FINAL", 128, 35, 6.5, yellow, "center");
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
      lettering(champ ? "BFL CHAMPIONS" : won ? "OPPONENT DEFEATED" : g.road.wins === 30 ? "ONE OPPONENT LEFT" : "REMATCH OR DRAW AGAIN", 128, 182, 7, sky, "center");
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
