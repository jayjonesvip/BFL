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
