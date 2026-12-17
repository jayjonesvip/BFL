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
function playHeader(left, width, who) {
  const attack = who === g.off;
  const home = club(0),
    away = club(1);
  const toGo =
    g.line === 0 || g.line === 800
      ? "GOAL"
      : Math.round(Math.abs(g.line - g.spot) / 8);
  const yards = yard(g.spot, g.off);
  const field =
    yards === 50
      ? "MIDFIELD"
      : (yards > 50 ? "OPP " : "OWN ") +
        Math.round(Math.min(yards, 100 - yards));
  const sideWidth = (width - 114) / 2;
  rect(left, 0, width, 224, "#071421");
  rect(left, 0, width, 28, "#0f2435");
  for (let i = 0; i < 2; i++) {
    const t = i ? away : home,
      sign = i ? -1 : 1;
    const edge = left + width * i,
      inner = edge + sideWidth * sign;
    const bg = ctx.createLinearGradient(edge, 0, inner, 0);
    bg.addColorStop(0, shade(t.uniforms[0][2], -0.24));
    bg.addColorStop(1, "#102336");
    rect(i ? inner : edge, 0, sideWidth, 28, bg);
    rect(i ? inner : edge, 27, sideWidth, 1, i === g.off ? yellow : "#3a5267");
    for (let j = 0; j < 3; j++)
      rect(inner - sign * (28 + 3 * j), 3, 1, 21, "#ffffff14");
    helmet(selected[i], edge + sign * 17, 1, 26, !!i);
    const x = edge + sign * 34,
      align = i ? "right" : "left";
    lettering(t.name, x, 10, 8, white, align, sideWidth - 63);
    lettering(
      i === g.off ? "OFFENSE" : "DEFENSE",
      x,
      20,
      5.3,
      i === g.off ? yellow : "#b8d2df",
      align,
      sideWidth - 63,
    );
    lettering(g.score[i], inner - sign * 14, 14, 13, white, "center", 22);
  }
  lettering(
    (g.q === 5 ? "OT" : "Q" + g.q) + "    " + clock() + "    " + field,
    128,
    7.5,
    5.8,
    "#a8c5dc",
    "center",
    101,
  );
  lettering(
    ["", "1ST", "2ND", "3RD", "4TH"][g.down] + " & " + toGo,
    128,
    19.2,
    9.3,
    white,
    "center",
    102,
  );
  badge(ctx, left + 19, 38, 26);
  lettering(
    attack ? pageTitles[g.bookPage] : g.bookPage === "types"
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
    touchLayout.matches
      ? g.bookPage === "types" ? "TAP A CATEGORY"
        : g.bookPage === "special" ? "TAP A KICK" : "TAP A PLAY"
      : "CLICK OR PRESS 1–" + (g.bookPage === "types" ? (attack ? 3 : 2) :
        attack && g.bookPage === "special" ? 2 : 8),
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
  const players = ft.alignment[p.form].map(([x, y], k) => [
    k >= 6 ? 0 : k === 0 && x === -18 ? -25 : x,
    y,
  ]);
  const routes = {},
    jobs = ft.attack[blockingPlan(p, 0)];
  let primary = positions.indexOf(p.runner);
  for (let k = 0; k < 6; k++) {
    const route = plan(jobs[k], false, true);
    if (pass) {
      const target = route.find((step) => step[0] === "target");
      if (!target) continue;
      if (target[1] === 0) primary = k;
    } else if (k !== primary) continue;
    const path = [players[k]];
    let [x, y] = ft.alignment[p.form][k];
    for (const [act, u, v, ref] of route) {
      if (act === "repeat" && path.length === 2 && x > 0) {
        path.push([205, y]);
        break;
      }
      if (act !== "move") continue;
      x = ref === "relative" ? x + u : u;
      y = ref === "relative" ? y + v : v;
      if (pass && x > 225) {
        path.push([225, clamp(y, -72, 72)]);
        break;
      }
      path.push([clamp(x, -80, 225), clamp(y, -72, 72)]);
    }
    if (!pass) path.push([runEndpoint(x), clamp(y, -72, 72)]);
    routes[k] = path;
  }
  return { players, primary, routes };
}
const diagrams = plays.map((p, id) => schemeFor(p, id >= 32));
function diagramLine(xy, ink, wt, dash = false, tip = true) {
  if (xy.length < 2) return;
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = wt;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  if (dash) ctx.setLineDash([1.5, 1.6]);
  xy.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  if (wt >= 1.3) {
    ctx.strokeStyle = "#061723c9";
    ctx.lineWidth = wt + 1.15;
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = wt;
  }
  ctx.stroke();
  if (tip) {
    const [ex, ey] = xy.at(-1),
      [a, b] = xy.at(-2);
    ctx.translate(ex, ey);
    ctx.rotate(Math.atan2(ey - b, ex - a));
    ctx.beginPath();
    const sz = wt > 1.3 ? 2.6 : 1.8;
    ctx.moveTo(sz, 0);
    ctx.lineTo(-sz, -sz * 0.8);
    ctx.lineTo(-sz * 0.65, 0);
    ctx.lineTo(-sz, sz * 0.8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
function attackDiagram(id, ink) {
  const { players, primary, routes } = diagrams[id],
    pass = id >= 32;
  const map = ([a, b]) => [
    33 + a * (a < 0 ? 0.34 : pass ? 0.23 : 0.56),
    22 + b * 0.246,
  ];
  if (pass) {
    for (const [slot, path] of Object.entries(routes))
      if (+slot !== primary) diagramLine(path.map(map), "#8dbdd0", 1.05);
  } else if (primary !== 0) {
    const route = routes[primary];
    const exchange = route
      .slice(0, -1)
      .reduce(
        (best, v) => (Math.abs(v[1]) < Math.abs(best[1]) ? v : best),
        route[1],
      );
    diagramLine([players[0], exchange].map(map), "#b6d2df", 1, true, false);
  }
  diagramLine(routes[primary].map(map), ink, 1.85);
  for (const idx of [6, 7, 8, 9, 10, 5, 4, 3, 2, 1, 0]) {
    const [px, py] = map(players[idx]);
    ctx.beginPath();
    if (idx === 0) ctx.roundRect(px - 2.1, py - 2.1, 4.2, 4.2, 0.7);
    else
      ctx.arc(
        px,
        py,
        idx === primary ? 2.65 : idx >= 6 ? 1.24 : 1.94,
        0,
        Math.PI * 2,
      );
    ctx.fillStyle =
      idx === primary ? ink : idx === 0 ? white : idx >= 6 ? "#afc9d8" : navy;
    ctx.fill();
    ctx.lineWidth = idx >= 6 ? 0.44 : idx === primary ? 0.65 : 0.95;
    ctx.strokeStyle = idx === primary || idx === 0 || idx >= 6 ? navy : white;
    ctx.stroke();
  }
}
const zoneInk = "#56e7ce",
  linebackerInk = "#d4a1ff",
  manInk = "#8bbcff",
  rushInk = "#ffa85f",
  blitzInk = "#ff5c69";
function coverageDiagram(call) {
  const dot = (x, y, r, c, outline = navy) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = outline;
    ctx.stroke();
  };
  const lane = (y) => 22 + (y - 80) * 0.25;
  for (let n = -2; n <= 2; n++) dot(23, 22 + 3 * n, 1.25, "#7591a5");
  panel(12, 20, 4, 4, 0.6, "#9eb5c4");
  for (const [k, r] of call.roles.entries()) {
    const y = lane(r.lane);
    const linebacker = BFL_DATA.slots[17 + k].endsWith("LB");
    const color = linebacker ? linebackerInk : zoneInk;
    if (r.fit && g.bookPage === "run") {
      const start = lane(r.showLane);
      const x = 36 + r.showDepth * 0.48;
      diagramLine([[x, start], [36, start], [31, start + (start < 22 ? 1.4 : -1.4)]], color, 1);
      dot(x, start, 2, r.role === "spy" ? yellow : color);
    } else if (r.role === "zone") {
      const deep = r.depth > 80;
      const x = deep ? 77 : r.depth > 56 ? 63 : 47;
      ctx.beginPath();
      ctx.ellipse(x, y, deep ? 11 : 8, r.width * 0.223, 0, 0, 2 * Math.PI);
      ctx.fillStyle = color + (deep ? "40" : "2a");
      ctx.fill();
      ctx.save();
      if (linebacker) ctx.setLineDash([2.4, 1.3]);
      ctx.strokeStyle = color;
      ctx.lineWidth = linebacker ? 0.85 : 0.62;
      ctx.stroke();
      ctx.restore();
      const rotate = r.showLane != null && r.lane !== r.showLane;
      const sx = rotate ? 26 + r.showDepth * 0.6 : x - 3;
      const sy = rotate ? lane(r.showLane) : y;
      if (rotate) diagramLine([[sx, sy], [x, y]], color, 1.1, true);
      dot(sx, sy, 1.8, color);
    } else if (r.role === "man") {
      const x = call.blitz ? 78 : 61;
      diagramLine([[x, y], [39, y]], manInk, 0.9, true, false);
      dot(x, y, 2, linebacker ? linebackerInk : manInk);
      dot(39, y, 1.55, navy, white);
    } else if (r.role === "spy") {
      const x = r.showDepth ? 58 : call.tag === "SEAMS" ? 37 : 50;
      for (const end of [16, 28]) diagramLine([[x, 22], [x, end]], yellow, 1.1);
      dot(x, 22, 2.2, yellow);
    } else {
      const edge = r.role === "edge", pressure = r.depth > 8 && !edge;
      const ink = pressure ? blitzInk : rushInk;
      const x = pressure ? 36 : 30;
      const sy = y < 22 ? 6 : 38;
      diagramLine(edge ? [[x, y], [27, sy], [13, sy]]
        : [[x, y], [pressure ? 10 : 16, y]], ink, 1.15);
      dot(x, y, 1.63, ink);
    }
  }
}

function callCard(x, y, w, k, who, hi) {
  const offense = who === g.off,
    id = offense ? club(g.off).book[playSlots[g.bookPage][k]] : null,
    pass = g.bookPage === "pass",
    call = offense ? null : coverages[defenseSlots[g.bookPage][k]];
  const ink = offense ? (pass ? passInk : runInk)
    : call.blitz ? blitzInk : !pass ? runInk : call.roles.includes(spyRole) ? yellow : zoneInk;
  const title = offense ? plays[id].name : call.name;
  ctx.save();
  ctx.translate(x, y);
  panel(0, 0, w, 71, 3, hi ? "#19364a" : "#102535", hi ? ink : "#365064");
  ctx.beginPath();
  ctx.roundRect(0.25, 0.25, w - 0.5, 70.5, 2.7);
  ctx.clip();
  const bg = ctx.createLinearGradient(0, 0, 0, 57);
  bg.addColorStop(0, "#071823");
  bg.addColorStop(0.63, hi ? "#1a4550" : "#103141");
  bg.addColorStop(1, "#0e2132");
  rect(0, 13, w, 44, bg);
  ribbon(0, 0, w, 13, hi ? ink : "#1a374d");
  rect(0, 12, w, 1, hi ? white : ink + "80");
  rect(0, 57, w, 14, "#0d2131");
  rect(0, 57, w, 1, "#ffffff17");
  rect(0, 58, 1, 13, ink);
  panel(3, 2, 9, 9, 1.7, hi ? navy : ink);
  lettering(k + 1, 7.5, 6.5, 6, hi ? ink : navy, "center");
  lettering(title, 15, 6.5, 6.7, hi ? navy : white, "left", w - 18);
  if (offense) {
    const player = person(who, positions[diagrams[id].primary]);
    lettering(pass ? "PASS" : "RUN", 4, 64, 5.3, ink, "left", 16);
    lettering(
      (pass ? "TO" : "VIA") + "  " + last(player),
      23,
      64,
      5.3,
      white,
      "left",
      w - 47,
    );
  } else {
    lettering(call.tag, 4, 64, 5.3, ink, "left", w - 29);
  }
  const ax = w - 18;
  ctx.save();
  ctx.translate(ax, 64);
  ctx.rotate([-Math.PI / 2, Math.PI, 0, Math.PI / 2][k % 4]);
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.lineTo(3, 0);
  ctx.moveTo(0.5, -2.5);
  ctx.lineTo(3, 0);
  ctx.lineTo(0.5, 2.5);
  ctx.strokeStyle = "#b0cedd";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
  panel(w - 12, 59.5, 9, 9, 1.5, "#213e52");
  lettering(
    keys[0][k >= 4 ? 5 : 4].slice(-1),
    w - 7.5,
    64,
    5.3,
    "#cbe6f4",
    "center",
  );
  ctx.translate(0, 13);
  ctx.scale(w / 92, 1);
  if (g.off) {
    ctx.translate(92, 0);
    ctx.scale(-1, 1);
  }
  for (let j = 3; j < 92; j += 10) {
    ctx.fillStyle = "#b5f7ff22";
    ctx.fillRect(j, 0, 0.35, 44);
    for (let yy of [10, 34])
      for (let v = 0; v < 4; v++) ctx.fillRect(j + v * 2.5, yy, 0.4, 1.7);
  }
  ctx.fillStyle = "#9abbcf95";
  ctx.fillRect(offense ? 32.8 : 26, 0, 0.5, 44);
  if (offense) attackDiagram(id, ink);
  else coverageDiagram(call);
  ctx.restore();
}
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
    if (!touchLayout.matches) {
      panel(194, middle - 8, 29, 16, 2, selected ? "#ffdf87" : "#081b30");
      lettering(["P", "F", "ESC"][j], 208.5, middle, 7, ink, "center");
    }
  }
}
const pageTitles = {
  types: "CHOOSE PLAY TYPE",
  run: "RUN PLAYS",
  pass: "PASS PLAYS",
  special: "SPECIAL TEAMS",
};
function openBook(page) {
  g.bookPage = page;
  g.hover = -1;
  held.clear();
  clearTouchPad();
  tone("tap");
}
function pickCard(k) {
  if (mode !== "call" || g.waiting || kickPrompt()) return;
  if (g.bookPage === "types") {
    if (k < (playing(g.off) ? 3 : 2)) openBook(["run", "pass", "special"][k]);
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
    if (!touchLayout.matches) lettering("ESC", x + 63, 209, 5.5, sky, "right");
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
  const count = special || defense ? 2 : 3;
  const margin = count === 2 ? Math.round(width / 10) : 8;
  const gap = count === 2 ? 8 : 5;
  const w = (width - margin * 2 - gap * (count - 1)) / count;
  for (let k = 0; k < count; k++) {
    const x = left + margin + k * (w + gap);
    const hot = enabled && hit(x, 49, w, 146, () => pickCard(k));
    const type = defense ? k + 5 : special ? k + 3 : k;
    const distance = Math.round(fieldGoalYards(g.off));
    const detail = defense ? (k ? "8 CALLS   /   COVER ROUTES" : "8 CALLS   /   STOP THE RUN") :
      type < 2 ? "8 PLAYS" : type === 2 ? "PUNT  /  FIELD GOAL" :
      type === 3 ? "CHANGE POSSESSION" :
      distance + " YD  /  " + (inKickRange(g.off) ? "IN RANGE" : "OUT OF RANGE");
    typeCard(x, w, type, k + 1, detail, hot);
  }
  if (!enabled) return;
  if (special) {
    bookBack(left);
    const kicker = last(person(g.off, 28)), range = Math.floor(kickRange(g.off));
    lettering("KICKER  " + kicker + "    /    RANGE  " + range + " YD",
      left + width - 9, 209, 6.7, sky, "right");
  } else if (hasKickOptions()) {
    actionButton(kickSituation() === "fourth" ? "4TH DOWN OPTIONS" : "KICK OPTIONS",
      68, 199, 120, 20, () => setKickPrompt(true));
  } else {
    const row = defense
      ? [[-42, "RUN DEFENSE", runInk, "X"], [93, "PASS DEFENSE", passInk, "Z"]]
      : [[-92, "RUN", runInk, "X"], [-18, "PASS", passInk, "Z"], [92, "SPECIAL TEAMS", kickInk]];
    for (const [offset, label, ink, key] of row) {
      const x = 128 + offset;
      lettering(label, x - 10, 210, 6.4, ink, "right");
      panel(x - 6, 204, 13, 12, 2, "#193447");
      if (key) lettering(key, x, 210, 7, white, "center");
      else arrow(x - 1, 210, 1, white, 4);
    }
  }
}
function typeCard(x, width, type, number, detail, hot) {
  const title = ["RUN", "PASS", "SPECIAL TEAMS", "PUNT", "FIELD GOAL", "RUN DEFENSE", "PASS DEFENSE"][type];
  const ink = [runInk, passInk, kickInk, kickInk, yellow, runInk, passInk][type];
  const mid = width / 2;
  ctx.save();
  ctx.translate(x, 49);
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
  panel(6, 7, 14, 14, 2, ink);
  lettering(number, 13, 14, 9, navy, "center");
  ctx.save();
  ctx.translate(mid, 81);
  const scale = Math.min(1, width / (type === 3 ? 155 : 124));
  ctx.scale(scale, scale);
  ctx.translate(-mid, -81);
  typeArtwork(type, mid, ink);
  ctx.restore();
  ribbon(0, 93, width, 33, hot ? ink : "#142f45");
  rect(0, 93, width, 1, ink);
  rect(0, 126, width, 20, "#0b1e2e");
  if (!hot) lettering(title, mid, 111, 15, "#03101d", "center", width - 14);
  lettering(title, mid, 109, 15, hot ? navy : white, "center", width - 14);
  lettering(detail, 9, 136, 6.8, ink, "left", width - 32);
  bookChevrons(width - 17, 136, ink);
  ctx.restore();
}
function typeArtwork(type, mid, ink) {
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
function callScreen() {
  const left = -fieldPad(),
    width = viewWidth(),
    i = g.off,
    who = g.rival ? 0 : g.calls[i] < 0 ? i : 1 - i;
  const w = (width - 28) / 4;
  hoverPlay = -1;
  playHeader(left, width, who);
  const prompt = kickPrompt();
  if (g.bookPage === "types" || g.bookPage === "special") {
    playTypes(left, width, !prompt && !g.waiting);
    if (prompt) kickModal(left, width);
    else if (g.waiting) waitScreen();
    return;
  }
  for (let k = 0; k < 8; k++) {
    const x = left + 8 + (k % 4) * (w + 4),
      y = k < 4 ? 48 : 123;
    const over =
      !g.waiting && hit(x, y, w, 71, () => pickCard(k));
    if (over) hoverPlay = k;
    callCard(x, y, w, k, who, over || g.hover === k % 4);
  }
  if (g.waiting) return waitScreen();
  bookBack(left);
  if (who !== i) {
    const space = width - 166;
    if (hoverPlay >= 0) {
      const call = coverages[defenseSlots[g.bookPage][hoverPlay]];
      lettering(call.tip.toUpperCase(), 128, 209, 6.6, white, "center", space);
    } else {
      const legend = [["MAN", manInk], ["LB", linebackerInk], ["DB", zoneInk],
        ["RUSH", rushInk], ["BLITZ", blitzInk], ["SPY", yellow]];
      const span = Math.min(38, space / legend.length);
      legend.forEach(([title, color], j) => {
        const x = 128 + (j - 2.5) * span;
        panel(x - span * 0.42, 206, 4.5, 5.5, 1, color);
        lettering(title, x - span * 0.42 + 6, 209, 5.5, white, "left", span - 7);
      });
    }
  } else {
    lettering("TOP ROW    X", 118, 209, 6.5, white, "right");
    rect(128, 205, 1, 8, "#41617a");
    lettering("Z    BOTTOM ROW", 138, 209, 6.5, white);
  }
  const other = g.bookPage === "run" ? "pass" : "run";
  bookButton(left + width - 78, other.toUpperCase(), other === "pass" ? passInk : runInk, () => openBook(other));
}
