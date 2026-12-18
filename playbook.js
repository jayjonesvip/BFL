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
  if (g.bookPage === "run" || g.bookPage === "pass") return;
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
      if (!target) continue;
      if (target[1] === 0) primary = k;
    } else if (k !== primary) continue;
    const path = [players[k]];
    let [x, y] = p.formation[k];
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
const diagrams = plays.map((p, id) => p && schemeFor(p, id >= 32));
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
  g.bookStart = ticks;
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
const motionColors = {
  gold: "#ffca55",
  pink: "#ff669e",
  mint: "#51ead5",
  blue: "#8abaff",
  purple: "#d39aff",
  red: "#ff8164",
  ink: "#051323",
};
function motionCard(p, i, d, pass, pick, step, hot) {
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
  let accent = pick ? gold : d ? blue : pass ? mint : "#ffae5f";
  box(
    0,
    0,
    161,
    159,
    gradient(34, pick ? "#795224" : "#26465e", pick ? "#49361f" : "#132b40"),
    8,
    hot ? white : pick ? gold : "#40607a",
    hot || pick ? 4 : 1.5,
  );
  box(7, 6, 21, 21, accent, 4);
  txt(i + 1, 17.5, 16, 15, ink, "center");
  txt(p.name, 34, 16, 16, white, "left", 122);
  box(2, 33, 157, 98, pick ? "#172d32" : "#0a202e");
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
      : (pass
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
    59,
  );
  txt(
    d
      ? p.roles.filter((r) => ["rush", "edge"].includes(r.role)).length +
          " RUSH"
      : (pass ? "TO " : "RB ") + "#" + p.num,
    111,
    145,
    13,
    white,
    "right",
  );
  c.save();
  c.translate(127, 145);
  c.rotate([-Math.PI / 2, Math.PI, 0, Math.PI / 2][i % 4]);
  line(
    [
      [-7, 0],
      [5, 0],
    ],
    white,
    2.5,
    true,
  );
  c.restore();
  txt(i < 4 ? "X" : "Z", 147, 145, 14, white, "center");
  c.restore();
}
// Recommendations use only the visible game situation, never the CPU's call.
function coachPick(defending, pass) {
  const need = Math.abs(g.line - g.spot) / 8;
  const goal = yard(g.spot, g.off) >= 95;
  const long = need >= 7,
    short = need <= 3;
  if (defending) {
    if (pass)
      return long
        ? [0, "Protect the sticks with three deep."]
        : short
          ? [3, "Rotate down against quick throws."]
          : [1, "Guard the middle and both seams."];
    return goal
      ? [5, "Crowd the line near the goal."]
      : need <= 1
        ? [6, "Close the inside gaps."]
        : short
          ? [1, "Bring the safety down to stop the run."]
          : [0, "Stay balanced against the run."];
  }
  if (pass)
    return goal || short
      ? [1, "Hit the slant before pressure arrives."]
      : long
        ? [6, "Cross behind the linebackers."]
        : [5, "Read the curl, then the flat."];
  return short || goal
    ? [1, "Follow the blocks on the right."]
    : g.down >= 3 && long
      ? [7, "Let the rush through, then cut inside."]
      : [4, "Stretch the defense to the edge."];
}
function callScreen() {
  const left = -fieldPad(),
    width = viewWidth(),
    defending = !playing(g.off);
  hoverPlay = -1;
  playHeader(left, width, 0);
  const prompt = kickPrompt();
  if (g.bookPage === "types" || g.bookPage === "special") {
    playTypes(left, width, !prompt && !g.waiting);
    if (prompt) kickModal(left, width);
    else if (g.waiting) waitScreen();
    return;
  }
  const pass = g.bookPage === "pass",
    w = (width - 22) / 4;
  const [pick, reason] = coachPick(defending, pass);
  const frame = (ticks - (g.bookStart || 0)) % 240;
  const step = Math.max(0, Math.floor((frame - 36) / 6));
  const calls = defending
    ? defenseSlots[g.bookPage].map((id) => coverages[id])
    : playSlots[g.bookPage].map((slot) => {
        const id = club(0).book[slot],
          scheme = diagrams[id];
        return {
          ...scheme,
          name: plays[id].name,
          num: person(0, positions[scheme.primary]).num,
        };
      });
  for (let k = 0; k < 8; k++) {
    const x = left + 5 + (k % 4) * (w + 4),
      y = k < 4 ? 51 : 119;
    const over = !g.waiting && hit(x, y, w, 65, () => pickCard(k));
    if (over) hoverPlay = k;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / 161, 65 / 159);
    motionCard(
      calls[k],
      k,
      defending,
      pass,
      k === pick,
      step,
      over || g.hover === k % 4,
    );
    ctx.restore();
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
  const span = (width - 46) / (defending ? 2 : 3);
  if (!defending)
    tab(left + 39 + 2 * span, span - 3, "SPECIAL TEAMS", "special");
  tab(left + 5, 31, "BACK", "types");
  for (const [i, page] of ["run", "pass"].entries())
    tab(
      left + 39 + i * span,
      span - 3,
      page.toUpperCase() + (defending ? " DEFENSE" : ""),
      page,
    );

  const { red, purple, mint, blue, pink } = motionColors;
  const labels = defending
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
    panel(x - 6, 189, 4, 4, label === "DL" || label === "LINE" ? 0 : 2, color);
    lettering(label, x, 191, 5.2, "#bed7e8");
  });
  panel(left + 5, 198, width - 10, 22, 3, "#112a3e", "#35516b");
  rect(left + 5, 199, 2, 20, yellow);
  lettering("COACH PICK", left + 11, 209, 6, yellow);
  lettering(calls[pick].name, left + 55, 209, 6.5, white, "left", 59);
  lettering(
    reason,
    left + width - 10,
    209,
    5.8,
    "#bed7e8",
    "right",
    width - 130,
  );
  rect(left + 5, 222, ((width - 10) * frame) / 240, 0.7, passInk);
}
