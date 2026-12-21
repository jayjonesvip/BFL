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
const quickMenu = document.querySelector("#quick"), quickSheet = document.querySelector("#quickSheet");
const quickTeams = Array.from(quickMenu.querySelectorAll(".pickCity"));
let quickMinutes;
function syncQuickMenu() {
  for (const [i, button] of quickTeams.entries()) {
    if (button.dataset.team === String(selected[i])) continue;
    const t = club(i);
    button.dataset.team = selected[i];
    button.querySelector("span").textContent = t.name;
    button.style.setProperty("--team", shade(t.uniforms[0][2], -0.26));
    button.setAttribute("aria-label", (i ? "Change opponent, " : "Change team, ") + t.name);
  }
  if (quickMinutes === quarters) return;
  quickMinutes = quarters;
  $("#quickOptions small").textContent = quarters + " min qtrs";
  for (const btn of quickSheet.querySelectorAll("[data-min]"))
    btn.setAttribute("aria-pressed", Number(btn.dataset.min) === quarters);
}
function installQuickMenu() {
  const finish = () => { canvas.focus({preventScroll:true}); render(); };
  for (const [i, button] of quickTeams.entries()) {
    let start = null;
    button.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      start = e;
      button.setPointerCapture(e.pointerId);
    };
    button.onpointercancel = () => { start = null; };
    button.onpointerup = e => {
      if (start?.pointerId !== e.pointerId) return;
      const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
      start = null;
      const swiped = Math.max(Math.abs(dx),Math.abs(dy)) > 24;
      if (!swiped) listOpen(i);
      else if (Math.abs(dx) > Math.abs(dy)) change(i, dx < 0 ? 1 : -1);
      finish();
    };
    button.onclick = e => {
      if (e.detail || mode !== "menu") return; // Keyboard and assistive activation.
      listOpen(i);
      finish();
    };
  }
  $("#shuffle").onclick = () => { shuffleTeams(); finish(); };
  $("#kickBtn").onclick = () => { unlock(); startExhibition(); finish(); };
  $("#quickOptions").onclick = () => quickSheet.showModal();
  quickSheet.querySelector("header button").onclick = $("#quickDone").onclick = () => quickSheet.close();
  quickSheet.onclose = finish;
  for (const btn of quickSheet.querySelectorAll("[data-min]"))
    btn.onclick = () => { setQuarterLength(Number(btn.dataset.min)); syncQuickMenu(); };
  $("#swapBtn").onclick = () => { swapKits(); render(); };
}
// Alternate matchup controls for the dormant simulated opponent.
function arcadeMenu() {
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
  for (const [label, x, w, action] of [
    ["SHUFFLE", 12, 92, shuffleTeams],
    ["SWAP JERSEYS", 108, 116, swapKits],
    [quarters + " MIN QTR", 228, 112, changeTime],
  ]) {
    const over = hit(x, 231, w, 20, action);
    panel(x, 231, w, 20, 2, over ? "#24506a" : "#122c43", over ? sky : "#39627c");
    lettering(label, x + w / 2, 241, 9, white, "center", w - 20);
  }
  arrow(238, 241, -1, sky, 3);
  arrow(330, 241, 1, sky, 3);
}
// The result stays in screen space while the field camera settles underneath.
function resultRibbon(title, detail, accent, age, duration, y, compact = false, size = 1) {
  if (age < 0 || age >= duration) return;
  const u = quietMotion.matches ? 1 : Math.min(1, age / 14);
  ctx.save();
  ctx.font = "34px Anton";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  const w = ctx.measureText(title).width / 2;
  const scale = Math.min(compact ? 0.51 : size, (viewWidth() - 22) / (2 * w + 84)) *
    (1 + (u - 1) ** 2 * (2.5 * u - 1));
  ctx.translate(128, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha *= Math.min(1, (age + 1) / 6, (duration - age) / 16);
  ctx.transform(1, 0, -0.13, 1, 0, 0);
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.translate(w + 9 + i * 8 + (1 - u) * 30, -13);
    ctx.transform(1, 0, -0.35, 1, 0, 0);
    rect(-2, -2, 10, 19, "#051325");
    rect(0, 0, 6, 15, i === 1 ? "#fffceb" : accent);
    ctx.restore();
  }
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#061121";
  ctx.strokeText(title, 0, 6);
  ctx.fillStyle = accent;
  ctx.fillText(title, 0, 6);
  ctx.strokeText(title, 0, 2);
  ctx.fillText(title, 0, 4);
  ctx.fillStyle = "#fffdf1";
  ctx.fillText(title, 0, 1);
  ctx.font = compact ? "15px Anton" : "10px Anton";
  const r = ctx.measureText(detail).width / 2 + 9, h = compact ? 20 : 15;
  rect(-r, 10, r * 2, h, "#061425");
  for (const x of [-r, r - 2]) rect(x, 10, 2, h, accent);
  ctx.fillStyle = accent;
  ctx.fillText(detail, 0, compact ? 26 : 21);
  ctx.restore();
}
function fieldResult() {
  if (mode !== "dead") return null;
  const gold = "#ffce52", teal = "#56f2d8", coral = "#ff795d";
  if (!g.carrier && goalKick()) {
    const miss = g.short ? "SHORT" : (g.goalAim - 0.5) * dir(g.kicker) < 0 ? "WIDE LEFT" : "WIDE RIGHT";
    const kick = g.kind === "pat" ? "EXTRA POINT" : Math.round(fieldGoalYards(g.kicker)) + " YD FIELD GOAL";
    return g.good ? ["KICK IS GOOD!", kick, teal] : ["NO GOOD!", miss, coral];
  }
  const call = g.moment && boothCalls[g.moment.kind][1];
  if (g.conversionGroup) return g.firstDown
    ? ["FIRST DOWN!", "4TH DOWN CONVERSION  /  +" + g.firstDown.gain + " YDS", gold]
    : ["TOUCHDOWN!", "4TH DOWN  /  +6 PTS", gold];
  if (g.stopGroup && !g.stopGroup.turnover) {
    const distance = yard(g.line, g.off) >= 100 ? "GOAL" : Math.max(1, Math.round(Math.abs(g.line - g.spot) / 8));
    return ["4TH DOWN!", g.msg + "  /  4TH & " + distance, teal];
  }
  if (g.msg === "TOUCHDOWN!") return ["TOUCHDOWN!", call ? call + "  /  +6 PTS" : "+6  PTS", gold];
  if (call && g.firstDown) return ["FIRST DOWN!", call + "  /  " + g.firstDown.gain + " YDS", teal];
  if (g.firstDown?.gain >= 25) return ["BIG PLAY!", g.firstDown.gain + " YD GAIN  /  FIRST DOWN", gold];
  if (g.firstDown) return ["FIRST DOWN", g.firstDown.gain + " YD GAIN", teal];
  if (g.msg === "SAFETY!") return ["SAFETY!", club(1 - g.off).abbr + "  +2 PTS", gold];
  if (g.msg === "SACK!") {
    const loss = Math.round(Math.abs(g.carrier.x - g.snapX) / 8);
    return ["SACK!", loss ? "−" + loss + " YDS" : "NO GAIN", gold];
  }
  if (g.msg === "TURNOVER ON DOWNS") return ["TURNOVER ON DOWNS", club(1 - g.off).abbr + " BALL", coral];
  return null;
}
function showResult(result) {
  const start = !g.carrier ? 0 : g.passBounce ? Math.min(54, g.passBounce.length) : 8;
  const y = (g.stopGroup ? g.actors[g.stopGroup.players[0]].y : g.carrier?.y) > 87 ? 78 : 182;
  const duration = g.stopGroup || g.conversionGroup ? toastDuration() : resultFrames + celebrationHold();
  resultRibbon(...result, g.age - start, duration - start, y);
}
function returnRibbon() {
  const recovered = g.recoveredAt != null;
  if (!g.carrier || g.loose || (!recovered && !g.pickReturn)) return;
  const age = g.live - (g.recoveredAt ?? g.returnAt) + (mode === "dead" ? g.age : 0);
  const duration = 90 + extraFrames;
  if (age >= duration) return;
  const title = recovered ? "FUMBLE RECOVERED!" : "INTERCEPTION!";
  const detail = (recovered ? "" : "HE READ THAT PERFECTLY!  /  ") + club(g.off).abbr + "  " + last(g.carrier.p) + (dir(g.off) > 0 ? "  ▶" : "  ◀");
  resultRibbon(title, detail, recovered && !g.fumbleReturn ? "#56f2d8" : "#ffce52",
    age, duration, g.carrier.y < 60 ? 180 : 53, true);
}

function playSummary() {
  const gain = Math.round((g.carrier.x - g.snapX) * dir(g.off) / 8);
  const next = ["", "1ST", "2ND", "3RD", "4TH"][g.down] +
    " & " + (yard(g.line, g.off) >= 100 ? "GOAL" : Math.max(1, Math.round(Math.abs(g.line - g.spot) / 8)));
  const turnover = g.pickReturn || g.recoveredAt != null;
  if (turnover && g.age < 36 && g.live - (g.recoveredAt ?? g.returnAt) < 70) return;
  const y = turnover ? 118 : (g.passBounce?.[0]?.y ?? g.carrier.y) > 86 ? 74 : 174;
  let title = g.msg, detail = next, color = "#56f2d8", size = 0.65;
  if (g.msg.endsWith("ONSIDE RECOVERY")) {
    detail = "FIRST DOWN";
  } else if (g.impact?.monster) {
    title = "HE GOT ROCKED!";
    detail = club(1-g.off).abbr + "  #" + (g.actors[g.impact.defender]?.p?.num ?? "") + "   /   " + g.msg;
    color = yellow;
    size = 0.94;
  } else if (g.msg === "TOUCHBACK") {
    detail = "OWN " + touchbackYard;
  } else if (g.msg === "PASS TIPPED!" || g.msg === "PASS BLOCKED!") {
    title = "PASS DEFLECTED!";
    color = "#ff765f";
  } else if (g.msg === "INCOMPLETE") color = white;
  else if (g.returning) {
    detail = club(g.off).abbr + " BALL";
    if (gain >= 25) {
      title = "BIG PLAY!";
      detail = gain + " YD RETURN";
      size = 0.94;
    }
  }
  if (g.moment && !turnover && !g.impact?.monster)
    detail = boothCalls[g.moment.kind][1] + "  /  " + next;
  resultRibbon(title, detail, color, g.age+2, toastDuration()+2, y, false, size);
}

// The booth sits above the field and never follows the field camera.
function drawBooth() {
  const moment = g.boothCall || g.moment;
  if (!moment?.announce || (mode !== "live" && mode !== "dead")) return;
  const c = ctx,
    t = boothAge();
  const duration = moment.duration ?? boothFrames;
  if (t < 0 || t >= duration) return;
  const anim = quietMotion.matches ? 1 : Math.min(1, t / 10, (duration - t) / 10);

  const scale = Math.min(0.41, viewWidth() / 755);
  const x = moment.right ? 256 + fieldPad() - 328 * scale : 5 - fieldPad();
  c.save();
  c.translate(
    x + (moment.right ? 1 : -1) * 336 * scale * (1 - anim) ** 3,
    3 - fieldInset(),
  );
  c.scale(scale, scale);
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  const ink = "#061427",
    mint = "#51eed7",
    gold = "#ffca50",
    paper = "#fffce9";
  function box(x, y, w, h, f) {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  }
  function panel(x, y, w, h, f) {
    box(x + 5, y, w - 10, h, f);
    box(x, y + 5, w, h - 10, f);
  }
  panel(1, 3, 88, 84, ink);
  panel(1, 0, 88, 83, mint);
  panel(4, 3, 82, 77, ink);
  for (let i = 0; i < 9; i++)
    box(6, 5 + i * 8, 78, 8, i % 2 ? "#193754" : "#15304a");
  panel(99, 14, 224, 62, ink);
  panel(99, 11, 224, 62, ink);
  panel(102, 14, 218, 56, paper);
  for (let i = 0; i < 5; i++) box(87 + i * 4, 42 - i * 3, 4, 5 + i * 6, ink);
  for (let i = 0; i < 4; i++) box(93 + i * 4, 43 - i * 3, 4, 3 + i * 6, paper);
  box(119, 5, 88, 18, ink);
  box(124, 11, 7, 7, "#ff735e");
  c.fillStyle = mint;
  c.font = "13px Anton";
  c.fillText("BFL  /  LIVE", 138, 19);
  c.fillStyle = ink;
  const line = moment.line ?? boothCalls[moment.kind][2];
  c.textAlign = "center";
  c.font = (line.length > 19 ? 22 : 30) + "px Anton";
  c.fillText(line, 211, line.length > 19 ? 55 : 58, 200);
  c.scale(3, 3);
  const bob = quietMotion.matches ? 0 : Math.round(Math.sin(t * 0.31)),
    talk = quietMotion.matches ? 2 : [1, 3, 4, 2, 1, 3][Math.floor(t / 5) % 6];
  const excited = ["bomb", "jump", "fourthScore", "fourthConversion", "broken", "escape"].includes(moment.kind);
  const beat = quietMotion.matches ? 0 : Math.max(0, Math.sin((t-12)*Math.PI/37));
  const punch = quietMotion.matches ? 0 : Math.max(0, Math.sin((t-14)*Math.PI/45));
  const skin = "#ef9c60",
    lit = "#ffc187",
    shadow = "#b66041";
  box(4, 23, 22, 4, ink);
  box(7, 21, 16, 5, ink);
  box(5, 24, 20, 3, "#2976a2");
  box(9, 22, 12, 5, "#164874");
  box(12, 22, 7, 5, paper);
  box(14, 23, 3, 4, gold);
  box(11, 21, 9, 2, shadow);
  c.translate(0, bob - Math.round(beat));
  box(8, 5, 14, 15, ink);
  box(10, 3, 11, 19, ink);
  box(12, 4, 8, 19, ink);
  box(10, 6, 11, 13, skin);
  box(11, 7, 10, 13, lit);
  box(12, 19, 8, 3, skin);
  box(11, 19, 1, 2, shadow);
  box(9, 7, 2, 11, shadow);
  box(11, 8, 1, 9, skin);
  box(9, 4, 13, 3, ink);
  box(8, 6, 5, 5, ink);
  box(12, 6, 4, 2, ink);
  box(11, 4, 9, 1, "#535473");
  box(10, 5, 4, 1, "#888696");
  box(7, 6, 2, 9, ink);
  box(9, 3, 3, 3, ink);
  box(11, 2, 9, 2, ink);
  box(20, 3, 2, 2, ink);
  box(8, 6, 1, 6, paper);
  box(9, 4, 2, 2, paper);
  box(11, 3, 8, 1, paper);
  box(21, 10, 2, 5, ink);
  box(6, 11, 5, 7, ink);
  box(7, 12, 3, 5, mint);
  box(7, 13, 2, 3, "#1487a1");
  for (let x of [13, 18]) {
    const brow = 9 - Math.round(beat * (excited ? 2 : 1));
    box(x, brow, 3, 1, ink);
    if (!excited) box(x === 13 ? x+2 : x, brow+1, 1, 1, ink);
    box(x, 11, 3, 3, paper);
    box(x + 1, 11, 2, 3, ink);
    if (!quietMotion.matches && (t+19)%70 < 5) box(x, 11, 3, 2, lit);
  }
  box(16, 14, 2, 2, skin);
  box(16, 15, 2, 1, shadow);
  box(14, 17, 6, talk, ink);
  box(14, 17, 6, 1, paper);
  if (talk >= 3) box(15, 16 + talk, 4, 1, "#ff7365");
  box(8, 17, 1, 2, ink);
  box(9, 19, 5, 1, ink);
  box(12, 18, 2, 2, ink);
  // Cup the headphones on the first call, then point or pump a fist.
  if (!quietMotion.matches) {
    const ear = Math.max(0, Math.min(1, (t-5)/10, (51-t)/12));
    if (ear > 0) {
      const y = 23 - Math.round(ear*10);
      box(1,y,6,27-y,ink); box(2,y+3,4,23-y,"#2976a2");
      box(2,y,6,5,ink); box(3,y,4,4,skin); box(4,y,3,1,lit);
      box(6,y+2,2,2,lit);
    }
    if (punch > 0) {
      const y = 22 - Math.round(punch * (excited ? 10 : 6));
      box(23,y,6,27-y,ink); box(24,y+4,4,22-y,"#2976a2");
      box(23,y,6,5,ink); box(24,y+1,4,3,skin); box(24,y+1,3,1,lit);
      if (!excited) { box(27,y,5,3,ink); box(27,y+1,4,1,lit); }
    }
  }
  c.restore();
}

// Online Sim is local. All profiles, records and signal readings are fictional.
const onlineSimEnabled = false;
let search = null;
const simRecord = [0, 0];
try {
  const saved = JSON.parse(localStorage.getItem("bfl.sim.record"));
  if (
    Array.isArray(saved) &&
    saved.length === 2 &&
    saved.every((n) => Number.isSafeInteger(n) && n >= 0)
  )
    simRecord.splice(0, 2, ...saved);
} catch {}
function finishRival() {
  if (g.recorded) return;
  g.recorded = true;
  const win = g.score[0] > g.score[1];
  simRecord[win ? 0 : 1]++;
  g.rival[win ? "losses" : "wins"]++;
  try {
    localStorage.setItem("bfl.sim.record", JSON.stringify(simRecord));
  } catch {}
}
function findRival() {
  const handles = [
    "BlitzKing",
    "TurboTom",
    "FourthDown",
    "PocketAce",
    "PickSix",
    "HuddleUp",
    "NoPuntPete",
    "GridironDad",
    "TurfShark",
    "GoalLine",
    "DeepBall",
    "JetSweep",
    "RedZone",
    "SneakAttack",
  ];
  const style = rivalStyles[pick(rivalStyles.length)];
  const pool = teams.map((_, i) => i).filter((i) => !selected.includes(i));
  const wins = 5 + pick(70),
    losses = 3 + pick(56);
  search = {
    age: 0,
    found: 180 + pick(361),
    team: pool[pick(pool.length)],
    rival: {
      handle: handles[pick(handles.length)] + (10 + pick(90)),
      style,
      wins,
      losses,
      level: 1 + Math.floor((2 * wins + losses) / 4),
      ping: 22 + pick(58),
    },
  };
  g = null;
  overlay = "";
  held.clear();
  mode = "matching";
  tone("select");
}
function cancelSearch() {
  search = null;
  goMenu();
  tone("tap");
}
function advanceSearch() {
  const t = ++search.age - search.found;
  if (t === 0 || t === 90) tone("select");
  if (t === 150 || t === 210) tone("tap");
  if (t >= 270) {
    const { team, rival } = search;
    search = null;
    selected[1] = team;
    newGame([0, 0], rival);
  }
}
function signalBars(x, y, ping) {
  const bars = ping < 55 ? 4 : 3;
  for (let j = 0; j < 4; j++)
    rect(x + j * 3, y - 2 * j, 2, 2 + j * 2, j < bars ? sky : "#36526a");
}
function simPing(rival) {
  return (
    rival.ping +
    (quietMotion.matches
      ? 0
      : Math.round(5 * Math.sin(Math.floor(ticks / 48) * 1.31)))
  );
}
function searchScreen() {
  const { age, found, rival: r, team } = search,
    t = age - found,
    ready = t >= 90,
    ping = simPing(r);
  lobby();
  rect(0, 45, 352, 211, "#061322c9");
  panel(21, 49, 310, 171, 5, "#0a1c2e", "#48788b");
  ribbon(23, 51, 306, 21, "#15354b");
  lettering("ONLINE SIM", 32, 62, 9, sky);
  lettering("SIMULATED  /  LOCAL", 319, 62, 6.7, white, "right");
  if (t < 0) {
    const connecting = age < 72;
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      rect(
        174 + Math.cos(a) * 22,
        103 + Math.sin(a) * 22,
        4,
        4,
        j === (quietMotion.matches ? 0 : Math.floor(age / 6) % 12)
          ? yellow
          : "#296681",
      );
    }
    ctx.save();
    ctx.translate(176, 105);
    ctx.scale(2.5, 2.5);
    spinningBall(0, 0, quietMotion.matches ? 0 : (age >> 2) & 3);
    ctx.restore();
    yardText(
      connecting ? "CONNECTING TO SERVER" : "FINDING OPPONENT",
      176,
      147,
      23,
      white,
      265,
    );
    lettering(
      "00:0" +
        Math.floor(age / 60) +
        "   /   " +
        nameOf(0).toUpperCase() +
        " READY",
      176,
      165,
      7.6,
      sky,
      "center",
      260,
    );
    rect(55, 179, 242, 4, "#1b384f");
    rect(55, 179, Math.round((age / found) * 242), 4, sky);
    lettering(
      "YOUR SIM RECORD    " + simRecord.join(" - "),
      176,
      202,
      7.4,
      yellow,
      "center",
    );
  } else {
    lettering("OPPONENT FOUND", 176, 83, 7.4, sky, "center");
    yardText(r.handle, 176, 101, 26, white, 212);
    lettering(
      "LV " +
        r.level +
        "    /    " +
        r.wins +
        " W   " +
        r.losses +
        " L    /    " +
        ping +
        " MS",
      169,
      118,
      7.2,
      "#bbd3e6",
      "center",
      182,
    );
    signalBars(248, 121, ping);
    panel(39, 129, 274, 43, 3, "#142e44", "#2b5267");
    const accent = r.style.blitz ? "#ff9872" : yellow;
    rect(39, 131, 3, 39, accent);
    if (ready) helmet(team, 68, 131, 38, false);
    else yardText("?", 68, 151, 28, sky, 30);
    lettering(r.style.name.toUpperCase(), 98, 142, 10, accent, "left", 205);
    lettering(r.style.tip.toUpperCase(), 98, 159, 6.9, white, "left", 205);
    lettering(
      ready ? nameOf(0) + "  VS  " + teams[team].name : "SELECTING TEAM...",
      176,
      186,
      9.4,
      white,
      "center",
      277,
    );
    lettering(
      ready ? "KICKOFF IN  " + Math.ceil((270 - t) / 60) : "MATCH CONFIRMED",
      176,
      204,
      8,
      sky,
      "center",
    );
  }
  actionButton("CANCEL", 126, 227, 100, 21, cancelSearch);
}
function rivalStatus(left, width) {
  const r = g.rival,
    locked = g.age >= g.lockAt,
    edge = left + width - 8;
  const pulse = quietMotion.matches ? 1 : 0.7 + 0.3 * Math.sin(g.age / 8);
  signalBars(edge - 135, 41, simPing(r));
  lettering(r.handle, edge - 118, 38, 6.7, white, "left", 53);
  ctx.save();
  if (!locked) ctx.globalAlpha = pulse;
  lettering(
    locked ? "PLAY LOCKED" : "SELECTING...",
    edge,
    38,
    6.6,
    locked ? sky : yellow,
    "right",
    62,
  );
  ctx.restore();
}
function waitScreen() {
  const r = g.rival,
    locked = g.age >= g.lockAt;
  rect(-fieldPad(), 28, viewWidth(), 196, "#051526ba");
  panel(11, 84, 234, 73, 4, navy, locked ? sky : yellow);
  lettering(
    "ONLINE SIM   /   " + r.style.name.toUpperCase(),
    128,
    98,
    7,
    sky,
    "center",
    210,
  );
  yardText(
    locked ? "PLAY LOCKED" : "WAITING FOR OPPONENT",
    128,
    119,
    21,
    white,
    218,
  );
  const text = locked
    ? r.handle + " SELECTED A PLAY"
    : r.handle + " IS THINKING" + ".".repeat(1 + (Math.floor(g.age / 18) % 3));
  lettering(text, 128, 141, 7.4, yellow, "center", 206);
}

function rivalReaction(msg, firstDown) {
  if (g.frame - (g.lastReaction ?? -2000) < 1200) return null;
  const scoring = msg === "TOUCHDOWN!",
    stop = msg === "SACK!" || msg === "TURNOVER ON DOWNS";
  if (!scoring && !stop && !(firstDown?.gain >= 20)) return null;
  if (pick(100) >= (scoring ? 65 : 35)) return null;
  g.lastReaction = g.frame;
  const replies = stop
    ? g.off
      ? ["OUCH!", "GOOD DEFENSE!"]
      : ["DENIED!", "GOT YOU!"]
    : g.off
      ? ["LET'S GO!", "WHAT A PLAY!"]
      : ["NICE PLAY!", "NO WAY!"];
  return replies[pick(replies.length)];
}
function reactionToast() {
  const x = viewWidth() - 116;
  panel(x, 29, 110, 19, 3, navy, sky);
  lettering(g.rival.handle, x + 6, 38, 6.2, sky, "left", 45);
  lettering(g.reaction, x + 104, 38, 6.2, white, "right", 48);
}

// Measure the cap height so canvas lettering fits the play cards.
let capRatio = 0.8;
function fontAt(height) {
  return (height / capRatio).toFixed(2) + 'px "Anton", sans-serif';
}
function installType() {
  function measure() {
    ctx.save();
    ctx.font = '100px "Anton", sans-serif';
    ctx.textBaseline = "alphabetic";
    capRatio = ctx.measureText("H").actualBoundingBoxAscent / 100 || 0.75;
    ctx.restore();
    artCache.delete("pitch");
  }
  measure();
  Promise.all([
    document.fonts.load('100px "Anton"'),
    document.fonts.load('100px "Jersey 10"'),
  ]).then(() => {
    measure();
    render();
  });
}
function lettering(text, x, y, height, color, align = "left", limit = 1000) {
  ctx.fillStyle = color;
  ctx.font = fontAt(height);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = align;
  ctx.fillText(text, x, y + height * 0.5, limit);
}
function txt(s, x, y, col = white, align = "left", z = 1) {
  s = String(s).toUpperCase();
  lettering(
    s,
    x,
    y + 3.8 * z,
    7.1 * z,
    col,
    align,
    Math.max(8, s.length * 8 * z),
  );
}
const runInk = "#ffb756",
  passInk = "#54e4cd";
function panel(x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = 0.65;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}
function downAndDistance() {
  const distance = g.line === 0 || g.line === 800
    ? "GOAL" : Math.round(Math.abs(g.line - g.spot) / 8);
  return ["", "1ST", "2ND", "3RD", "4TH"][g.down] + " & " + distance;
}
function playHeader(left, width) {
  badge(ctx, left + 19, 38, 26);
  lettering(
    playing(g.off) ? pageTitles[g.bookPage] : g.bookPage === "types"
      ? "CHOOSE DEFENSE" : g.bookPage.toUpperCase() + " DEFENSE",
    left + 36,
    38,
    7.3,
    white,
    "left",
    width - (g.rival ? 186 : 141),
  );
  if (g.rival) return rivalStatus(left, width);
  lettering(
    (touchLayout.matches ? "TAP" : "CLICK") + (g.bookPage === "types" ? " A CATEGORY" : " A KICK"),
    left + width - 8,
    38,
    5.8,
    "#9bbacb",
    "right",
    98,
  );
}
function runEndpoint(x, line = 0) {
  return Math.max(x + 16, line + 67);
}
// Build routes from the same assignments used by the offense. Reading the
// playbook must not consume any random decisions made during the snap.
function schemeFor(p, pass) {
  const players = p.formation.map(([x, y], k) => [
    k >= lineStart ? 0 : k === 0 && x === -23 ? -25 : x,
    y,
  ]);
  const routes = {};
  let primary = positions.indexOf(p.runner);
  for (let k = 0; k < lineStart; k++) {
    const route = p.routes[k];
    if (pass) {
      const target = route.find((step) => step[0] === "target");
      if (!target && !(p.hint && k === 1)) continue;
      if (target?.[1] === 0) primary = k;
    } else if (k !== primary && !(k === 1 && primary === 4)) continue;
    const path = [players[k]];
    let [x, y] = p.formation[k];
    for (const [act, u, v, ref] of route) {
      if (act === "repeat" && path.length === 2 && x > 0) {
        path.push([205, y]);
        break;
      }
      if (act !== "move" && act !== "drop") continue;
      x = ref === "relative" ? x + u : u;
      y = ref === "relative" ? y + v : v;
      if (pass && x > 225) {
        path.push([225, clamp(y, -72, 72)]);
        break;
      }
      path.push([clamp(x, -80, 225), clamp(y, -72, 72)]);
    }
    if (!pass && k === primary) path.push([runEndpoint(x), clamp(y, -72, 72)]);
    routes[k] = path;
  }
  return { players, primary, routes };
}
const diagrams = plays.map((p, id) => p && schemeFor(p, id >= 8));
// The prompt is part of play selection, so pause and replay can sit above it.
function hasKickOptions() {
  return (
    mode === "call" &&
    playing(g.off) &&
    kickSituation() !== null &&
    g.calls[g.off] < 0 &&
    !g.waiting
  );
}
function kickPrompt() {
  return hasKickOptions() && !g.goForIt;
}
function kickChoice() {
  if (g.kickChoice != null) return g.kickChoice;
  if (kickSituation() !== "fourth") return 1;
  return yard(g.spot, g.off) < 50 ? 0 : inKickRange(g.off) ? 1 : 2;
}
function setKickPrompt(open) {
  g.goForIt = !open;
  g.kickChoice = null;
  openBook("types");
}
function chooseKickOption(index) {
  if (!hasKickOptions()) return;
  if (index === 2) return setKickPrompt(false);
  specialCall(g.off, index === 0 ? "punt" : "fg");
}
function kickOptionKey(code) {
  if (mode === "call" && playing(g.off) && g.bookPage === "special" && !g.waiting) {
    if (code === "KeyP" || code === "KeyF") {
      specialCall(g.off, code === "KeyP" ? "punt" : "fg");
      return true;
    }
    return false;
  }
  if (!hasKickOptions()) return false;
  if (code === "KeyP" || code === "KeyF") {
    chooseKickOption(code === "KeyP" ? 0 : 1);
    return true;
  }
  if (!kickPrompt()) return false;
  if (code === "Enter") chooseKickOption(kickChoice());
  else if (!g.callWait[0]) {
    if (code === "KeyX") chooseKickOption(kickChoice());
    else if (code === "KeyZ") setKickPrompt(false);
    else if (code.startsWith("Arrow")) {
      const prev = code === "ArrowUp" || code === "ArrowLeft";
      const current = kickChoice();
      g.kickChoice =
        kickSituation() === "fourth"
          ? (current + (prev ? 2 : 1)) % 3
          : current === 1
            ? 2
            : 1;
      tone("tap");
    }
  }
  // Number keys and controller taps can't select a card behind the prompt.
  return true;
}
// Offline baseline from fourth-sim.cjs. Interpolate between sampled distances.
// This readout never changes the call, RNG or outcome of the play.
const fourthRates = [
  [1,77], [2,68], [3,62], [4,56], [5,44], [6,44], [7,39], [8,32],
  [9,28], [10,27], [12,25], [15,18], [20,12], [25,10], [30,8],
  [40,5], [50,5], [65,3], [75,3],
];
function fourthEstimate(yards) {
  const need = Math.max(1, yards);
  for (let i = 1; i < fourthRates.length; i++) {
    const [end, high] = fourthRates[i];
    if (need > end) continue;
    const [start, low] = fourthRates[i-1];
    return Math.round(low + (high - low) * (need - start) / (end - start));
  }
  return fourthRates.at(-1)[1];
}
function kickModal(left, width) {
  const choice = kickChoice();
  const distance = Math.round(fieldGoalYards(g.off));
  rect(left, 28, width, 196, "#020b19d9");
  panel(16, 40, 224, 170, 5, navy, "#50748b");
  ribbon(19, 43, 218, 26, "#173a52");
  badge(ctx, 44, 56, 38);
  const situation = kickSituation(),
    late = situation !== "fourth";
  const title = !late
    ? "FOURTH DOWN"
    : situation === "half"
      ? "BEFORE THE HALF"
      : "FOR THE WIN";
  lettering(title, 128, 56, 11, white, "center", 134);
  for (let j = 0; j < 3; j++)
    arrow(208 + j * 6, 56, 1, j === 2 ? sky : "#38857f", 4);
  if (late) {
    const message =
      situation === "half"
        ? "ADD POINTS BEFORE HALFTIME"
        : situation === "tie"
          ? "KICK TO TIE  /  TD TO WIN"
          : "A FIELD GOAL TAKES THE LEAD";
    panel(25, 78, 45, 28, 3, "#081b30", "#42627a");
    lettering(clock(), 47.5, 92, 12, yellow, "center");
    lettering(message, 152, 92, 8, sky, "center", 152);
  }
  const labels = ["PUNT", "FIELD GOAL", "GO FOR IT"];
  for (let j = late ? 1 : 0; j < 3; j++) {
    const y = 75 + j * 42,
      middle = y + 18;
    const hot = hit(25, y, 206, 36, () => chooseKickOption(j));
    const selected = choice === j,
      ink = selected ? navy : white;
    panel(
      25,
      y,
      206,
      36,
      3,
      selected ? yellow : hot ? "#24516b" : "#153047",
      hot ? white : selected ? "#ffec9e" : "#42627a",
    );
    panel(31, y + 5, 27, 26, 2, "#081b30");
    if (j === 0) {
      ctx.drawImage(leather(1), 36, middle - 10, 18, 18);
      rect(35, middle + 4, 3, 1, sky);
      rect(37, middle + 7, 4, 1, sky);
    } else if (j === 1) {
      for (const x of [37, 50]) rect(x, middle - 9, 2, 12, yellow);
      rect(37, middle + 1, 15, 2, yellow);
      rect(43, middle + 3, 3, 6, yellow);
    } else {
      for (let k = 0; k < 3; k++) arrow(38 + k * 5, middle, 1, sky, 5);
    }
    lettering(labels[j], 66, middle, 10, ink);
    if (j === 2 && g.down === 4) {
      const need = Math.max(1, Math.round(Math.abs(g.line - g.spot) / 8));
      lettering(need + (need === 1 ? " YD" : " YDS"), 153, middle, 8,
        selected ? navy : sky, "right", 32);
      panel(161, y + 5, 64, 26, 3, "#081b30");
      lettering("EST.", 167, middle, 7, "#b0c8db");
      lettering(fourthEstimate(need) + "%", 219, middle, 12, sky, "right", 34);
    }
    if (j === 1)
      lettering(
        distance + " YD",
        183,
        middle,
        8,
        selected ? navy : sky,
        "right",
        37,
      );

  }
}
const pageTitles = {
  types: "CHOOSE PLAY TYPE",
  run: "RUN PLAYS",
  pass: "PASS PLAYS",
  special: "SPECIAL TEAMS",
};
function openBook(page) {
  if (page === "trick") {
    if (!playing(g.off)) return;
    if (!g.trickUses) {
      tone("tap");
      overlay = "trickHelp";
      return;
    }
  }
  g.bookPage = page;
  g.bookStart = ticks;
  g.hover = -1;
  held.clear();
  clearTouchPad();
  tone("tap");
}
function pickCard(k) {
  if (mode !== "call" || g.waiting || kickPrompt()) return;
  if (g.bookPage === "types") {
    if (k < (playing(g.off) ? 4 : 2)) openBook(["run", "pass", "trick", "special"][k]);
  } else if (g.bookPage === "trick") {
    if (trickPlays[k]) choose(0, trickStart + k);
  } else if (g.bookPage === "special") {
    if (k < 2) specialCall(0, k ? "fg" : "punt");
  } else choose(0, (playing(g.off) ? playSlots : defenseSlots)[g.bookPage][k]);
}
function bookButton(x, label, ink, act) {
  const hot = hit(x, 199, 70, 20, act);
  panel(x, 199, 70, 20, 3, hot ? "#26536a" : "#17344a", hot ? ink : "#42627a");
  if (label === "BACK") {
    arrow(x + 10, 209, -1, sky, 3);
    lettering(label, x + 18, 209, 7, white);
  } else {
    lettering(label, x + 29, 209, 7, ink, "center");
    bookChevrons(x + 55, 209, ink);
  }
}
function bookBack(left) {
  bookButton(left + 8, "BACK", sky, () => openBook("types"));
}
function bookChevrons(x, y, ink) {
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 5 - 2, y - 3);
    ctx.lineTo(x + i * 5 + 1, y);
    ctx.lineTo(x + i * 5 - 2, y + 3);
    ctx.strokeStyle = i ? ink : ink + "77";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}
const kickInk = "#a7b8ff";
function playTypes(left, width, enabled) {
  const special = g.bookPage === "special";
  const defense = !playing(g.off);
  const count = special || defense ? 2 : 4;
  const margin = count === 2 ? Math.round(width / 10) : 8;
  const gap = count === 2 ? 8 : 5;
  const w = (width - margin * 2 - gap * (count - 1)) / count;
  const cardY = special || hasKickOptions() ? 49 : 59;
  for (let k = 0; k < count; k++) {
    const x = left + margin + k * (w + gap);
    const type = defense ? k + 5 : special ? k + 3 : [0, 1, 7, 2][k];
    const locked = type === 7 && !g.trickUses;
    const hot = enabled && hit(x, cardY, w, 146, () => pickCard(k));
    const distance = Math.round(fieldGoalYards(g.off));
    const detail = defense ? (k ? "8 CALLS   /   COVER ROUTES" : "8 CALLS   /   STOP THE RUN") :
      type < 2 ? "8 PLAYS" : type === 7 ? (locked ? "HOW TO UNLOCK" : "4 PLAYS") : type === 2 ? "PUNT  /  FG" :
      type === 3 ? "CHANGE POSSESSION" :
      distance + " YD  /  " + (inKickRange(g.off) ? "IN RANGE" : "OUT OF RANGE");
    typeCard(x, cardY, w, type, detail, hot, locked);
  }
  if (!enabled) return;
  if (count === 4 && !hasKickOptions()) {
    const ready = g.trickUses;
    lettering(ready ? "TRICK PLAYS   /   " + ready + " SAVED   /   USE ONE NOW OR SAVE FOR LATER" :
      "UNLOCK TRICK PLAYS   /   SACK, INTERCEPTION, FUMBLE TAKEAWAY OR RETURN TD",
      128, 215, 5.8, ready ? trickInk : "#aac6d8", "center", width - 18);
  }
  if (special) {
    bookBack(left);
    const kicker = last(person(g.off, 28)), range = Math.floor(kickRange(g.off));
    lettering("KICKER  " + kicker + "    /    RANGE  " + range + " YD",
      left + width - 9, 209, 6.7, sky, "right");
  } else if (hasKickOptions()) {
    actionButton(kickSituation() === "fourth" ? "4TH DOWN OPTIONS" : "KICK OPTIONS",
      68, 199, 120, 20, () => setKickPrompt(true));
  }
}
const trickInk = "#f69dff";
function typeCard(x, y, width, type, detail, hot, locked) {
  const title = ["RUN", "PASS", "SPECIAL TEAMS", "PUNT", "FIELD GOAL", "RUN DEFENSE", "PASS DEFENSE", "TRICK PLAYS"][type];
  const ink = locked ? "#95aabb" : [runInk, passInk, kickInk, kickInk, yellow, runInk, passInk, trickInk][type];
  const mid = width / 2;
  ctx.save();
  ctx.translate(x, y);
  panel(0, 2, width, 146, 4, "#020912");
  panel(0, 0, width, 146, 4, "#102b41", hot ? white : ink + "c0");
  ctx.beginPath();
  ctx.roundRect(0.5, 0.5, width - 1, 145, 3.5);
  ctx.clip();
  exhibitionStadium ??= stadiumCanvas(960, 700);
  ctx.drawImage(exhibitionStadium, 0, 1, width, 97);
  rect(0, 0, width, 98, hot ? "#03102430" : "#03102470");
  const glow = ctx.createRadialGradient(mid, 50, 4, mid, 50, 68);
  glow.addColorStop(0, ink + "70");
  glow.addColorStop(1, ink + "00");
  rect(0, 0, width, 96, glow);
  rect(0, 0, width, 2, ink);
  for (let t = 0; t < 3; t++) {
    ctx.fillStyle = ink + "33";
    ctx.beginPath();
    const p = width - 5 - t * 7;
    ctx.moveTo(p, 2);
    ctx.lineTo(p - 4, 2);
    ctx.lineTo(p - 12, 15);
    ctx.lineTo(p - 8, 15);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(mid, 81);
  const scale = Math.min(1, width / (type === 3 ? 155 : type === 2 ? 120 : 96));
  ctx.scale(scale, scale);
  ctx.translate(-mid, -81);
  typeArtwork(type, mid, ink);
  ctx.restore();
  if (type === 7 && !locked) {
    panel(mid - 13, 7, 26, 14, 3, ink, white);
    lettering("×" + g.trickUses, mid, 14, 9, navy, "center", 22);
  }
  ribbon(0, 93, width, 33, hot ? ink : "#142f45");
  rect(0, 93, width, 1, ink);
  rect(0, 126, width, 20, "#0b1e2e");
  const size = width < 72 ? 11 : 15;
  if (!hot) lettering(title, mid, 111, size, "#03101d", "center", width - 8);
  lettering(title, mid, 109, size, hot ? navy : white, "center", width - 8);
  if (locked) {
    rect(0, 2, width, 124, "#05132188");
    panel(mid - 7, 32, 14, 15, 6, ink);
    panel(mid - 4, 35, 8, 10, 4, navy);
    panel(mid - 10, 40, 20, 14, 2, ink);
    rect(mid - 1.5, 44, 3, 6, navy);
    lettering(detail, mid, 136, 7, hot ? white : trickInk, "center", width - 6);
  } else {
    lettering(detail, 5, 136, 6.8, ink, "left", width - 21);
    bookChevrons(width - 13, 136, ink);
  }
  ctx.restore();
}
function typeArtwork(type, mid, ink) {
  if (type === 7) {
    ctx.translate(mid, 0);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      for (let n = 0; n < 6; n++) rect(n * 6, 29 - n * 3, 4, 2, ink);
      arrow(38, 12, 1, ink, 5);
      ctx.drawImage(uniformSprite(side < 0 ? 61 : 60, 0, person(0, side < 0 ? 0 : 2).num, false, true),
        -20, 25, 72, 60);
      ctx.restore();
    }
    return;
  }
  if (type === 5 || type === 6) {
    const run = type === 5;
    ctx.translate(mid, 0);
    ctx.scale(-1, 1);
    rect(-28, 83, 56, 3, "#03101cb8");
    rect(-20, 81, 40, 3, "#041629ad");
    if (run) {
      for (let j = 0; j < 3; j++) {
        bookChevrons(-61 + j * 9, 55, ink);
        rect(-60 + j * 9, 67 + j * 4, 28 - j * 2, 1, ink + "bb");
      }
      for (let n = 0; n < 14; n++)
        rect(-23 - n * 11 % 26, 81 - n * 7 % 12, n % 2 + 1, 1, n % 3 ? "#c6a367" : "#a2de72");
    } else {
      for (let j = 0; j < 3; j++)
        rect(34 + j * 4, 10 + j * 5, 11 - j * 2, 1.5, ink + "c0");
    }
    const sprite = uniformSprite(run ? 43 : 64, 0, person(0, run ? 21 : 26).num, true, true);
    ctx.drawImage(sprite, run ? -62 : -57, run ? 3 : 5, 108, 90);
    return;
  }
  const x = mid - (type >= 2 ? 15 : 0);
  if (type === 3) {
    for (let n = 0; n < 9; n++)
      rect(x + 47 + 5 * n, 35 - 7 * n + 0.89 * n * n, 2.5, 1.4, "#eef4ffce");
    ctx.drawImage(uniformSprite(42, 1, person(1, 2).num, true, true), mid + 42, 55, 32, 27);
  } else if (type >= 2) {
    const post = mid + 37;
    rect(post - 1, 43, 2, 32, "#dad7ab");
    rect(post - 2, 64, 4, 10, "#224575");
    for (const s of [-1, 1]) {
      rect(post + s * 13 - 1, 13, 2, 33, yellow);
      rect(post + s * 13 - 1, 11, 2, 3, "#ff7d54");
    }
    rect(post - 14, 44, 28, 2, yellow);
  } else if (type === 0) {
    for (const [dx, y, len] of [[-55,42,33],[-41,47,24],[-59,52,25],[-47,58,29],[-53,67,20]]) {
      rect(x + dx, y, len, 1, ink + "b0");
      rect(x + dx + len - 9, y - 1, 13, 1, "#ffffff8c");
    }
    for (let n = 0; n < 13; n++)
      rect(x - 25 - (n * 13 % 26), 81 - (n * 11 % 13), n % 2 + 1, 1, n % 3 ? "#c6a367" : "#a2de72");
  }
  rect(x - 24, 82, 48, 3, "#020a1bb8");
  rect(x - 19, 80, 40, 3, "#05142294");
  const pose = [60, 61, 63, 62, 63][type];
  const player = person(0, [2, 0, 28, 29, 28][type]);
  ctx.drawImage(uniformSprite(pose, 0, player.num, false, true), x - 48, 15, 96, 80);
}
const motionColors = {
  gold: "#ffca55",
  pink: "#ff669e",
  mint: "#51ead5",
  blue: "#8abaff",
  purple: "#d39aff",
  red: "#ff8164",
  ink: "#051323",
};
function motionCard(p, i, d, pass, step, hot) {
  const c = ctx,
    { gold, pink, mint, blue, purple, red, ink } = motionColors;
  function box(x, y, w, h, col, r = 0, stroke, l = 1) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = col;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = l;
      c.stroke();
    }
  }
  function txt(t, x, y, size, col = white, align = "left", w = 700) {
    lettering(t, x, y, size * 0.87, col, align, w);
  }
  function line(points, col, l = 1, arrow = false) {
    c.strokeStyle = col;
    c.lineWidth = l;
    c.beginPath();
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.stroke();
    if (arrow) {
      let [x, y] = points.at(-1),
        [a, b] = points.at(-2);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(y - b, x - a));
      c.beginPath();
      c.moveTo(2, 0);
      c.lineTo(-6, -4);
      c.lineTo(-6, 4);
      c.closePath();
      c.fillStyle = col;
      c.fill();
      c.restore();
    }
  }
  function dot(x, y, r, col, sq = false) {
    if (sq) return box(x - r, y - r, r * 2, r * 2, col, 1, ink, 1.5);
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 1.5;
    c.stroke();
  }
  function gradient(h, a, b) {
    let g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  c.save();
  const accent = d ? blue : pass ? mint : "#ffae5f";
  box(
    0,
    0,
    161,
    159,
    gradient(34, "#26465e", "#132b40"),
    8,
    hot ? white : "#40607a",
    hot ? 4 : 1.5,
  );
  txt(p.name, 80.5, 16, 17, white, "center", 149);
  box(2, 33, 157, 98, "#0a202e");
  for (let x = 10; x < 158; x += 16) {
    box(x, 33, 1, 98, "#ffffff0d");
    for (let y of [42, 118]) box(x, y, 1, 4, "#ffffff32");
  }
  c.save();
  if (g.off) {
    c.translate(161, 0);
    c.scale(-1, 1);
  }
  let los = d ? 46 : 52;
  box(los, 33, 2, 98, "#5785b6");
  let project = ([x, y]) => [
    Math.max(
      8,
      Math.min(152, los + x * (x < 0 ? 0.67 : d ? 0.85 : pass ? 0.48 : 1.32)),
    ),
    82 + y * 0.56,
  ];
  let frames = playMotion[g.bookPage][+d][i],
    n = Math.min(step, frames.length - 1);
  c.save();
  c.beginPath();
  c.rect(2, 33, 157, 98);
  c.clip();
  if (!d) {
    for (let k of Object.keys(p.routes).sort(
      (a, b) => (a == p.primary) - (b == p.primary),
    )) {
      let main = k == p.primary;
      line(
        p.routes[k].map(project),
        main ? (pass ? pink : gold) : mint + "bb",
        main ? 3 : 1.55,
        true,
      );
    }
  } else
    p.roles.forEach(({ role, lane, width, depth, fit }, k) => {
      let [x, y] = project([depth, lane - 80]),
        from = project(frames[0][k]),
        col = k < 5 ? purple : mint;
      if (role === "zone" && !fit) {
        c.beginPath();
        c.ellipse(x, y, depth > 60 ? 17 : 13, width * 0.51, 0, 0, 7);
        c.fillStyle = col + "26";
        c.fill();
        c.strokeStyle = col + "bb";
        c.lineWidth = 1.2;
        c.setLineDash(k < 5 ? [3, 2] : []);
        c.stroke();
        c.setLineDash([]);
      } else if (role === "man") {
        c.setLineDash([3, 3]);
        line([from, [48, y]], blue, 1.6);
        c.setLineDash([]);
        dot(48, y, 3, blue);
      } else
        line(
          [from, [role === "spy" ? 44 : fit ? 38 : 13, y]],
          role === "spy" ? gold : fit ? purple : red,
          2,
          true,
        );
    });
  let colors = frames[0].map((_, k) =>
    d
      ? p.roles[k].role === "spy"
        ? gold
        : k < 3
          ? red
          : k < 5
            ? purple
            : mint
      : k === p.primary
        ? pass
          ? pink
          : gold
        : k === 0
          ? blue
          : k >= 5
            ? white
            : mint,
  );
  frames[n].forEach((pt, k) => {
    if (n)
      line(
        frames.slice(Math.max(0, n - 9), n + 1).map((f) => project(f[k])),
        colors[k] + "85",
        2.6,
      );
  });
  for (let k of [5, 6, 7, 0, 2, 3, 4, 1]) {
    let [x, y] = project(frames[n][k]),
      main = !d && k === p.primary;
    if (main) dot(x, y, 6.4, white);
    dot(x, y, main ? 5 : 4, colors[k], d ? k < 3 : k >= 5);
  }
  c.restore();
  c.restore();
  box(2, 131, 157, 1, accent + "88");
  txt(
    d
      ? /RUSH/.test(p.tag)
        ? pass
          ? "ALL MAN"
          : "INSIDE"
        : p.tag
      : p.tag || (pass
          ? [
              "SCREEN",
              "QUICK",
              "VERTICAL",
              "FAKE",
              "CROSS",
              "SHORT",
              "DEEP",
              "DEEP",
            ]
          : [
              "INSIDE",
              "POWER",
              "EDGE",
              "MISDIRECTION",
              "OUTSIDE",
              "MISDIRECTION",
              "OUTSIDE",
              "DRAW",
            ])[i],
    7,
    145,
    13,
    accent,
    "left",
    85,
  );
  txt(
    d
      ? p.roles.filter((r) => ["rush", "edge"].includes(r.role)).length +
          " RUSH"
      : (pass ? "TO " : p.primary === 4 ? "WR " : "RB ") + "#" + p.num,
    153,
    145,
    13,
    white,
    "right",
  );
  c.restore();
}
function callScreen() {
  const barHeight = viewWidth() === 398 ? 25 : 22;
  rect(-fieldPad(), 0, viewWidth(), viewHeight(), "#071421");
  // Shift the cards and their tap targets together, keeping the diagrams full size.
  ctx.save();
  ctx.translate(0, -25);
  drawSelection();
  ctx.restore();
  gameBar(viewHeight() - barHeight, barHeight);
}
function drawSelection() {
  const left = -fieldPad(),
    width = viewWidth(),
    defending = !playing(g.off);
  hoverPlay = -1;
  const prompt = kickPrompt();
  if (g.bookPage === "types" || g.bookPage === "special") {
    playHeader(left, width);
    playTypes(left, width, !prompt && !g.waiting);
    if (prompt) kickModal(left, width);
    else if (g.waiting) waitScreen();
    return;
  }
  const trick = g.bookPage === "trick";
  const pass = g.bookPage === "pass",
    w = (width - 22) / 4;
  const frame = (ticks - (g.bookStart || 0)) % 240;
  const step = Math.max(0, Math.floor((frame - 36) / 6));
  const calls = defending
    ? defenseSlots[g.bookPage].map((id) => coverages[id])
    : (trick ? trickPlays : playSlots[g.bookPage]).map((slot) => {
        const id = trick ? null : club(0).book[slot],
          scheme = trick ? schemeFor(slot, slot.pass) : diagrams[id];
        return {
          ...scheme,
          name: trick ? slot.name : plays[id].name,
          tag: trick ? slot.pass ? "PASS" : "RUN" : null,
          num: person(0, positions[scheme.primary]).num,
        };
      });
  if (trick) {
    lettering("TRICK PLAYS", 128, 61, 11, trickInk, "center");
    lettering(g.trickUses + " SAVED   /   FAKES AND HANDOFFS ARE AUTOMATIC", 128, 75, 6, sky, "center");
  }
  for (let k = 0; k < calls.length; k++) {
    const x = left + 5 + (k % 4) * (w + 4),
      y = trick ? 86 : k < 4 ? 51 : 129;
    const height = trick ? 94 : 75;
    const over = !g.waiting && hit(x, y, w, trick ? height + 17 : height, () => pickCard(k));
    if (over) hoverPlay = k;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / 161, height / 159);
    motionCard(
      calls[k],
      k,
      defending,
      trick ? trickPlays[k].pass : pass,
      step,
      !mobile.matches && over,
    );
    ctx.restore();
    if (trick) lettering(trickPlays[k].hint.toUpperCase(), x + w/2, 190, 6, white, "center", w - 2);
  }
  if (g.waiting) return waitScreen();
  const tab = (x, size, label, page) => {
    const active = page === g.bookPage;
    const hot = !active && hit(x, 30, size, 18, () => openBook(page));
    panel(
      x,
      31,
      size,
      16,
      2,
      active ? passInk : hot ? "#335973" : "#19354b",
      active ? "#acfff6" : "#40607a",
    );
    lettering(
      label,
      x + size / 2,
      39,
      6.4,
      active ? navy : white,
      "center",
      size - 6,
    );
  };
  const unlocked = !defending && g.trickUses;
  const span = (width - 46) / (defending ? 2 : unlocked ? 4 : 3);
  if (!defending)
    tab(left + 39 + (unlocked ? 3 : 2) * span, span - 3, "SPECIAL TEAMS", "special");
  if (unlocked) tab(left + 39 + 2 * span, span - 3, "TRICK PLAYS", "trick");
  tab(left + 5, 31, "BACK", "types");
  for (const [i, page] of ["run", "pass"].entries())
    tab(
      left + 39 + i * span,
      span - 3,
      page.toUpperCase() + (defending ? " DEFENSE" : ""),
      page,
    );

  const { red, purple, mint, blue, pink, gold } = motionColors;
  const labels = trick ? [["QB", blue], ["RUNNER", gold], ["TARGET", pink], ["LINE", white]] : defending
    ? [
        ["DL", red],
        ["LB", purple],
        ["DB", mint],
        ["SPY", yellow],
        ["MAN", blue],
      ]
    : [
        ["QB", blue],
        ["LINE", white],
        [pass ? "ROUTE" : "BLOCKER", mint],
        [pass ? "TARGET" : "RUNNER", pass ? pink : yellow],
      ];
  const spacing = Math.min(48, (width - 10) / labels.length);
  labels.forEach(([label, color], i) => {
    const x =
      128 + (i - (labels.length - 1) / 2) * spacing - label.length * 1.55;
    panel(x - 6, 211, 4, 4, label === "DL" || label === "LINE" ? 0 : 2, color);
    lettering(label, x, 213, 6, "#bed7e8");
  });
  rect(left + 5, 222, ((width - 10) * frame) / 240, 0.7, passInk);
}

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

// Select the strongest individual performance on the winning team.
function gameStar(i) {
  let best;
  for (const [num, row] of Object.entries(g.playerStats?.[i] || {})) {
    const {
      pos,
      passYards = 0,
      passTD = 0,
      picksThrown = 0,
      rushYards = 0,
      rushTD = 0,
      recYards = 0,
      recTD = 0,
      catches = 0,
      carries = 0,
      tackles = 0,
      sacks = 0,
      interceptions = 0,
      fieldGoals = 0,
      extraPoints = 0,
    } = row;
    const grade =
      passYards / 22 +
      passTD * 4 -
      picksThrown * 2 +
      (rushYards + recYards) / 10 +
      (rushTD + recTD) * 6 +
      catches * 0.35 +
      sacks * 3 +
      tackles * 1.3 +
      interceptions * 7 +
      fieldGoals * 3 +
      extraPoints;
    if (grade <= 0 || grade <= best?.grade) continue;
    const [labels, values] =
      fieldGoals || extraPoints
        ? [
            ["FG", "XP", "PTS"],
            [fieldGoals, extraPoints, 3 * fieldGoals + extraPoints],
          ]
        : tackles || interceptions
          ? [
              ["TACKLES", "INT", "SACKS"],
              [tackles, interceptions, sacks],
            ]
          : pos === "QB"
            ? [
                ["PASS YDS", "RUSH YDS", "TD"],
                [passYards, rushYards, passTD + rushTD],
              ]
            : carries && catches
              ? [
                  ["TOUCHES", "YARDS", "TD"],
                  [carries + catches, rushYards + recYards, rushTD + recTD],
                ]
              : carries
                ? [
                    ["CAR", "YARDS", "TD"],
                    [carries, rushYards, rushTD],
                  ]
                : [
                    ["REC", "YARDS", "TD"],
                    [catches, recYards, recTD],
                  ];
    best = { grade, num: Number(num.replace(/^(old-)+/, "")), name: row.name, pos, labels, values, title: "GAME MVP" };
  }
  return (
    best || {
      num: person(i, 0).num,
      name: person(i, 0).name,
      pos: "CAPTAIN",
      title: "TEAM WIN",
      labels: ["POINTS", "YARDS", "DOWNS"],
      values: [g.score[i], g.stats[i].yards, g.stats[i].downs],
    }
  );
}
function broadcastScene(kind, seconds) {
  const N = "#051426",
    W = "#fffbee",
    T = "#59efd8",
    G = "#ffca50",
    R = "#ff765f",
    C = ctx;
  const cap = (x) => Math.max(0, Math.min(1, x)),
    ease = (x) => cap(x) ** 2 * (3 - 2 * cap(x));
  function txt(s, x, y, h, col = W, align = "center", skew = 0) {
    C.save();
    C.translate(x, y);
    C.transform(1, 0, skew, 1, 0, 0);
    C.font = h + "px Anton";
    C.textBaseline = "middle";
    C.textAlign = align;
    C.fillStyle = col;
    C.fillText(s, 0, 0, h === 19 ? 102 : h === 17 ? 92 : h === 13 ? 184 : 398);
    C.restore();
  }
  function poly(col, ...q) {
    C.fillStyle = col;
    C.beginPath();
    for (let i = 0; i < q.length; i += 2) C.lineTo(q[i], q[i + 1]);
    C.closePath();
    C.fill();
  }
  function guy(id, x, y, i, num, left = false, sz = 1) {
    C.save();
    C.translate(x, y);
    C.scale(left ? -sz : sz, sz);
    rect(-8, 1, 16, 2, "#03243177");
    C.drawImage(
      uniformSprite(id, i, num, left, false),
      -13.8,
      -17.25,
      27.6,
      23,
    );
    C.restore();
  }
  function drone(t) {
    const primary = hostClub().uniforms[0][2];
    const fans = [primary, N, W, primary, hostClub().uniforms[0][5], N];
    const rise = ease((t - 3) / 4.8),
      z = t * 12 - 28,
      alt = 2 + rise * 21 + 12 * ease((t - 2.1) / 1.1),
      h = 108 - rise * 7,
      dx = 5 * Math.sin(t * 1.1) * ease((t - 3.3) / 2);
    C.save();
    C.translate(199, 112);
    C.rotate(0.045 * Math.sin(t * 1.6) * ease((t - 2) / 2));
    C.translate(-199, -112);
    panorama(-35, -10, 478, h + 8, 65 * t);
    stands(-28, h - 34 + rise * 19, 455, 36, Math.floor(t * 22));
    rect(-31, h + 2, 460, 220, "#0a654d");
    const project = (x, y, b) => [
      199 + ((x - dx) * 149) / (b - z),
      h + ((alt - y) * 149) / (b - z),
    ];
    const face = (col, x, y, b, X, Y, B) =>
      poly(
        col,
        ...project(x, y, b),
        ...project(X, y, b),
        ...project(X, Y, B),
        ...project(x, Y, B),
      );
    const backY = h + (alt * 149) / (120 - z);
    for (let base = backY; base > h - 14; base -= 42) {
      stands(
        -31,
        Math.max(h - 14, base - 42),
        460,
        Math.min(42, base - h + 14),
        Math.floor(t * 8),
      );
      rect(-31, base - 3, 460, 3, N);
    }
    rect(-31, backY - 4, 460, 5, N);
    for (let a = 0; a < 6; a++) badge(C, a * 80, backY - 2, 12);
    for (let m = 120; m >= 0; m -= 5) {
      if (m - z < 0.4) continue;
      let u = Math.max(z + 0.2, m - 5);
      face(
        m < 11 || m > 110
          ? hostClub().uniforms[0][2]
          : m % 10
            ? "#17805b"
            : "#127955",
        -27,
        0,
        u,
        27,
        0,
        m,
      );
      face("#ecffec", -27, 0.01, m - 0.23, 27, 0.01, m);
      for (let side of [-1, 1]) {
        let x = side * 27;
        face("#fbfff2", x, 0, u, x + side * 0.55, 0, m);
        face("#ffffff99", side * 7, 0, m - 0.18, side * 7 + 0.6, 0, m);
        if (m % 10 === 0 && m > 10 && m < 110) {
          let [xx, yy] = project(side * 19, 0, m);
          txt(Math.min(m - 10, 110 - m), xx, yy, 370 / (m - z), "#faffed");
        }
      }
    }
    for (const x of [-1, 1]) {
      const [xx, yy] = project(x * 29, 0, 119),
        [end, ey] = project(x * 29, 0, z + 1);
      const [outer, top] = project(x * 47, 19, 119),
        [near, nt] = project(x * 47, 19, z + 1);
      poly("#183349", xx, yy, outer, top, near, nt, end, ey);
      poly("#fdf3d4", xx, yy, xx, yy + 1, end, ey + 14, end, ey);
      for (let m = 118; m > z + 3; m -= 2) {
        const [px, py] = project(x * 29, 0, m);
        if (px < -45 || px > 444) continue;
        const v = 148 / (m - z);
        for (let row = 0; row < 20; row++)
          rect(
            px + x * row * v * 0.9,
            py - (row + 1) * v,
            v * 1.2,
            v * 0.86,
            row === 10 ? (m % 8 ? primary : G) : fans[(m + row * 3 + Math.floor((m * row) / 5)) % 6],
          );
      }
    }
    for (const b of [110, 10])
      if (b > z + 0.5) {
        const [xx, yy] = project(0, 0, b),
          v = 149 / (b - z);
        rect(xx - 0.14 * v, yy - 3 * v, 0.28 * v, 3 * v, G);
        rect(xx - 3 * v, yy - 3.25 * v, 6 * v, 0.25 * v, G);
        for (const x of [-3, 3])
          rect(xx + x * v, yy - 11 * v, 0.24 * v, 8 * v, G);
      }
    if (z < 0) {
      const [l, top] = project(-4, 5, 0),
        [r, bot] = project(4, 0, 0);
      rect(-40, -40, 500, top + 40, N);
      rect(-40, top, l + 40, bot - top, N);
      rect(r, top, 500, bot - top, N);
      rect(-40, bot, 500, 300, "#172d42");
      for (let b = 0; b > z + 0.1; b -= 3) {
        const [x, y] = project(-4, 5, b),
          [X, Y] = project(4, 0, b),
          v = 149 / (b - z);
        rect(x, y, X - x, 0.18 * v, "#274359");
        rect(199 - v, y, 2 * v, 0.1 * v, W);
        for (let s of [x, X]) {
          rect(s, y, 0.12 * v, Y - y, "#29435d");
          rect(s, y + 0.6 * v, 0.1 * v, 2.1 * v, T);
          rect(s, Y - 0.4 * v, 0.13 * v, 0.4 * v, G);
        }
        for (let side of [-1, 1])
          rect(199 + side * 2 * v, Y, v * 0.3, v * 0.07, "#7a9da6");
      }
    }
    C.restore();
    rect(12, 12, 95, 16, N);
    badge(C, 29, 20, 24);
    txt("DRONE CAM", 72, 20, 9, T);
    rect(334, 12, 51, 16, N);
    rect(341, 18, 4, 4, R);
    txt("LIVE", 364, 20, 9);
    if (t > 4) {
      let y = 196 + 48 * (1 - ease((t - 4) * 2));
      rect(14, y - 13, 158, 28, N);
      rect(14, y - 13, 3, 28, G);
      txt(hostClub().name.toUpperCase(), 24, y, 17, W, "left", -0.12);
      txt("HALFTIME", 123, y, 8, T, "left");
    }
  }
  function end(t) {
    const win = Number(g.score[1] > g.score[0]),
      lose = 1 - win,
      mvp = gameStar(win);
    const jersey = (i, n) => person(i, n).num,
      name = (i) => club(i).name.toUpperCase(),
      final = g.q === 5 ? "FINAL OT" : "FINAL";
    panorama(0, 0, 398, 97, t * 9);
    stands(0, 94, 398, 48);
    rect(0, 142, 398, 82, "#107351");
    rect(0, 145, 398, 3, W);
    rect(0, 207, 398, 2, "#90d6b5");
    for (let j = -4; j <= 4; j++)
      poly(
        "#ade3cc88",
        199 + j * 45,
        148,
        200 + j * 45,
        148,
        201 + j * 74,
        224,
        198 + j * 74,
        224,
      );
    for (let j = 0; j < 5; j++) {
      let u = (t + j * 0.19) % 1;
      guy(
        u < 0.25 ? 65 : u < 0.66 ? 69 : 70,
        60 + j * 35,
        176 + Math.sin(j * 3) * 7 - 10 * Math.sin(3.14 * cap((u - 0.16) * 2)),
        win,
        jersey(win, j * 2),
        j > 2,
        1.75,
      );
    }
    for (let j = 0; j < 4; j++)
      guy(
        t < 0.7 ? 84 : Math.floor(t * 6 + j) % 6,
        247 + j * 29 + Math.max(0, t - 0.7) * 22,
        182 + (j % 2) * 12,
        lose,
        jersey(lose, j * 2),
        false,
        1.65,
      );
    if (t < 4) {
      rect(0, 190, 398, 34, N);
      txt(name(win) + "   " + g.score[win], 112, 207, 19, W);
      txt(final, 199, 207, 13, T);
      txt(g.score[lose] + "   " + name(lose), 283, 207, 19, W);
      C.save();
      C.translate(71, 0);
      resultRibbon(
        name(win) + " WINS!",
        final + "   /   " + g.score[win] + " – " + g.score[lose],
        G,
        t * 60,
        240,
        75,
      );
      C.restore();
    } else {
      let u = ease((t - 4) * 2);
      rect(0, 0, 398, 224, "#031120c9");
      C.save();
      C.translate(410 * (1 - u), 0);
      rect(23, 24, 352, 176, N);
      rect(23, 24, 352, 2, T);
      rect(23, 198, 352, 2, G);
      rect(24, 27, 350, 38, "#102b40");
      badge(C, 55, 46, 41);
      txt(club(win).abbr + "   " + g.score[win], 143, 46, 19, W);
      txt(final, 217, 46, 11, T);
      txt(g.score[lose] + "   " + club(lose).abbr, 301, 46, 19, W);
      poly(
        club(win).uniforms[uniformSide(win)][2],
        24,
        66,
        182,
        66,
        146,
        198,
        24,
        198,
      );
      guy(
        t % 1 < 0.45 ? 69 : 67,
        93,
        168 - 6 * Math.sin(t * 6),
        win,
        mvp.num,
        false,
        4.75,
      );
      txt(mvp.title, 257, 92, 26, G, "center", -0.13);
      txt(
        (mvp.name?.toUpperCase() || club(win).abbr) + "  /  #" + mvp.num + "  /  " + mvp.pos,
        257,
        120,
        13,
        W,
      );
      rect(184, 136, 151, 1, "#345169");
      for (let j = 0; j < 3; j++) {
        txt(mvp.values[j], 206 + j * 52, 156, 20, T);
        txt(mvp.labels[j], 206 + j * 52, 178, 9, W);
      }
      C.restore();
    }
    for (let m = 0; m < 65; m++) {
      let x = (m * 173 + 13 * Math.sin(t * 3 + m)) % 408,
        y = ((m * 53 + t * (36 + (m % 28))) % 250) - 15;
      if (t > 4 && x > 35 && x < 363) continue;
      rect(x, y, Math.sin(t * 7 + m) * 3, 3, [T, G, W, R][m % 4]);
    }
  }

  C.save();
  const width = viewWidth(),
    scale = width / 398;
  C.translate(-fieldPad(), (224 - 224 * scale) / 2);
  C.scale(scale, scale);
  C.beginPath();
  C.rect(0, 0, 398, 224);
  C.clip();
  const t = quietMotion.matches
    ? kind === "drone"
      ? 6
      : seconds < 4
        ? 1
        : 5
    : seconds;
  if (kind === "drone") drone(t);
  else end(t);
  if (!quietMotion.matches) {
    const cut = kind === "final" && t > 3 ? 4 : 0;
    if (Math.abs(t - cut) < 0.26) {
      let x = 199 + (t - cut) * 1500;
      for (let [a, b, c] of [
        [-118, 236, N],
        [-119, 8, T],
        [110, 11, G],
      ])
        poly(
          c,
          x + a + 34,
          0,
          x + a + 34 + b,
          0,
          x + a - 34 + b,
          224,
          x + a - 34,
          224,
        );
      badge(C, x, 112, 98);
    }
  }
  C.restore();
}
function showFinal() {
  if (g.age >= 480) return matchReport(true);
  broadcastScene("final", g.age / 60);
  hit(-fieldPad(), 0, viewWidth(), 224, () => {
    g.age = 480;
  });
}

// Render at the broadcast's native aspect ratio in both field layouts.
function drawHalftime(game) {
  const droneAge=game.age-halfShots[0]-extraFrames;
  if(droneAge>=0 && droneAge<halfShots[1]+extraFrames)return broadcastScene("drone",droneAge/60);
  const paint = ctx,
    home = club(0),
    away = club(1);
  const g = paint,
    N = "#09152d",
    W = "#fff6dd",
    Y = "#ffcf45",
    B = hostClub().uniforms[0][2],
    R = "#ec403e",
    T = "#59e3d0",
    L = "#9adfff",
    S = Math.sin,
    F = Math.floor;
  function r(x, y, w, h, a) {
    g.fillStyle = a;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function e(x, y, w, h, a) {
    for (let j = -h; j <= h; j++) {
      let k = Math.round(w * Math.sqrt(1 - (j * j) / h / h));
      r(x - k, y + j, 2 * k + 1, 1, a);
    }
  }
  function p(a, ...v) {
    g.fillStyle = a;
    g.beginPath();
    for (let i = 0; i < v.length; i += 2)
      g.lineTo(Math.round(v[i]), Math.round(v[i + 1]));
    g.closePath();
    g.fill();
  }
  function txt(s, x, y, size, col = W, max = 470) {
    g.font = size + 'px "Jersey 10"';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = col;
    g.fillText(s, x, y, max);
  }
  function frame(x, y, w, h, a) {
    r(x + 4, y, w - 8, h, N);
    r(x, y + 4, w, h - 8, N);
    r(x + 3, y + 3, w - 6, h - 6, a);
  }
  function logo(x, y, z = 1, ink = W) {
    g.save();
    g.translate(x, y);
    g.scale(z, z);
    g.transform(1, 0, -0.16, 1, 0, 0);
    txt("BFL", 0, 1, 29, ink);
    for (let i = 0; i < 3; i++) r(-28, -8 + i * 6, 11, 2, ink === W ? T : B);
    g.restore();
  }
  function sky(t) {
    panorama(0, 0, 480, 195, t * 18);
  }
  function flyoverStands() {
    const deck = currentCrowd();
    for (let i = 0; i < 4; i++) {
      let x = [9, 97, 350, 438][i],
        y = i === 0 || i === 3 ? 69 : 120;
      r(x + 15, y, 4, 100, N);
      r(x - 2, y - 2, 38, 21, N);
      for (let j = 0; j < 18; j++)
        r(x + (j % 6) * 6, y + F(j / 6) * 6, 5, 5, W);
    }
    for (let x = 0; x < 480; x += 3) {
      let y = F(183 - 77 * ((x - 240) / 240) ** 2);
      r(x, y, 3, 165, N);
      g.drawImage(deck, x % 300, 0, 3, 88, x, y - 12, 3, 64);
      r(x, y + 52, 3, 2, L);
    }
    p("#176352", -28, 270, 117, 215, 363, 215, 508, 270);
    for (let i = 0; i < 11; i++) {
      let x = 120 + i * 24;
      r(x, 215, 1, 1, W);
      p("#90ceb0", x, 215, x + 1, 215, 42 + 40 * i, 270, 40 + 40 * i, 270);
    }
    r(110, 216, 260, 2, W);
    logo(240, 238, 0.84);
  }
  function jet(x, y, s, col, t) {
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.rotate(-0.21 + (quietMotion.matches ? 0 : .026 * S(t * 4 + s * 5)));
    g.scale(s, s);
    const pulse = quietMotion.matches ? 0 : S(t * 53 + s * 19);
    for (let i = 0; i < 95; i++) {
      g.globalAlpha = Math.max(.08, 1-i/86);
      let a = -39 - i * 6,
        b = 2 + S(i * 0.18 - t * 4) * i * 0.045;
      r(a, b - 2 - i * 0.04, 7, 5 + i * 0.08, col);
      r(a, b - 2 - i * 0.04, 7, 1 + i * 0.018, "#ffffff65");
    }
    g.globalAlpha = 1;
    // Two thin wing vortices spread away from the colored smoke.
    for (const side of [-1, 1]) {
      for (let i=0; i<26; i++) {
        const curl = S(i*.42 - t*13 + s*4);
        g.globalAlpha = .65*(1-i/26);
        r(-19-4*i, side*(15+i*.18+curl*i*.08), 5, 1+i*.065, W);
      }
    }
    g.globalAlpha = 1;
    p("#ff6936",-41,-4,-69-6*pulse,1,-41,6);
    p(Y,-41,-3,-61-4*pulse,1,-41,5);
    p("#fffbe4",-41,-2,-53-3*pulse,1,-41,3);
    p(
      N,
      -42,
      -5,
      -36,
      -6,
      -43,
      -24,
      -31,
      -24,
      -13,
      -8,
      7,
      -8,
      16,
      -13,
      24,
      -13,
      36,
      -7,
      58,
      -2,
      40,
      5,
      20,
      6,
      16,
      10,
      -12,
      10,
      -27,
      6,
      -42,
      6,
    );
    p(
      "#8aa3c2",
      -39,
      -4,
      -32,
      -4,
      -40,
      -22,
      -33,
      -22,
      -14,
      -6,
      10,
      -6,
      32,
      -5,
      53,
      -2,
      36,
      2,
      -39,
      2,
    );
    p(W, -36, -6, 30, -6, 49, -2, 10, -3);
    p(L, 11, -7, 17, -11, 23, -11, 31, -7);
    p("#445475", -25, 0, 16, 0, -11, 17, -24, 17, -15, 4);
    p("#bccbdd", -19, 1, 9, 1, -12, 14, -20, 14);
    r(-36, -19, 8, 3, R);
    r(-40, -3, 4, 7, "#405270");
    p("#214774",12,-7,18,-12,24,-12,33,-6);
    p(L,16,-8,19,-11,23,-11,29,-8);
    r(19,-11,4,1,W);
    r(-40,-2,2,5,Y);
    r(-31,-3,15,2,"#51638b");
    r(-7,-2,10,2,N);
    r(-3,-4,2,6,N);
    p(col,-21,9,-9,9,-13,13,-23,13);
    if (quietMotion.matches || (t*3+s)%1 < .35) r(-24,15,4,2,"#ff6656");
    g.restore();
  }
  function fly(t) {
    sky(t);
    flyoverStands();
    let x = -65 + 390 * t;
    jet(x - 111, 92 - x * 0.115, 0.92, R, t);
    jet(x, 139 - x * 0.115, 1.21, W, t);
    jet(x - 151, 171 - x * 0.115, 1.31, "#4daaff", t);
  }
  function face(x, y, skin, hair, t, talk, fan = false) {
    g.save();
    g.translate(F(x), F(y));
    let dark = skin === "#ffb378" ? "#c36a48" : "#703b36";
    const motion = quietMotion.matches ? 0 : 1;
    const emphasis = talk ? Math.max(0,S(t*10))*motion : 0;
    g.rotate(motion * (fan ? .09*S(t*10) : .045*S(t*6)));
    frame(-34, -12, 68, 22, skin);
    frame(-29, -32, 58, 63, dark);
    r(-24, -24, 46, 45, skin);
    r(-18, 20, 34, 6, skin);
    r(-24, -29, 45, 10, hair);
    r(-25, -26, 6, 17, hair);
    r(18, -26, 7, 14, hair);
    r(-23,-14,4,29,dark);
    r(-17,18,6,5,dark);
    r(13,-16,6,4,"#ffffff36");
    if (fan) {
      r(-32, -35, 62, 17, N);
      r(-29, -36, 56, 14, B);
      r(-23, -40, 43, 7, B);
      r(-5, -44, 9, 5, R);
      r(-32, -25, 63, 4, W);
      r(-18, -21, 56, 5, R);
      txt(hostClub().abbr, 0, -30, 16, W);
    } else {
      for (let i = 0; i < 5; i++)
        r(-24 + i * 9, -34 - ((i * 3) % 5), 13, 13, hair);
      r(-19, -33, 26, 3, "#ffffff42");
      for (let d of [-1, 1]) {
        r(d * 30 - 4, -20, 8, 26, N);
        r(d * 31 - 2, -10, 5, 12, "#506687");
      }
      r(29, 3, 3, 13, N);
      r(15, 14, 16, 2, N);
      r(12, 12, 8, 6, N);
    }
    for (let d of [-1, 1]) {
      let a = d * 12;
      const brow = -12 - 3*emphasis;
      r(a - 6, brow, 12, 3, hair);
      r(a - d*6 - 1, brow+1, 3, 3, hair);
      if ((t + (skin === "#ffb378" ? 0 : 0.6)) % 2.2 < 0.12)
        r(a - 5, -3, 10, 2, N);
      else {
        r(a - 5, -6, 10, 8, W);
        const glance = fan || talk ? 0 : (skin === "#ffb378" ? -2 : 2);
        r(a - 2 + glance, -6, 5, 8, N);
        r(a - 2 + glance, -5, 2, 2, W);
      }
      if (fan) {
        r(a - 8, 4, 13, 3, B);
        r(a - 8, 7, 13, 3, R);
      }
    }
    r(-2, 1, 5, 5, dark);
    let h = talk ? 6 + F(4 * S(t * 22)) : 2;
    r(-10, 11, 20, h, N);
    if (talk) {
      r(-9, 11, 18, 3, W);
      r(-6, 10 + h, 12, 2, R);
    } else {
      r(-12, 9, 3, 3, N);
      r(10, 9, 3, 3, N);
    }
    g.restore();
  }
  function crowd(t) {
    r(0, 0, 480, 270, "#17264c");
    for (let j = 0; j < 6; j++) {
      r(0, j * 51 + 27, 480, 6, N);
      for (let i = 0; i < 14; i++) {
        let x = 40 * i - 15 + (j % 2) * 19,
          y = j * 51 + 18 + F(5 * S(t * 7 + i + j * 21)),
          a = [B, shade(B,-0.32), "#e6e4db", B, club(1-homeSide()).uniforms[0][2], B][(i * 5 + j * 7) % 6],
          b = ["#be6942", "#ffb378", "#884c34"][(i + j * 7) % 3];
        frame(x - 17, y + 4, 36, 36, a);
        r(x - 9, y - 10, 19, 19, b);
        r(x - 11, y - 15, 22, 8, N);
        r(x - 6, y - 3, 3, 3, N);
        r(x + 4, y - 3, 3, 3, N);
        r(x - 3, y + 3, 6, 3, W);
        if (i % 3 == j % 3) {
          for (const d of [-1,1]) {
            const lift = quietMotion.matches ? 0 : F(6*S(t*12+i+j+d));
            r(x+d*16-3,y-20+lift,6,30-lift,b);
            r(x+d*16-4,y-23+lift,8,7,b);
            r(x+d*16-3,y-16+lift,6,3,W);
          }
        }
      }
    }
    r(0, 0, 480, 270, "#101b435e");
  }
  function fan(t) {
    crowd(t);
    let y = 124 + 11 * S(t * 10),
      u = Math.max(0, t - 0.4),
      a = Math.min(1, u * 4);
    g.save();
    g.translate(230, F(y));
    g.scale(1.65, 1.65);
    frame(-55, 28, 110, 78, B);
    r(-49, 36, 97, 4, R);
    r(-49, 40, 97, 3, W);
    txt(hostClub().players[0].num, 0, 68, 55, W);
    for (let d of [-1, 1]) {
      let h = 30 + (d === 1 ? a * 45 : 24 + 10 * S(t * 10));
      frame(d * 56 - 11, 39 - h, 23, h + 13, "#ffb378");
      frame(d * 56 - 14, 23 - h, 29, 26, "#ffb378");
      r(d*56-9, 28-h, 18, 4, "#ffe0a0");
      for (let k=-1;k<=1;k++) r(d*56+k*6,31-h,2,7,"#c36a48");
      r(d*56-10,40-h,20,4,"#c36a48");
      r(d*56-9,50-h,18,6,W);
      r(d*56-9,52-h,18,2,B);
    }
    face(0, 0, "#ffb378", "#542431", t, true, true);
    if (game.halfShow.confetti) {
      g.restore();
      for (let i = 0; i < 96; i++) {
        let k = i * 17 + t * 155;
        r(
          (i * 101 + 17 * S(k * 0.05) + 480) % 480,
          (k % 335) - 50,
          3,
          7,
          [T, Y, W, R][i % 4],
        );
      }
      return;
    }
    g.translate(70, 22 - a * 46);
    g.rotate(0.26 - a * 1.12);
    frame(-17, -15, 34, 43, W);
    for (let i = -12; i < 16; i += 10) r(i, -11, 5, 36, R);
    for (let i = 0; i < 17; i++)
      e(((i * 7) % 29) - 14, -15 - (i % 5) * 2, 4, 4, i % 2 ? W : Y);
    g.restore();
    if (u > 0)
      for (let i = 0; i < 49; i++) {
        let v = u - (i % 13) * 0.022;
        if (v < 0) continue;
        let x = 331 - v * (40 + ((i * 107) % 350)),
          yy = 80 - v * (120 + ((i * 31) % 210)) + 365 * v * v;
        e(x, yy, 5, 4, "#b67533");
        e(x, yy - 2, 4, 4, i % 2 ? Y : W);
        r(x - 2, yy - 6, 4, 4, W);
      }
  }
  function studio(t) {
    r(0, 0, 480, 270, "#111e40");
    for (let i = 0; i < 16; i++) {
      let x = i * 32;
      r(x, 6, 30, 190, i % 2 ? "#1e4576" : "#215285");
      r(x, 72, 31, 3, N);
      r(x, 143, 31, 3, N);
      r(x, 4, 29, 5, L);
    }
    for (let i = 0; i < 2; i++) {
      const bx = i ? 399 : 9;
      frame(bx, 97, 72, 72, N);
      r(bx + 3, 100, 66, 65, shade(club(i).uniforms[0][2], -0.45));
      for (let n = 0; n < 5; n++) r(bx + 5, 102 + 12 * n, 62, 3, "#ffffff12");
      g.save();
      g.translate(bx + 36, 104);
      if (i) g.scale(-1, 1);
      g.imageSmoothingEnabled = false;
      g.drawImage(helmetArt(selected[i]), -30, 1, 60, 60);
      g.restore();
      let x = 132 + i * 216,
        talk = i === 0 ? t < 1.95 : t >= 1.95;
      g.save();
      const emphasis = quietMotion.matches ? 0 : Math.max(0, S(t * 7 + i));
      g.translate(x, 144 + (talk ? 0 : 3*emphasis));
      g.scale(1.28, 1.28);
      frame(-54, 27, 108, 46, i ? "#485675" : "#193154");
      p(W, -24, 29, 24, 29, 0, 70);
      r(-4, 34, 9, 30, i ? R : T);
      const jacket = i ? "#485675" : "#193154";
      for (const side of [-1,1]) p(N,side*22,27,side*35,28,side*22,35,side*28,37,side*9,50);
      if (talk) {
        // The active analyst punctuates the call with an open palm.
        const side = i ? -1 : 1, hand = i ? "#ffb378" : "#ad603e";
        const lift = 22 - 16*emphasis;
        g.save();
        g.scale(side,1);
        frame(37,lift,17,43-lift,jacket);
        r(40,lift+1,11,5,W);
        frame(37,lift-12,16,14,hand);
        r(34,lift-7,5,6,hand);
        for(let j=0;j<3;j++)r(39+j*4,lift-16+j,3,8,hand);
        r(39,lift-9,10,2,"#ffffff44");
        g.restore();
      }
      face(
        0,
        talk ? 2 * S(t * 9) : 0,
        i ? "#ffb378" : "#ad603e",
        i ? "#b1bed4" : "#231a2b",
        t,
        talk,
      );
      g.restore();
    }
    r(0, 194, 480, 76, N);
    r(0, 198, 480, 6, L);
    r(0, 204, 240, 62, shade(home.uniforms[0][2], -0.45));
    r(240, 204, 240, 62, shade(away.uniforms[0][2], -0.45));
    for (let i = 0; i < 5; i++) r(0, 210 + i * 10, 480, 2, N);
    p(N, 144, 199, 336, 199, 295, 270, 185, 270);
    logo(240, 227, 1.48);
    txt("HALFTIME", 240, 253, 18, T);
    for (let i = 0; i < 2; i++) {
      let x = 84 + 297 * i;
      frame(x - 18, 171, 36, 26, W);
      r(x - 11, 168, 22, 27, W);
      logo(x, 181, 0.49, N);
    }
    let right = t >= 1.95,
      X = right ? 99 : 22;
    frame(X + 3, 16, 359, 71, "#17243a");
    frame(X, 12, 359, 71, W);
    r(X + 5, 15, 349, 3, right ? "#ff9877" : T);
    let a = right ? 345 : 120;
    p(N, a - 16, 82, a + 9, 98, a + 15, 82);
    p(W, a - 14, 77, a + 6, 92, a + 14, 77);
    const line = game.halfShow.line,
      offset = right ? 2 : 0;
    txt(line[offset], X + 179, 35, 26, N, 335);
    txt(line[offset + 1], X + 179, 61, 26, N, 335);
    txt(home.abbr + "  " + game.score[0], 82, 234, 29, W, 120);
    txt(away.abbr + "  " + game.score[1], 398, 234, 29, W, 120);
  }
  function draw(age) {
    let shot = 0;
    while (shot < halfShots.length - 1 && age >= halfShots[shot] + extraFrames)
      age -= halfShots[shot++] + extraFrames;
    const frames = halfShots[shot];
    const u = (age * frames) / ((frames + extraFrames) * 60);
    g.save();
    [fly, null, fan, studio][shot](u);
    if (shot !== 3) {
      let x = 15;
      frame(x, 222, 196, 34, N);
      r(x + 1, 225, 4, 28, T);
      logo(x + 38, 239, 0.94);
      r(x + 67, 228, 2, 21, "#506580");
      txt(
        ["HALFTIME", "SKY CAM", "FAN CAM"][shot],
        x + 131,
        239,
        22,
        W,
      );
      r(401, 15, 62, 20, N);
      e(413, 25, 3, 3, F(game.age / 20) % 2 ? R : "#ff8877");
      txt("LIVE", 440, 25, 16, W);
    }
    if (u < 0.16) {
      let x = F((580 * u) / 0.16);
      for (let i = 0; i < 3; i++)
        p(
          [T, W, N][i],
          x - 80 + i * 27,
          0,
          x - 54 + i * 27,
          0,
          x - 104 + i * 27,
          270,
          x - 130 + i * 27,
          270,
        );
    }
    g.restore();
  }

  const w = viewWidth(),
    h = Math.round((w * 270) / 480);
  ctx.save();
  ctx.translate(-fieldPad(), Math.floor((224 - h) / 2));
  ctx.scale(w / 480, h / 270);
  ctx.beginPath();
  ctx.rect(0, 0, 480, 270);
  ctx.clip();
  draw(game.age);
  ctx.restore();
}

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
