const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  filmRoom = $("#film"),
  main = $("main");
let ctx = canvas.getContext("2d");
let density = 1,
  logicalWidth = 352,
  logicalHeight = 256;
const viewWidth = () => logicalWidth,
  viewHeight = () => logicalHeight;
// Match the displayed device pixels without changing game or hit-test coordinates.
let sizeDirty = true,
  lastDpr = 0;
new ResizeObserver(() => {
  sizeDirty = true;
}).observe(canvas);
function fitDisplay(width, height) {
  const dpr = window.devicePixelRatio || 1;
  if (
    sizeDirty ||
    logicalWidth !== width ||
    logicalHeight !== height ||
    lastDpr !== dpr
  ) {
    const box = canvas.getBoundingClientRect();
    // Round both edges just as the compositor does, including fractional zoom.
    const physicalWidth =
      Math.round(box.right * dpr) - Math.round(box.left * dpr);
    const physicalHeight =
      Math.round(box.bottom * dpr) - Math.round(box.top * dpr);
    const pixels = clamp(physicalWidth, 2 * width, 6 * width);
    const rows =
      physicalWidth === pixels
        ? physicalHeight
        : Math.round((pixels * height) / width);
    if (pixels && rows && (canvas.width !== pixels || canvas.height !== rows)) {
      canvas.width = pixels;
      canvas.height = rows;
      mouse = [-1, -1];
    }
    logicalWidth = width;
    logicalHeight = height;
    density = canvas.width / width;
    lastDpr = dpr;
    sizeDirty = false;
  }
  ctx.setTransform(density, 0, 0, canvas.height / height, 0, 0);
  ctx.imageSmoothingEnabled = false;
}
const white = "#fffdf5",
  yellow = "#ffcb54",
  sky = "#5fe9d3",
  navy = "#0a1b30",
  blue = "#125275",
  red = "#f04449",
  black = "#06111d";
let hits = [],
  mouse = [-1, -1],
  helpBack = "",
  sound = true,
  ac,
  hoverPlay = -1;
function tone(kind) {
  if (!sound || !ac || document.hidden || overlay) return;
  if (
    kind === "start" &&
    $("#music-enabled")?.checked &&
    Number($("#music-level")?.value)
  )
    return;
  soundtrack.effect(kind);
}
function unlock() {
  if (sound && window.AudioContext) {
    ac = ac || new AudioContext();
    if (ac.state === "suspended") ac.resume();
  }
}
function rect(x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
}
function box(x, y, w, h, col, stroke = white) {
  rect(x, y, w, h, stroke);
  rect(x + 1, y + 1, w - 2, h - 2, col);
}
function inside(x, y, w, h) {
  return mouse[0] >= x && mouse[0] < x + w && mouse[1] >= y && mouse[1] < y + h;
}
function hit(x, y, w, h, act) {
  // The field uses the original 256-pixel center as its coordinate space.
  if (BFL_DATA.modern && g) x += ctx.getTransform().e / density;
  if (mobileField) y -= fieldCrop;
  hits.push({ x, y, w, h, act });
  return inside(x, y, w, h);
}
const center = (s, x, y, c, z) => txt(s, x, y, c, "center", z);
function arrow(x, y, d, col, size = 5) {
  for (let i = 0; i < size; i++)
    rect(x + i * d, y - size + 1 + i, 1, 2 * (size - i) - 1, col);
}
function star(x, y, col) {
  for (let [i, v] of [8, 8, 28, 127, 62, 28, 54, 34].entries())
    for (let j = 0; j < 7; j++) if ((v >> j) & 1) rect(x + j, y + i, 1, 1, col);
}
function button(s, x, y, w, act, c = blue, fg = white, h = 18) {
  let over = hit(x, y, w, h, act);
  rect(x + 1, y + 2, w, h, black);
  box(x, y, w, h, over ? "#3877e6" : c, over ? white : sky);
  center(s, x + w / 2, y + Math.floor((h - 8) / 2), over ? white : fg);
}
function goMenu() {
  phase("menu");
  gameOnScreen = null;
  g = null;
  leaveGameFullscreen();
  overlay = "";
  side = 0;
  held.clear();
  menuCursor = 0;
}
// Only explicit picks replace the default matchup, never Shuffle or Next Opponent.
function setTeam(i, team) {
  selected[i] = team;
  saveSetting(i === 0 ? "homeTeam" : "opponent", teams[team].abbr);
}
function change(i, delta) {
  side = i;
  let team = selected[i];
  do {
    team = (team + teams.length + delta) % teams.length;
  } while (team === selected[1 - i]);
  setTeam(i, team);
  tone("tap");
}
function listOpen(i) {
  side = i;
  menuCursor = selected[i];
  mode = "list";
  tone("tap");
}
function selectTeam(n) {
  if (n === selected[1 - side]) return;
  setTeam(side, n);
  mode = "menu";
  tone("tap");
}
function changeTime() {
  setQuarterLength({ 1: 2, 2: 5, 5: 1 }[quarters]);
  tone("tap");
}
function menu() {
  lobby();
  for (let i = 0; i < 2; i++) {
    let t = club(i),
      x = i ? 265 : 87,
      active = side === i,
      hover = hit(x - 77, 50, 154, 143, () => listOpen(i));
    rect(x - 41, 142, 82, 4, "#055031");
    rect(x - 30, 146, 60, 2, "#055031");
    lettering(
      i ? "COMPUTER   /   VISITOR" : "YOU   /   HOME",
      x,
      58,
      7.6,
      active || hover ? yellow : white,
      "center",
      116,
    );
    helmet(selected[i], x, 65, 82, !!i);
    for (let d of [-1, 1]) {
      const xx = x + d * 55,
        over = hit(xx - 14, 65, 28, 45, () => change(i, d));
      panel(
        xx - 10,
        73,
        20,
        26,
        4,
        over ? "#23546c" : "#071829ec",
        over ? white : "#789bab",
      );
      arrow(xx - d * 3, 86, d, over ? white : yellow, 8);
    }
    const edge = hover ? white : active ? yellow : sky;
    panel(x - 77, 150, 154, 44, 4, "#041122");
    panel(x - 77, 148, 154, 43, 4, hover ? "#204960" : "#102942", edge);
    ribbon(x - 75, 150, 150, 24, shade(t.uniforms[0][2], -0.38));
    lettering(t.name, x, 162, 12.5, white, "center", 141);
    rect(x - 75, 174, 150, 1, "#ffffff38");
    lettering(
      i ? "CHANGE OPPONENT" : "CHANGE TEAM",
      x - 6,
      182.5,
      8,
      edge,
      "center",
      116,
    );
    const caret = x + 58;
    for (let j = 0; j < 4; j++) rect(caret + j, 181 + j, 7 - 2 * j, 1, edge);
  }
  panel(155, 75, 42, 22, 4, black, "#53748e");
  yardText("VS", 176, 87, 24, yellow, 32);
  rect(14, 196, 324, 1, "#34509e");
  arcadeMenu();
  updateMatchupArt();
}
function list() {
  exhibitionBackdrop(true);
  center(side ? "SELECT OPPONENT" : "SELECT YOUR TEAM", 176, 10, white);
  const cols = teams.length / 4,
    w = cols === 8 ? 42 : 48;
  teams.forEach((t, i) => {
    let x = 8 + (i % cols) * w,
      y = 27 + Math.floor(i / cols) * 47,
      blocked = i === selected[1 - side],
      over = hit(x, y, w - 1, 46, () => selectTeam(i));
    box(
      x,
      y,
      w - 1,
      46,
      i === menuCursor ? blue : "#12283f",
      i === menuCursor ? yellow : over ? white : "#28495e",
    );
    ribbon(x + 1, y + 1, w - 3, 31, shade(t.uniforms[0][2], -0.54));
    rect(x + 1, y + 31, w - 3, 1, shade(t.uniforms[0][2], 0.36));
    helmet(i, x + w / 2, y + 2, 32, false);
    center(t.abbr, x + w / 2, y + 35, blocked ? red : white);
    if (blocked) {
      rect(x + 1, y + 1, w - 3, 44, "#040819bb");
      center(side ? "YOU" : "CPU", x + w / 2, y + 20, yellow);
    }
  });
  let t = teams[menuCursor];
  center(t.name, 176, 222, yellow);
  center(
    "QB " +
      last(t.players[0]).slice(0, 12) +
      "  RB " +
      last(t.players[2]).slice(0, 12),
    146,
    239,
    white,
  );
  button("BACK", 290, 233, 54, () => (mode = "menu"));
}
// Extra pixels reveal field on both sides without changing the simulation,
// the original camera track or the size of any sprite.
function fieldPad() {
  return BFL_DATA.modern && g ? (viewWidth() - 256) / 2 : 0;
}
function fieldCam() {
  const pad = fieldPad();
  return clamp(Math.round(g.cam), -160 + pad, 704 - pad);
}
function scoreboard() {
  if (mode === "call" || mode === "break" || mode === "final") return;
  if (!mobileField) return gameBar();
  ctx.save();
  ctx.translate(0, fieldCrop);
  ctx.scale(1, scoreScale);
  gameBar();
  ctx.restore();
}
function field() {
  let cam = fieldCam();
  paintField(cam);
  if (!g.returning && mode !== "kick" && mode !== "airKick") {
    for (const spot of [g.snapX, g.line]) {
      const x = Math.round(spot) - cam;
      for (let j = 0; j < 5; j++) {
        rect(
          x - 4 + j,
          40 + j,
          9 - 2 * j,
          1,
          spot === g.line ? yellow : "#65c4ff",
        );
        rect(
          x - 4 + j,
          210 - j,
          9 - 2 * j,
          1,
          spot === g.line ? yellow : "#65c4ff",
        );
      }
    }
  }
  rect(-fieldPad(), 212, viewWidth(), 12, navy);
}
function sprite(a, x, y, stance = false) {
  let moving = Math.abs(a.dx) + Math.abs(a.dy) > 0.01,
    frame = (((a.anim ?? ticks) / 5) | 0) % 6,
    flip = a.f > 0;
  drawAthlete(a, x, y, stance, moving, frame);
}
// Derive rotation from the recorded time since foot contact, including
// across camera cuts. The uprights and overhead views mirror the whole scene.
function kickPose(direction = 1) {
  if (g.kind === "punt" && g.age < puntContact) return 2;
  const elapsed =
    g.age - (goalKick() ? goalContact : g.kind === "punt" ? puntContact : 0);
  return (direction * (elapsed >> 2)) & 3;
}
function drawPlayers(cam, stance) {
  const pad = fieldPad();
  if (BFL_DATA.modern && !stance) turf(cam);
  for (let a of [...g.actors].sort((a, b) => a.y - b.y))
    if (a.x - cam > -12 - pad && a.x - cam < 268 + pad)
      sprite(a, a.x - cam, 47 + a.y, stance);
  if (BFL_DATA.modern && !stance) turf(cam, true);
}
function coveringKick() {
  return (
    BFL_DATA.modern &&
    (g?.kind === "kickoff" || g?.kind === "punt") &&
    playing(g.kicker) &&
    (mode === "airKick" || (mode === "live" && kickReturn()))
  );
}
function defendingPlay() {
  return (
    BFL_DATA.modern &&
    mode === "live" &&
    (!g.returning || g.pickReturn || g.fumbleReturn) &&
    playing(1 - g.off)
  );
}
function defenseActions(d) {
  if (mode === "airKick") return ["SWITCH", "NEAREST"];
  if (g.grab) return [g.grab.a === d ? "TACKLE" : "", ""];
  if (d.lock) return ["SHED", ""];
  if (g.flight || g.loose || g.hitStick || !canCover(d)) return ["", ""];
  return [canHitStick(d) ? "HIT STICK" : "", "DIVE"];
}
function coverageBar(d) {
  const pad = fieldPad();
  const [x, z] = defenseActions(d);
  const action = x === "TACKLE" || x === "SHED"
    ? "TAP X " + x
    : x
      ? "X " + x + (z ? "   Z " + z : "")
      : z ? "Z " + z : g.hitStick ? "HIT STICK" : "";
  const name = last(d.p);
  rect(-pad, 212, 36, 12, "#143546");
  rect(-pad, 212, 1, 12, sky);
  txt(name, 4 - pad, 214, sky);
  txt(action, 252 + pad, 214, yellow, "right");
}
function defenderClicks(cam) {
  if (overlay || g.grab) return;
  for (const player of defenders()) {
    if (!canCover(player)) continue;
    hit(player.x - cam - 7, 47 + player.y - 16, 15, 19, () => {
      if (mode !== "ready" && mode !== "airKick") return;
      g.chosen = player.k;
      if (mode === "ready") g.snapAt = g.age + 90;
      g.coverageCycle = [];
      tone("tap");
    });
  }
}
// Advance on simulation ticks so extra renders from touch input can't speed up the zoom.
const runCamera = { ticks: 0, x: 128, y: 120 };
const zoomFrames = 40;
function updateRunCamera(first) {
  const cam = runCamera;
  if (first || !mobile.matches || !landscape.matches || quietMotion.matches ||
      (mode !== "live" && mode !== "dead")) {
    cam.ticks = 0;
    return;
  }
  const c = g.carrier;
  const running = mode === "live" && c && !g.loose && !g.pass && !g.flight &&
    !g.transfer && (c === g.runner || g.completed || g.returning || g.recoveredAt != null);
  if (running) {
    // Bias the pivot downfield to preserve space ahead of the runner.
    const rate = cam.ticks ? 0.09 : 1;
    cam.x += (clamp(c.x - fieldCam() + dir(c.i) * 32, 26, 230) - cam.x) * rate;
    cam.y += (clamp(47 + c.y - 5, 41, 202) - cam.y) * rate;
  }
  cam.ticks = clamp(cam.ticks + (running ? 1 : -1), 0, zoomFrames);
}
function runZoom() {
  if (!mobileField || quietMotion.matches || (mode !== "live" && mode !== "dead")) return 1;
  const t = runCamera.ticks / zoomFrames;
  return 1 + 0.12 * t * t * (3 - 2 * t);
}
function onField() {
  const zoom = runZoom();
  if (zoom === 1) return drawFieldAction();
  ctx.save();
  ctx.translate(runCamera.x, runCamera.y);
  ctx.scale(zoom, zoom);
  ctx.translate(-runCamera.x, -runCamera.y);
  drawFieldAction();
  ctx.restore();
}
function drawFieldAction(showControls = true) {
  field();
  let cam = fieldCam(),
    pad = fieldPad(),
    d = defenders()[g.chosen],
    c = g.carrier;
  let stance = mode === "ready";
  const trackBall =
    BFL_DATA.modern && playing(1 - g.off) && (stance || mode === "live");
  let f = g.flight;
  if (f && f.toY >= 0 && f.toY <= 160) {
    const x = f.toX - cam,
      y = 47 + f.toY;
    for (let j = -4; j <= 4; j++) {
      rect(x + j - 1, y + j, 3, 1, "#ff784c");
      rect(x - j - 1, y + j, 3, 1, "#ff784c");
    }
  }
  if (stance && playing(g.off)) drawPlayRoutes(cam);
  drawPlayers(cam, stance);
  if (f) {
    if (BFL_DATA.modern) passTrail(cam);
    const [x, height] = visiblePass(f);
    ball(x - cam, 47 + f.y, height, false, f.pose ?? null);
  } else if (mode === "dead" && g.passBounce) {
    const frames = g.passBounce,
      n = Math.min(g.age, frames.length - 1);
    const b = frames[n],
      x = b.x - cam,
      y = 47 + b.y;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-pad, 21, viewWidth(), 191);
    ctx.clip();
    for (let j = 0; j < 6 && j <= n; j++) {
      const contact = frames[n - j];
      if (
        !contact.touch ||
        contact.touch > 3 ||
        contact.y < 0 ||
        contact.y > 160
      )
        continue;
      for (let k = -1; k <= 1; k += 2) {
        rect(
          contact.x - cam + k * (3 + j),
          48 + contact.y - Math.sin(j * 0.55) * 3,
          1.5,
          1,
          "#b0df70",
        );
        rect(
          contact.x - cam + k * (2 + j * 0.7),
          49 + contact.y,
          1,
          1,
          "#d29b50",
        );
      }
    }
    // A dropped high pass continues from the gloves into the first bounce.
    const drop = g.highCatch?.ballZ != null ? Math.max(0, 1 - n / 5) : 0;
    const dx = drop ? g.highCatch.ballX - frames[0].x : 0;
    const dz = drop ? g.highCatch.ballZ - frames[0].z : 0;
    ball(x + dx * drop, y, b.z + dz * drop, false, b.pose);
    ctx.restore();
  } else if (g.transfer) {
    const { a, b, n, t } = g.transfer,
      u = n / t,
      x = a.x + (b.x - a.x) * u - cam,
      y = 47 + a.y + (b.y - a.y) * u;
    ball(x, y, 5 + 5 * Math.sin(u * Math.PI));
  } else if (g.loose) {
    const b = g.loose;
    ball(b.x - cam, 47 + b.y, b.z, false, b.pose);
    if (trackBall && b.hops === 4) ballPointer(b.x - cam, 47 + b.y - 6, cam);
    if (mode === "live") {
      const x = clamp(b.x - cam, 26 - pad, 230 + pad),
        y = b.y < 44 ? 47 + b.y + 18 : 47 + b.y - (trackBall ? 40 : 31);
      panel(x - 24, y - 6, 48, 12, 2, black, yellow);
      yardText("FUMBLE!", x, y + 1, 13, yellow, 43);
      lettering(
        "LOOSE BALL   /   BOTH TEAMS CAN RECOVER",
        128,
        218,
        6.5,
        yellow,
        "center",
        245,
      );
    }
    return;
  } else if (c && g.highCatch?.a === c && !g.impact) {
    const { pose, lift, side, catchX, catchY, age } = g.highCatch;
    const [dx, height] = [[5, 14], [5, 12], [5, 8], [4, 5]][pose - 56];
    const blend = catchY == null ? 0 : clamp((2 - age) / 3, 0, 1);
    const x = c.x + side * dx, y = c.y - lift - height;
    ball(x - cam + ((catchX ?? x) - x) * blend, 47 + c.y,
      lift + height + (y - (catchY ?? y)) * blend, true);
    if (trackBall) ballPointer(c.x - cam, 47 + c.y - lift - 18, cam);
  } else if (c) {
    let tossing = g.shotgun && g.exchange > 0 && g.live < g.exchange;
    let u = stance
      ? 0
      : tossing
        ? clamp((g.live - 3) / (g.exchange - 3), 0, 1)
        : g.exchange
          ? Math.min(1, g.live / g.exchange)
          : 1;
    const cocked = BFL_DATA.modern && c === g.qb && g.release && !c.fall;
    const react = tacklePose(c);
    if (g.carryMove?.kind === "dive") ctx.save();
    if (g.carryMove?.kind === "dive")
      ctx.translate(c.f * 4, 1 - 4 * Math.sin((Math.PI * g.carryMove.n) / 15));
    if (react) {
      ctx.save();
      ctx.translate(react.x, react.y - react.z);
    }
    const x = g.snapX + (c.x - g.snapX) * u - cam,
      y = 47 + g.hash + (c.y - g.hash) * u;
    ball(
      x + (tossing ? 0 : (cocked ? -5 : 4) * c.f) * u,
      y,
      tossing
        ? 5 + 28 * u * (1 - u)
        : (cocked ? 12 : BFL_DATA.modern && c.fall ? 1 : 5) * u,
      !stance && !tossing && u === 1,
    );
    if (trackBall && !tossing) ballPointer(x, y - (cocked ? 18 : 16), cam);
    if (react) ctx.restore();
    if (g.carryMove?.kind === "dive") ctx.restore();
  }
  if (!showControls) return;
  if (mode !== "dead") {
    if (c && !g.flight && playing(c.i))
      marker(c.x - cam, 47 + c.y - (g.highCatch ? g.highCatch.lift + 4 : 0), yellow);
    if (d && playing(d.i)) marker(d.x - cam, 47 + d.y, sky);
    if (!mobileField && stance && playing(1 - g.off))
      lettering(coverages[g.coverage].name, 128, 218, 6.6, sky, "center");
    const defending = coveringKick() || defendingPlay();
    if (stance && playing(1 - g.off)) defenderClicks(cam);
    if (f?.tip) {
      if (mobileField) return;
      rect(-pad, 209, viewWidth(), 15, black);
      rect(90, 209, 76, 15, yellow);
      lettering("LIVE TIP!", 128, 216, 8, black, "center");
      if (defending) coverageBar(d);
      else lettering("RUN AFTER CATCH", 4 - pad, 216, 6.5, white);
      return;
    }
    if (g.pass && playing(g.off) && g.targets?.length) {
      const target = g.flight?.a || g.send || g.targets[g.target];
      routePointer(target, cam);
      if (mobileField) return;
      rect(-pad, 209, viewWidth(), 15, black);
      const targetColor = receiverInk;
      rect(-pad, 209, 44, 15, "#163244");
      rect(-pad, 209, 1, 15, targetColor);
      txt("TO " + last(target.p), 4 - pad, 213, targetColor);
      if (defending) {
        const name = last(d.p);
        txt(name.slice(0, pad < 30 ? 9 : 13), 131 + pad, 213, sky, "right");
      }
      txt(
        stance
          ? "X SNAP   Z NEXT"
          : g.flight
            ? "IN AIR"
            : g.pending || g.release
              ? "LOCKED"
              : "X THROW   Z NEXT",
        252 + pad,
        213,
        white,
        "right",
      );
      return;
    }
    if (defending) {
      if (!mobileField) coverageBar(d);
      return;
    }
    const previewRun = stance && playing(g.off) && !g.pass;
    if (previewRun) {
      routePointer(g.runner, cam, runInk);
      txt("RUN " + last(g.runner.p), 4 - pad, 214, runInk);
    } else {
      const a = playing(g.off) ? c : d;
      if (a) txt(last(a.p), 4 - pad, 214, white);
    }
    const key = "X";
    let hint = stance
      ? playing(g.off)
        ? key + " SNAP"
        : "X/Z SWITCH"
      : g.grab || (d?.lock && playing(d.i))
        ? "TAP " + key
        : !playing(g.off)
          ? "X HIT STICK   Z DIVE"
          : g.carryMove
            ? g.carryMove.kind === "dive"
              ? "DIVE"
              : "TRUCK"
            : canCarryMove()
              ? g.live < g.truckReady
                ? "Z DIVE"
                : "X TRUCK   Z DIVE"
              : "";
    txt(hint, 252 + pad, 214, yellow, "right");
  }
}
function goalApproach() {
  const i = g.kicker,
    s = dir(i),
    x = g.spot - fieldCam(),
    y = 47 + g.hash;
  const ready = mode === "kick",
    t = ready ? 0 : g.age,
    aim = ready ? g.meter : g.goalAim;
  const rush = clamp((t - 6) / 29, 0, 1),
    run = clamp((t - 28) / 22, 0, 1);
  field();
  const player = (side, r, offset, depth, moving = false, stance = true) => {
    sprite(
      { i: side, r, f: dir(side), dx: moving ? dir(side) : 0, dy: 0, anim: t },
      x + offset * s,
      clamp(y + depth, 52, 204),
      stance && !moving,
    );
  };
  // Six blockers, holder and kicker against six rushers and two safeties.
  for (let j = 0; j < 6; j++) {
    const lane = [-48,-30,-15,0,15,36][j], wing = j === 0 || j === 5;
    player(i, [10,15,13,12,14,16][j], (wing ? -28 : j === 3 ? -8 : -16) + rush * 9, lane, t > 5 && t < 35);
    player(1-i,defensiveSlots[j],(wing ? 36 : 12) - rush * (wing ? 32 : 10), (j - 2.5)*17,t>5 && t<35);
  }
  player(1 - i, 26, 70 - rush * 26, -15, t > 5 && t < 35);
  player(1 - i, 27, 70 - rush * 26, 15, t > 5 && t < 35);
  player(i, 0, -64, 0, false, false);
  player(i, 28, -96 + run * 30, 0, t >= 28 && t <= 55, false);
  if (t < goalContact) {
    const u = clamp(t / 32, 0, 1);
    ball(
      x - s * (6 + 55 * u),
      y,
      3 + 10 * 4 * u * (1 - u),
      false,
      BFL_DATA.modern && u === 1 ? 0 : null,
    );
    const angle = (aim - 0.5) * 1.45;
    ctx.save();
    ctx.translate(x - 64 * s, y);
    ctx.scale(s, 1);
    ctx.rotate(angle);
    for (let j = 0; j < 6; j++) {
      rect(24 - j, -j - 1, 1, 2 * j + 3, white);
      if (j > 0 && j < 5) rect(24 - j, -j + 1, 1, 2 * j - 1, blue);
    }
    ctx.restore();
  } else {
    const a = t - goalContact;
    ball(
      x + s * (-61 + a * 4),
      y + (aim - 0.5) * a,
      4 + 2.5 * a,
      false,
      BFL_DATA.modern ? kickPose(s) : null,
    );
  }
  if (ready) {
    marker(x - 64 * s, y, yellow);
    if (playing(i)) kickGauge(true);
    if (playing(i)) hit(-fieldPad(), 32, viewWidth(), 192, launch);
  }
  center(
    (g.kind === "pat"
      ? "POINT AFTER"
      : Math.round(117 - yard(g.spot, i)) + " YD FG") +
      "   " +
      last(person(i, 28)).slice(0, 10) +
      (ready && playing(i) ? "    " + "X" + "  KICK" : ""),
    128,
    214,
    white,
  );
}
function kickScreen() {
  if (goalKick()) {
    if (mode === "airKick" && g.age >= postStart) throughPosts();
    else goalApproach();
    return;
  }
  field();
  const cam = fieldCam(),
    pad = fieldPad(),
    i = g.kicker,
    s = dir(i),
    x = g.spot - cam;
  if (mode === "airKick") {
    const b = g.kickBall,
      receiver = g.actors[0],
      rx = receiver.x - cam;
    if (b.style === "ONSIDE") {
      const line = g.spot + s * 80 - cam;
      for (let y = 48; y < 205; y += 7) rect(line - 1, y, 2, 4, yellow);
      lettering(
        s * (b.x - g.spot) >= 80 ? "LIVE BALL" : "10 YDS",
        line,
        41,
        8,
        yellow,
        "center",
        50,
      );
    }
    drawPlayers(cam, false);
    if (coveringKick()) {
      const d = defenders()[g.chosen];
      marker(d.x - cam, 47 + d.y, sky);
      if (!mobileField) coverageBar(d);
      defenderClicks(cam);
    }
    if (
      b.style !== "ONSIDE" &&
      rx >= 6 - pad &&
      rx <= 250 + pad &&
      playing(receiver.i)
    )
      marker(rx, 47 + receiver.y, yellow);
    ball(
      b.x - cam,
      47 + (b.y ?? 80),
      b.z,
      false,
      BFL_DATA.modern ? kickPose(s) : null,
    );
    if (coveringKick()) return;
    const who =
      rx >= -pad && rx < 256 + pad
        ? "RETURN  " + last(receiver.p)
        : "KICKER  " + last(person(i, g.kind === "punt" ? 29 : 28));
    center(who.slice(0, 30), 128, 214, white);
    return;
  }
  if (g.kind === "punt") {
    for (let y = 49; y < 205; y += 6) rect(x, y, 1, 4, "#a0eaff9c");
    drawPlayers(cam, true);
    ball(x, 127, 0, false, 2);
  } else {
    for (let j = 0; j < unitSize; j++) {
      if(j === kickSlot) continue;
      sprite({ i, r: coverageUnit[j], f: s, dx: 0, dy: 0 }, x - 20 * s, 47 + kickLanes[j], true);
    }
    sprite({ i, r: 28, f: s, dx: 0, dy: 0 }, x - 10 * s, 127, false);
    ball(x, 127, 0, false, BFL_DATA.modern ? 0 : null);
  }
  kickGauge(false);
  if (playing(i)) hit(-pad, 32, viewWidth(), 192, launch);
  center(
    playing(i)
      ? g.kind === "kickoff"
        ? touchLayout.matches
          ? "TAP X   ONSIDE · SQUIB · DEEP"
          : "X / CLICK   ONSIDE · SQUIB · DEEP"
        : touchLayout.matches
          ? "TAP X WHEN THE METER IS FULL"
          : "X OR CLICK WHEN THE METER IS FULL"
      : "GET READY TO RETURN",
    128,
    214,
    white,
  );
}
// Only touch-first devices switch orientation between the menu and the game.
const mobile = matchMedia("(pointer: coarse)");
const compactField = matchMedia("(pointer: coarse), (orientation: portrait) and (max-width: 720px)");
const landscape = matchMedia("(orientation: landscape)");
// Keep simulation coordinates intact. The phone view omits 20 units of
// grandstand and 13 units of footer, leaving both sidelines in frame.
const fieldCrop = 20, scoreScale = 0.745;
let mobileField = false;
function useMobileField() {
  if (!mobile.matches || !landscape.matches || !g || overlay) return false;
  if (mode === "airKick") return !goalKick() || g.age < postStart;
  if (mode === "dead") return !playCutaway(false);
  return mode === "ready" || mode === "live" || mode === "kick";
}
function needsRotation() {
  return !filmRoom.open && !$("#reel").open && mobile.matches && landscape.matches !== !!g;
}
let wideField = true;
const touchLayout = matchMedia("(pointer:coarse), (max-width:720px)");
if (BFL_DATA.modern) {
  const toggle = $("#aspect");
  let preferredWide = readSetting("field") !== "4:3";
  function showAspect() {
    wideField = preferredWide && !compactField.matches;
    toggle.hidden = false;
    toggle.textContent = wideField ? "16:9" : "4:3";
    toggle.title = "Switch gameplay to " + (wideField ? "4:3" : "16:9");
    toggle.setAttribute(
      "aria-label",
      "Field view " + toggle.textContent + ". " + toggle.title,
    );
    main.classList.toggle("wide", wideField);
    main.classList.toggle("classic", !wideField);
  }
  compactField.addEventListener("change", showAspect);
  showAspect();
  toggle.onclick = () => {
    preferredWide = !preferredWide;
    showAspect();
    saveSetting("field", preferredWide ? "16:9" : "4:3");
  };
}
const statTable = $("#game-stats table");
const statRows = Array.from(statTable.tBodies[0].rows, (row) => {
  for (const cell of row.querySelectorAll("td"))
    cell.dataset.stat = statTable.tHead.rows[0].cells[cell.cellIndex].textContent;
  return { row, team: null, rushing: null, passing: null, turnovers: null };
});
function showStats() {
  for (let i = 0; i < 2; i++) {
    const view = statRows[i], team = club(i), stats = g.stats[i];
    const { row } = view, passing = stats.yards - stats.rushing;
    if (view.team !== team) {
      view.team = team;
      row.querySelector("img").src = helmetArt(selected[i]).toDataURL();
      row.querySelector("span").textContent = team.abbr;
      row.cells[0].setAttribute("aria-label", team.name);
      const color = team.uniforms[0][2];
      row.style.setProperty("--club", shade(color, -0.38));
      row.style.setProperty("--trim", shade(color, 0.35));
    }
    if (view.rushing !== stats.rushing)
      row.cells[1].textContent = view.rushing = stats.rushing;
    if (view.passing !== passing)
      row.cells[2].textContent = view.passing = passing;
    if (view.turnovers !== stats.turnovers)
      row.cells[3].textContent = view.turnovers = stats.turnovers;
  }
}
function render() {
  if (syncRotation() || atTitle) return;
  gameOnScreen = g;
  soundtrack.sync();
  mobileField = useMobileField();
  main.classList.toggle("field-view", mobileField);
  if (mobileField) showFieldInfo();
  if (g && mobile.matches) showActions();
  if (g && overlay !== "replay") showStats();
  let game = !!g,
    w = game ? (BFL_DATA.modern ? (wideField ? 398 : 298) : 256) : 352;
  main.classList.toggle("live", game);
  main.classList.toggle("options", overlay === "pause" && !touchLayout.matches);
  main.classList.toggle("wide", wideField);
  main.classList.toggle("classic", !wideField);
  fitDisplay(w, mobileField ? 191 : game ? 224 : 256);
  $("#pause").hidden = !game || mode === "final";
  const expanded = String(!!overlay && overlay !== "replay");
  if ($("#pause").getAttribute("aria-expanded") !== expanded)
    $("#pause").setAttribute("aria-expanded", expanded);
  hits = [];
  replay.update();
  if (overlay === "replay") {
    replay.draw();
    canvas.style.cursor = "default";
    return;
  }
  drawGame(false);
  if (mode === "dead" && g.reaction && g.age >= 18) reactionToast();
  if (overlay) modal();
  canvas.style.cursor = hits.some((r) => inside(r.x, r.y, r.w, r.h))
    ? "pointer"
    : "default";
  let hint =
    {
      menu: BFL_DATA.modern
        ? onlineSimEnabled
          ? "Enter VS CPU  ·  O Online Sim  ·  S Shuffle"
          : "Click a team to change it  ·  Enter Kick Off"
        : "Click a helmet to pick a team  ·  Enter to kick off",
      matching: "Local simulation  ·  Esc to cancel",
      list: "Arrow keys to browse  ·  Enter to select",
      call: g?.waiting
        ? "Waiting for play selection"
        : mode === "call" && g.callWait[g.calls[g.off] < 0 ? g.off : 1 - g.off]
          ? "Release the controls or click a play"
          : g?.bookPage === "types"
            ? g.off ? "X Run Defense  ·  Z Pass Defense" : "X Run  ·  Z Pass  ·  Right Special Teams"
            : g?.off === 0 && g.bookPage === "special"
              ? "P Punt  ·  F Field Goal  ·  Esc Back"
              : "Click a play or press 1–8",
      ready:
        game && playing(g.off)
          ? g.pass
            ? "X to snap  ·  Z to cycle receivers"
            : "X to snap  ·  Arrows to move"
          : "X or Z to switch before the snap",
      live:
        game && playing(g.off)
          ? g.grab
            ? "Tap X to break free"
            : g.flight
              ? "Hold arrows to run after the catch"
              : g.pending || g.release
                ? "Throw queued  ·  " + last(g.targets[g.target].p)
                : g.pass
                  ? "X to throw  ·  Z to cycle receivers"
                  : !g.open && !g.returning && !g.completed
                    ? "Hold arrows to run after the exchange"
                    : "Arrows to run  ·  X truck  ·  Z dive"
          : "Arrows to pursue",
      kick:
        game && playing(g.kicker)
          ? goalKick()
            ? "Press X or click when the meter reaches center"
            : "Press X or click to kick"
          : game && goalKick()
            ? "Opponent kicking"
            : "Get ready to return",
      airKick:
        game && goalKick()
          ? "Kick in flight"
          : game && g.kicker
            ? "Hold arrows to steer the return"
            : "Cover the return",
      break:
        g?.q === 3
          ? "Tap the screen or press a game key to skip halftime"
          : "Enter to continue",
      dead: "Play complete",
      final: g?.road ? "Enter season board  ·  Esc home" : BFL_DATA.modern
        ? "Enter rematch  ·  N next rival  ·  Esc menu"
        : "Enter for a new match",
    }[mode] || "H for controls   ·   Esc to pause";
  if (coveringKick() || defendingPlay()) {
    const [x, z] = defenseActions(defenders()[g.chosen]);
    if (x === "SWITCH") hint = "X to cycle  ·  Z for nearest to the landing spot";
    else if (x === "TACKLE") hint = "Tap X to tackle";
    else if (x === "SHED") hint = "Tap X to shed the block";
    else if (z === "DIVE") hint = (x ? "X for hit stick  ·  " : "") + "Z to dive";
    else if (g.grab) hint = "Tackle in progress";
  }
  if (mode === "live" && g.flight?.tip)
    hint = playing(g.off)
      ? "Live tip · Hold arrows to run after the catch"
      : "Live tip · Arrows to pursue";
  if (mode === "live" && g.loose)
    hint = "Loose ball · Hold arrows to run if your team recovers";
  if (kickPrompt()) hint = "Arrows to choose  ·  Enter to select  ·  Esc to go for it";
  if (overlay) hint = "Esc to go back";
  if ($("#hint").textContent !== hint) $("#hint").textContent = hint;
}

function drawGame(reviewing) {
  arena();
  if (mode === "matching") searchScreen();
  else if (mode === "menu") menu();
  else if (mode === "list") list();
  else {
    const pad = fieldPad();
    ctx.save();
    ctx.translate(pad, mobileField ? -fieldCrop : 0);
    rect(-pad, 0, viewWidth(), 224, navy);
    if (BFL_DATA.modern && mode === "final") matchReport(true);
    else drawPlay(reviewing);
    ctx.restore();
  }
}
function monsterTag(x, y, n) {
  const duration = 53 + extraFrames;
  if (n >= duration) return;
  ctx.save();
  ctx.translate(x, y);
  if (!quietMotion.matches) {
    const size = 1 + 0.16 * Math.max(0, 1 - n / 8);
    ctx.scale(size, size);
  }
  ctx.globalAlpha = Math.min(1, (duration - n) / 8);
  ctx.transform(1, 0, -0.12, 1, 0, 0);
  rect(-49, -9, 98, 19, black);
  rect(-47, -8, 94, 16, "#cd371c");
  rect(-47, -8, 94, 1, yellow);
  for (const d of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      rect(d * (41 + 5 * j) - 1, -5, 3, 10, j === 0 ? white : yellow);
  }
  yardText("MONSTER HIT!", 0, 2, 16, black, 74);
  yardText("MONSTER HIT!", 0, 1, 16, white, 74);
  ctx.restore();
}
// A close field camera keeps the sideline and the whole huddle in view.
function injuryScreen() {
  const { team, starter, backup } = g.injury,
    age = (g.age * 254) / injuryFrames,
    c = g.carrier;
  const towardBench = c.y < 80 ? -1 : 1;
  const cam = clamp(Math.round(c.x) - 128, -80, 624);
  paintField(cam);
  const x = clamp(c.x - cam, 72, 184),
    y = 119 - towardBench * 6;
  const group = g.actors.filter((a) => a.i === team && a !== c);
  const walk = clamp((age - 100) / 142, 0, 1);
  const actors = group.map((a, n) => {
    // Leave an opening on the sideline side for the player to walk through.
    const theta = ((n + 1) * Math.PI * 2) / unitSize;
    const gather = clamp((age - n * 2) / 37, 0, 1);
    const radius = 1 + (1 - gather) * 1.2;
    const dx = Math.sin(theta) * 60 * radius;
    return {
      p: a.p,
      x: x + dx,
      y: y + towardBench * Math.cos(theta) * 30 * radius,
      left: dx > 0,
      pose: gather < 1 ? (Math.floor(age / 5) + n) % 6 : 43,
      kneel: gather === 1,
    };
  });
  actors.push({
    p: starter,
    x: x + walk * 11,
    y: y + walk * (towardBench < 0 ? 26 - y : 232 - y),
    left: false,
    pose:
      age < 64
        ? 47
        : age < 84
          ? 43
          : age < 100
            ? 42
            : (towardBench < 0 ? 24 : 30) + (Math.floor(age / 11) % 6),
  });
  for (const a of actors.sort((a, b) => a.y - b.y)) {
    ctx.save();
    ctx.translate(Math.round(a.x), Math.round(a.y));
    ctx.scale(a.left ? -1 : 1, 1);
    rect(-11, 1, 22, 4, "#03142566");
    const art = uniformSprite(a.pose, team, a.p.num, a.left);
    if (a.kneel) {
      const kit = club(team).uniforms[uniformSide(team)];
      // Rear shin rests on the turf, front foot planted below a raised knee.
      rect(-10, 0, 10, 3, "#06111c");
      rect(-8, 0, 6, 2, kit[5]);
      rect(-5, -6, 5, 9, "#06111c");
      rect(-4, -5, 3, 7, kit[3]);
      rect(-3, -6, 11, 5, "#06111c");
      rect(-2, -5, 9, 3, kit[3]);
      rect(4, -4, 4, 7, "#06111c");
      rect(5, -3, 2, 4, kit[5]);
      rect(5, 1, 6, 2, "#06111c");
      ctx.drawImage(art, 0, 0, 48, 24, -18, -22, 36, 18);
    } else ctx.drawImage(art, -18, -23, 36, 30);
    ctx.restore();
  }
  const top = towardBench < 0 ? 173 : 32;
  panel(23, top, 210, 38, 3, navy, yellow);
  rect(30, top + 11, 14, 5, "#fc6153");
  rect(35, top + 6, 4, 15, "#fc6153");
  yardText(
    club(team).abbr + "  " + last(starter) + " INJURED",
    135,
    top + 12,
    19,
    white,
    162,
  );
  lettering(
    "OUT FOR GAME   /   REPLACED BY " + last(backup),
    128,
    top + 28,
    9,
    yellow,
    "center",
    190,
  );
  scoreboard();
}
function defenseResult() {
  return mode === "dead" && ["SACK!", "SAFETY!", "TURNOVER ON DOWNS"].includes(g.msg);
}
function stopDelay() {
  return g.passBounce ? Math.min(54, g.passBounce.length) : 10;
}
function playCutaway(reviewing) {
  if (mode !== "dead") return "";
  if (!g.carrier && goalKick()) return "kick";
  if (reviewing) return "";
  if (g.msg === "TOUCHDOWN!" && g.carrier) return "touchdown";
  if (defenseResult() && g.age >= stopDelay()) return "stop";
  return g.firstDown && g.age >= 9 ? "first" : "";
}
function drawPlay(reviewing) {
  const cut = playCutaway(reviewing);
  if (cut) {
    const pad = fieldPad(),
      w = viewWidth();
    ctx.save();
    ctx.translate(-pad, 0);
    ctx.scale(w / 398, 1);
    // Stretch just the cutaway, preserving the on-field lead-in.
    const shotTime = (start) =>
      ((g.age - start) * (104 - start)) / (resultFrames - start);
    if (cut === "kick") scoringBanner(shotTime(0) * 0.55, "kick");
    else if (cut === "stop") scoringBanner(shotTime(stopDelay()) * 0.63, "stop");
    else if (cut === "touchdown") scoringBanner(shotTime(0) * 0.6);
    else firstDownScreen(g.off, shotTime(9) / 3);
    if (g.impact?.monster) monsterTag(199, 17, ticks - g.impact.t);
    ctx.restore();
    return;
  }
  if (mode === "break" && g.q === 3) {
    drawHalftime(g);
    hit(-fieldPad(), 0, viewWidth(), 224, g.next);
    return;
  }
  if (mode === "injury") return injuryScreen();
  if (mode === "call") callScreen();
  else if (mode === "kick" || mode === "airKick") kickScreen();
  else if (mode === "final" || mode === "break") matchReport(false);
  else {
    const impact = g.impact;
    const n = impact ? ticks - impact.t : 99;
    if (mode === "dead" && n >= 0 && n < 13 && !quietMotion.matches) {
      // Shake only the field. The scoreboard and result stay fixed.
      const kick =
        [1, 0.8, -0.8, -0.55, 0.45, 0.25, -0.18, 0, 0, 0, 0.35, -0.22, 0.1][n] *
        (impact.monster ? 1.35 : impact.hard ? 1 : 0.43);
      ctx.save();
      ctx.translate(
        128 + Math.round(kick * impact.x * 3),
        112 + Math.round(kick * (impact.y - 1) * 1.5),
      );
      const zoom = 1 + 0.03 * Math.abs(kick);
      ctx.scale(zoom, zoom);
      ctx.translate(-128, -112);
      onField();
      ctx.restore();
    } else onField();
    if (impact?.monster) monsterTag(128, g.carrier.y > 80 ? (mobileField ? 49 : 34) : 195, n);
    if (
      (mode === "live" || mode === "dead") &&
      (g.pickReturn || g.recoveredAt != null)
    ) {
      ctx.save();
      if (mobileField) ctx.translate(0, 17);
      interceptionToast();
      ctx.restore();
    }
    if (mode === "dead" && !reviewing) {
      if (g.firstDown || defenseResult()) {
        return scoreboard();
      }
      {
        const y = g.passBounce
          ? g.passBounce[0].y > 95
            ? 45
            : 165
          : g.msg === "TOUCHBACK"
            ? 155
            : BFL_DATA.modern && g.hitAt != null
              ? g.carrier.y > 80
                ? 49
                : 157
              : 93;
        const big = g.returning && (g.carrier.x - g.snapX) * dir(g.off) >= 200;
        const color = big ? yellow : sky;
        panel(52, y + 5, 152, 24, 3, navy, color);
        yardText(g.msg, 128, y + 18, 20, white, 139);
        if (big) burstLabel(128, y - 4);
      }
    }
  }
  if (!(mode === "airKick" && goalKick() && g.age >= postStart))
    scoreboard();
}
function help() {
  if (overlay === "help") overlay = helpBack;
  else {
    helpBack = overlay;
    overlay = "help";
  }
  held.clear();
}
function pause() {
  overlay = overlay ? "" : g ? "pause" : "";
  clearTouchPad();
  held.clear();
}
function cycleReceiver() {
  if (!g.pass || g.grab || g.flight || g.release || g.pending || g.thrown) return;
  g.target = (g.target + 1) % g.targets.length;
  tone("tap");
}
function press(code) {
  unlock();
  if (code === "KeyH") {
    help();
    return;
  }
  if (overlay) {
    if (["Enter", "KeyX", "Escape", "Space"].includes(code))
      overlay = overlay === "help" ? helpBack : "";
    return;
  }
  let start = code === "Enter",
    esc = code === "Escape",
    a = code === "KeyX",
    b = code === "KeyZ",
    dirkey = keys[0].indexOf(code);
  if (mode === "matching") {
    if (esc || b) cancelSearch();
    return;
  }
  if (mode === "menu") {
    if (start) startExhibition();
    else if (onlineSimEnabled && code === "KeyO") findRival();
    else if (BFL_DATA.modern && code === "KeyS") shuffleTeams();
    else if (a || code === "Space") listOpen(side);
    else if (dirkey === 0 || dirkey === 3 || b) {
      side = 1 - side;
      tone("tap");
    } else if (dirkey === 1 || dirkey === 2)
      change(side, dirkey === 1 ? -1 : 1);
    else if (code === "KeyT") changeTime();
    else if (code === "KeyU" && BFL_DATA.modern) swapKits();
    return;
  }
  if (mode === "list") {
    if (start || a) selectTeam(menuCursor);
    else if (b || esc) mode = "menu";
    else if (dirkey >= 0 && dirkey < 4) {
      const n = teams.length;
      menuCursor = (menuCursor + n + [-n / 4, -1, 1, n / 4][dirkey]) % n;
      tone("tap");
    }
    return;
  }
  if (BFL_DATA.modern && mode === "final") {
    if (g.road) {
      if (start || a || b || esc) leaveRoad(esc);
      return;
    }
    if (start || a) rematch();
    else if (code === "KeyN") nextOpponent();
    else if (esc || b) goMenu();
    return;
  }
  if (mode === "break" && g.q === 3 && !esc) {
    held.clear();
    g.next();
    return;
  }
  if (kickPrompt() && esc) return setKickPrompt(false);
  if (esc && mode === "call" && !g.waiting && g.bookPage !== "types")
    return openBook("types");
  if (esc || code === "Space") {
    pause();
    return;
  }
  if (mode === "final") {
    if (start || a) goMenu();
    return;
  }
  if (mode === "dead" || mode === "injury") return;
  if (mode === "call" && g.afterWhistle && g.age < releaseTicks && dirkey < 0)
    return;
  if (kickOptionKey(code)) return;
  if (mode === "break") {
    if (start || a) g.next();
    return;
  }
  if (start) {
    pause();
    return;
  }
  if (mode === "call") {
    if (g.waiting) return;
    if (
      code.startsWith("Digit") &&
      +code.slice(-1) >= 1 &&
      +code.slice(-1) <= 8
    ) {
      pickCard(+code.slice(-1) - 1);
      return;
    }
  }
  if (mode === "live" && g.loose) return;
  {
    const i = 0;
    let idx = keys[i].indexOf(code);
    if (idx < 0) return;
    let A = idx === 4,
      B = idx === 5;
    if (mode === "call") {
      if (g.callWait[i]) {
        g.callWait[i] = releaseTicks;
        return;
      }
      if (g.bookPage === "types") {
        if (A || B || idx === 2) pickCard(A ? 0 : B ? 1 : 2);
        return;
      }
      if (playing(g.off) && g.bookPage === "special") {
        if (A || B) pickCard(A ? 0 : 1);
        else if (idx === 1) openBook("types");
        return;
      }
      if (idx < 4) g.hover = idx;
      if (A || B) {
        let n = keys[i].slice(0, 4).findIndex((k) => held.has(k));
        if (n < 0) n = g.hover;
        if (n >= 0) pickCard((n % 4) + (B ? 4 : 0));
        else if (B) openBook("types");
      }
    } else if (mode === "kick" && i === g.kicker && A) launch();
    else if (mode === "airKick" && coveringKick() && i === g.kicker && (A || B)) {
      if (switchCoverage(B)) tone("tap");
    } else if (mode === "ready") {
      if (i === g.off && A) snap();
      else if (i === g.off && B) cycleReceiver();
      else if (i !== g.off && (A || B)) {
        g.chosen = (g.chosen + 1) % unitSize;
        g.snapAt = g.age + 90;
        tone("tap");
      }
    } else if (mode === "live") {
      if (i === g.off) {
        if (g.grab && A) g.grab.power++;
        else if (!g.pass && (A || B)) startCarryMove(A ? "truck" : "dive");
        else if (A) throwBall();
        else if (B) cycleReceiver();
      } else {
        const d = defenders()[g.chosen];
        const [x, z] = defenseActions(d);
        if (A && x === "TACKLE") g.grab.defTaps++;
        else if (A && x === "SHED") shed(d);
        else if (A && x === "HIT STICK") startHitStick(d);
        else if (B && z === "DIVE") dive(d);
      }
    }
  }
}
window.addEventListener("keydown", (e) => {
  if (filmRoom.open || $("#reel").open || $("#confirmAction").open) return;
  if (needsRotation() || rotationNotice.open || soundtrack.open() || $("#guide").open || $("#history").open || $("#road").open || $("#roadPanel").open) return;
  if (overlay === "replay") {
    if (
      [
        "ArrowLeft",
        "ArrowRight",
        "Space",
        "Escape",
        "Home",
        "End",
        "KeyR",
      ].includes(e.code)
    ) {
      e.preventDefault();
      if (!e.repeat || e.code.startsWith("Arrow")) replay.key(e.code);
    }
    return;
  }
  if (atTitle) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    if (e.target.tagName === "BUTTON" && ["Enter", "Space"].includes(e.code))
      return;
    if (["Enter", "KeyX", "Space"].includes(e.code)) {
      e.preventDefault();
      launchMatchup();
    } else if (e.code === "KeyH") openGuide();
    return;
  }
  if (!g && mode === "menu" && !overlay && !e.repeat) {
    if (e.code === "Escape") return showTitle();
    if (e.code === "KeyH") return openGuide();
  }
  if (e.code === "KeyR" && !e.ctrlKey && !e.altKey && !e.metaKey && !e.repeat) {
    replay.open();
    return;
  }
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  if (
    e.target.tagName === "BUTTON" &&
    (e.code === "Enter" || e.code === "Space")
  )
    return;
  if (
    [
      ...keys.flat(),
      "KeyS",
      "Space",
      "Enter",
      "Escape",
      "KeyP",
      "KeyF",
      "KeyH",
      "KeyT",
      "KeyU",
      ...(onlineSimEnabled ? ["KeyO"] : []),
      "KeyN",
    ].includes(e.code) ||
    e.code.startsWith("Digit")
  ) {
    e.preventDefault();
    held.add(e.code);
    press(e.code);
    render();
  }
});
window.addEventListener("keyup", (e) => held.delete(e.code));
function point(e) {
  let r = canvas.getBoundingClientRect();
  mouse = [
    ((e.clientX - r.left) * viewWidth()) / r.width,
    ((e.clientY - r.top) * viewHeight()) / r.height,
  ];
}
canvas.onpointermove = point;
canvas.onpointerleave = () => (mouse = [-1, -1]);
canvas.onpointerdown = (e) => {
  e.preventDefault();
  canvas.focus();
  unlock();
  point(e);
  if (
    !overlay &&
    (mode === "dead" ||
      (mode === "call" && g.afterWhistle && g.age < releaseTicks))
  )
    return;
  let r = hits.findLast((r) => inside(r.x, r.y, r.w, r.h));
  if (r && overlay !== "replay") {
    // A touch or pen release authorizes the fullscreen request.
    if (r.act === startExhibition && mobile.matches && e.pointerType !== "mouse") {
      canvas.setPointerCapture(e.pointerId);
      kickoffTap = { id: e.pointerId, hit: r };
      return;
    }
    r.act();
    render();
  }
};
let kickoffTap = null;
canvas.onlostpointercapture = (e) => {
  if (kickoffTap?.id === e.pointerId) kickoffTap = null;
};
canvas.onpointerup = (e) => {
  if (kickoffTap?.id !== e.pointerId) return;
  const { x, y, w, h } = kickoffTap.hit;
  kickoffTap = null;
  point(e);
  if (mode === "menu" && !atTitle && !overlay && !needsRotation() && inside(x, y, w, h)) {
    startExhibition();
    render();
  }
};
// A single captured thumb can roll between directions while another taps X or Z.
const cross = $("#cross");
const arrows = Array.from(cross.querySelectorAll("button"));
const fireButtons = Array.from(document.querySelectorAll("#fire button"));
const fieldInfo = $("#fieldInfo");
function showFieldInfo() {
  let role = "notice", text = "";
  const defender = defenders()[g.chosen];
  if (mode === "kick" || mode === "airKick") {
    if (goalKick()) text = g.kind === "pat" ? "PAT" : fieldGoalYards(g.kicker) + " YD FG";
    else if (coveringKick() && defender) {
      role = "defense";
      text = last(defender.p);
    } else if (mode === "airKick" && g.actors[0]) {
      role = "carry";
      text = last(g.actors[0].p);
    } else text = playing(g.kicker) ? last(person(g.kicker, g.kind === "punt" ? 29 : 28)) : "RETURN";
  } else if (mode !== "dead") {
    if (g.loose) text = "FUMBLE";
    else if (g.flight?.tip) text = "LIVE TIP!";
    else if (!playing(g.off) && defender) {
      role = "defense";
      text = last(defender.p);
    } else if (g.pass && g.targets?.length) {
      role = "target";
      text = "TO " + last((g.flight?.a || g.send || g.targets[g.target]).p);
    } else if (mode === "ready" && g.runner) text = "RUN " + last(g.runner.p);
    else if (g.carrier) {
      role = "carry";
      text = last(g.carrier.p);
    }
  }
  if (fieldInfo.textContent !== text) fieldInfo.textContent = text;
  if (fieldInfo.dataset.role !== role) fieldInfo.dataset.role = role;
}
function showActions() {
  let x = "",
    z = "";
  if (overlay) x = "CLOSE";
  else if (kickPrompt()) {
    x = "SELECT";
    z = "GO FOR IT";
  } else if (mode === "call" && g.bookPage === "types") {
    x = g.off ? "RUN D" : "RUN";
    z = g.off ? "PASS D" : "PASS";
  } else if (mode === "call" && playing(g.off) && g.bookPage === "special") {
    x = "PUNT";
    z = "FIELD GOAL";
  } else if (mode === "call") {
    x = "TOP";
    z = "BOTTOM";
  } else if (mode === "ready") {
    x = g.off ? "SWITCH" : "SNAP";
    if (g.off) z = "SWITCH";
    else if (g.pass) z = "TARGET";
  } else if (mode === "kick" && !g.kicker) x = "KICK";
  else if (mode === "airKick" && coveringKick()) [x, z] = defenseActions(defenders()[g.chosen]);
  else if (mode === "live" && !g.loose) {
    if (g.off) {
      [x, z] = defenseActions(defenders()[g.chosen]);
    } else if (g.grab) x = "BREAK";
    else if (!g.pass) {
      x = "TRUCK";
      z = "DIVE";
    } else if (!g.flight && !g.release && !g.pending) {
      x = "THROW";
      z = "TARGET";
    }
  } else if (mode === "break") x = "NEXT";
  else if (mode === "final") {
    x = g.road ? "SEASON" : "REMATCH";
    z = "MENU";
  }
  if (fireButtons[0].dataset.action !== z) fireButtons[0].dataset.action = z;
  if (fireButtons[1].dataset.action !== x) fireButtons[1].dataset.action = x;
}
let thumb = null;
function centerStick() {
  thumb = null;
  cross.style.removeProperty("--stick-x");
  cross.style.removeProperty("--stick-y");
}
function clearTouchPad() {
  centerStick();
  for (const b of document.querySelectorAll("#pad .held")) {
    held.delete(b.dataset.key);
    b.classList.remove("held");
  }
}
function steer(e) {
  if (thumb !== e.pointerId) return;
  const bounds = cross.getBoundingClientRect();
  const x = e.clientX - bounds.left - bounds.width / 2,
    y = e.clientY - bounds.top - bounds.height / 2;
  // Follow the finger continuously inside the socket, even between the eight directions.
  const distance = Math.hypot(x, y);
  const travel = Math.min(1, (bounds.width * 0.235) / Math.max(1, distance));
  cross.style.setProperty("--stick-x", x * travel + "px");
  cross.style.setProperty("--stick-y", y * travel + "px");
  const threshold = Math.max(bounds.width * 0.105, distance * 0.38);
  let changed = false;
  arrows.forEach((button, i) => {
    // A category shortcut can release the stick on the first axis of a diagonal.
    if (thumb !== e.pointerId) return;
    const active = [-y, -x, x, y][i] > threshold;
    if (active === button.classList.contains("held")) return;
    changed = true;
    button.classList.toggle("held", active);
    const code = button.dataset.key;
    if (active) {
      held.add(code);
      press(code);
    } else held.delete(code);
  });
  if (changed) render();
}
cross.addEventListener(
  "pointerdown",
  (e) => {
    if (!mobile.matches) return;
    e.preventDefault();
    e.stopPropagation();
    if (thumb !== null) return;
    thumb = e.pointerId;
    cross.setPointerCapture(thumb);
    steer(e);
  },
  true,
);
cross.onpointermove = steer;
cross.onpointerup =
  cross.onpointercancel =
  cross.onlostpointercapture =
    (e) => {
      if (e.pointerId !== thumb) return;
      centerStick();
      for (const b of arrows) {
        held.delete(b.dataset.key);
        b.classList.remove("held");
      }
    };
window.addEventListener("blur", clearTouchPad);
mobile.addEventListener("change", clearTouchPad);
for (let b of document.querySelectorAll("#pad button")) {
  let code = b.dataset.key;
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    b.classList.add("held");
    held.add(code);
    press(code);
    render();
  };
  b.onpointerup =
    b.onpointercancel =
    b.onlostpointercapture =
      () => {
        held.delete(code);
        b.classList.remove("held");
      };
}
$("#pause").onclick = pause;
function showSound() {
  $("#master").checked = sound;
  $("#audio span").textContent = sound ? "Sound on" : "Sound off";
  $("#waves").setAttribute(
    "d",
    sound ? "M16 8q4 4 0 8m3-11q7 7 0 14" : "M16 9l6 6m0-6l-6 6",
  );
}
function toggleSound() {
  sound = !sound;
  saveSetting("sound", sound);
  showSound();
  unlock();
  tone("tap");
}
$("#audio").onclick = toggleSound;
// Request on the kickoff gesture while it can authorize fullscreen. Some
// mobile browsers only allow it after rotation or another explicit tap.
const rootScreen = document.documentElement;
const fullElement = () => document.fullscreenElement || document.webkitFullscreenElement;
const enterScreen = rootScreen.requestFullscreen || rootScreen.webkitRequestFullscreen;
const exitScreen = document.exitFullscreen || document.webkitExitFullscreen;
let mobileFullscreen = false,
  enteringFullscreen = false;
function canExpand() {
  return !!enterScreen && !fullElement() &&
    (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) !== false;
}
function updateFullscreen() {
  sizeDirty = true;
  if (!fullElement()) mobileFullscreen = false;
  main.classList.toggle("can-expand", canExpand());
}
function leaveGameFullscreen() {
  if (!mobileFullscreen || !fullElement()) return;
  mobileFullscreen = false;
  exitScreen?.call(document)?.catch(() => {});
}
async function expandGame() {
  if (!mobile.matches || !g || enteringFullscreen || !canExpand()) return;
  enteringFullscreen = true;
  try {
    await enterScreen.call(rootScreen, { navigationUI: "hide" });
    mobileFullscreen = true;
    if (!g) leaveGameFullscreen();
  } catch {
    // Embedded browsers may refuse. The field still fits the visible viewport.
  } finally {
    enteringFullscreen = false;
    updateFullscreen();
  }
}
document.addEventListener("fullscreenchange", updateFullscreen);
document.addEventListener("webkitfullscreenchange", updateFullscreen);
updateFullscreen();
$("#full").onclick = () => {
  if (mobile.matches && g) return expandGame();
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
};
document.querySelector("nav").addEventListener("click", () => {
  if (!atTitle && !soundtrack.open() && !$("#guide").open && !$("#history").open) canvas.focus();
  render();
});
window.addEventListener("blur", () => {
  held.clear();
  if (g && !rotationNotice.open && !overlay && mode !== "final") overlay = "pause";
});
const soundtrack = createMusicPlayer(),
  replay = createReplay();
observePlay = (first) => {
  if (BFL_DATA.modern) {
    updateRunCamera(first);
    fieldEffects(first);
  }
  replay.capture(first);
};
if (BFL_DATA.modern) {
  canvas.setAttribute(
    "aria-label",
    "BFL Bigtime Football League. Enter starts a game against the CPU. S shuffles teams. H opens controls.",
  );
}
let previous = 0,
  lag = 0;
function frame(t) {
  lag += Math.min(100, t - previous);
  previous = t;
  if (needsRotation() || rotationNotice.open || atTitle) lag = 0;
  while (lag >= 1000 / 60) {
    if (overlay === "replay") replay.tick();
    else if (!soundtrack.open()) step();
    lag -= 1000 / 60;
  }
  render();
  requestAnimationFrame(frame);
}
let gameOnScreen = null;
const rotationNotice = $("#rotate");
rotationNotice.oncancel = (e) => e.preventDefault();
$("#rotate-back").onclick = () => {
  if (g?.road) leaveRoad(false);
  else goMenu();
  render();
};
// A new kickoff waits at frame zero. Once play has begun, require Resume
// after turning the phone back so the player can get their grip again.
function syncRotation() {
  const blocked = needsRotation();
  if (blocked === rotationNotice.open) return blocked;
  clearTouchPad();
  held.clear();
  sizeDirty = true;
  lag = 0;
  if (blocked) {
    const starting = g && gameOnScreen !== g && !overlay;
    if (g && !starting && !overlay && mode !== "final") overlay = "pause";
    rotationNotice.classList.toggle("landscape", !!g);
    $("#rotate-title").textContent = g ? "ROTATE TO LANDSCAPE" : "ROTATE TO PORTRAIT";
    $("#rotate-detail").textContent = !g
      ? "Turn your device upright for the menu"
      : starting
        ? "Turn your device sideways to play"
        : "Turn your device sideways to continue";
    $("#rotate-back").hidden = !starting;
    $("#rotate-back").textContent = g?.road ? "BACK TO SEASON" : "BACK TO TEAM SELECT";
    rotationNotice.showModal();
    soundtrack.sync();
  } else {
    rotationNotice.close();
    if (g && landscape.matches) expandGame();
  }
  return blocked;
}
landscape.addEventListener("change", render);
mobile.addEventListener("change", render);
installShell();
installType();
render();
requestAnimationFrame(frame);
