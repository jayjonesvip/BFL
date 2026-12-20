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
