// Browser preferences stay independent of the per-match and rematch state.
let atTitle = true;
function readSetting(name, fallback = null) {
  try {
    return localStorage.getItem("bfl." + name) ?? fallback;
  } catch {
    $("#noSave").hidden = false;
    return fallback;
  }
}
function saveSetting(name, value) {
  try {
    localStorage.setItem("bfl." + name, String(value));
  } catch {
    $("#noSave").hidden = false;
  }
}
function restoreChoices() {
  const home = cityCode(readSetting("homeTeam")),
    opponent = cityCode(readSetting("opponent"));
  const i = teams.findIndex((t) => t.abbr === home);
  const j = teams.findIndex((t) => t.abbr === opponent);
  // The home choice wins if both slots resolve to the same team.
  if (i >= 0) {
    if (i === selected[1]) selected[1] = selected[0];
    selected[0] = i;
  }
  if (j >= 0 && j !== selected[0]) selected[1] = j;
  const duration = Number(readSetting("quarters"));
  if ([1, 2, 5].includes(duration)) quarters = duration;
  reverseKits = readSetting("swapped") === "true";
  sound = readSetting("sound") !== "false";
  showSound();
}
function setQuarterLength(value) {
  quarters = value;
  saveSetting("quarters", quarters);
}
function openGuide() {
  const touch = touchLayout.matches;
  const list = $("#guideList");
  list.replaceChildren();
  for (const [label, key] of [
    ["Move", touch ? "Thumbstick" : "Arrow keys"],
    ["Choose a play", touch ? "Tap a type, then a play" : "Click a type, then a play"],
    ["Snap / throw / kick", "X"],
    ["Cycle receiver", "Z"],
    ["Runner dive / truck", "Z / X"],
    ["Switch defender", "X or Z"],
    ["Cover a kick", "X switch / Z nearest"],
    ["Defender dive / hit stick", "Z / X"],
    ["Escape / shed / tackle", "Tap X"],
    ["Replay", touch ? "Playbook → Replay" : "R"],
  ]) {
    const row = document.createElement("p"),
      value = document.createElement("span");
    value.textContent = key;
    row.append(label, value);
    list.append(row);
  }
  held.clear();
  $("#guide").showModal();
}
function launchMatchup() {
  atTitle = false;
  document.body.classList.remove("at-title");
  held.clear();
  unlock();
  sizeDirty = true;
  render();
  canvas.focus({ preventScroll: true });
}
function showTitle() {
  if (g) return;
  goMenu();
  atTitle = true;
  document.body.classList.add("at-title");
  soundtrack.sync();
  $("#startBtn").focus({ preventScroll: true });
}
function installTutorial() {
  const card = $("#rookie"), guide = $("#guide"), next = $("#nextLesson");
  let page = 0;
  function draw() {
    const touch = touchLayout.matches;
    const lessons = [
      ["Return the kickoff", "Your player catches the ball automatically. Follow the gold shield and run right with " + (touch ? "the thumbstick." : "the arrow keys.")],
      ["Move the chains", (touch ? "Tap" : "Click") + " Run, then a play. Press [X] to snap. Run past the gold line for a first down. Use [X] to truck or [Z] to dive."],
      ["Find a receiver", "Choose Pass. Press [Z] to cycle the pink route, then [X] to snap. You can still change targets with [Z]. Press [X] again to throw."],
      ["Make the stop", "Use [X] or [Z] to switch before the snap. Your defender has the mint shield. Chase the red shield. Press [X] to hit or [Z] to dive."],
      ["Save a big play", "After the whistle, " + (touch ? "tap Replay at play selection" : "press R for Replay") + ". Choose Save highlight to keep the play in Highlight Reel on this device."],
    ];
    const [title, body] = lessons[page];
    $("#lessonTitle").textContent = (page + 1) + "/" + lessons.length + "   " + title;
    $("#lessonText").replaceChildren(...body.split(/(\[[XZ]\])/).map(s => {
      if (s !== "[X]" && s !== "[Z]") return s;
      const key = document.createElement("kbd");
      key.textContent = s[1];
      key.className = s[1];
      return key;
    }));
    $("#progressBars").replaceChildren(...lessons.map((_, i) => {
      const bar = document.createElement("i");
      if (i <= page) bar.className = "lit";
      return bar;
    }));
    $("#prevLesson").disabled = page === 0;
    next.textContent = page === lessons.length - 1 ? "Done" : "Next";
    next.onclick = page === lessons.length - 1 ? finish : () => {
      page++;
      draw();
    };
    card.hidden = false;
  }
  function finish() {
    card.hidden = true;

    (guide.open ? $("#learn") : $("#startBtn")).focus({preventScroll:true});
  }
  $("#skipLesson").onclick = finish;
  $("#prevLesson").onclick = () => { page--; draw(); if (!page) next.focus(); };
  $("#learn").onclick = () => {
    $("#learn").after(card);
    page = 0;
    draw();
    next.focus();
  };
  guide.addEventListener("close", () => {
    if (!guide.contains(card)) return;
    card.hidden = true;
    $("#titleActions").prepend(card);
  });

}
function installShell() {
  restoreChoices();
  installTutorial();
  installQuickMenu();
  installRecord();
  installHighlights(installFilmRoom());
  $("#playGuide").prepend($("#guideBtn svg").cloneNode(true));
  $("#playGuide").onclick = openGuide;
  $("#guideBtn").onclick = openGuide;
  $("#guide").onclose = () => {
    if (!atTitle) canvas.focus({ preventScroll: true });
  };
  $("#closeGuide").onclick = () => $("#guide").close();
  $("#startBtn").onclick = launchMatchup;
  $("#homeBtn").onclick = showTitle;
  $("#qtime").onchange = (e) => setQuarterLength(Number(e.target.value));
  // Share the stadium across menus and redraw only when its size changes.
  let lastSize = "";
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    const size = width + "x" + height;
    if (width && height && size !== lastSize) {
      $("#skyline").src = stadiumBackdrop(width, height);
      lastSize = size;
    }
  }).observe($("#skyline"));
}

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
    if (!ac) {
      ac = new AudioContext({ latencyHint: "interactive" });
      soundtrack.warmEffects();
    }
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
  if (BFL_DATA.modern && g) {
    const transform = ctx.getTransform();
    x += transform.e / density;
    // Pause and help use screen coordinates, even when drawn over the field.
    y += transform.f * viewHeight() / canvas.height;
  }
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
  rect(0, 148, 352, 108, black);
  for (let i = 0; i < 2; i++) {
    const x = i ? 265 : 87;
    lettering(i ? "CPU" : "YOU", x, 58, 9, i ? sky : yellow, "center");
    if (onlineSimEnabled) hit(x - 77, 50, 154, 143, () => listOpen(i));
    rect(x - 41, 142, 82, 4, "#055031");
    rect(x - 30, 146, 60, 2, "#055031");
    helmet(selected[i], x, 65, 82, !!i);
  }
  broadcastPlate(159, 76, 34, 20, "#061323ec");
  lettering("VS", 176, 86, 10, white, "center");
  previewKits();
  if (onlineSimEnabled) arcadeMenu();
  else syncQuickMenu();
  updateMatchupArt();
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
// The bottom sideline is at 212 in field coordinates. Reserve space below
// it for the scoreboard and, on desktop, the player and control strip.
function scoreBarHeight() {
  return viewWidth() === 398 && viewHeight() === 240 && ctx.canvas === canvas ? 29 : 22;
}
function playerStripY() {
  return 212 + scoreBarHeight();
}
function fieldInset() {
  if (!fieldScene() || (ctx.canvas !== canvas && overlay !== "replay")) return 0;
  const height = ctx.canvas === canvas ? viewHeight() : 224;
  return height - playerStripY() - (mobileField ? 0 : 12);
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
  rect(-fieldPad(), 212, viewWidth(), scoreBarHeight() + 12, navy);
}
function sprite(a, x, y, stance = false, reaction = -1) {
  let moving = Math.abs(a.dx) + Math.abs(a.dy) > 0.01,
    frame = (((a.anim ?? ticks) / 5) | 0) % 6,
    flip = a.f > 0;
  drawAthlete(a, x, y, stance, moving, frame, reaction);
}
// Derive rotation from the recorded time since foot contact, including
// across camera cuts. The uprights and overhead views mirror the whole scene.
function kickPose(direction = 1) {
  if (g.kind === "punt" && g.age < puntContact) return 2;
  const elapsed =
    g.age - (goalKick() ? goalContact : g.kind === "punt" ? puntContact : 0);
  return (direction * (elapsed >> 2)) & 3;
}
function drawPlayers(cam, stance, celebrating = false) {
  const pad = fieldPad();
  if (BFL_DATA.modern && !stance) turf(cam);
  const nearby = mode === "dead" && celebrationHold() ? disappointedPlayers() : [];
  const focus = mode === "dead" && g.stopGroup && g.age >= 20
    ? g.actors[g.stopGroup.players[0]]
    : mode === "dead" && g.impact?.celebration && g.age >= 20
    ? g.actors[g.impact.defender] : null;
  const teammates = celebrating && g.conversionGroup ? g.conversionGroup.slice(1).map(i => g.actors[i]) : null;
  const depth = a => a === focus ? 500 : teammates?.includes(a) ? 200 + a.y : a.y;
  for (let a of [...g.actors].sort((a, b) => depth(a) - depth(b)))
    if ((!celebrating || a !== g.carrier) && (g.stopGroup || g.conversionGroup || (a.x - cam > -12 - pad && a.x - cam < 268 + pad)))
      sprite(a, a.x - cam, 47 + a.y, stance, nearby.indexOf(a));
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
// Keep compact jersey-only labels on sprites and play diagrams.
function fieldPlayer(p) {
  return last(p) + (p.name ? " " + p.name.toUpperCase() : "");
}
function playerStrip(p, color, prefix = "", limit = 100) {
  const x = -fieldPad(), text = prefix + fieldPlayer(p);
  ctx.font = fontAt(7.1);
  const width = Math.min(limit, Math.ceil(ctx.measureText(text).width));
  rect(x, playerStripY(), width + 9, 12, "#143546");
  rect(x, playerStripY(), 1, 12, color);
  lettering(text, x + 4, playerStripY() + 6, 7.1, color, "left", limit);
}
function coverageBar(d) {
  const pad = fieldPad();
  const [x, z] = defenseActions(d);
  const action = x === "TACKLE" || x === "SHED"
    ? "TAP X " + x
    : x
      ? "X " + x + (z ? "   Z " + z : "")
      : z ? "Z " + z : g.hitStick ? "HIT STICK" : "";
  playerStrip(d.p, sky, "", g.flight?.tip ? 80 + pad : 100);
  txt(action, 252 + pad, playerStripY() + 2, yellow, "right");
}
function defenderClicks(cam) {
  if (overlay || g.grab) return;
  for (const player of defenders()) {
    if (!canCover(player)) continue;
    hit(player.x - cam - 7, 47 + player.y - 16, 15, 19, () => {
      if (mode !== "ready" && mode !== "airKick") return;
      g.chosen = player.k;
      if (mode === "ready") delayCpuSnap();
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
  if (first || !mobile.matches || quietMotion.matches ||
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
// Compute the shot from recorded play time, including when scrubbing a highlight.
function celebrationCamera() {
  if (mode !== "dead" || quietMotion.matches || !celebrationHold()) return null;
  const offense = g.offenseCelebration;
  const player = offense ? g.carrier : g.actors[g.stopGroup?.players[0] ?? g.impact?.defender];
  if (!player) return null;
  const ease = n => {
    const t = clamp(n, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const start = g.impact ? 9 : 0;
  const mix = ease((g.age - start) / 33) *
    (1 - ease((g.age - celebrationHold() - 12) / 42));
  if (!mix) return null;

  // Leave room downfield for the point and the bouncing football.
  const lead = offense ? dir(g.off) * (offense === "spike" ? 14 : 4) : 0;
  const x = player.x - fieldCam() + lead;
  const y = 47 + player.y;
  const feet = (g.stopGroup ? player : g.carrier).y > 87 ? 164 : 115;
  const pad = fieldPad();
  // At 2x the origin is also the pivot. Keep it inside the painted field.
  return {
    mix,
    x: clamp(2 * x - 128, -pad, 256 + pad),
    y: clamp(2 * y - feet, 0, 224),
  };
}
function onField() {
  const shot = celebrationCamera();
  const mix = shot?.mix ?? 0;
  const run = (runZoom() - 1) * (1 - mix);
  if (!run && !mix) return drawFieldAction();
  ctx.save();
  ctx.translate(-run * runCamera.x - mix * (shot?.x ?? 0),
                -run * runCamera.y - mix * (shot?.y ?? 0));
  ctx.scale(1 + run + mix, 1 + run + mix);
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
  const celebrating = mode === "dead" && g.offenseCelebration &&
    (!g.impact || g.age >= 19);
  drawPlayers(cam, stance, celebrating);
  if (celebrating) {
    drawOffenseCelebration(c, cam);
    return;
  }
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
    if (trackBall && b.hops === 4)
      pointerTriangle(clamp(b.x - cam, 8 - pad, 248 + pad), 41 + b.y, ballInk);
    if (mode === "live") {
      resultRibbon("FUMBLE!", "LOOSE BALL", "#ff765f", b.n + 4, 999, b.y < 80 ? 173 : 75, true);
      lettering(
        "LOOSE BALL   /   BOTH TEAMS CAN RECOVER",
        128,
        playerStripY() + 6,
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
    const blend = catchY == null ? 0 : clamp((5 - age) / 5, 0, 1);
    const x = c.x + side * dx, y = c.y - lift - height;
    ball(x - cam + ((catchX ?? x) - x) * blend, 47 + c.y,
      lift + height + (y - (catchY ?? y)) * blend, true);
  } else if (c) {
    let tossing = g.shotgun && g.exchange > 0 && g.live < g.exchange;
    let u = stance
      ? 0
      : tossing
        ? clamp((g.live - 3) / (g.exchange - 3), 0, 1)
        : g.exchange
          ? Math.min(1, g.live / g.exchange)
          : 1;
    const cocked = BFL_DATA.modern && c === g.qb && (g.release || c.arm) && !c.fall;
    const react = tacklePose(c);
    if (react?.stagger && react.pose >= 90) return;
    if (g.carryMove?.kind === "dive") ctx.save();
    if (g.carryMove?.kind === "dive")
      ctx.translate(c.f * 4, 1 - 4 * Math.sin((Math.PI * g.carryMove.n) / 15));
    if (react) {
      ctx.save();
      ctx.translate(react.x, react.y - react.z);
    }
    const x = g.snapX + (c.x - g.snapX) * u - cam,
      y = 47 + g.hash + (c.y - g.hash) * u;
    // The side-on carry cycle includes the ball under the forearm.
    const pose = poseIndex(c, stance, Math.abs(c.dx)+Math.abs(c.dy) > 0.01, 0);
    if (react || pose !== 6) ball(
      x + (tossing ? 0 : react?.stagger ? 2 * react.face : (cocked ? -5 : 4) * c.f) * u,
      y,
      tossing
        ? 5 + 28 * u * (1 - u)
        : (cocked ? 12 : BFL_DATA.modern && c.fall ? 1 : 5) * u,
      !stance && !tossing && u === 1,
    );
    if (react) ctx.restore();
    if (g.carryMove?.kind === "dive") ctx.restore();
  }
  if (!showControls) return;
  if (mode !== "dead") {
    const inAir = g.flight || g.transfer || (g.shotgun && !stance && g.live < g.exchange);
    playerShields(cam, inAir ? null : c, d);
    if (!mobileField && stance && playing(1 - g.off))
      lettering(coverages[g.coverage].name, 128, playerStripY() + 6, 6.6, sky, "center");
    const defending = coveringKick() || defendingPlay();
    if (stance && playing(1 - g.off)) defenderClicks(cam);
    if (f?.tip) {
      if (mobileField) return;
      rect(-pad, playerStripY(), viewWidth(), 12, black);
      rect(90, playerStripY(), 76, 12, yellow);
      lettering("LIVE TIP!", 128, playerStripY() + 6, 8, black, "center");
      if (defending) coverageBar(d);
      else lettering("RUN AFTER CATCH", 4 - pad, playerStripY() + 6, 6.5, white);
      return;
    }
    if (g.pass && playing(g.off) && g.targets?.length) {
      const target = g.flight?.a || g.send || g.targets[g.target];
      routePointer(target, cam);
      if (mobileField) return;
      rect(-pad, playerStripY(), viewWidth(), 12, black);
      playerStrip(target.p, receiverInk, "TO ");
      txt(
        stance
          ? g.snapAt == null ? "X SNAP   Z NEXT" : "HIKE!   Z NEXT"
          : g.flight
            ? "IN AIR"
            : g.pending || g.release
              ? "LOCKED"
              : "X THROW   Z NEXT",
        252 + pad,
        playerStripY() + 2,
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
      if (!mobileField) playerStrip(g.runner.p, runInk, "RUN ");
    } else {
      const a = playing(g.off) ? c : d;
      if (!mobileField && a) playerStrip(a.p, playing(a.i) && a.def ? sky : white, "", stance ? 88 : 100);
    }
    const key = "X";
    let hint = stance
      ? playing(g.off)
        ? g.snapAt == null ? key + " SNAP" : "HIKE!"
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
    txt(hint, 252 + pad, playerStripY() + 2, yellow, "right");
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
    pointerTriangle(x - 64 * s, y - 17, yellow);
    if (playing(i)) kickGauge(true);
    if (playing(i)) hit(-fieldPad(), 32, viewWidth(), 192, launch);
  }
  center(
    (g.kind === "pat"
      ? "POINT AFTER"
      : Math.round(117 - yard(g.spot, i)) + " YD FG") +
      "   " +
      fieldPlayer(person(i, 28)) +
      (ready && playing(i) ? "    " + "X" + "  KICK" : ""),
    128,
    playerStripY() + 2,
    white,
  );
}
function openingReturn() {
  return g.q === 1 && g.time === g.period && g.kind === "kickoff" && !playing(g.kicker);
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
      receiver = g.actors[0];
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
      playerShields(cam, null, d);
      if (!mobileField) coverageBar(d);
      defenderClicks(cam);
    }
    ball(
      b.x - cam,
      47 + (b.y ?? 80),
      b.z,
      false,
      BFL_DATA.modern ? kickPose(s) : null,
    );
    if (coveringKick()) return;
    if (!mobileField) playerStrip(receiver.p, yellow, "RETURN ", 125);
    if (!mobileField && openingReturn())
      lettering("RUN RIGHT WITH THE ARROW KEYS →", 252 + pad, playerStripY() + 6, 7.1, white, "right", viewWidth() - 143);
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
  if (!mobileField) {
    const kicking = playing(i);
    playerStrip(kicking ? person(i, g.kind === "punt" ? 29 : 28) : person(1 - i, 2), yellow);
    const hint = openingReturn() ? "YOU RECEIVE   •   AUTOMATIC CATCH" : !kicking ? "GET READY TO RETURN" : g.kind === "kickoff"
      ? "X / CLICK   ONSIDE · SQUIB · DEEP" : "X OR CLICK WHEN THE METER IS FULL";
    lettering(hint, 252 + pad, playerStripY() + 6, 7.1, white, "right", viewWidth() - 120);
  }
}
// Only touch-first devices switch orientation between the menu and the game.
const mobile = matchMedia("(pointer: coarse)");
const compactField = matchMedia("(pointer: coarse), (orientation: portrait) and (max-width: 720px)");
const landscape = matchMedia("(orientation: landscape)");
let mobileField = false;
function fieldScene() {
  if (!g) return false;
  if (g.intro && mode === "kick") return false;
  if (mode === "airKick") return !goalKick() || g.age < postStart;
  if (mode === "dead") return !!g.carrier || !goalKick();
  if (mode === "injury") return true;
  return mode === "ready" || mode === "live" || mode === "kick";
}
function needsRotation() {
  return !filmRoom.open && !$("#reel").open && !$("#office").open && mobile.matches && landscape.matches && !g;
}
let wideField = true;
const touchLayout = matchMedia("(pointer:coarse), (max-width:720px)");
if (BFL_DATA.modern) {
  const toggle = $("#viewtype");
  let preferredWide = readSetting("field") !== "4:3";
  function showAspect() {
    wideField = preferredWide && !compactField.matches;
    toggle.value = wideField ? "wide" : "classic";
    main.classList.toggle("wide", wideField);
    main.classList.toggle("classic", !wideField);
  }
  compactField.addEventListener("change", showAspect);
  showAspect();
  toggle.onchange = () => {
    preferredWide = toggle.value === "wide";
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
  let changed = false;
  for (let i = 0; i < 2; i++) {
    const view = statRows[i], team = club(i), stats = g.stats[i];
    const { row } = view, passing = stats.yards - stats.rushing;
    if(view.rushing !== stats.rushing || view.passing !== passing || view.turnovers !== stats.turnovers) changed = true;
    if (view.team !== team) {
      row.cells[0].dataset.city = team.name;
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
  if(changed && mobile.matches){
    for(let col=1;col<=3;col++){
      const values=statRows.map(({row})=>Math.max(0,Number(row.cells[col].textContent)));
      const sum=values[0]+values[1];
      statRows.forEach(({row},i)=>row.cells[col].style.setProperty("--share",(sum?values[i]/sum*100:0)+"%"));
    }
  }
}
function render() {
  if (syncRotation() || atTitle) return;
  const showQuick = mode === "menu" && !g && !overlay && !onlineSimEnabled;
  if (quickMenu.hidden === showQuick) quickMenu.hidden = !showQuick;
  soundtrack.sync();
  const onField = !overlay && fieldScene();
  mobileField = onField && mobile.matches;
  const wideStands = onField && !mobile.matches;
  main.classList.toggle("wide-stands", wideStands);
  main.classList.toggle("field-view", mobileField);
  const calling = !!g && (mode === "call" || (mode === "kick" && !!g.intro));
  if (calling && !main.classList.contains("calling")) clearTouchPad();
  main.classList.toggle("calling", calling);
  if (mobileField) showFieldInfo();
  if (g && mobile.matches) showActions();
  if (g && overlay !== "replay") showStats();
  let game = !!g,
    w = game ? (BFL_DATA.modern ? (wideField ? 398 : 298) : 256) : 352;
  main.classList.toggle("live", game);
  main.classList.toggle("wide", wideField);
  main.classList.toggle("classic", !wideField);
  const tallList = mode === "list" && cityPortrait.matches;
  main.classList.toggle("city-list", tallList);
  fitDisplay(w, mobileField && landscape.matches ? 215 : wideStands ? 240 : game ? 224 : tallList ? 540 : 256);
  hits = [];
  replay.update();
  const tools = $("#playTools");
  const showTools = game && mode === "call" && !overlay && !g.waiting;
  if (tools.hidden === showTools) tools.hidden = !showTools;
  if (showTools) {
    const label = g.road ? "Save & exit" : "Exit game";
    if ($("#exitGame span").textContent !== label) $("#exitGame span").textContent = label;
    if ($("#lastPlay").disabled === replay.available()) $("#lastPlay").disabled = !replay.available();
  }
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

}

function drawGame(reviewing) {
  arena();
  if (mode === "matching") searchScreen();
  else if (mode === "menu") menu();
  else if (mode === "list") list();
  else {
    const pad = fieldPad();
    ctx.save();
    ctx.translate(pad, fieldInset());
    rect(-pad, 0, viewWidth(), fieldScene() ? playerStripY() + 12 : 224, navy);
    if (BFL_DATA.modern && mode === "final") showFinal();
    else drawPlay(reviewing);
    if (fieldScene()) {
      // Keep the score fixed even when a hit shakes the camera or a celebration zooms in.
      if (mode === "dead") rect(-pad, playerStripY(), viewWidth(), 12, navy);
      gameBar();
    }
    ctx.restore();
  }
}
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
}
function drawPlay(reviewing) {
  if (g.intro && mode === "kick" && !reviewing) return stadiumIntro();
  const result = fieldResult();
  if (result && !g.carrier && goalKick()) {
    throughPosts(postStart + postFrames + g.age);
    showResult(result);
    return;
  }
  if (mode === "break" && g.sideline) {
    drawSideline();
    hit(-fieldPad(), 0, viewWidth(), 224, showQuarterStats);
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
    drawBooth();
    if (result) {
      showResult(result);
      return;
    }
    if (mode === "live") returnRibbon();
    if (mode === "dead") {
      if (!impact?.monster) returnRibbon();
      if (!reviewing || impact?.monster) playSummary();
    }
  }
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
  if (g?.intro && mode === "kick" && (start || a || b || code === "Space")) {
    g.intro = 0;
    return;
  }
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
      const cols = cityPortrait.matches ? 4 : 8;
      menuCursor = cityOrder[(teams[menuCursor].order + n + [-cols, -1, 1, cols][dirkey]) % n];
      tone("tap");
    }
    return;
  }
  if (BFL_DATA.modern && mode === "final") {
    if(g.age<480){if(start||a||b||esc)g.age=480;return;}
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
  if (mode === "call" && (esc || code === "Space" || (start && !kickPrompt()))) return;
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
    if (start || a) g.sideline ? showQuarterStats() : g.next();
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
        if (A || B || idx === 2 || idx === 1) pickCard(A ? 0 : B ? 1 : idx === 1 ? 2 : 3);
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
      if (i === g.off && A) requestSnap();
      else if (i === g.off && B) cycleReceiver();
      else if (i !== g.off && (A || B)) {
        g.chosen = (g.chosen + 1) % unitSize;
        delayCpuSnap();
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
  if (quickSheet.open || filmRoom.open || $("#reel").open || $("#confirmAction").open || $("#office").open) return;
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
  if (e.target.closest?.("#playTools") && ["Enter","Space"].includes(e.code)) return;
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
// Keep the city grid in place through release so the tap cannot click
// a newly exposed matchup button. Only accept clicks begun on this grid.
let cityPress = null;
canvas.onclick = (e) => {
  const pressed = cityPress;
  cityPress = null;
  if (!pressed || mode !== "list" || overlay || atTitle) return;
  point(e);
  if (!inside(pressed.x, pressed.y, pressed.w, pressed.h)) return;
  pressed.act();
  render();
};
canvas.onpointercancel = () => { cityPress = null; };
canvas.onpointerdown = (e) => {
  cityPress = null;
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
    if (mode === "list" && !overlay) {
      cityPress = r;
      return;
    }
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
    if (openingReturn()) text = mode === "kick" ? "AUTOMATIC CATCH" : "MOVE STICK RIGHT →";
    else if (goalKick()) text = (g.kind === "pat" ? "PAT" : fieldGoalYards(g.kicker) + " YD FG") + " " + fieldPlayer(person(g.kicker, 28));
    else if (coveringKick() && defender) {
      role = "defense";
      text = fieldPlayer(defender.p);
    } else if (mode === "airKick" && g.actors[0]) {
      role = "carry";
      text = fieldPlayer(g.actors[0].p);
    } else text = playing(g.kicker) ? fieldPlayer(person(g.kicker, g.kind === "punt" ? 29 : 28)) : "RETURN " + fieldPlayer(person(1 - g.kicker, 2));
  } else if (mode !== "dead") {
    if (g.loose) text = "FUMBLE";
    else if (g.flight?.tip) text = "LIVE TIP!";
    else if (!playing(g.off) && defender) {
      role = "defense";
      text = fieldPlayer(defender.p);
    } else if (g.pass && g.targets?.length) {
      role = "target";
      text = "TO " + fieldPlayer((g.flight?.a || g.send || g.targets[g.target]).p);
    } else if (mode === "ready" && g.runner) text = "RUN " + fieldPlayer(g.runner.p);
    else if (g.carrier) {
      role = "carry";
      text = fieldPlayer(g.carrier.p);
    }
  }
  if (fieldInfo.textContent !== text) fieldInfo.textContent = text;
  if (fieldInfo.dataset.role !== role) fieldInfo.dataset.role = role;
}
function showActions() {
  let x = "",
    z = "";
  if (overlay) x = "CLOSE";
  else if (mode === "ready") {
    x = g.off ? "SWITCH" : g.snapAt == null ? "SNAP" : "HIKE!";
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
  } else if (mode === "break") x = g.sideline ? "STATS" : "NEXT";
  else if (mode === "final") {
    x = g.age < 480 ? "STATS" : g.road ? "SEASON" : "REMATCH";
    z = g.age < 480 ? "STATS" : "MENU";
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
$("#lastPlay").onclick = () => { replay.open(); render(); };
$("#exitGame").onclick = () => {
  if (!g || mode !== "call") return;
  held.clear();
  const match = g;
  const road = !!g.road;
  confirmAction(road ? "Save and exit?" : "Exit game?",
    road ? "Return to the season board? You can resume from this down." :
      "Return to the main menu? You’ll lose your progress in this quick game.",
    road ? "Save and exit" : "Exit game", () => {
      if (g !== match) return;
      if (road) { checkpoint(); leaveRoad(false); }
      else { goMenu(); showTitle(); }
      render();
    });
};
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
  $("#screenToggle").textContent = fullElement() ? "Exit fullscreen" : "Enter fullscreen";
  $("#screenRow").hidden = !fullElement() && !canExpand();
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
$("#screenToggle").onclick = $("#full").onclick = () => {
  if (mobile.matches && g) return expandGame();
  if (fullElement()) exitScreen?.call(document);
  else enterScreen?.call(rootScreen);
};
document.querySelector("nav").addEventListener("click", () => {
  if (!atTitle && !soundtrack.open() && !$("#guide").open && !$("#history").open) canvas.focus();
  render();
});
window.addEventListener("blur", () => {
  held.clear();
  if (g && !rotationNotice.open && !overlay && mode !== "call" && mode !== "final") overlay = "pause";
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
  if (needsRotation() || rotationNotice.open || atTitle || $("#guide").open || $("#confirmAction").open || $("#roadPanel").open) lag = 0;
  while (lag >= 1000 / 60) {
    if (overlay === "replay") replay.tick();
    else if (!soundtrack.open()) step();
    lag -= 1000 / 60;
  }
  render();
  requestAnimationFrame(frame);
}
const rotationNotice = $("#rotate");
rotationNotice.oncancel = (e) => e.preventDefault();
// Gameplay works in either orientation. Reset input on a grip change.
let lastLandscape = landscape.matches;
function syncRotation() {
  if(lastLandscape !== landscape.matches){
    lastLandscape = landscape.matches;
    if(mobile.matches && g){
      clearTouchPad();
      held.clear();
      sizeDirty = true;
      lag = 0;
      if(landscape.matches) expandGame();
    }
  }
  const blocked = needsRotation();
  if (blocked === rotationNotice.open) return blocked;
  clearTouchPad();
  held.clear();
  sizeDirty = true;
  lag = 0;
  if (blocked) {
    rotationNotice.showModal();
    soundtrack.sync();
  } else {
    rotationNotice.close();
    if (g && landscape.matches) expandGame();
  }
  return blocked;
}
landscape.addEventListener("change",render);
$("#portraitPause").onclick=()=>{
  if(!g || overlay && overlay!=="pause")return;
  pause();
  render();
};
mobile.addEventListener("change", render);
installShell();
installType();
render();
requestAnimationFrame(frame);

// A separate read-only view. Browsing a club never changes the game selection.
function openCoachOffice(index, opponent) {
  const dialog = $("#office"),
    city = $("#officeCity"),
    body = $("#officeBody");
  const order = teams
    .map((_, i) => i)
    .sort((a, b) => teams[a].city.localeCompare(teams[b].city));
  const tabs = dialog.querySelectorAll("[data-office]");
  const labels = [
    "Pass preference",
    "Deep passing",
    "QB scrambling",
    "Power running",
    "Blitzing",
    "Aggressiveness",
    "Fourth-down risk",
    "Clock management",
    "Adaptability",
  ];
  const groups = [
    ["Offense", positions],
    ["Defense", defensiveSlots],
    ["Specialists", [28, 29]],
    [
      "Reserves",
      teams[index].players
        .map((_, n) => n)
        .filter(
          (n) =>
            n < 28 && !positions.includes(n) && !defensiveSlots.includes(n),
        ),
    ],
  ];
  let view = "coach",
    team,
    group = 0,
    slot = 0,
    sort = "rank",
    reverse = false;
  const fmt = (n) => n.toFixed(1);
  const crest = (i) =>
    '<img class="oLid" alt="" src="' + helmetArt(i).toDataURL() + '">';
  function bar(label, n, max) {
    return (
      '<div class="oBar"><span>' +
      label +
      '</span><i><em style="width:' +
      (100 * n) / max +
      '%"></em></i><b>' +
      n +
      "</b></div>"
    );
  }
  function matchup() {
    const picker = body.querySelector(".oOpponent");
    if (!teams[opponent] || index === opponent)
      opponent = order.find((i) => i !== index);
    picker.replaceChildren(
      ...order
        .filter((i) => i !== index)
        .map((i) => new Option(teams[i].city, i)),
    );
    picker.value = String(opponent);
    function update() {
      opponent = +picker.value;
      const [home, away] = team.power.opponents[teams[opponent].abbr];
      body.querySelector(".oOdds").textContent =
        team.abbr + " at home " + fmt(home) + "%   /   Away " + fmt(away) + "%";
    }
    picker.onchange = update;
    update();
  }
  function coach() {
    const c = team.coach,
      i = c.portrait,
      r = team.power;
    body.innerHTML = `
      <div class="oGrid"><article>
        <div class="oBio">
          <div class="oPhoto" role="img" aria-label="${c.name}"><span class="atlas${i >> 4}" style="background-position:${((i % 4) * 100) / 3}% ${(((i >> 2) % 4) * 100) / 3}%"></span></div>
          <div>${crest(index)}<small>Head coach</small><h3>${c.name}</h3><strong>${c.archetype}</strong></div>
        </div>
        <div class="oTeamStats"><span>Rank <b>#${r.rank}</b></span><span>OFF <b>${fmt(r.off)}</b></span><span>DEF <b>${fmt(r.def)}</b></span><span>OVR <b>${fmt(r.ovr)}</b></span></div>
        <section><small>${parkName(team)}</small><h3>${c.identity}</h3>
        <p>${c.note}</p><aside><small>How to beat ${team.city}</small>${c.counter}</aside></section>
        <div class="oVs">
          <label>Win projection vs.<select class="oOpponent" aria-label="Compare opponent"></select></label>
          <div class="oOdds" aria-live="polite"></div>
        </div>
      </article>
      <article><h4>Coaching tendencies <small>0–100</small></h4>
      <section class="oBars">${labels.map((name, n) => bar(name, c.tendencies[n], 100)).join("")}</section>
      <div class="oPair"><div><small>Offense</small>${c.attack}</div><div><small>Defense</small>${c.coverage}</div></div>
      <h4>Draft priorities</h4><ol>${c.priorities.map((p) => "<li>" + p + "</li>").join("")}</ol>
      <button class="oGo" data-show="roster">View roster &nbsp; ▶</button></article></div>`;
    matchup();
  }
  function seasonLines(p) {
    const s = season();
    if (s?.team !== team.abbr) return "";
    const line = s.players[p.num];
    if (!line) return "";
    const items = [];
    if (line.attempts)
      items.push(
        (line.completions || 0) + "/" + line.attempts + " passing",
        (line.passYards || 0) + " pass yds",
        (line.passTD || 0) + " pass TD",
      );
    if (line.carries)
      items.push(
        line.carries + " carries",
        (line.rushYards || 0) + " rush yds",
        (line.rushTD || 0) + " rush TD",
      );
    if (line.catches)
      items.push(
        line.catches + " catches",
        (line.recYards || 0) + " rec yds",
        (line.recTD || 0) + " rec TD",
      );
    for (const [k, label] of [
      ["picksThrown", "INT thrown"],
      ["tackles", "tackles"],
      ["sacks", "sacks"],
      ["interceptions", "INT"],
      ["fieldGoals", "FG"],
      ["extraPoints", "XP"],
    ]) {
      if (line[k]) items.push(line[k] + " " + label);
    }
    return items.length
      ? "<h4>Road to Glory <small>Season " +
          s.number +
          '</small></h4><p class="oSeason">' +
          items.join(" &nbsp;·&nbsp; ") +
          "</p>"
      : "";
  }
  function playerCard() {
    const p = team.players[slot],
      position = p.pos;
    const qb = position === "QB",
      kick = p.group === "Kick",
      defense = ["Front", "DB"].includes(p.group);
    const skills = [
      ["Top speed", p.ms],
      ["First step", p.rs],
      ["Acceleration", p.rp],
      ["Contact power", p.hp],
    ];
    if (qb)
      skills.unshift(
        ["Arm strength", p.v],
        ["Accuracy", p.ap],
        ["Ball control", p.w],
        ["Evasion", p.avoid],
      );
    else if (kick) skills.unshift(["Kick power", p.v], ["Control", p.w]);
    else if (defense) skills.unshift(["Interceptions", p.v]);
    else if (p.group === "Skill")
      skills.unshift(
        ["Hands", p.w],
        ["Ball security", p.v],
        ["Evasion", p.avoid],
      );
    const img = teamSprite(team, team.legacy === "DAL" ? 1 : 0, 42, p.num);
    return `<div class="oPlayer">
       <div class="oPlayerArt"><img src="${img.toDataURL()}" alt=""></div>
       <div><small>${team.abbr} &nbsp; / &nbsp; ${position} &nbsp; #${p.num}</small>
       <h3>${p.name}</h3><strong>${p.role}</strong></div>
       </div>
       <div class="oTeamStats"><span>OVR <b>${p.ovr}</b></span><span>Round <b>${Math.ceil(p.pick / 32)}</b></span><span>Pick <b>#${p.pick}</b></span></div>
       <h4>Player attributes <small>0–15</small></h4><section class="oBars">${skills.map(([name, n]) => bar(name, n, 15)).join("")}</section>
       ${seasonLines(p)}`;
  }
  function roster() {
    body.innerHTML = `<div class="oGroups">${groups.map(([name], n) => '<button data-group="' + n + '" aria-pressed="' + (group === n) + '">' + name + "</button>").join("")}</div>
      <div class="oGrid oRoster"><article class="oList"><h4>${team.city} <small>${groups[group][0]}</small></h4>
      ${groups[group][1]
        .map((n) => {
          const p = team.players[n];
          return `<button data-slot="${n}" aria-pressed="${n === slot}"><b>#${p.num}</b><em>${p.pos}</em><span>${p.name}</span><strong>${p.ovr}</strong>›</button>`;
        })
        .join("")}</article>
      <article class="oCard" aria-live="polite">${playerCard()}</article></div>`;
  }
  function ranking() {
    const rows = teams.map((t, i) => ({ i, city: t.city, ...t.power }));
    rows.sort(
      (a, b) =>
        (reverse ? -1 : 1) *
        (sort === "rank"
          ? a.rank - b.rank
          : sort === "city"
            ? a.city.localeCompare(b.city)
            : b[sort] - a[sort]),
    );
    body.innerHTML = `<article class="oRanks"><h4>League projections <small>8-on-8</small></h4>
      <p>Projected wins against all 31 opponents, home and away. Select a city to scout its coach.</p>
      <div class="oCols">${[
        ["rank", "#"],
        ["city", "Team"],
        ["off", "OFF"],
        ["def", "DEF"],
        ["ovr", "OVR"],
        ["win", "Win %"],
      ]
        .map(
          ([k, l]) =>
            '<button data-sort="' +
            k +
            '" aria-pressed="' +
            (sort === k) +
            '">' +
            l +
            "</button>",
        )
        .join("")}</div>
      ${rows
        .map(
          (
            r,
          ) => `<button class="oRow" data-team="${r.i}" aria-current="${r.i === index}"><b>${r.rank}</b>
      <span>${crest(r.i)}<span>${r.city}<small>${teams[r.i].coach.archetype}</small></span></span>
      <span>${fmt(r.off)}</span><span>${fmt(r.def)}</span><span>${fmt(r.ovr)}</span><strong>${fmt(r.win)}%</strong></button>`,
        )
        .join("")}</article>`;
  }
  function renderOffice() {
    team = teams[index];
    city.value = String(index);
    dialog.style.setProperty("--club", team.uniforms[0][2]);
    for (const tab of tabs)
      tab.setAttribute("aria-pressed", tab.dataset.office === view);
    if (view === "coach") coach();
    else if (view === "roster") roster();
    else ranking();
    body.scrollTop = 0;
  }
  function choose(i) {
    if (i === opponent) opponent = index;
    index = i;
    if (view === "rankings") view = "coach";
    renderOffice();
  }
  city.replaceChildren(
    ...order.map((i) => new Option(teams[i].city + ", " + teams[i].state, i)),
  );
  city.onchange = () => choose(+city.value);
  $("#officePrev").onclick = () =>
    choose(order[(order.indexOf(index) + order.length - 1) % order.length]);
  $("#officeNext").onclick = () =>
    choose(order[(order.indexOf(index) + 1) % order.length]);
  $("#officeClose").onclick = () => dialog.close();
  for (const tab of tabs)
    tab.onclick = () => {
      view = tab.dataset.office;
      renderOffice();
    };
  body.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    const d = button.dataset;
    if (d.team != null) {
      choose(+d.team);
      city.focus();
      return;
    }
    if (d.slot != null) {
      slot = +d.slot;
      for (const b of body.querySelectorAll("[data-slot]"))
        b.setAttribute("aria-pressed", +b.dataset.slot === slot);
      const card = body.querySelector(".oCard");
      card.innerHTML = playerCard();
      if (matchMedia("(max-width:680px)").matches) body.scrollTop = 0;
      return;
    }
    if (d.sort) {
      reverse = sort === d.sort ? !reverse : false;
      sort = d.sort;
    }
    if (d.show) view = d.show;
    if (d.group != null) {
      group = +d.group;
      slot = groups[group][1][0];
    }
    renderOffice();
    if (d.show) dialog.querySelector('[data-office="roster"]').focus();
    else if (d.sort || d.group != null)
      body
        .querySelector(
          d.sort
            ? '[data-sort="' + sort + '"]'
            : '[data-group="' + group + '"]',
        )
        .focus({ preventScroll: true });
  };
  dialog
    .querySelector(".officeHead")
    .style.setProperty("--stadium", "url(" + $("#skyline").src + ")");
  renderOffice();
  dialog.showModal();
}
$("#officeBtn").onclick = () => {
  $("#quickSheet").close();
  openCoachOffice(
    mode === "list" ? menuCursor : selected[side],
    selected[1 - side],
  );
};
