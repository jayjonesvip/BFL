// Letter sizes are specified in cap heights so all three faces fit the same UI.
const typefaces = ["Anton", "Exo 2", "Jersey 10"];
let fontIndex = 0,
  capRatio = 0.8;
function fontAt(height) {
  return (
    (height / capRatio).toFixed(2) +
    'px "' +
    typefaces[fontIndex] +
    '", sans-serif'
  );
}
function installType() {
  const choice = $("#font-choice");
  try {
    const stored = localStorage.getItem("bfl.type");
    if (typefaces[stored]) choice.value = stored;
  } catch {}
  function apply() {
    fontIndex = Number(choice.value);
    document.documentElement.style.setProperty(
      "--type",
      '"' + typefaces[fontIndex] + '",sans-serif',
    );
    document.documentElement.style.setProperty(
      "--ui",
      [15, 14, 19][fontIndex] + "px",
    );
    ctx.save();
    ctx.font = '100px "' + typefaces[fontIndex] + '",sans-serif';
    ctx.textBaseline = "alphabetic";
    capRatio = ctx.measureText("H").actualBoundingBoxAscent / 100 || 0.75;
    ctx.restore();
    artCache.delete("pitch");
  }
  choice.onchange = () => {
    apply();
    try {
      localStorage.setItem("bfl.type", choice.value);
    } catch {}
    canvas.focus();
    render();
  };
  apply();
  Promise.all(
    typefaces.map((n) => document.fonts.load('100px "' + n + '"')),
  ).then(() => {
    apply();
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
    (yards > 50 ? "OPP " : "OWN ") + Math.round(Math.min(yards, 100 - yards));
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
    attack ? "CHOOSE YOUR PLAY" : "CHOOSE COVERAGE",
    left + 36,
    38,
    7.3,
    white,
    "left",
    width - (g.rival ? 186 : 141),
  );
  if (g.rival) return rivalStatus(left, width);
  lettering(
    attack
      ? mouseOnly
        ? "CLICK OR TAP A PLAY"
        : "CLICK OR PRESS 1–8"
      : mouseOnly
        ? "CLICK OR TAP A COVERAGE"
        : "CLICK OR PRESS 1–8",
    left + width - 8,
    38,
    5.8,
    "#9bbacb",
    "right",
    98,
  );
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
    if (!pass) path.push([Math.max(x + 16, 67), clamp(y, -72, 72)]);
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
  rushInk = "#ff8a68";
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
    // Same defensive slot order as alignCoverage, including DBs in the flats.
    const linebacker = BFL_DATA.slots[17 + k].endsWith("LB");
    const coverageInk = linebacker ? linebackerInk : zoneInk;
    if (r.role === "zone") {
      const deep = r.depth > 80,
        x = deep
          ? call.tag === "1 DEEP"
            ? 80
            : 74
          : r.depth < 30
            ? 42
            : call.tag === "1 DEEP"
              ? 50
              : 48;
      ctx.beginPath();
      ctx.ellipse(
        x,
        y,
        deep
          ? call.tag === "1 DEEP"
            ? 10
            : 14
          : r.depth < 30
            ? 6
            : call.tag === "1 DEEP"
              ? 6
              : 9,
        r.width * 0.223,
        0,
        0,
        2 * Math.PI,
      );
      ctx.fillStyle = linebacker
        ? "#b06aff42"
        : deep
          ? "#31d1bc44"
          : "#31d1bc26";
      ctx.fill();
      ctx.save();
      if (linebacker) ctx.setLineDash([2.4, 1.3]);
      ctx.strokeStyle = coverageInk;
      ctx.lineWidth = linebacker ? 0.85 : 0.62;
      ctx.stroke();
      ctx.restore();
      dot(
        x - 3,
        y + (call.tag === "1 DEEP" && !deep ? 3 : 0),
        1.7,
        coverageInk,
      );
    } else if (r.role === "man") {
      const x =
        call.tag === "SPY"
          ? 57
          : call.tag === "1 DEEP"
            ? 62
            : call.tag === "RUSH 6"
              ? 78
              : 54;
      const end = call.tag === "SPY" ? 49 : 39;
      diagramLine(
        [
          [x, y],
          [end, y],
        ],
        manInk,
        0.8,
        true,
        false,
      );
      dot(x, y, 1.9, linebacker ? linebackerInk : manInk);
      dot(end, y, 1.55, navy, white);
    } else if (r.role === "spy") {
      diagramLine(
        [
          [42, 15],
          [42, 29],
        ],
        yellow,
        1.2,
      );
      diagramLine(
        [
          [42, 24],
          [42, 15],
        ],
        yellow,
        1.2,
      );
      dot(42, 22, 2.5, yellow);
    } else {
      const edge = r.role === "edge",
        x = r.depth === 8 ? 30 : 35,
        sy = edge ? (y < 22 ? 6 : 38) : y;
      diagramLine(
        edge
          ? [
              [x, y],
              [27, sy],
              [13, sy],
            ]
          : [
              [x, y],
              [r.depth > 8 ? 11 : 16, y],
            ],
        rushInk,
        1.15,
      );
      dot(x, y, 1.63, rushInk);
    }
  }
}

function callCard(x, y, w, k, who, hi) {
  const offense = who === g.off,
    id = club(g.off).book[k],
    pass = k >= 4,
    call = coverages[k];
  const ink = offense
    ? pass
      ? passInk
      : runInk
    : k === 7 || k === 6
      ? rushInk
      : k === 5
        ? yellow
        : k < 2
          ? manInk
          : zoneInk;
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
  if (!mouseOnly) {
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
      keys[0][pass ? 5 : 4].slice(-1),
      w - 7.5,
      64,
      5.3,
      "#cbe6f4",
      "center",
    );
  }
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
function callScreen() {
  const left = -fieldPad(),
    width = viewWidth(),
    i = g.off,
    who = g.rival ? 0 : g.calls[i] < 0 ? i : 1 - i;
  const w = (width - 28) / 4;
  hoverPlay = -1;
  playHeader(left, width, who);
  for (let k = 0; k < 8; k++) {
    const x = left + 8 + (k % 4) * (w + 4),
      y = k < 4 ? 48 : 123;
    const over = !g.waiting && hit(x, y, w, 71, () => choose(who, k));
    if (over) hoverPlay = k;
    callCard(x, y, w, k, who, over || (!mouseOnly && g.hover === k % 4));
  }
  if (g.waiting) return waitScreen();
  if (who !== i) {
    if (hoverPlay >= 0)
      lettering(
        coverages[hoverPlay].tip.toUpperCase(),
        128,
        208,
        7.2,
        white,
        "center",
        width - 20,
      );
    else {
      const legend = [
        ["MAN", manInk],
        ["LB", linebackerInk],
        ["DB ZONE", zoneInk],
        ["RUSH", rushInk],
        ["SPY", yellow],
      ];
      legend.forEach(([title, color], j) => {
        const x = 128 + (j - 2) * 46;
        panel(x - 17, 205, 6, 6, 1.5, color);
        lettering(title, x - 7, 208, 6.6, white);
      });
    }
    return;
  }

  const sw = (width - 20) / 2;
  for (const [j, kind] of ["punt", "fg"].entries()) {
    const x = left + 8 + j * (sw + 4),
      y = 199,
      over = hit(x, y, sw, 20, () => specialCall(i, kind));
    panel(
      x,
      y,
      sw,
      20,
      2.5,
      over ? "#29506c" : "#142d40",
      over ? sky : "#345064",
    );
    const dist = Math.round(117 - yard(g.spot, i));
    const name = j ? "FIELD GOAL" : "PUNT";
    const cx = x + sw / 2;
    const offset = mouseOnly ? 0 : 8;
    if (!mouseOnly) {
      const bx = x + 6;
      panel(bx, y + 4, 12, 12, 2, "#0b1b29", "#577486");
      lettering(j ? "F" : "P", bx + 6, 209, 6.4, "#cfdee7", "center");
    }
    lettering(
      name + (j ? "   ·   " + dist + " YD" : ""),
      cx + offset * 0.5,
      209,
      7.2,
      white,
      "center",
      sw - 40,
    );
  }
}
