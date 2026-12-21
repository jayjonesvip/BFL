"use strict";
// All field positions are in native pixels. The goal lines are at x = 0 and 800.
// The simulation advances in 60 Hz ticks independent of display refresh.
// Film Room supplies its own repeatable sequence during a practice snap.
let gameRandom = () => Math.random();
const { teams, plays, playSlots } = BFL_DATA,
  clamp = (v, min, max) => Math.max(min, Math.min(max, v)),
  pick = (n) => Math.floor(gameRandom() * n);
// The team index keeps helmets, uniforms, replay actors and roster seeds stable.
const cityOrder = teams.map((_, i) => i).sort((a,b) => teams[a].order - teams[b].order);
const divisions = ["NORTHEAST", "MIDWEST", "SOUTH", "WEST"];
const cityCode = code => teams.find(t => t.legacy === code)?.abbr ?? code;
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y),
  dir = (i) => 1 - 2 * i,
  yard = (x, i) => (i ? 100 - x / 8 : x / 8),
  coord = (n, i) => 8 * (i ? 100 - n : n);
const keys = [
  ["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown", "KeyX", "KeyZ"],
];
let observePlay = null, onGameFinished = null;
let selected = [11, 24],
  side = 0,
  quarters = 5,
  mode = "menu",
  overlay = "",
  held = new Set(),
  ticks = 0,
  g = null,
  menuCursor = 0;
const playing = (i) => i === 0,
  nameOf = (i) => teams[selected[i]].name,
  club = (i) => teams[selected[i]],
  person = (i, r) =>
    g?.injury?.team === i && g.injury.slot === r
      ? g.injury.backup
      : club(i).players[r];
const last = (p) => "#" + p.num,
  vector = (i) => {
    let k = keys[i],
      v = (n) => +held.has(k[n]);
    return [v(2) - v(1), v(3) - v(0)];
  };
// Fire on displayed second changes, including the three-tick live clock.
function advanceGameClock(amount) {
  if (g.q === 5 || g.time <= 0) return;
  const before = Math.ceil(g.time / 60);
  g.time = Math.max(0, g.time - amount);
  const now = Math.ceil(g.time / 60);
  if (now !== before && now >= 2 && now <= 10 && now % 2 === 0)
    tone("clockTick");
}
const clock = () => {
  if (g.q === 5) return "NEXT WINS";
  let t = Math.ceil(g.time / 60);
  return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
};
// Highlight label, result detail then the live announcer lines.
const boothCalls = {
  fourthConversion: ["Fourth Down Conversion", "4TH DOWN CONVERSION!", "THEY MOVE THE CHAINS!",
    "THE GAMBLE PAYS OFF!", "GOT IT ON FOURTH!", "THIS DRIVE IS ALIVE!", "WHAT A CLUTCH PLAY!"],
  fourthScore: ["Fourth Down TD", "4TH DOWN TOUCHDOWN!", "FOURTH DOWN FOR SIX!",
    "THEY WENT FOR IT ALL!", "ALL THE WAY ON FOURTH!", "THE GAMBLE GETS SIX!", "WHAT A GUTSY CALL!"],
  thirdStop: ["Third Down Stop", "FOURTH DOWN!", "THEY'RE SHORT!", "THAT BRINGS UP FOURTH!",
    "DENIED ON THIRD DOWN!", "THE DEFENSE HOLDS!", "WHAT A THIRD DOWN STOP!"],
  downs: ["Turnover on Downs", "BALL CHANGES HANDS!", "THEY GET THE BALL BACK!",
    "STUFFED ON FOURTH!", "WHAT A STAND!", "TURNOVER ON DOWNS!", "THE DEFENSE SLAMS THE DOOR!"],
  rocked: ["Big Hit", "HE GOT ROCKED!", "HE GOT ROCKED!",
    "WHAT A HIT!", "STONEWALLED!", "NOW THAT'S A STOP!", "FELT THAT UP HERE!"],
  dive: ["Diving Catch", "WHAT A DIVING CATCH!", "WHAT A CATCH!",
    "FULL EXTENSION!", "HE LAID OUT FOR IT!", "JUST OFF THE TURF!", "FINGERTIP GRAB!"],
  triple: ["Triple Coverage", "IN TRIPLE COVERAGE!", "ARE YOU KIDDING ME?!",
    "THREE ON ONE!", "HE BEAT ALL THREE!", "HOW DID HE HOLD ON?!", "THREE COULDN'T STOP HIM!"],
  needle: ["Double Coverage", "WHAT A PASS!", "THREADING THE NEEDLE!",
    "RIGHT BETWEEN 'EM!", "THROUGH A KEYHOLE!", "TWO ON HIM!", "THAT BALL HAD EYES!"],
  jump: ["Leaping Catch", "WHAT A LEAP!", "HE WENT UP AND GOT IT!",
    "UP THE LADDER!", "SKY HIGH!", "HE PLUCKED IT!", "HE GOT UP THERE!"],
  bomb: ["Deep Completion", "AMAZING PASS!", "WHAT A BOMB!",
    "DEEP BALL CONNECTS!", "RIGHT ON THE MONEY!", "WHAT AN ARM!", "AIR MAIL!"],
  broken: ["Broken Tackle", "BROKE A TACKLE!", "HE'S STILL GOING!",
    "SHOOK HIM OFF!", "CAN'T WRAP HIM UP!", "NOT DOWN YET!", "HE SLIPS FREE!"],
  escape: ["Sack Escape", "ESCAPED THE SACK!", "HOW'D HE GET OUT?!",
    "OUT OF TROUBLE!", "HE ESCAPES!", "SACK DENIED!", "NOW HE'S A RUNNER!"],
  shoes: ["Shoestring Tackle", "SHOESTRING TACKLE!", "GOT HIM BY THE SHOELACES!",
    "JUST GOT A TOE!", "BY THE ANKLES!", "ONE LAST LUNGE!", "BARELY GOT HIM!"],
};
// Rotate only on actual appearances. Keep each kind's place between games
// without consuming gameplay randomness or advancing during replay.
const boothRotation = new Map();
function nextBoothLine(kind) {
  const calls = boothCalls[kind], count = calls.length - 2;
  const index = boothRotation.get(kind) ?? (ticks % count);
  boothRotation.set(kind, (index + 1) % count);
  return calls[2 + index];
}
const boothFrames = 165, boothAfterToast = 45;
function boothAge() {
  // Older saved highlights only stored the moment's tick.
  return g.boothCall ? g.frame - g.boothCall.start : ticks - g.moment.at;
}
function boothHold() {
  return g.boothCall ? Math.max(0, (g.boothCall.duration ?? boothFrames) - boothAge()) : 0;
}
function broadcastMoment(kind) {
  if (!kind || g.loose || mode !== "live") return;
  const previous = g.moment;
  if (previous && kind !== "shoes") return;
  const side = kind === "shoes" || kind === "rocked" ? 1 - g.off : g.off;
  // A cosmetic draw independent of the simulation's random stream.
  const roll = (Math.imul(ticks + g.live * 31, 2654435761) >>> 0) / 4294967296;
  const chance = kind === "triple" || kind === "dive" ? 1 :
    kind === "broken" || kind === "jump" || kind === "rocked" ? 0.18 : 0.42;
  const announce = !previous && !g.boothCooldown && roll < chance;
  if (announce) g.boothCooldown = 5;
  g.moment = { kind, side, at: ticks, announce, right: g.carrier.y < 42 && g.carrier.x - g.cam < 128 };
  // Keep the active call separate from any later change to the result label.
  if (announce) g.boothCall = { ...g.moment, start: g.frame, line: nextBoothLine(kind) };
  if (!previous || ticks - previous.at > 65) tone("wowCrowd");
}
function catchMoment(a, diving, jumping) {
  const defendersNear = defenders().filter(d => !d.fall && !d.lock && dist(a,d) <= 14);
  if (defendersNear.length >= 3) return "triple";
  if (diving) return "dive";
  if (defendersNear.length >= 2) return "needle";
  if (jumping) return "jump";
  if ((a.x - g.snapX) * dir(g.off) >= 200) return "bomb";
  return null;
}
function phase(next) {
  if (g && next !== "dead") {
    if (next !== "call") g.clockRunoff = 0;
    g.moment = null;
    g.boothCall = null;
    g.stopGroup = null;
    g.conversionGroup = null;
    g.pressureAt = null;
    if (next === "live") g.boothCooldown = Math.max(0, (g.boothCooldown || 0) - 1);
  }
  if (g) {
    g.carryMove = null;
    g.truckReady = 0;
    g.hitStick = null;
    g.hitReady = 0;
    g.truckHit = null;
  }
  if (g && next !== "live" && next !== "dead") {
    g.scramble = false;
    g.loose = null;
    g.recoveredAt = null;
    g.fumbleReturn = false;
  }
  if (g && next !== "dead") g.passBounce = null;
  if (g && next !== "dead") {
    g.impact = null;
    g.offenseCelebration = null;
  }
  if (BFL_DATA.modern && mode === "call" && next !== mode) held.clear();
  mode = next;
  if (g) g.age = 0;
}
// Three 8-bit random counters advance with carry once per game tick.
// A saved game or a hardware trace would also need their initial state.
function advanceRandom() {
  const r = g.random;
  let x = r[0] + 131,
    y = r[1] + 13 + (x >> 8);
  r[0] = x & 255;
  r[1] = y & 255;
  r[2] = (r[2] + 17 + (y >> 8)) & 255;
  return r;
}
function randomRoll() {
  const [x, y, z] = advanceRandom(),
    sum = y + z;
  return [sum + x + (sum >> 8), sum, y, z][x & 3] & 255;
}
const unitSize = 8, kickSlot = 4, returnSafetySlot = 1;
const stagger = (a) => (g.frame + 2 * unitSize - a.i * unitSize - a.k) & 3;
// These tendencies are chosen once per simulated rival, never in response to a user's call.
const rivalStyles = [
  { name: "Gunslinger", tip: "Attacks deep downfield", pass: 0.79, deep: 1 },
  {
    name: "Ground & Pound",
    tip: "Runs early and fights for short yardage",
    pass: 0.24,
  },
  {
    name: "Blitz Happy",
    tip: "Sends extra rushers on defense",
    pass: 0.52,
    blitz: true,
  },
  {
    name: "Conservative",
    tip: "Short throws and safe fourth downs",
    pass: 0.43,
    deep: -1,
    safe: true,
  },
  {
    name: "Gambler",
    tip: "Goes for it near midfield",
    pass: 0.6,
    gamble: true,
  },
  { name: "Balanced", tip: "Mixes runs and passes by down", pass: 0.51 },
  {
    name: "Clock Killer",
    tip: "Takes time and favors the run",
    pass: 0.33,
    slow: true,
  },
];
function cpuPlay(passChance) {
  const index = pick(8);
  return (gameRandom() < passChance ? playSlots.pass : playSlots.run)[index];
}
function rivalOffense(need) {
  const style = g.rival.style;
  let chance = style.pass;
  if (g.down >= 3)
    chance = need <= 3 ? chance * 0.57 : Math.min(0.96, chance + 0.34);
  if (g.q === 4 && g.time < 2700 && g.score[1] < g.score[0])
    chance = Math.max(0.82, chance);
  return cpuPlay(chance);
}
function rivalDecisionTime() {
  if (g.down === 4) return 180 + pick(121);
  if (g.rival.style.slow) return 135 + pick(46);
  return pick(7) === 0 ? 30 + pick(28) : 60 + pick(121);
}
const fieldGoalYards = (i) => 117 - yard(g.spot, i),
  kickRange = (i) => 39 + person(i, 28).v * 1.75,
  inKickRange = (i) => fieldGoalYards(i) <= kickRange(i);

function kickSituation() {
  const i = g.off;
  if (playing(i) && g.time > 0 && g.time < 10 * 60 && inKickRange(i)) {
    if (g.q === 2) return "half";
    const deficit = g.score[1 - i] - g.score[i];
    if (g.q === 4 && deficit > 0 && deficit <= 3)
      return deficit === 3 ? "tie" : "win";
  }
  return g.down === 4 ? "fourth" : null;
}
function specialCall(i, kind) {
  if ((playing(i) && mode !== "call") || i !== g.off || g.waiting) return;
  const situation = kickSituation();
  const manual = playing(i) && g.bookPage === "special" && g.calls[i] < 0;
  if (!manual && (!situation || (situation !== "fourth" && kind !== "fg"))) return;
  if (!g.rival) return kick(i, kind);
  g.waiting = { i, kind };
  g.advanceAt = (i === 1 ? g.lockAt : Math.max(g.age, g.lockAt)) + 24;
  tone("select");
}
// Road tiers change decisions only. Exhibition keeps the original CPU.
let onRoadCheckpoint = null;
function newGame(series = [0, 0], rival = null, road = null) {
  const period = quarters * 3600;
  g = {
    period,
    series,
    host: road?.host ?? 0,
    rival,
    road,
    random: [pick(256), pick(256), pick(256)],
    frame: 0,
    q: 1,
    time: period,
    score: [0, 0],
    monsterUsed: false,
    trickUses: 0,
    recentSnaps: [],
    injury: null,
    // One per-game roll, then pick a tackle in the expected span of the game.
    injuryAt: pick(100) < 8 ? 1 + pick(quarters * 6) : 0,
    points: [[], []],
    playerStats: [{}, {}],
    stats: [0, 1].map(() => ({
      yards: 0,
      rushing: 0,
      downs: 0,
      turnovers: 0,
      passes: 0,
      completions: 0,
      longest: 0,
    })),
    age: 0,
    actors: [],
    off: 0,
    spot: 200,
    down: 1,
    line: 280,
    prev: null,
  };
  overlay = "";
  held.clear();
  kick(1, "kickoff");
  tone("start");
}
const goalKick = () => g.kind === "fg" || g.kind === "pat";
// Each broadcast shot gets another half second at 60 Hz, independent of the game clock.
const extraFrames = 30,
  celebrationFrames = 90,
  defenseCelebrationFrames = 69,
  resultFrames = 104 + extraFrames,
  injuryFrames = 254 + extraFrames,
  sidelineFrames = 160,
  halfShots = [120, 450, 120, 252],
  halfFrames = halfShots.reduce((sum, frames) => sum + frames + extraFrames, 0),
  fanCue = halfShots[0] + halfShots[1] + 2 * extraFrames +
    Math.round(0.2 * (halfShots[2] + extraFrames));
const goalContact = 50,
  postStart = 68,
  postFrames = 90 + extraFrames;
function kick(kicker, kind) {
  g.trickAwarded = false;
  g.intro = 0;
  g.stopper = null;
  g.runPlan = null;
  g.kickBall = null;
  Object.assign(g, {
    transfer: null,
    flight: null,
    pending: false,
    release: 0,
    open: false,
    completed: false,
    exchange: 0,
    broken: false,
    send: null,
    hash: kind === "fg" ? (g.hash ?? 80) : 80,
    cpuTime: 0,
  });
  g.kicker = kicker;
  g.kind = kind;
  g.meter = 0.05;
  g.actors = [];
  g.off = kicker;
  g.flight = null;
  g.carrier = null;
  g.handoff = 0;
  g.returning = false;
  g.pickReturn = false;
  g.pass = false;
  g.grab = null;
  g.qb = null;
  g.live = 0;
  if (kind === "kickoff") g.spot = coord(35, kicker);
  if (kind === "pat") g.spot = coord(98, kicker);
  g.cam = goalKick()
    ? clamp(g.spot - 128, -136, 680)
    : clamp(g.spot - (kicker ? 184 : 72), -136, 680);
  if (kind === "punt") {
    const depth = puntDepth();
    g.cam = g.spot - 128 - dir(kicker) * (depth / 2 - 14);
    // Show a deep returner before the actual landing point is known.
    g.land = clamp(g.spot + dir(kicker) * 336, 0, 800);
    prepareReturn("PUNT");
    g.kickBall = null;
    g.switchTarget = null;
  }
  phase("kick");
  if (g.road) onRoadCheckpoint?.();
}
function launch() {
  const power = playing(g.kicker)
    ? g.meter
    : goalKick()
      ? 0.36 + gameRandom() * 0.28
      : 0.72 + gameRandom() * 0.28;
  launchAt(power);
}
function kickoffStyle(m) {
  const percent = Math.round(m * 100);
  return percent < 20 ? "ONSIDE" : percent < 40 ? "SQUIB" : "DEEP";
}
function launchAt(m) {
  const { kicker: i, kind } = g,
    s = dir(i),
    p = person(i, kind === "punt" ? 29 : 28);
  if (kind === "fg" || kind === "pat") {
    const tolerance =
      kind === "pat" ? 0.29 : clamp(0.37 - fieldGoalYards(i) / 235, 0.09, 0.34);
    g.short = !inKickRange(i);
    g.good = !g.short && Math.abs(m - 0.5) < tolerance;
    g.goalAim = m;
    g.flight = null;
  } else {
    const style = kind === "kickoff" ? kickoffStyle(m) : null;
    const gain =
      style === "ONSIDE"
        ? 12 + 12 * m
        : style === "SQUIB"
          ? 22 + 120 * (m - 0.2)
          : kind === "punt"
            ? 23 + 26 * m + p.v * 0.55
            : 39 + 23 * m + p.v * 0.48;
    g.land = clamp(g.spot + s * gain * 8, -60, 860);
    prepareReturn(kind === "punt" ? "PUNT" : style);
  }
  tone(goalKick() || kind === "punt" ? "snap" : "kick");
  phase("airKick");
  observePlay?.(true);
}
// Punt depths are relative to the line. Shorten the snap near our end line.
const puntContact = 38;
function puntDepth() {
  return Math.min(112, yard(g.spot, g.kicker) * 8 + 55);
}
const puntFront = [
  [-7,12], [-21,42], [-8,64], [-7,80], [0,80], [-8,96], [-21,118], [-7,148],
];
const puntRush = [
  [0,80], [16,12], [46,42], [12,62], [12,80], [12,98], [46,118], [16,148],
];
const returnLanes = [12, 35, 58, 80, 102, 125, 148];
const coverageUnit = [24, 26, 21, 17, 28, 19, 22, 25];
const kickLanes = [12, 32, 52, 70, 80, 96, 122, 148];
function puntAlignment(a) {
  const [offset, y] = (a.def ? puntFront : puntRush)[a.k];
  const depth = a.def && a.k === kickSlot ? -puntDepth() : offset;
  a.startX = !a.def && a.k === 0 ? a.hx : g.spot + dir(g.kicker) * depth;
  a.startY = y;
  a.stance = (a.def ? [2, 3, 5] : [3, 4, 5]).includes(a.k)
    ? 3
    : 0;
}
// Keep one set of 16 players from the kick through the runback. Their home
// positions are the return formation at the instant the ball reaches the hands.
function prepareReturn(style) {
  const k = g.kicker,
    j = 1 - k,
    s = dir(j);
  const kickoff = g.kind === "kickoff";
  const staggered = kickoff || BFL_DATA.modern;
  const flight = clamp(55 + Math.round(Math.abs(g.land - g.spot) / 6), 92, 150);
  // Stretch the entire kickoff together so the camera, coverage and
  // returner reach the catch on the same tick. Punts keep their timing.
  const frames = kickoff && BFL_DATA.modern ? Math.round(flight * 1.2) : flight;
  g.kickBall = {
    style,
    x: g.spot,
    z: 0,
    frames: kickoff ? frames : frames + puntContact,
    fromCam: g.cam,
    toCam: clamp(g.land - (j ? 180 : 76), -136, 680),
  };
  g.chosen = kickSlot;
  g.actors = [];
  add(j, 2, g.land, 80, j);
  // Stagger the front and keep two linemen close to the returner.
  const unitOrder = [6, 10, 13, 3, 14, 8, 7];
  const returnDepth = [80, 96, 54, 80, 54, 96, 80];
  for (let n = 0; n < unitSize - 1; n++) {
    const depth = staggered ? returnDepth[n] : 48 + (n % 3) * 24;
    add(
      j,
      staggered ? unitOrder[n] : 7 + n,
      g.land + s * depth,
      returnLanes[n],
      j,
    );
  }
  // On short punts compress the coverage lanes so nobody backs up
  // past the spot of the kick to reach their position at the catch.
  const scale =
    BFL_DATA.modern && (!kickoff || style === "SQUIB")
      ? Math.min(1, Math.abs(g.land - g.spot) / 310)
      : 1;
  for (let n = 0; n < unitSize; n++)
    add(
      k,
      n === kickSlot ? (kickoff ? 28 : 29) : coverageUnit[n],
      clamp(g.land + s * scale * (n === kickSlot ? 255 : 180), 5, 795),
      kickLanes[n],
      j,
    );
  for (const a of g.actors) {
    if (!kickoff) puntAlignment(a);
    else if (a.def) {
      a.startX = g.spot + s * (a.k === kickSlot ? 4 : 20);
      a.startY = kickLanes[a.k];
    } else {
      a.startX = a.hx - s * (a.k ? 30 + (a.k % 3) * 7 : 14);
      a.startY = a.hy;
    }
    // A common lane depth sets the unit's pace. Individual ratings determine
    // how much ground each player actually covers before the catch.
    if (a.def && style !== "ONSIDE") {
      const advance = (a.startX - a.hx) * s;
      const cushion = (a.startX - g.land) * s - 117 * scale;
      const travel = Math.max(0, Math.min(advance * a.stride, cushion));
      a.hx = a.startX - s * travel;
    }
    a.x = a.startX;
    a.y = a.startY;
  }
  if (style === "ONSIDE") {
    const b = g.kickBall;
    // Vary the pace and how accurately each player reads the bounce.
    b.frames = 75 + pick(18);
    b.y = 80;
    b.wing = pick(2) ? 1 : -1;
    b.toCam = g.spot + dir(k) * 84 - 128;
    for (const a of g.actors) {
      if (!a.def) {
        a.x =
          g.spot + dir(k) * (a.k === 0 ? 380 : a.k % 2 ? 138 + pick(30) : 224);
        a.y = a.k === 0 ? 80 : returnLanes[a.k - 1];
      }
      a.reaction = a.def ? pick(9) : 14 + pick(36);
      a.readY = pick(15) - 7 + (a.y - 80 - b.wing * 38) * 0.24;
      a.readX = pick(11) - 5;
      a.hx = a.x;
      a.hy = a.y;
    }
  }
  if (BFL_DATA.modern && playing(k)) switchCoverage(true);
}
function canCover(d) {
  return (
    !d.fall &&
    !d.lock &&
    !d.wind &&
    !d.dive &&
    !d.blockJump &&
    !d.jump &&
    !d.reach
  );
}
// Allow selection during kick flight and automatic assignment on a turnover.
function switchCoverage(nearest = false) {
  const target =
    g.kickBall || g.carrier;
  if (!target || g.grab) return false;
  const distance = (d) => {
    if (g.kickBall?.style === "ONSIDE")
      return Math.hypot(d.x - g.land, d.y - (80 + g.kickBall.wing * 38));
    if (g.kickBall) return Math.hypot(d.hx - g.land, d.hy - 80);
    return dist(d, target);
  };
  const available = defenders().filter(
    (d) => (nearest || d.k !== g.chosen) && canCover(d),
  );
  if (!available.length) return false;
  if (nearest || g.switchTarget !== target || g.frame - g.lastSwitch > 30)
    g.coverageCycle = [];
  if (!nearest) g.coverageCycle.push(g.chosen);
  available.sort((a, b) => distance(a) - distance(b));
  let next = available.find((d) => !g.coverageCycle.includes(d.k));
  if (!next) {
    g.coverageCycle = [g.chosen];
    next = available[0];
  }
  g.chosen = next.k;
  g.switchTarget = target;
  g.lastSwitch = g.frame;
  return true;
}
// Each hop is a separate parabola. Keep the last bounce low enough to field.
function kickHop(b, t, count, height) {
  const cycle = t * count,
    hop = Math.floor(cycle),
    u = cycle - hop;
  if (hop > (b.hop ?? 0)) tone("bounce");
  b.hop = hop;
  return 4 * u * (1 - u) * height * Math.pow(0.72, hop);
}
function advanceOnside(b, t) {
  const s = dir(g.kicker);
  b.x = g.spot + (g.land - g.spot) * t;
  b.y = 80 + b.wing * (38 * t + 5 * Math.sin(3 * Math.PI * t));
  b.z = kickHop(b, t, 4, 18);
  g.cam = b.fromCam + (b.toCam - b.fromCam) * t;
  const eligible = s * (b.x - g.spot) >= 80 && b.z <= 5;
  let winner = null,
    nearest = 8;
  for (const a of g.actors) {
    const controlled = a.def && playing(a.i) && a.k === g.chosen;
    const [vx, vy] = controlled ? vector(a.i) : [0, 0];
    const manual = vx || vy;
    const dx = manual ? vx : b.x - a.x + (t < 1 ? a.readX : 0),
      dy = manual ? vy : b.y - a.y + (t < 1 ? a.readY : 0);
    const speed = (1.24 + 0.048 * a.p.rs) * (1 + (a.stride - 1) * 0.5);
    const scale =
      !manual && g.age < a.reaction
        ? 0
        : speed / Math.max(manual ? 1 : speed, Math.hypot(dx, dy));
    a.dx = dx * scale;
    a.dy = dy * scale;
    a.x = clamp(a.x + a.dx, 0, 800);
    a.y = clamp(a.y + a.dy, 4, 156);
    if (a.dx || a.dy) a.anim += a.stride;
    const distance = dist(a, b);
    if (eligible && distance < nearest) {
      winner = a;
      nearest = distance;
    }
  }
  if (!winner) return;
  g.land = winner.x = b.x;
  winner.y = b.y;
  b.toCam = g.cam;
  if (!winner.def) return land(winner);
  g.kickBall = null;
  g.carrier = winner;
  g.spot = g.snapX = b.x;
  tone("catch");
  dead(club(winner.i).abbr + " ONSIDE RECOVERY", () =>
    drive(winner.i, b.x, b.y),
  );
}
function snapPunt(b) {
  const s = dir(g.kicker),
    depth = puntDepth();
  const snap = Math.min(1, g.age / 22),
    step = clamp((g.age - 22) / 16, 0, 1);
  const drop = clamp((g.age - 32) / 6, 0, 1);
  b.x = g.spot + s * ((4 - depth) * snap + 14 * step + 5 * drop);
  b.z = 6 * snap - 4 * drop;
  for (const a of g.actors) {
    const punter = a.def && a.k === kickSlot;
    const wide = a.def ? a.k === 0 || a.k === unitSize - 1 : a.k === 1 || a.k === unitSize - 1;
    const distance = punter
      ? 14 * step
      : wide
        ? (a.def ? 1.35 : 1.05) * g.age * a.stride
        : a.stance === 3
          ? (a.def ? -3 : -9) * Math.min(1, g.age / 14)
          : 0;
    const x = a.startX + s * distance;
    a.dx = x - a.x;
    a.x = x;
    if (a.dx) a.anim += a.stride;
    // The outside return players turn to run with the gunners on release.
    if (wide && !a.def) a.f = s;
    if (g.age === puntContact) {
      a.startX = x;
      // On very short punts, a gunner can already be past his projected lane.
      if (a.def && (a.hx - x) * s < 0) a.hx = x;
    }
  }
  if (g.age === 22) tone("catch");
  if (g.age === puntContact) tone("kick");
}
function advanceKick() {
  const b = g.kickBall,
    delay = g.kind === "punt" ? puntContact : 0,
    t = Math.min(1, (g.age - delay) / (b.frames - delay)),
    receiver = g.actors[0];
  if (delay && g.age <= delay) return snapPunt(b);
  if (b.style === "ONSIDE") return advanceOnside(b, t);
  const hand = receiver.hx + 4 * receiver.f;
  const launchX = delay ? g.spot + dir(g.kicker) * (23 - puntDepth()) : g.spot;
  b.x = launchX + (hand - launchX) * t;
  b.z =
    (delay ? 2 * (1 - t) : 0) +
    5 * t +
    (g.kind === "punt" ? 300 : 268) * t * (1 - t);
  if (b.style === "SQUIB")
    b.z = kickHop(b, t, 5, 23) + 5 * Math.max(0, 5 * t - 4);
  // Ease in and out of a constant-speed tracking pan, always inside the field.
  const ramp = 0.2,
    edge = Math.min(t, 1 - t);
  const pan =
    (edge < ramp ? (edge * edge) / (2 * ramp) : edge - ramp / 2) / (1 - ramp);
  g.cam = b.fromCam + (b.toCam - b.fromCam) * (t < 0.5 ? pan : 1 - pan);
  for (const a of g.actors) {
    // The returner must settle under the kick. Blockers run to their
    // lanes at their own pace and may still be getting set at the catch.
    const u =
      a === receiver
        ? clamp(((t - 0.56) * a.stride) / 0.34, 0, 1)
        : a.def
          ? t
          : Math.min(1, t * a.stride);
    const x = a.startX + (a.hx - a.startX) * u,
      y = a.startY + (a.hy - a.startY) * u;
    a.dx = x - a.x;
    a.dy = y - a.y;
    // Run toward the catch point. The returner stays square to the punt.
    if (delay && !a.def && a !== receiver && a.dx) a.f = Math.sign(a.dx);
    if (Math.abs(a.dx) + Math.abs(a.dy) > 0.01) a.anim += a.stride;
    a.x = x;
    a.y = y;
  }
  if (t === 1) land();
}
const touchbackYard = 25;
function land(receiver = g.actors[0]) {
  let i = g.kicker,
    j = 1 - i;
  if (g.kind === "fg" || g.kind === "pat") {
    let pat = g.kind === "pat";
    if (g.good) {
      g.score[i] += pat ? 1 : 3;
      credit({i,p:person(i,28)}, pat ? "extraPoints" : "fieldGoals");
    }
    if (g.good || pat)
      dead(
        g.good ? (pat ? "EXTRA POINT GOOD" : "FIELD GOAL GOOD") : "NO GOOD",
        () => kick(i, "kickoff"),
      );
    else {
      dead("NO GOOD", () => drive(j, coord(Math.max(20, yard(g.spot, j)), j)));
    }
    return;
  }
  g.cam = g.kickBall.toCam;
  g.kickBall = null;
  g.off = j;
  g.open = true;
  g.spot = g.land;
  g.returning = true;
  g.flight = null;
  g.live = 0;
  g.blitz = false;
  g.pass = false;
  g.snapX = g.spot;
  g.grab = null;
  g.carrier = receiver;
  if (g.kind === "punt") {
    // Plant on the catch frame, before planReturn sends each blocker upfield.
    for (const a of offPlayers()) {
      a.f = dir(j);
      a.dx = a.dy = 0;
    }
  }
  tone("catch");
  if (yard(g.land, j) <= 0) {
    dead("TOUCHBACK", () => drive(j, coord(touchbackYard, j)));
    g.carrier.fall = 0;
    return;
  }
  phase("live");
}
function drive(i, x, hash = 80) {
  g.runPlan = null;
  g.off = i;
  g.spot = clamp(Math.round(x / 8) * 8, 8, 792);
  g.down = 1;
  g.hash = clamp(Math.floor(hash), 72, 88);
  g.line = clamp(g.spot + dir(i) * 80, 0, 800);
  call();
}
const releaseTicks = 12;
function call() {
  g.intro = 0;
  g.stopper = null;
  g.switchTarget = null;
  g.calls = [-1, -1];
  g.bookPage = "types";
  g.hover = -1;
  g.returning = false;
  g.pickReturn = false;
  g.flight = null;
  g.carrier = null;
  g.goForIt = false;
  g.kickChoice = null;
  g.actors = [];
  let i = g.off,
    n = yard(g.spot, i),
    need = Math.abs(g.spot - g.line) / 8;
  g.waiting = null;
  g.lockAt = g.rival ? rivalDecisionTime() : 0;
  if (!playing(i)) {
    const gamble =
      g.down === 4 &&
      (g.rival ? g.rival.style.gamble :
        n <= 62 && g.time > 600 && (club(i).coach.gamble ||
          (need <= 2 && n >= 47 && pick(100) < (club(i).coach.style.fourth - 50) * 0.6))) &&
      (g.q !== 5 || n <= 62) &&
      n >= 40 &&
      (need <= 4 || (need <= 8 && n >= 50 && pick(2)));
    if (
      g.down === 4 &&
      !gamble &&
      !(
        g.q >= 4 &&
        g.time < 3200 &&
        g.score[i] < g.score[1 - i] &&
        g.score[1 - i] - g.score[i] > 3
      )
    ) {
      if (n > 62) {
        if (!g.rival) return kick(i, "fg");
        specialCall(i, "fg");
      } else if (need > 1 || n < 52 || g.rival?.style.safe) {
        if (!g.rival) return kick(i, "punt");
        specialCall(i, "punt");
      }
    }
    g.calls[i] = g.rival ? rivalOffense(need) : cityOffense(need);
  }
  if (!playing(1 - i)) g.calls[1 - i] = autoCoverage();
  // Leave a short input buffer between post-play animation and the playbook.
  g.afterWhistle = mode === "dead" || mode === "injury" || mode === "break";
  g.callWait = keys.map((pad) =>
    BFL_DATA.modern && (g.afterWhistle || pad.some((k) => held.has(k)))
      ? releaseTicks
      : 0,
  );
  phase("call");
  if (g.road) onRoadCheckpoint?.();
}
function choose(i, n) {
  if (n >= trickStart && (i !== g.off || !g.trickUses || !trickPlays[n - trickStart])) return;
  if (
    mode !== "call" ||
    g.waiting ||
    g.calls[i] >= 0 ||
    !playing(i) ||
    (i !== g.off && g.calls[g.off] < 0)
  )
    return;
  g.calls[i] = n;
  tone("select");
  if (!g.calls.includes(-1)) {
    if (!g.rival) return lineup();
    g.waiting = { i };
    g.advanceAt = Math.max(g.age, g.lockAt) + 24;
  }
}
// The first five offensive slots are the QB and four eligible receivers.
// Linemen are ordered left to right on both sides of the ball.
const positions = [0,2,10,6,7,15,12,16],
  defensiveSlots = [17,18,19,21,22,24,25,26],
  lineStart = 5, centerSlot = 6;
// Old saved highlights retain their original 22-player frame snapshots.
const splitAt = () => g.actors.length === 22 ? 11 : unitSize;
const offPlayers = () => g.actors.slice(0, splitAt()),
  defenders = () => g.actors.slice(splitAt());
// One turn is 256 headings. Keep fixed-point units for movement and replay.
const radiansPerStep = Math.PI / 128;
function heading(x, y) {
  return Math.round(Math.atan2(y, x) / radiansPerStep) & 255;
}
function radial(angle, radius) {
  const r = angle * radiansPerStep;
  return [Math.round(Math.cos(r) * radius), Math.round(Math.sin(r) * radius)];
}
function unit(angle) {
  return radial(angle, 2048);
}
const launchPace = rating => 14 + rating;
const contactPower = rating => rating * 4;
const throwSpeed = arm => 2 * (34 + arm);
const catchSkill = rating => 61 + rating * 2;
// Sprint caps include a small spread around the middle rating.
function sprintCap(p, def) {
  const base = (def ? 37 : 21) + p.ms;
  const spread =
    Math.sign(p.ms - 5) * Math.min(3, Math.floor(Math.abs(p.ms - 5) / 2));
  return base + spread - (p.group === "OL" ? 1 : 0);
}
function add(i, r, x, y, offenseSide = g.off) {
  const p = person(i, r),
    def = i !== offenseSide;
  const max = sprintCap(p, def);
  const a = {
    i,
    r,
    p,
    x,
    y,
    hx: x,
    hy: y,
    k: g.actors.length % unitSize,
    def,
    f: dir(i),
    dx: 0,
    dy: 0,
    v: launchPace(p.rs),
    start: p.rs,
    max,
    // Normalize the different offense/defense speed ranges for scripted runs.
    stride: clamp(
      1 +
        0.021 * (max - (def ? 44 : 27)) +
        0.016 * (p.rs - 5) +
        0.005 * (p.rp - (def ? 7 : 10)),
      0.8,
      1.2,
    ),
    hp: contactPower(p.hp),
    rp: p.rp,
    fall: 0,
    dive: 0,
    wind: 0,
    lock: 0,
    partner: null,
    route: [],
    step: 0,
    mask: 0xffe0,
    seek: 0xffe0,
    clock: 0,
    moved: -10,
    angle: i ? 128 : 0,
    decision: 0,
    anim: 0,
  };
  g.actors.push(a);
  return a;
}
function moveAngle(a, angle, speed) {
  angle &= 255;
  const delta = Math.abs(((angle - a.angle + 128) & 255) - 128);
  let manual = a.def && playing(a.i) && a.k === g.chosen;
  const burst = manual && g.live < 30 ? Math.max(4, a.rp - 3) : a.rp;
  const accel = Math.max(1, Math.round(Math.max(13 - burst, 8 - burst / 2)));
  const movementTick = mode === "ready" ? g.age : g.live;
  if (a.moved !== movementTick - 1 || delta > 32) {
    a.v = launchPace(a.start);
    a.clock = accel;
  } else if (--a.clock <= 0) {
    a.clock = accel;
    if (a.v < a.max) a.v++;
  }
  a.angle = angle;
  a.moved = movementTick;
  let v = speed ?? Math.min(a.v, a.max - (manual && g.live < 30 ? 7 : 0));
  // Ease the CPU's speed advantage on long kick chases. With fewer
  // wasted dives, full pursuit speed erases even clean breakaways.
  if (speed == null && a.def && !manual && g.live > 330 && kickReturn() &&
      (a.x - g.carrier.x) * dir(g.off) < -6) {
    v = Math.min(v, a.max - Math.min(9, Math.floor((g.live - 330) / 12)));
  }
  const [vx, vy] = unit(angle);
  // Movement uses fractional positions with 256 discrete headings.
  a.dx = Math.trunc((vx * v) / 256) / 256;
  a.dy = Math.trunc((vy * v) / 256) / 256;
  a.x += a.dx;
  a.y += a.dy;
  a.anim += a.stride;
  if (Math.abs(a.dx) > 0.045) a.f = Math.sign(a.dx);
  if (a !== g.carrier) {
    a.y = clamp(a.y, 2, 158);
    a.x = clamp(a.x, -73, 873);
  }
}
function walk(a, x, y) {
  if (x || y) moveAngle(a, heading(x, y));
  else if (!a.def) a.f = dir(a.i);
}
function toward(a, x, y, speed) {
  const dx = x - a.x,
    dy = y - a.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 1.6) return true;
  moveAngle(a, heading(dx, dy), speed);
  return false;
}
// Assignments share one coordinate system with the playbook diagrams.
// Depth is distance beyond the line, lane is measured from the near sideline.
const rush = (lane, depth = 8) => ({ role: "rush", lane, depth }),
  man = (lane) => ({ role: "man", lane, depth: 26 }),
  zoneRole = (lane, depth, width) => ({ role: "zone", lane, depth, width }),
  deep = (count) =>
    Array.from({ length: count }, (_, j) =>
      zoneRole(((j + 0.5) * 160) / count, 104, 80 / count),
    ),
  underneath = (count) =>
    Array.from({ length: count }, (_, j) =>
      zoneRole(((j + 0.5) * 160) / count, 43, 80 / count),
    ),

  show = (role, lane, depth) => ({ ...role, showLane: lane, showDepth: depth }),
  fit = (role, lane, depth = 23) => ({ ...show(role, lane, depth), fit: true }),
  edge = lane => ({ role: "edge", depth: 12, lane }),
  spyRole = { role: "spy", lane: 80, depth: 25 },
  front = [rush(64), rush(80), rush(96)],
  corners = [zoneRole(21,39,23),zoneRole(139,39,23)],
  fits = [fit(zoneRole(58,32,23),55),fit(zoneRole(102,32,23),105)],
  manFour = [man(53),man(107),man(13),man(147)],
  middle = zoneRole(80,45,28),
  safety = deep(1)[0];
const defenseSlots = {
  run: [1,10,11,12,6,13,14,15],
  pass: [3,5,8,2,0,4,9,7],
};
// Ends and nose, two linebackers, two corners and a free safety.
// A role may show a different alignment before the snap.
function eightCall(name,tag,tip,roles,flags={}) {
  if (roles.length !== unitSize) throw Error(name);
  return {name,tag,tip,roles,...flags};
}
const coverages = [
  eightCall("MAN FREE","1 DEEP","Match all four receivers with help over the top.",
    [...front,...manFour,safety]),
  eightCall("3-2 BASE","BALANCED","Fit the gaps with both linebackers. Corners play off.",
    [...front,fit(man(53),53),fit(man(107),107),man(13),man(147),safety],{loose:true}),
  eightCall("SPIN TWO","ROTATE","Rotate the far corner deep and the safety into the flat.",
    [...front,middle,zoneRole(132,37,30),corners[0],show(deep(2)[1],144,25),show(deep(2)[0],80,70)]),
  eightCall("COVER 3","3 DEEP","Take away deep thirds. Watch underneath.",
    [...front,...underneath(2),deep(3)[0],deep(3)[2],deep(3)[1]]),
  eightCall("QUARTERS","4 DEEP","Drop both linebackers deep. The nose protects the middle.",
    [rush(64),show(middle,80,8),rush(96),deep(4)[1],deep(4)[2],deep(4)[0],deep(4)[3],spyRole]),
  eightCall("COVER 2","SEAMS","Two deep halves with a linebacker in the seam.",
    [...front,zoneRole(29,38,28),zoneRole(80,55,27),deep(2)[0],zoneRole(131,38,28),deep(2)[1]]),
  eightCall("EDGE LOCK","CONTAIN","Set both edges and force the runner inside.",
    [...front,edge(40),edge(120),...corners,safety],{heavy:true}),
  eightCall("ZERO BLITZ","4 RUSH","Send four. Each receiver has one defender and no safety help.",
    [...front,rush(51,12),man(107),man(13),man(147),man(53)],{blitz:true}),
  eightCall("SPLIT FIELD","HALF + 2","Cover one deep half and split the opposite side.",
    [...front,...underneath(2),zoneRole(40,104,40),zoneRole(140,104,20),zoneRole(100,104,20)]),
  eightCall("CREEPER","DISGUISE","Drop an end into the flat and send a linebacker.",
    [show(zoneRole(24,34,24),64,8),rush(80),rush(96),rush(48,18),middle,deep(2)[0],corners[1],deep(2)[1]]),
  eightCall("SAFETY FIT","6 IN BOX","Bring the free safety down to close the middle.",
    [...front,...fits,...corners,fit(spyRole,80,25)],{heavy:true}),
  eightCall("WIDE FRONT","SWEEPS","Widen the ends and fill inside with linebackers.",
    [rush(42),rush(80),rush(118),fit(zoneRole(51,33,26),65),fit(zoneRole(109,33,26),95),...corners,safety]),
  eightCall("QB SPY","KEEPER","Contain the ends and mirror a mobile quarterback.",
    [edge(49),rush(80),edge(111),spyRole,fit(zoneRole(100,42,29),105),...corners,safety]),
  eightCall("GOAL LINE","5 RUSH","Crash the line. Watch for quick throws.",
    [...front,rush(52,12),rush(108,12),...corners,fit(middle,80,22)],{heavy:true,blitz:true}),
  eightCall("SHORT YARD","PINCH","Pinch the interior and protect the outside.",
    [rush(68),rush(80),rush(92),fit(zoneRole(60,28,28),54,16),fit(zoneRole(100,28,28),106,16),edge(30),edge(130),safety],{heavy:true}),
  eightCall("OVERLOAD","LEFT BLITZ","Attack the left side. Keep one deep safety.",
    [...front,rush(44,14),fit(zoneRole(101,34,32),107),...corners,safety],{heavy:true}),
];
function cityOffense(need) {
  const coach = club(g.off).coach;
  const tier = g.road?.tier ?? 0;
  const hurry = g.q === 4 && g.time <= 3600 && g.score[1] <= g.score[0];
  const short = need <= 3 || yard(g.spot, g.off) >= 96;
  const long = g.down >= 3 && need > 4;
  // Situational calls keep a smaller share of the city's normal pass bias.
  const style = coach.style;
  const baseline = coach.passRate * 0.85 + style.passing * 0.0015;
  const lean = baseline - 0.51;
  const protectLead = g.q === 4 && g.time <= 3600 && g.score[1] > g.score[0];
  const chance = hurry ? 0.89 + lean * 0.16 + (style.clock - 70) / 1000 :
    short ? 0.28 + lean * 0.48 - (style.powerRun - 50) / 900 :
    long ? 0.85 + lean * 0.22 : baseline - (protectLead ? style.clock / 500 : 0);
  const pass = gameRandom() < clamp(chance + tier * (short && !hurry ? -0.012 : 0.012), 0.1, 0.96);
  const cards = pass ? playSlots.pass : playSlots.run;
  const favorites = pass ? coach.passes : coach.runs;
  if (pass && (short || long) && pick(100) < 35 + tier * 4) {
    const situational = short ? [1, 4, 5] : [2, 6, 7];
    return cards[situational[pick(3)]];
  }
  return cards[favorites.length && pick(100) < 53 ? favorites[pick(favorites.length)] : pick(8)];
}
function autoCoverage() {
  if (g.rival?.style.blitz && pick(100) < 53) return 7;
  if (g.rival?.style.safe && pick(100) < 55) return 2 + pick(3);
  const need = Math.abs(g.line - g.spot) / 8,
    goal = yard(g.spot, g.off) >= 95,
    short = need <= 3 || goal,
    long = g.down >= 3 && need >= 7,
    urgent = g.q === 4 && g.time < 3600 && g.score[g.off] < g.score[1 - g.off];
  // Only previous snaps contribute. The CPU locks its call before the
  // playbook opens, including when resuming a saved game.
  const trend = g.recentSnaps.reduce((n, pass) => n + (pass ? 1 : -1), 0);
  const tier = g.road?.tier ?? 0;
  const coach = g.rival ? null : club(1 - g.off).coach;
  const passChance = clamp((urgent ? 81 : short ? 24 : long ? 83 : 53) +
    (coach?.readBias ?? 0) + trend * (3 + tier / 2 + ((coach?.style.adapt ?? 70) - 70) / 90) +
    (long ? tier * 2 : short ? -tier * 2 : 0), 8, 94);
  const pass = pick(100) < passChance;
  const slots = defenseSlots[pass ? "pass" : "run"];
  if (coach && pick(100) < (long || short || urgent ? 24 : 48) +
      (coach.style.aggression - 50) / 12 + (coach.style.blitz - 50) / 9) {
    const preferred = pass ? coach.shells : coach.fronts;
    return preferred[pick(preferred.length)];
  }
  // Weight useful calls without excluding any card in either book.
  const favored = pass
    ? long ? [0, 2, 5, 5] : [1, 3, 4, 6]
    : goal ? [2, 5, 5, 6] : short ? [2, 3, 6, 7] : [0, 0, 1, 4];
  return slots[pick(100) < 50 + tier * 6 ? favored[pick(favored.length)] : pick(8)];
}
function alignCoverage(side, call) {
  const s = dir(side),
    set = coverages[call],
    marks = offPlayers()
      .slice(1, lineStart)
      .sort((a, b) => a.y - b.y);
  const men = set.roles
    .filter((r) => r.role === "man")
    .sort((a, b) => a.lane - b.lane);
  set.roles.forEach((r, k) => {
    const match = marks[men.indexOf(r)];
    const lane = match ? clamp(match.y, 7, 153) : r.lane;
    let depth = r.depth;
    if (r.role === "man") depth = match.k === 3 || match.k === 4 ? 28 : 38;
    if (r.role === "zone") depth = r.depth > 80 ? 74 : Math.min(r.depth, 28);
    const front = r.role === "rush" || r.role === "edge" || r.fit || r.showDepth === 8;
    const shift = front ? g.hash - 80 : 0;
    const a = add(
      1 - side,
      defensiveSlots[k],
      g.spot + s * ((r.showDepth ?? depth) + (front ? 4 : 0)),
      clamp((r.showLane ?? lane) + shift, 5, 155),
    );

    a.stance = front && (r.showDepth ?? depth) <= 12 ? 3 : 2;
    a.duty = r;
    a.mark = match?.k;
    a.task = r.role === "man" ? "tight" : r.role;
  });
}
function readDeepRoutes() {
  const s = dir(g.off);
  const defense = defenders();
  const backs = defense.filter(d => d.duty?.role === "zone" && d.duty.depth > 80);
  const options = [];
  for (const d of backs) {
    if (!d.lock && !d.fall && !d.free && !d.dive) {
      for (const r of g.targets) {
        const depth = (r.x - g.snapX) * s;
        const offset = Math.abs(r.y + r.dy * 6 - d.duty.lane);
        if (r.fall || depth < 14 || offset > d.duty.width + 14) continue;
        // Favor vertical threats and receivers getting behind their man.
        const marker = defense.find(m => m.duty?.role === "man" && g.actors[m.mark] === r);
        const beaten = marker ? clamp((r.x - marker.x) * s, -8, 20) : 0;
        const score = depth + r.dx * s * 20 + beaten - offset * 0.42 -
          Math.abs(d.y - r.y) * 0.22 + (d.deepMark === r ? 12 : 0);
        options.push({ d, r, score });
      }
    }
    d.deepMark = null;
  }
  const taken = new Set();
  for (const { d, r } of options.sort((a, b) => b.score - a.score)) {
    if (d.deepMark || taken.has(r)) continue;
    d.deepMark = r;
    taken.add(r);
  }
}

function carryRoute(a, r, depth) {
  const receiver = a.zoneThreat;
  if (!receiver || receiver.fall || dist(a, receiver) > 32) return false;
  const s = dir(g.off), dx = (receiver.x - g.snapX) * s;
  // Inside underneath defenders protect the checkdown after carrying the seam.
  if (r.lane > 40 && r.lane < 120 && dx > depth + 26) return false;
  if (dx < depth - 12 || receiver.dx * s < -0.2) return false;
  if (dx < depth && Math.abs(receiver.y - r.lane) < r.width) return false;
  // Stay underneath until another defender has leverage over the top.
  return !defenders().some(d => {
    if (d === a || d.fall || d.lock || d.free || d.dive) return false;
    if (d.duty?.depth > 80 ? d.deepMark !== receiver : d.zoneThreat !== receiver) return false;
    const lead = (d.x - receiver.x) * s;
    return lead >= 0 && lead <= 26 && Math.abs(d.y - receiver.y) <= 13;
  });
}

function patrol(a, r) {
  const s = dir(g.off),
    deep = r.depth > 80;
  const depth = Math.min(r.depth, (100 - yard(g.snapX, g.off)) * 8 + 22);
  const home = g.snapX + s * depth;
  const passing = g.pass || !!g.flight;
  if (passing && !g.flight && !(g.deepRead > g.live)) {
    readDeepRoutes();
    g.deepRead = g.live + 6;
  }
  if (!a.zoneAim || a.zoneRead <= g.live) {
    const carry = passing && !deep && carryRoute(a, r, depth);
    let best = null,
      cost = Infinity;
    if (passing && deep) best = a.deepMark;
    else if (carry) best = a.zoneThreat;
    else for (const receiver of g.targets) {
      if (passing && receiver.fall) continue;
      const dy = Math.abs(receiver.y - r.lane),
        dx = (receiver.x - g.snapX) * s;
      if (
        dy > r.width + 7 ||
        dx < (deep ? Math.min(22, depth * 0.26) : -24) ||
        (!deep && dx > depth + 32)
      )
        continue;
      const rank =
        dy + Math.abs(dx - depth) * 0.43 - (a.zoneThreat === receiver ? 5 : 0);
      if (rank < cost) {
        best = receiver;
        cost = rank;
      }
    }
    a.carrying = carry;
    a.zoneThreat = best;
    let x = home,
      y = r.lane;
    if (best) {
      y = carry || (passing && deep) ? best.y + best.dy * 5 :
        clamp(best.y + best.dy * 4, r.lane - r.width, r.lane + r.width);
      const lead = (best.x - g.snapX) * s + best.dx * s * 5;
      x =
        g.snapX +
        s *
          (deep
            ? Math.max(depth * 0.72, lead + 18)
            : carry ? lead + 4 : clamp(lead + 11, 8, depth + 16));
    }
    a.zoneAim = [clamp(x, -60, 860), clamp(y, 4, 156)];
    a.zoneRead = g.live + (passing ? 7 : 14) + stagger(a);
  }
  // Match route speed on extensions, saving pursuit speed for the throw.
  const pace = a.carrying && !g.flight ? Math.min(a.v, sprintCap(a.p, false)) : undefined;
  if (toward(a, ...a.zoneAim, pace)) a.f = -s;
}
function playCoverage(a) {
  const r = a.duty,
    s = dir(g.off),
    c = g.carrier;
  if (r.role === "rush") {
    const inside = r.depth === 8;
    if (!g.blitz) {
      // Down linemen attack their gaps before closing on the ball.
      if (g.live <= (inside ? 8 : 20) + stagger(a)) return;
      if (!inside && g.live < 65) {
        toward(a, g.snapX - s * 30, a.hy);
        return;
      }
      if (!g.pass && !g.open && g.live < 75) {
        toward(a, g.snapX - s * 4, a.hy);
        return;
      }
    }
    if (g.live < (inside ? 21 : 25)) {
      const lane = a.hy + (inside ? 0 : a.hy < g.hash ? 4 : -4);
      if (!toward(a, g.snapX - s * 12, lane)) return;
    }
    chase(a, !inside);
    return;
  }
  if (r.role === "edge") {
    const sign = r.lane < 80 ? -1 : 1;
    if (g.runPlan && !g.open && (a.k === 3 || a.k === 4) && (c.y - g.hash) * sign < 0) {
      toward(a, g.snapX + s * 24, g.hash + sign * 18);
      return;
    }
    if ((c.y - g.hash) * sign > 28 || g.live > (g.pass ? 160 : 85)) chase(a, true);
    else toward(a, g.snapX - s * 12, g.hash + sign * 44);
    return;
  }
  if (!g.pass && !g.transfer) {
    const depth = (c.x - g.snapX) * s;
    // Read the exchange in the assigned gap, then flow to the runner.
    // A backside linebacker stays home until the ball clears the backfield.
    if (r.fit && depth < -8 && g.live < 100) {
      const flow = clamp((c.y - a.hy) * 0.4, -10, 10);
      if (!g.open || depth < -20 || Math.abs(c.y - a.hy) > 26) {
        toward(a, g.snapX + s * (g.open ? 16 : 20), a.hy + flow);
        return;
      }
    }
    if (g.open && (r.fit || g.blitz || depth > -17 || g.live > 140)) {
      chase(a, true);
      return;
    }
    // Read the exchange from the second level instead of following a back through the line.
    if (!g.blitz) {
      toward(a, a.hx + s * 9, a.hy + (c.y - a.hy) * 0.13);
      return;
    }
  }
  if (r.role === "spy") {
    if ((c.x - g.snapX) * s > -8 && g.live > 24) chase(a, true);
    else toward(a, g.snapX + s * 20, c.y);
  } else if (r.role === "man") cover(a, coverages[g.coverage].loose);
  else patrol(a, r);
}

// Bonus calls use the same eight positions and route commands as the regular book.
const trickStart = 16;
function awardTrick(side) {
  // A takeaway returned for a touchdown is still just one big play.
  if (!playing(side) || g.trickAwarded) return;
  g.trickAwarded = true;
  g.trickUses++;
}
const trickPlays = [
  {
    name: "REVERSE", runner: 7, pass: false, hint: "RB hands off to WR",
    formation: [[-23,0],[-48,0],[-13,34],[-12,-65],[-12,55],[-9,-16],[-6,0],[-9,16]],
    routes: [
      [["snap",0],["pitch",1]],
      [["move",-43,13],["receive"],["move",-32,20],["give",4],["protect"]],
      [["protect"]], [["move",24,-62],["protect"]],
      [["move",-37,20],["receive"],["move",-36,-15],["control"],["move",4,-53],["run"]],
    ],
  },
  {
    name: "FLEA FLICKER", runner: 0, pass: true, hint: "RB pitches back to QB",
    formation: plays[0].formation,
    routes: [
      [["snap",0],["give",1],["drop",-52,0],["receive"],["control"],["timing",12,32,195],["reads",131,68,50]],
      [["move",-31,0],["receive"],["move",-15,0],["pitch",0],["protect"]],
      [["target",2],["move",26,-28],["move",64,33],["wait",0]],
      [["target",0],["move",72,-55],["move",176,-12],["wait",0]],
      [["target",1],["move",80,0,"relative"],["repeat","last"]],
    ],
  },
  {
    name: "STATUE OF LIBERTY", runner: 2, pass: false, hint: "Fake pass, RB sweeps",
    formation: [[-35,0],[-54,17],[-13,-34],[-12,-65],[-12,65],[-9,-16],[-6,0],[-9,16]],
    routes: [
      [["snap",1],["drop",-44,0],["pump",14],["give",1]],
      [["move",-51,1],["receive"],["move",-46,-21],["control"],["move",8,-54],["run"]],
      [["protect"]], [["move",34,-61],["protect"]], [["move",46,40],["protect"]],
    ],
  },
  {
    name: "HALFBACK PASS", runner: 0, pass: true, halfbackPass: true, hint: "RB takes pitch and throws",
    formation: plays[4].formation,
    routes: [
      [["snap",0],["pitch",1],["protect"]],
      [["move",-53,21],["receive"],["drop",-42,37],["control"],["timing",22,46,195],["reads",132,66,51]],
      [["target",1],["move",19,40],["move",36,65],["wait",0]],
      [["target",2],["move",48,-45],["move",92,26],["wait",0]],
      [["target",0],["move",56,55],["move",144,8],["wait",0]],
    ],
  },
];
// Keep the full defender selection window before the CPU calls for the ball.
const hikeFrames = 14;
const cpuSnapDelay = 90 + hikeFrames;
function delayCpuSnap() {
  // Once the QB calls, a last-second switch still works but can't restart the count.
  if (g.snapAt - g.age > hikeFrames) g.snapAt = g.age + cpuSnapDelay;
}
function requestSnap() {
  if (g.snapAt != null) return;
  g.snapAt = g.age + hikeFrames;
  tone("hike");
}
function lineup() {
  const previous = playing(g.off) ? -1 : defensiveSlots.indexOf(g.lastDefender);
  const i = g.off,
    s = dir(i),
    trick = trickPlays[g.calls[i] - trickStart],
    id = trick ? g.calls[i] : club(i).book[g.calls[i]],
    p = trick || plays[id],
    d = g.calls[1 - i];
  Object.assign(g, {
    play: p,
    playID: id,
    scramble: false,
    snapAt: playing(i) ? null : cpuSnapDelay,
    runPlan: null,
    coverage: d,
    deepRead: 0,
    blitz: !!coverages[d].blitz,
    pass: trick ? trick.pass : id >= 8,
    snapX: g.spot,
    live: 0,
    grab: null,
    actors: [],
    chosen: previous < 0 ? 4 : previous,
    target: 0,
    flight: null,
    thrown: false,
    firstDrop: null,
    returning: false,
    transfer: null,
    pending: false,
    release: 0,
    open: false,
    handoff: 0,
    exchange: 0,
    send: null,
    completed: false,
    broken: false,
    cpuTime: 0,
  });
  g.hash = clamp(g.hash ?? 80, 72, 88);
  p.formation.forEach(([x,y], k) => {
    const a = add(i,positions[k],g.spot+x*s,clamp(g.hash+y,4,156));
    a.route = p.routes[k] || [["block",k-lineStart]];
    if (k === 0 && g.pass) a.playAction = a.route.some(([cmd]) => cmd === "fake");
    if (k >= lineStart) a.preferred = k-lineStart;
    let target = a.route.find((t) => t[0] === "target");
    if (target) a.order = target[1];
  });
  alignCoverage(i, d);
  g.carrier = g.qb = g.actors[0];
  g.runner = g.pass ? g.qb : g.actors[positions.indexOf(p.runner)];
  g.targets = offPlayers().filter(a => a.order != null).sort((a,b) => a.order-b.order);
  g.snapTo = g.qb;
  g.shotgun = g.snapTo.route.some((t) => t[0] === "snap" && t[1] === 1);
  g.carrier = g.snapTo;
  g.cam = clamp(g.spot - (i ? 168 : 88), -136, 680);
  phase("ready");
  tone("ready");
}
function beforeSnap() {
  if (!playing(g.off) && g.age === g.snapAt - hikeFrames) tone("hike");
  for (const a of offPlayers()) {
    const path = a.shift;
    a.dx = a.dy = 0;
    if (!path?.length) continue;
    if (typeof path[0] === "number") {
      if (--path[0] <= 0) path.shift();
      continue;
    }
    const [x, y, hash] = path[0];
    const tx = g.snapX + x * dir(a.i),
      ty = clamp((hash ? g.hash : 80) + y, 4, 156);
    if (toward(a, tx, ty)) {
      a.x = tx;
      a.y = ty;
      a.f = dir(a.i);
      path.shift();
    }
  }
}
function snap() {
  if (mode !== "ready") return;
  // Only a defensive snap sets the next selection. Kick coverage has its own controls.
  if (!playing(g.off)) g.lastDefender = defenders()[g.chosen]?.r;
  g.trickAwarded = false;
  if (playing(g.off) && g.playID >= trickStart) g.trickUses--;
  for (const a of offPlayers()) {
    a.hx = a.x;
    a.hy = a.y;
    a.moved = a.dx || a.dy ? 0 : -10;
  }
  if (playing(g.off)) {
    g.recentSnaps.push(g.pass);
    if (g.recentSnaps.length > 8) g.recentSnaps.shift();
  }
  phase("live");
  tone("snap");
  const a = g.snapTo,
    wait = 4 + stagger(a);
  g.exchange = g.shotgun
    ? 3 + ballVector(a.x - g.snapX, a.y - g.hash, 64).t
    : wait;
  g.snapReady = g.exchange + (g.shotgun ? wait : 0);
  if (!g.pass) g.runPlan = designRun();
  observePlay?.(true);
}
function nextJob(a) {
  a.step++;
  a.goal = null;
  a.timer = null;
  a.decision = 0;
}
function possession(a) {
  g.carrier = a;
  if (g.play?.halfbackPass && a.k === 1 && g.pass && !g.thrown) g.qb = g.runner = a;
  g.transfer = null;
  a.lock = 0;
  a.fall = 0;
  a.partner = null;
  tone("catch");
}
// Shared by the route preview and the live receiver.
function routeGoal(side, x, y, u, v, ref) {
  const relative = ref === "relative";
  return [
    clamp((relative ? x : g.snapX) + u * dir(side), -70, 870),
    clamp((relative ? y : ref === "middle" ? 80 : g.hash) + v, 4, 156),
  ];
}
// A rollout bends the last leg of a fly without shortening the original route.
function rollout() {
  if (!g.open || g.carrier !== g.qb) return 0;
  const dy = g.qb.y - g.hash;
  return Math.sign(dy) * clamp(Math.abs(dy) - 12, 0, 44);
}

function adjustFly(a) {
  const s = dir(a.i);
  if ((a.goal[0] - a.x) * s < 1.6) {
    // Repeated fly segments terminate at the back of the end zone.
    return a.goal[0] === 870 || a.goal[0] === -70 ? "settle" : null;
  }
  const roll = rollout();
  if (!roll || g.flight || g.release) return null;
  a.flyLane ??= a.y;
  const shift = clamp(a.flyLane + roll, 5, 155) - a.y;
  if (Math.sign(roll) * shift <= 1) return null;
  moveAngle(a, heading(s * 48, clamp(shift, -17, 17)));
  a.goal[1] = a.y;
  return "move";
}

// Look for a throwing window, keeping the receiver within six yards of the
// original break. Reserve teammates' destinations as well as their positions.
function findWindow(a, drill) {
  const s = dir(a.i),
    roll = rollout();
  const opponents = defenders().filter((d) => !d.lock && !d.fall);
  const covered = opponents.some((d) => dist(a, d) < 18);
  const side = Math.sign(roll);
  const reach = Math.sqrt(Math.max(0, 48 ** 2 - (a.x - drill.x) ** 2));
  const shift = clamp(drill.y + clamp(roll, -reach, reach), 7, 153) - a.y;
  if (!covered && (!side || shift * side < 5)) return null;
  let best = null,
    high = -Infinity;
  const q = g.qb;
  function consider(dx, dy) {
    const x = a.x + dx,
      y = a.y + dy;
    if (
      x < -70 ||
      x > 870 ||
      y < 5 ||
      y > 155 ||
      Math.hypot(x - drill.x, y - drill.y) > 48.01
    )
      return;
    // Stay across the line after a downfield break, and in the end zone
    // after a scoring route. A screen can still work upfield.
    if (s * (drill.x - g.snapX) >= 0 && s * (x - g.snapX) < 0) return;
    if (yard(drill.x, a.i) >= 100 && yard(x, a.i) < 100) return;
    if (side && shift * side > 5 && dy * side < -0.01) return;
    const tx = x - q.x,
      ty = y - q.y;
    const length = Math.max(1, Math.hypot(tx, ty));
    let room = 34,
      lane = 14;
    for (const d of opponents) {
      room = Math.min(room, Math.hypot(x - d.x, y - d.y));
      // Avoid breaking directly through a defender to get to open grass.
      if (Math.hypot(a.x + dx * 0.5 - d.x, a.y + dy * 0.5 - d.y) < 7) return;
      // A defender between the QB and the catch point can undercut a pass.
      const u = d.x - q.x,
        v = d.y - q.y;
      const along = (u * tx + v * ty) / length;
      if (along > 10 && along < length)
        lane = Math.min(lane, Math.abs(u * ty - v * tx) / length);
    }
    if (room < (covered ? 10 : 18)) return;
    for (const mate of g.targets) {
      if (mate === a) continue;
      const goal = mate.drill?.goal || mate;
      if (
        Math.hypot(x - mate.x, y - mate.y) < 18 ||
        Math.hypot(x - goal.x, y - goal.y) < 22
      )
        return;
    }
    const score =
      room +
      lane * 0.85 +
      s * dx * 0.12 -
      Math.hypot(dx, dy) * 0.18 -
      (side ? Math.abs(shift - dy) * 0.7 : 0);
    if (score > high) {
      high = score;
      best = { x, y, speed: a.max * (covered ? 0.84 : 0.6) };
    }
  }
  if (covered) {
    // Eight field pixels per yard. Leave room for the arrival tolerance.
    for (const radius of [26, 36, 48])
      for (let j = 0; j < 12; j++) {
        const angle = (j * Math.PI) / 6;
        consider(s * radius * Math.cos(angle), radius * Math.sin(angle));
      }
  } else {
    // Slide with the pocket, preserving the depth of an already open route.
    consider(0, shift);
  }
  return best;
}
function scrambleDrill(a) {
  const drill = a.drill;
  if (g.flight) return;
  // Don't start another cut once the QB starts his throwing motion.
  if (
    !drill.goal &&
    !g.release &&
    !g.pending &&
    !g.grab &&
    g.open &&
    g.carrier === g.qb &&
    g.live >= drill.read
  ) {
    drill.goal = findWindow(a, drill);
    drill.read = g.live + 12 + stagger(a);
  }
  const goal = drill.goal;
  if (goal && dist(a, goal) >= 1.6) {
    moveAngle(a, heading(goal.x - a.x, goal.y - a.y), goal.speed);
    return;
  }
  if (goal) {
    drill.goal = null;
    drill.read = g.live + 26 + stagger(a);
  }
  a.f = Math.sign(g.qb.x - a.x) || -dir(a.i);
}
// Resolve one assigned movement at a time. Relative breaks are measured
// from where the player reached the previous mark, including fast cuts.
function progress(a) {
  let repeated = false;
  for (let count = 0; count < 22; count++) {
    let step = a.route[a.step];
    if (!step) return "hold";
    let [cmd, u, v, ref] = step;
    switch (cmd) {
      case "move":
      case "drop":
      case "pull": {
        if (!a.goal) a.goal = routeGoal(a.i, a.x, a.y, u, v, ref);
        if (cmd === "pull" && findBlock(a, 20)) return "protect";
        if (g.pass && a.order != null && a.route[a.step + 1]?.[0] === "repeat") {
          const action = adjustFly(a);
          if (action) return action;
        }
        if (!toward(a, ...a.goal)) {
          if (cmd === "drop") a.f = dir(a.i);
          return cmd;
        }
        break;
      }
      case "snap":
        if (a === g.snapTo && g.live < g.snapReady) return "snap";
        break;
      case "wait":
        // Earlier waits are part of the pattern, including delayed screens.
        if (g.pass && a.order != null && a.step === a.route.length - 1)
          return "settle";
        if (a.timer == null)
          a.timer = u + (v ? randomRoll() % Math.max(1, v - u) : 0);
        if (--a.timer >= 0) return "wait";
        break;
      case "face":
        a.f = dir(a.i) * (u >= 64 && u <= 192 ? 1 : -1);
        break;
      case "target":
      case "stance":
      case "shift":
      case "mirror":
        break;
      case "start":
        a.start = clamp(u + a.p.rs - 5, 0, 15);
        break;
      case "top":
        a.max = u ? sprintCap(a.p, a.def) + u - 5 : sprintCap(a.p, a.def);
        break;
      case "startPlus":
        a.start = clamp(a.start + u, 0, 15);
        break;
      case "topPlus":
        a.max = clamp(a.max + u, 12, 100);
        break;
      case "power":
        a.hp = contactPower(clamp(u, 0, 15));
        break;
      case "powerPlus":
        a.hp = clamp(a.hp + u, 0, 128);
        break;
      case "grapple":
        a.mask = u;
        break;
      case "engage":
        a.seek = u;
        break;
      case "control":
        if (
          a === g.carrier &&
          ((a === g.qb && g.pass) || (!g.pass && a === g.runner))
        ) {
          g.open = true;
          if (playing(a.i)) return "user";
        } else if (a === g.runner) return "wait";
        break;
      case "receive":
        if (a !== g.carrier) return "wait";
        break;
      case "pump":
        if (a.timer == null) a.timer = u;
        a.arm = --a.timer;
        if (a.arm) return "fake";
        break;
      case "give":
      case "pitch":
      case "fake": {
        let mate = g.actors[u];
        if (a !== g.carrier && !a.gave && cmd !== "fake") return "wait";
        if (cmd === "fake") {
          if (a.timer == null) a.timer = 6;
          if (--a.timer > 0) return "fake";
          break;
        }
        if (!a.gave) {
          if (
            cmd === "give" &&
            dist(a, mate) > 12 &&
            (a.timer = (a.timer || 0) + 1) < 38
          ) {
            toward(a, mate.x, mate.y);
            return "exchange";
          }
          a.gave = true;
          if (cmd === "pitch") {
            g.transfer = {
              a,
              b: mate,
              n: 0,
              t: clamp(Math.round(dist(a, mate) / 2.6), 5, 24),
            };
            tone("throw");
          } else possession(mate);
        }
        break;
      }
      case "block":
      case "cut":
        a.assignment = u;
        a.cut = cmd === "cut";
        return "block";
      case "protect":
        return "protect";
      case "tight":
      case "loose":
        a.mark = u;
        return cmd;
      case "timing":
        if (a.timer == null) {
          a.timer = u + pick(Math.max(1, v - u + 1));
          a.reactToRush = pick(256) < ref;
        }
        if (
          --a.timer > 0 &&
          !(
            a.reactToRush &&
            defenders().some((d) => !d.fall && !d.lock && dist(a, d) < 24)
          )
        )
          return "scan";
        break;
      case "reads":
        a.reads = step.slice(1);
        return "reads";
      case "repeat":
        if (u === "last" && a.route[a.step - 1]?.[0] === "move") {
          a.step--;
          a.goal = null;
          // Carry momentum through consecutive segments of a continuous route.
          if (g.pass && !repeated && a.route[a.step][3] === "relative") {
            repeated = true;
            continue;
          }
          return "hold";
        }
        return "hold";
      default:
        return cmd;
    }
    nextJob(a);
  }
  return "hold";
}
function cpuRun(a) {
  const s = dir(g.off);
  if (g.live < a.decision) {
    moveAngle(a, a.choice);
    return;
  }
  let best = -Infinity;
  // Returners commit to the crease behind their blockers instead of
  // continuously steering around every unblocked coverage player.
  const avoidance = kickReturn()
    ? clamp(0.24 + (a.p.ms - 7) * 0.035, 0.17, 0.42)
    : a === g.qb ? 1.32 : clamp(0.97 + (a.p.ms - 7) * 0.06, 0.85, 1.22);
  for (let angle of [0, -16, 16, -32, 32, -48, 48]) {
    let h = ((s === 1 ? 0 : 128) + angle) & 255,
      [dx, dy] = unit(h),
      x = a.x + dx / 62,
      y = a.y + dy / 62;
    let value =
      s * (x - a.x) * 0.72 + pick(5) - Math.max(0, Math.abs(y - 80) - 62) * 2;
    for (let d of defenders()) {
      if (d.lock || d.fall || s * (d.x - a.x) < -14) continue;
      let gap = Math.hypot(d.x - x, d.y - y);
      value -= Math.max(0, 38 - gap) * avoidance;
    }
    if (value > best) {
      best = value;
      a.choice = h;
    }
  }
  a.decision = g.live + 6 + pick(5) - (g.road?.tier || 0);
  moveAngle(a, a.choice);
}
function pressureTarget(a, def, gap) {
  let best = -Infinity, target = -1;
  g.targets.forEach((r, i) => {
    if (r.lock || r.fall || (r.x - a.x) * dir(g.off) < 4) return;
    const room = Math.min(42, ...def.map(d => dist(d, r)));
    if (room < gap) return;
    const sticks = g.down >= 3 && (r.x - g.line) * dir(g.off) >= 0;
    const score = room - dist(a, r) * 0.12 + (sticks ? 12 : 0);
    if (score > best) {
      best = score;
      target = i;
    }
  });
  return target;
}

function escapeAngle(a, def) {
  let best = -Infinity, angle = null;
  for (const turn of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
    const aim = (dir(g.off) > 0 ? turn * 16 : 128 - turn * 16) & 255;
    const [vx, vy] = unit(aim);
    const x = a.x + vx / 96, y = a.y + vy / 96;
    if (y < 8 || y > 152) continue;
    let space = 30;
    for (const d of def) {
      const dx = d.x + (d.dx || 0) * 6, dy = d.y + (d.dy || 0) * 6;
      space = Math.min(space, Math.hypot(dx - x, dy - y),
        Math.hypot(dx - (x + a.x) / 2, dy - (y + a.y) / 2) + 3);
    }
    const score = space - Math.abs(turn) * 3;
    if (space > 10 && score > best) {
      best = score;
      angle = aim;
    }
  }
  return angle;
}

function cpuPressure(a) {
  if (a.pressureRead && !a.rollout) return false;
  const def = defenders().filter(d => !d.fall && !d.lock && !d.wind);
  if (!a.rollout) {
    const rush = Math.min(...def.map(d => dist(a, d)));
    if (rush >= 36 || (a.reactToRush === false && !a.reads)) return false;
    // One decision per dropback so slower QBs can't reroll every frame.
    a.pressureRead = true;
    if (rush < 12) return false;
    const target = pressureTarget(a, def, 27);
    if (target >= 0) {
      g.target = target;
      throwBall();
      return true;
    }
    const lean = g.rival ? 0 : (club(g.off).coach.style.scramble - 50) / 5;
    if (pick(100) >= clamp(16 + (a.p.ms - 2) * 11 + lean, 10, 88)) return false;
    const angle = escapeAngle(a, def);
    if (angle == null) return false;
    a.rollout = { start: g.live, angle };
  }
  const roll = a.rollout, elapsed = g.live - roll.start;
  if (elapsed && elapsed % 8 === 0) {
    const angle = escapeAngle(a, def);
    const urgent = angle == null || elapsed >= 120;
    if (urgent || (elapsed >= 16 && Math.abs(a.x - g.snapX) > 12)) {
      const target = pressureTarget(a, def, urgent ? 0 : 32);
      if (target >= 0 || urgent) {
        if (target >= 0) g.target = target;
        throwBall();
        return true;
      }
    }
    roll.angle = angle;
  }
  moveAngle(a, roll.angle);
  return true;
}

function cpuPass(a) {
  if (!g.open || g.pending || g.release || g.flight) return;
  if (a.task === "run") {
    cpuRun(a);
    return;
  }
  if (g.carrier === a && cpuPressure(a)) return;
  if (!a.reads && g.live < 380) return;
  // The high nibble contributes probability, the low nibble selects a position.
  let draw = pick(16) * 16;
  for (const read of a.reads || []) {
    draw += (read & 240) + 8;
    if (draw >= 256) {
      g.target = Math.max(
        0,
        g.targets.findIndex((r) => r.k === (read & 15)),
      );
      break;
    }
  }
  const bias = g.rival ? g.rival.style.deep :
    club(g.off).coach.depth + (club(g.off).coach.style.deep - 50) / 300;
  if (g.road && pick(5) < g.road.tier && g.targets.length) {
    const value = (r) => {
      const depth = (r.x - g.snapX) * dir(g.off);
      const space = Math.min(38, ...defenders().filter((d) => !d.fall).map((d) => dist(d, r)));
      return space * 2 + Math.min(depth, 120) * 0.3 +
        (g.down >= 3 && (r.x - g.line) * dir(g.off) >= 0 ? 18 : 0);
    };
    g.target = g.targets.reduce((best, r, j) => value(r) > value(g.targets[best]) ? j : best, 0);
  } else if (bias && g.targets.length && pick(100) < (g.rival ? 78 : g.down >= 3 ? 18 : 40)) {
    // Prefer depth or checkdowns, with a penalty for tight coverage.
    const score = (r) =>
      bias * (r.x - g.snapX) * dir(g.off) +
      Math.min(30, ...defenders().map((d) => dist(d, r))) * 1.4;
    g.target = g.targets.reduce(
      (best, r, index) => (score(r) > score(g.targets[best]) ? index : best),
      0,
    );
  }
  throwBall();
}
function findBlock(a, range) {
  let best = range,
    target = null;
  for (let k = 0; k < unitSize; k++) {
    const d = g.actors[unitSize + k];
    if (d.fall || d.lock || !(a.seek & (0x8000 >> k))) continue;
    let cost = dist(a, d) + (dir(g.off) * (d.x - a.x) < -6 ? 12 : 0);
    if (cost < best) {
      best = cost;
      target = d;
    }
  }
  return target;
}
function kickReturn() {
  return (
    g.returning &&
    !g.pickReturn &&
    !g.fumbleReturn &&
    (g.kind === "kickoff" || (BFL_DATA.modern && g.kind === "punt"))
  );
}
// The last scripted break before free running points to the intended gap.
// Keep everyone involved in a snap, handoff or reverse on their own route.
function designRun() {
  const route = g.runner.route.findLast((step) => step[0] === "move");
  const gap = clamp(g.hash + (route?.[2] ?? 0), 8, 152);
  const backs = offPlayers()
    .slice(1, lineStart)
    .filter(
      (a) =>
        a !== g.runner &&
        a !== g.snapTo &&
        !a.route.some(([cmd]) => cmd === "give" || cmd === "pitch"),
    );
  // Use a back if he can get there. On spread sets the play-side wing
  // can reach the second level sooner than a back split out opposite.
  const cost = (a) =>
    Math.abs(a.y - gap) + (a.k === 2 ? 0 : 80);
  const lead = backs.sort((a, b) => cost(a) - cost(b))[0];
  return { gap, lead, lane: gap };
}
function canBlock(o, d) {
  return o.mask & (0x8000 >> d.k) && d.mask & (0x8000 >> o.k);
}
// Lead a moving opponent and meet him on the shoulder facing the lane.
function meetBlock(a, d, lane, frames) {
  const vy =
    d.moved === g.live - 1
      ? (unit(d.angle)[1] * Math.min(d.v, d.max)) / 65536
      : 0;
  toward(a, d.x, d.y + frames * vy + clamp(lane - d.y, -3, 3));
}
function moveRunBlockers(off, def) {
  const plan = g.runPlan,
    s = dir(g.off),
    c = g.runner;
  const depth = (a) => s * (a.x - g.snapX);
  // Set the line before the exchange, then follow the runner's actual cut.
  if (g.open) {
    const aim = clamp(c.y + 18 * c.dy, 6, 154);
    plan.lane += clamp(aim - plan.lane, -1, 1);
  }
  const available = new Set(
    def.filter(
      (d) =>
        !d.lock &&
        !d.fall &&
        !d.wind &&
        !d.dive &&
        d !== g.grab?.a &&
        depth(d) >= depth(c) - 5,
    ),
  );
  for (const a of [...off.slice(lineStart), plan.lead]) {
    const lead = a === plan.lead;
    if (
      a.lock ||
      a.fall ||
      (!lead && !["block", "protect", "hold", "wait"].includes(a.task))
    ) {
      a.focus = null;
      continue;
    }
    const lane = lead || depth(a) > 8 ? plan.lane : plan.gap;
    let best = null,
      cost = lead ? 78 : 46;
    for (const d of available) {
      const dx = depth(d) - depth(a);
      // Track a scripted matchup while the defender is still in his
      // opening move. Contact still requires both collision masks.
      if (!lead && depth(a) > 32 && dx > 15) continue;
      if (dx < (lead ? -8 : -18) || (!canBlock(a, d) && a.assignment !== d.k))
        continue;
      const side = Math.abs(d.y - lane);
      if (lead && (side > 38 || depth(d) < 10)) continue;
      const value =
        dist(a, d) +
        (lead ? side * 0.85 : Math.abs(a.y - d.y) * 0.55) -
        (d === a.focus ? 9 : 0) -
        (a.assignment === d.k ? 15 : 0);
      if (value < cost) {
        best = d;
        cost = value;
      }
    }
    a.focus = best;
    if (best) {
      available.delete(best);
      const t = clamp((depth(best) - depth(a) - 8) / 2, 0, 18);
      meetBlock(a, best, lane, t);
    } else {
      // Linemen finish their blocks near the line. Only the lead back
      // keeps escorting the runner after he breaks into open space.
      const ahead = lead
        ? Math.max(28, depth(c) + 34)
        : clamp(depth(c) + 20, 10, 34);
      const offset = lead ? 0 : a.hy < lane ? -12 : 12;
      toward(a, g.snapX + s * ahead, clamp(lane + offset, 6, 154));
    }
  }
}
// Match across the field at the catch. The deep safety stays unaccounted
// for until a blocker wins his matchup or another defender gets past him.
function planReturn(off, def) {
  // Match the seven blockers to coverage, leaving the kicker as safety.
  // The carrier can be any member of the return team on an onside kick.
  if (g.live === 1) {
    const blockers = off.filter(a => a !== g.carrier).sort((a,b) => a.y - b.y);
    const cover = def.filter(d => d.k !== kickSlot).sort((a,b) => a.y - b.y);
    blockers.forEach((a,index) => a.focus = cover[index]);
    // Read the runner once per return, not once per tick. Sometimes the
    // last man stays upright for a wrap tackle and can be trucked.
    def[kickSlot].readLow = g.random[0] < 208;
    def[returnSafetySlot].readLow = g.random[1] < 208;
    // A user taking either deep role can rush the ball. Rotate the other
    // coverage player back rather than leaving the last line of coverage empty.
    if (playing(g.kicker) && (g.chosen === returnSafetySlot || g.chosen === kickSlot)) {
      const help = def[6];
      help.backstop = g.chosen === kickSlot ? 86 : 125;
      help.readLow = g.random[2] < 208;
    }
    return;
  }
  const s = dir(g.off),
    c = g.carrier;
  const available = new Set(
    def.filter(
      (d) =>
        !d.fall &&
        !d.lock &&
        !d.wind &&
        !d.dive &&
        d !== g.grab?.a &&
        s * (d.x - c.x) >= -6,
    ),
  );
  const free = [];
  for (const a of off) {
    if (a === c) continue;
    if (
      !a.lock &&
      !a.fall &&
      available.has(a.focus) &&
      s * (a.focus.x - a.x) >= -8 &&
      Math.abs(a.focus.y - a.y) < 50
    ) {
      available.delete(a.focus);
      continue;
    }
    a.focus = null;
    if (!a.lock && !a.fall) free.push(a);
  }
  if (!free.length) return;
  const risk = (d) => s * (d.x - c.x) + Math.abs(d.y - c.y);
  for (const d of [...available].sort((a, b) => risk(a) - risk(b))) {
    let best = null,
      cost = 100;
    for (const a of free) {
      if (a.focus || s * (d.x - a.x) < -8) continue;
      const gap = dist(a, d) + Math.abs(a.y - d.y) * 0.5;
      if (gap < cost) {
        best = a;
        cost = gap;
      }
    }
    if (best) best.focus = d;
  }
}
function leadReturn(a) {
  const d = a.focus,
    s = dir(g.off),
    c = g.carrier;
  if (!d) {
    // Stay ahead of the run on either shoulder, ready for a second block.
    toward(a, c.x + s * 36, clamp(c.y + (a.k <= kickSlot ? -16 : 16), 8, 152));
    return;
  }
  // Aim at the inside shoulder where the coverage player will meet us.
  const lead = clamp((s * (d.x - a.x) - 8) / 2, 0, 26);
  meetBlock(a, d, c.y, lead);
}
// The center anchors the pocket while the tackles widen as the QB drops.
function passPocket() {
  return BFL_DATA.modern && g.pass && !g.thrown;
}
function setPocket(off, def) {
  const s = dir(g.off),
    q = g.qb;
  const depth = (a) => s * (g.snapX - a.x);
  const middle = g.hash + clamp((q.y - g.hash) * 0.55, -16, 16);
  const drop = clamp(depth(q), 52, 80);
  const short = q.playAction && g.live < 30;

  const threats = new Set(
    def.filter(
      (d) =>
        !d.fall &&
        !d.lock &&
        !d.wind &&
        !d.dive &&
        d !== g.grab?.a &&
        depth(d) > -24 &&
        depth(d) < drop + 12 &&
        ((d.task !== "tight" && d.task !== "loose") || d.free),
    ),
  );
  for (const a of off.slice(lineStart)) {
    if (a.lock || a.fall) {
      a.focus = null;
      continue;
    }
    const side = a.k - centerSlot;
    const setDepth = short ? 2 : side ? clamp(depth(q) * .48 - 3, 6, 32) : clamp(depth(q)*.22, 4, 13);
    const y = middle + side * clamp(depth(q) / 3, 15, 22);
    const prefer = a.preferred;
    let best = null,
      cost = 85;
    for (const d of threats) {
      if (!canBlock(a, d) && d.k !== prefer) continue;
      const lateral = Math.abs(d.y - y),
        behind = depth(d) - depth(a);
      const urgent =
        depth(d) > 4 &&
        (d.task === "rush" ||
          d.free ||
          d.task === "edge" ||
          (playing(d.i) && d.k === g.chosen));
      if (lateral > (urgent ? 40 : 24) || behind > 15) continue;
      const score =
        dist(a, d) * 0.55 -
        (prefer === d.k ? 24 : 0) +
        lateral * 0.75 +
        dist(q, d) * 0.18 -
        (urgent ? 16 : 0) -
        (a.focus === d ? 8 : 0) -
        (d.free || d.task === "rush" ? 5 : 0);
      if (score < cost) {
        cost = score;
        best = d;
      }
    }
    a.focus = best;
    let x = setDepth,
      aim = y;
    if (best) {
      threats.delete(best);
      // Maintain inside leverage. Slide across to cut off a stunt or a
      // free rusher, without following a defender back into coverage.
      const gap = depth(a) - depth(best);
      const reach = clamp((44 - gap) / 24, 0, 1);
      aim += clamp(best.y - y, -38, 38) * (depth(best) > 4 ? 1 : reach);
      aim += clamp(middle - best.y, -2, 2) * reach;
      if (gap < 18 && !short)
        x = clamp(depth(best) + 5, Math.max(2,setDepth - 8), setDepth + 6);
    }
    toward(a, g.snapX - s * x, aim);
    a.f = s;
  }
  // Only backs and tight ends whose routes explicitly keep them in
  // protection can help. Leave the QB's targets and exchanges untouched.
  for (const a of off.slice(1, lineStart)) {
    if (
      a.lock ||
      a.fall ||
      a.task !== "protect" ||
      a.order != null ||
      a === g.carrier ||
      a === g.transfer?.b
    )
      continue;
    let best = null,
      cost = 80;
    for (const d of threats) {
      if (!canBlock(a, d) || depth(d) < 0 || depth(d) > depth(q) + 4) continue;
      const value = dist(d, q) * 0.55 + dist(d, a) - (a.focus === d ? 10 : 0);
      if (value < cost) {
        cost = value;
        best = d;
      }
    }
    a.focus = best;
    if (best) {
      threats.delete(best);
      meetBlock(a, best, q.y, clamp((depth(a) - depth(best)) / 2, 0, 14));
    } else {
      toward(a, g.snapX - s * (drop - 10), middle + (a.hy < g.hash ? -14 : 14));
      a.f = s;
    }
  }
}
// After a scramble starts, free blockers look ahead of the QB. Give the
// nearest blocker first claim so receivers don't all chase the same safety.
function screenScramble(off, def, first) {
  const q = g.qb,
    s = dir(g.off),
    lane = clamp(q.y + q.dy * 16, 6, 154);
  const threats = def.filter(
    (d) =>
      !d.fall &&
      !d.lock &&
      !d.dive &&
      !d.wind &&
      d !== g.grab?.a &&
      s * (d.x - q.x) > -10,
  );
  const free = off.filter((a) => a !== q && !a.lock && !a.fall);
  if (first)
    for (const a of off) {
      if (a === q) continue;
      a.focus = a.assignment = null;
      a.task = "screen";
      a.drill = null;
      a.cut = false;
      a.mask = a.seek = 0xffe0;
      if (!a.lock) a.passSet = 0;
    }
  const pairs = [];
  for (const a of free) {
    for (const d of threats) {
      const gap = dist(a, d);
      if (!canBlock(a, d) || gap > 78) continue;
      const cost =
        gap +
        0.54 * Math.abs(d.y - lane) +
        0.25 * dist(q, d) -
        (a.focus === d ? 12 : 0);
      pairs.push({ a, d, cost });
    }
    a.focus = null;
  }
  pairs.sort((a, b) => a.cost - b.cost);
  const assigned = new Set();
  for (const { a, d } of pairs) {
    if (a.focus || assigned.has(d)) continue;
    assigned.add(d);
    a.focus = d;
  }
  if (first) return; // This frame's movement was already applied in the pocket.
  for (const a of free) {
    if (a.focus)
      meetBlock(a, a.focus, lane, clamp(dist(a, a.focus) * 0.42, 0, 12));
    else
      toward(
        a,
        q.x + s * (18 + (a.k % 4) * 6),
        clamp(lane + (a.k % 2 ? 1 : -1) * (8 + a.k * 2), 4, 156),
      );
  }
}
function protect(a) {
  if (!a.decision || a.decision <= g.live || a.focus?.fall || a.focus?.lock) {
    let t = a.assignment != null ? g.actors[unitSize + a.assignment] : null;
    a.focus =
      t && !t.lock && !t.fall
        ? t
        : findBlock(
            a,
            g.returning || g.completed || g.recoveredAt != null ? 74 : 25,
          );
    a.decision = g.live + (a.assignment == null ? 9 : 8) + stagger(a);
  }
  if (a.focus) toward(a, a.focus.x, a.focus.y);
  else if (g.returning || g.completed || g.recoveredAt != null)
    toward(a, g.carrier.x + dir(g.off) * 30, clamp(a.hy, 9, 151));
}
function canCarryMove() {
  return (
    mode === "live" &&
    g.carrier &&
    !g.carrier.fall &&
    !g.flight &&
    !g.transfer &&
    !g.pass &&
    !g.grab &&
    !g.loose &&
    !g.carryMove &&
    (g.open || g.completed || g.returning) &&
    g.live >= g.exchange
  );
}
function startCarryMove(kind) {
  if (!playing(g.off)) return;
  let [x, y] = vector(g.off);
  if (!x && !y) x = dir(g.off);
  beginCarryMove(kind, heading(x, y));
}
function beginCarryMove(kind, angle) {
  if (!canCarryMove() || (kind === "truck" && g.live < g.truckReady)) return;
  g.carryMove = { kind, angle, n: 0 };
  if (kind === "truck") g.truckReady = g.live + 65;
  else tone("dive");
}
function cpuCarryDecision(a) {
  if (!canCarryMove() || g.live < (a.nextMoveRead ?? 0)) return;
  const s = dir(g.off);
  const threats = defenders().filter(d =>
    !d.fall && !d.lock && dist(a, d) < 29 &&
    ((d.x - a.x) * s > -5 || Math.abs(d.y - a.y) < 12));
  if (!threats.length) {
    a.truckAt = null;
    return;
  }

  // At 8 pixels per yard, the shared 15-frame dive travels just over 20 pixels.
  // Read the marker once and allow a little error in the takeoff distance.
  const goal = (coord(100, g.off) - a.x) * s;
  const sticks = g.returning ? Infinity : (g.line - a.x) * s;
  const scoring = goal <= 24;
  const need = scoring ? goal : sticks;
  if (need > 0 && need <= 24) {
    a.takeoff ??= 16 + pick(7);
    const pressure = threats.some(d => {
      if (dist(a, d) >= 23) return false;
      if ((d.x - a.x) * s >= 0 || d.dive || d.wind) return true;
      // Use the last visible stride. This tick's velocities have been reset.
      return d.moved === g.live - 1 &&
        unit(d.angle)[0] * s * d.v > unit(a.angle)[0] * s * a.v;
    });
    if (need <= a.takeoff && pressure) {
      const ahead = threats.filter(d => (d.x - a.x) * s > 0 && Math.abs(d.y - a.y) < 9);
      const chance = scoring ? 86 : g.down >= 3 ? 73 : 38;
      a.nextMoveRead = g.live + 20;
      if (ahead.length < 2 && pick(100) < chance) {
        // Reach off the defender's shoulder, staying inside the sideline.
        const away = ahead.length ? (a.y < ahead[0].y ? -1 : 1) : 0;
        const dy = clamp(away * 6, 5 - a.y, 155 - a.y);
        beginCarryMove("dive", heading(s * 20, dy));
        return;
      }
    }
  }

  // A second tackler can stop a truck. Let the lane search handle traffic.
  if (threats.length !== 1 || g.live < g.truckReady) return;
  const d = threats[0], gap = (d.x - a.x) * s;
  if (gap < 5 || gap > 23 || Math.abs(d.y - a.y) > 10 || d.dive || d.wind) return;
  if (kickReturn() && Math.abs(d.y - a.y) > 5) return;
  a.truckAt ??= 11 + pick(11);
  if (gap > a.truckAt) return;
  a.nextMoveRead = g.live + 24;
  a.truckAt = null;
  const power = a.p.hp - 6, speed = a.p.ms - 7;
  const base = kickReturn() ? 32 : 52;
  const chance = a === g.qb ? 6 : clamp(base + power * 8 - speed * 5, 12, 88);
  a.decision = 0;
  if (pick(100) < chance)
    beginCarryMove("truck", heading(s * 16, clamp(d.y - a.y, -6, 6)));
}
function offense(a) {
  if (a === g.carrier && !playing(a.i)) cpuCarryDecision(a);
  if (a === g.carrier && g.carryMove) {
    const m = g.carryMove;
    m.n++;
    if (m.kind === "dive") moveAngle(a, m.angle, 59 - 2 * m.n);
    else moveAngle(a, m.angle, a.max + (m.n <= 8 ? 6 : -4));
    return;
  }
  if (g.flight?.tip && a.k >= 1 && a.k < lineStart) return pursueTip(a);
  if (a === g.carrier && g.grab) return;
  if (g.flight && a === g.flight.a) {
    if (a.airRead) return trackPass(a);
    // A receiver improvising a route commits to the pass at release.
    if (a.drill || a.flyLane != null)
      return toward(a, g.flight.toX, g.flight.toY);
  }
  if (a === g.qb && (g.release || g.flight)) {
    if (a.arm) a.arm--;
    return;
  }
  if (g.returning || g.completed || g.recoveredAt != null) {
    if (a !== g.carrier) {
      if (kickReturn()) leadReturn(a);
      else if (a !== g.qb) protect(a);
      return;
    }
    if (playing(a.i)) walk(a, ...vector(a.i));
    else cpuRun(a);
    return;
  }
  if (a === g.runPlan?.lead) return;
  if (BFL_DATA.modern && g.pass && a.k >= lineStart) return;
  const task = a.drill ? "settle" : progress(a);
  a.task = task;
  if (task === "settle") {
    a.drill ??= { x: a.x, y: a.y, read: g.live + 5 + stagger(a) };
    return scrambleDrill(a);
  }
  if (!a.def && a === g.carrier && !g.transfer) {
    if (!g.open && g.live > 370 && a === g.runner) g.open = true;
    if (g.open && playing(a.i)) {
      if (task === "user" || g.live > 370) walk(a, ...vector(a.i));
    } else if (g.pass && a === g.qb && !playing(a.i)) cpuPass(a);
    else if (
      !g.pass &&
      !playing(a.i) &&
      (task === "run" || (g.open && task === "hold"))
    )
      cpuRun(a);
    if (g.pass && g.open && g.pending && !g.release) startThrow();
    return;
  }
  if (g.runPlan && a.k >= lineStart) return;
  if (passPocket() && task === "protect" && a.order == null) return;
  if (task === "block" || task === "protect") protect(a);
}

// Commit to one heading for a short burst. With no direction held, aim at
// the runner's current spot so a cut can still make the defender miss.
function canHitStick(d) {
  return mode === "live" && d && playing(d.i) && d === defenders()[g.chosen] &&
    canCover(d) && g.carrier && !g.grab && !g.loose && !g.flight &&
    !g.hitStick && g.live >= g.hitReady;
}
function startHitStick(d) {
  if (!canHitStick(d)) return;
  let [x, y] = vector(d.i);
  if (!x && !y) {
    const target = g.transfer?.b || g.carrier;
    x = target.x - d.x;
    y = target.y - d.y;
  }
  g.hitStick = { player: d, angle: heading(x, y), n: 0, beatBlock: false };
  g.hitReady = g.live + 65;
  tone("dive");
}
function chargingInto(d, other) {
  if (!d || g.hitStick?.player !== d) return false;
  const [x, y] = unit(g.hitStick.angle);
  return x * (other.x - d.x) + y * (other.y - d.y) >= 0;
}
const diveWindup = 7;
function divePace(frame) {
  return Math.round(67 * (1 - ((frame - 1) / 39) ** 1.5) ** 1.4);
}
// A trailing defender should reach the runner early in the lunge, before
// the slide slows down. Use the same speed curve as the actual dive.
function pursuitDiveInRange(a, c) {
  const dx = c.x - a.x, dy = c.y - a.y;
  const away = dx * c.dx + dy * c.dy;
  // Only time rear pursuit. Keep the existing decisions on crossing angles.
  if (away <= 0 || Math.abs(dx * c.dy - dy * c.dx) > away * 0.6) return true;
  const gap = Math.hypot(dx, dy);
  if (gap > 15 || overlap(c, a, 8, 6)) return false;
  const forward = away / gap, lateral = (dx * c.dy - dy * c.dx) / gap;
  let travel = 0;
  for (let frame = 1; frame <= 10; frame++) {
    travel += divePace(frame) / 32;
    const elapsed = diveWindup + frame;
    const along = gap + elapsed * forward - travel;
    const across = elapsed * lateral;
    // Leave a little room inside diveContact's reach for acceleration and rounding.
    if (along <= 13 && (along - 9) ** 2 + across ** 2 <= 25) return true;
  }
  return false;
}
function dive(a) {
  if (!a || a.fall || a.lock || a.wind || a.dive || g.grab || g.flight || g.hitStick?.player === a) return;
  a.leap = heading(g.carrier.x - a.x, g.carrier.y - a.y);
  a.wind = diveWindup;
  a.diveSpeed = 64;
  tone("dive");
}
function chase(a, contain) {
  const c = g.flight || g.carrier;
  if (a.decision <= g.live || a.choice == null) {
    if (
      a.choice != null &&
      !g.transfer &&
      !g.flight &&
      c.near?.includes(a) &&
      g.random[0] <= 0x99 &&
      pursuitDiveInRange(a, c)
    ) {
      dive(a);
      return;
    }
    a.decision = g.live + 6 + stagger(a);
    let angle = heading(c.x - a.x, c.y - a.y);
    if (contain && c.moved >= g.live - 1)
      angle += Math.round(26 * Math.sin((c.angle - angle) * radiansPerStep));
    a.choice = angle & 255;
  }
  moveAngle(a, a.choice);
}
function cover(a, loose) {
  const r = g.actors[a.mark],
    moving = r.moved === g.live;
  if (a.decision <= g.live || a.watchMoving !== moving) {
    a.watchMoving = moving;
    // Aim ahead of a moving receiver through the next coverage read.
    // This lead is fitted to the outside corner's break in the video.
    const axis = moving
      ? r.angle + 128
      : heading(g.carrier.x - a.x, g.carrier.y - a.y) + 128;
    let [x, y] = radial(axis, loose ? -12 : -6);
    if (moving) {
      x += Math.round(r.dx * 10);
      y += Math.round(r.dy * 10);
    }
    const dx = Math.floor(r.x) + x - Math.floor(a.x),
      dy = Math.floor(r.y) + y - Math.floor(a.y);
    const h = heading(dx, dy);
    const crossing = moving && ((r.angle - h + 160) & 255) < 64;
    a.watch = crossing || (!dx && !dy) ? null : h;
    a.decision = g.live + (crossing ? 10 : 15 + stagger(a));
    const limit = loose ? 16 : 10;
    a.ease =
      moving && Math.abs(r.x - a.x) < limit && Math.abs(r.y - a.y) < limit;
    a.landX = r.x + x;
    a.landY = r.y + y;
  }
  if (a.watch == null) return;
  if (!moving) {
    toward(a, a.landX, a.landY);
    return;
  }
  // Man coverage uses the same speed scale as the receiver. The faster
  // pursuit boost is reserved for tackling after the catch.
  const pace = Math.min(a.v, sprintCap(a.p, false));
  const cushion = (a.x - r.x) * dir(g.off);
  const throttle = a.ease && cushion > 0 ? Math.min(pace, r.max) - 1 : pace;
  moveAngle(a, a.watch, throttle);
}
function spy(a, c) {
  if (a.decision <= g.live) {
    a.vertical = Math.abs(c.y - a.y) < 4 ? 0 : Math.sign(c.y - a.y);
    a.decision = g.live + (a.vertical ? 4 : 13) + stagger(a);
  }
  if (a.vertical) walk(a, 0, a.vertical);
}
function coverReturn(a) {
  const c = g.carrier, s = dir(g.off), depth = (a.x - c.x) * s;
  const lead = clamp(depth / 5, 0, 18);
  const lane = clamp(c.y + c.dy * lead, 5, 155);
  // Hold outside leverage before squeezing the lane from the sideline.
  if ((a.k === 0 || a.k === unitSize - 1) && depth > 52) {
    const edge = a.k === 0 ? -1 : 1;
    const contain = clamp(lane + edge * 22, 6, 154);
    toward(a, c.x + s * 38, (a.hy + contain) / 2);
    return;
  }
  // The free safety trails the first wave. The specialist stays deeper.
  const cushion = a.k === kickSlot ? 86 : a.k === returnSafetySlot ? 125 : a.backstop || 0;
  if (cushion && depth > cushion) {
    toward(a, a.x, lane);
    return;
  }
  // Square up and go low when the runner is committed to our lane.
  if (cushion && a.readLow && depth > 10 && depth < 21 && c.dx * s > 0.4 &&
      Math.abs(c.y + c.dy * 9 - a.y) < 6 && !g.grab) {
    dive(a);
    return;
  }
  // Take a pursuit angle toward the upfield shoulder after losing leverage.
  const gap = dist(a, c);
  if (depth < -6 && gap > 22) {
    const frames = clamp(gap / 2, 8, 28);
    toward(a, c.x + c.dx * frames, clamp(c.y + c.dy * frames, 3, 157));
    return;
  }
  chase(a, true);
}
// Keep a second level behind the linebackers instead of sending everyone
// to the same spot when the runner clears the line.
function pursueRun(a) {
  const c = g.carrier, s = dir(g.off);
  const depth = (c.x - g.snapX) * s, ahead = (a.x - c.x) * s;
  const side = Math.sign(a.hy - g.hash);
  const deep = a.duty.depth > 80;
  const corner = (a.k === 5 || a.k === 6) && !a.duty.fit && !deep;
  const backside = (c.y < g.hash ? -1 : 1) !== side;
  if (deep || (corner && (backside || a.duty.role === "zone"))) {
    const cushion = (deep ? 58 : backside ? 62 : 46) + Math.abs(a.hy - c.y) * .35 + (a.p.ms - 6) * 3;
    if (ahead > 24 && depth < cushion - 36) {
      const lane = c.y + clamp(c.dy * 14, -10, 10);
      toward(a, g.snapX + s * cushion, clamp(lane + (a.hy - lane) * .25, 5, 155));
      return;
    }
  }
  if (a.duty.role === "edge" && depth < 0 && !a.free) {
    const width = clamp((c.y - g.hash) * side + 8, 14, 58);
    toward(a, g.snapX + s * (backside ? 18 : 4), g.hash + side * width);
    return;
  }
  // Cut off the runner through the second level. Once clear, it is a footrace.
  if (a.k >= 3 && depth > 32 && depth < 176 && ahead < -6 && dist(a, c) > 22) {
    const lead = clamp(dist(a, c) / 2, 8, 28);
    toward(a, c.x + c.dx * lead, clamp(c.y + c.dy * lead, 3, 157));
    return;
  }
  if (a.k >= 3 && ahead > 12) {
    // Fill from inside out. The far linebacker protects against a cutback.
    const lateral = Math.abs(a.y - c.y);
    const lead = clamp(lateral * .45, 3, 22);
    const offset = depth < 5 && a.k <= 4 ? side * 6 : 0;
    toward(a, c.x + s * lead, clamp(c.y + c.dy * lead + offset, 2, 158));
    return;
  }
  chase(a, a.k >= 3);
}
function defense(a, k) {
  let manual = playing(a.i) && k === g.chosen,
    c = g.carrier;
  const charge = g.hitStick;
  if (charge?.player === a) {
    charge.n++;
    moveAngle(a, charge.angle, a.max + (charge.n <= 8 ? 10 : 1));
    return;
  }
  if (a.wind) {
    if (!--a.wind) a.dive = 1;
    return;
  }
  if (a.dive) {
    // Carry momentum through the lunge, then slide to a stop.
    a.diveSpeed = divePace(a.dive);
    moveAngle(a, a.leap, a.diveSpeed);
    if (++a.dive > 40) {
      a.dive = 0;
      a.fall = 60;
      a.diveRecovery = true;
    }
    return;
  }
  if (g.flight && a.blockJump) return;
  if (
    manual &&
    (g.returning ||
      g.completed ||
      g.recoveredAt != null ||
      g.broken ||
      vector(a.i).some(Boolean))
  ) {
    // Reassess pursuit immediately when control returns to the CPU.
    if (BFL_DATA.modern) a.decision = 0;
    walk(a, ...vector(a.i));
    return;
  }
  if (g.flight?.tip) return pursueTip(a);
  if (g.runPlan && g.open && !g.transfer && c === g.runner && !manual &&
      (!g.blitz || (c.x - g.snapX) * dir(g.off) > 4))
    return pursueRun(a);
  // Give coverage time to recognize the throw before breaking on the ball.
  if (
    g.flight &&
    a.airRead &&
    g.flight.n >=
      g.flight.readAt + Math.min(18, Math.floor(g.flight.t * 0.42)) + stagger(a)
  ) {
    trackPass(a);
    return;
  }
  if (
    g.returning ||
    g.recoveredAt != null ||
    g.completed ||
    g.broken ||
    a.free ||
    (!g.pass && !g.transfer && g.open && (c.x - g.snapX) * dir(g.off) > 4)
  ) {
    if (kickReturn()) return coverReturn(a);
    chase(a, k >= 3);
    return;
  }
  playCoverage(a);
}
// A grappling pair shares one outcome and clock. Neither player can
// acquire a second partner while the first block is being resolved.
function knock(a, from, t) {
  if (g.hitStick?.player === a) g.hitStick = null;
  a.fall = t;
  a.wind = 0;
  a.dive = 0;
  a.free = true;
  a.decision = 0;
  a.recoil = heading(a.x - from.x, a.y - from.y);
  a.tumble = 12;
}
function separate(a, winner) {
  const b = a.partner;
  if (!b) return;
  a.partner = b.partner = null;
  a.lock = b.lock = 0;
  const loser = winner === a ? b : a;
  // In open space a lost block can be a stumble rather than a pancake.
  const stumble = (kickReturn() || g.runPlan) && loser.def && loser.hp + 4 >= winner.hp;
  knock(loser, winner, (stumble ? 25 : 45) + pick(21));
  winner.free = true;
  winner.decision = 0;
  winner.focus = null;
  if (winner.def && playing(winner.i) && winner.k === g.chosen) tone("hit");
}
function clash(o, d) {
  if (g.hitStick?.player === d) {
    if (!g.hitStick.beatBlock && chargingInto(d, o)) {
      g.hitStick.beatBlock = true;
      knock(o, d, 45);
      o.truckedAt = ticks;
      g.truckHit = { x: o.x, y: o.y, t: ticks };
      tone("bigHit");
      return;
    }
    g.hitStick = null;
  }
  const gap = o.hp - d.hp;
  const manual = playing(d.i) && d.k === g.chosen;
  if (o.cut && o.assignment === d.k) {
    knock(d, o, 76);
    knock(o, d, 30);
    return;
  }
  if (manual && gap <= -32) {
    knock(o, d, 65);
    return;
  }
  d.taps = 0;
  d.need = 2;
  o.stage = manual ? "manual" : gap >= 16 || gap < -16 ? "power" : "first";
  const anchored = passPocket() && o.k >= lineStart;
  // Set the feet on contact before resolving the rush. A manually
  // controlled defender retains the same two-tap escape window.
  o.lock = d.lock = manual ? 65 : anchored ? (g.blitz ? 20 : 62) : 9;
  o.partner = d;
  d.partner = o;
  if (anchored) {
    o.passSet = g.live;
    o.outside = o.k - centerSlot;
  }
  if (kickReturn() || g.runPlan || g.scramble) {
    if (g.runPlan) o.runContact = g.live;
    const lane = g.runPlan
      ? dir(g.off) * (o.x - g.snapX) > 8
        ? g.runPlan.lane
        : g.runPlan.gap
      : g.carrier.y;
    o.seal =
      Math.sign(d.y - lane) || ((g.runPlan ? o.hy < lane : o.k < lineStart) ? -1 : 1);
    o.driveTicks = 20;
  }
  o.f = o.x < d.x ? 1 : -1;
  d.f = -o.f;
}
function shed(d) {
  if (d.partner) d.taps++;
}
// Stagger attempts across the line so a long dropback opens one lane at a time.
function latePassRush(o, d, age) {
  if (o.stage === "manual" || g.live <= 120) return;
  const late = g.live >= 300;
  if ((!late && g.blitz) || age < (late ? 10 : 45)) return;
  const power = (d.hp - o.hp) / 4;
  const edge = o.outside && d.p.ms > o.p.ms ? d.p.ms - o.p.ms : 0;
  const fatigue = clamp((g.live - 120) / 150, 0, 1);
  // Speed bends the rush outside the tackle. Power drives the blocker back.
  if (edge > 0 && edge > power) {
    const target = o.y + o.outside * Math.min(7, 3 + edge);
    d.y = clamp(d.y + clamp(target - d.y, -.22, .22), 2, 158);
  } else {
    const drive = dir(g.off) * fatigue * clamp(.08 + .035 * power, 0, .24);
    o.x = clamp(o.x - drive, -73, 873);
    d.x = clamp(d.x - drive, -73, 873);
  }
  if ((g.live + o.outside * 8) % 24) return;
  const leverage = clamp(1 + .28 * power + .2 * edge, .25, 2.5);
  const chance = Math.min(.55, (.01 + .36 * fatigue ** 3) * leverage);
  // Five seconds in, a fresh pickup buys a step instead of a new pocket.
  if (gameRandom() < chance + (late ? .35 : 0)) {
    separate(o, d);
    return true;
  }
}
function stepBlock(o) {
  const d = o.partner;
  if (g.runPlan && o.stage !== "manual") {
    // Allow the designed lane to form before checking for a shed every 24 ticks.
    const contest = g.live - o.runContact - 68;
    if (contest >= 0 && contest % 24 === 0) {
      const power = (d.hp - o.hp) / 4, quickness = d.p.ms - o.p.ms;
      const chance = .10 + .035 * power + .015 * quickness + contest / 600;
      if (gameRandom() < clamp(chance, .02, .45)) return separate(o, d);
    }
  }
  if (o.passSet && passPocket()) {
    const age = g.live - o.passSet;
    // Ride the ends around the outside. Stronger rushers compress the
    // pocket as the play develops, with the ordinary shed contest intact.
    const slide = age <= 28 ? o.outside * 0.24 : 0;
    // Tackles kick back around the ends while the nose stays in front.
    const arc = o.outside && age <= 30 ? 0.24 : 0;
    const push = dir(g.off) *
      (arc + clamp(0.018 + (d.hp - o.hp) / 200 + age / 2000, 0, 0.24));
    for (const a of [o, d]) {
      a.x = clamp(a.x - push, -73, 873);
      a.y = clamp(a.y + slide, 2, 158);
    }
    if (latePassRush(o, d, age)) return;
  }
  // Drive the pair away from the lane for the first few strides. The
  // regular strength contest can end the block at any time.
  if (o.driveTicks > 0) {
    o.driveTicks--;
    const push = o.seal * clamp(0.45 + (o.hp - d.hp) / 100, 0.15, 0.65);
    o.y = clamp(o.y + push, 2, 158);
    d.y = clamp(d.y + push, 2, 158);
  }
  if (--o.lock > 0) {
    d.lock = o.lock;
    return;
  }
  const gap = o.hp - d.hp,
    big = Math.abs(gap) >= 32;
  const next = (stage, n) => {
    o.stage = stage;
    o.lock = d.lock = n || 256;
  };
  const finish = (winner, drop = false) => {
    separate(o, winner);
    if (drop) knock(winner, winner === o ? d : o, 65);
  };
  const bump = (i) => (g.random[i] = (g.random[i] + [131, 13, 17][i]) & 255);
  // Matched players in open space can shed sooner than a stationary line.
  // Keep the same strength checks and manual escape window.
  const hold = (i) => {
    if (!o.seal) return bump(i);
    const line = g.runPlan && Math.abs(o.x - g.snapX) < 20;
    if (kickReturn()) return (d.hp > o.hp ? 6 : 12) + (bump(i) & 15);
    const base = line ? 38 : 16;
    return base + (bump(i) & 31);
  };
  switch (o.stage) {
    case "manual":
      return finish(d.taps >= 2 ? d : o);
    case "power":
      if (bump(2) >= (big ? 205 : 170)) return next("first", big ? 72 : 8);
      if (!big && gap > 0) return next("throw", 16 + (bump(0) & 63));
      return finish(gap > 0 ? o : d, bump(gap > 0 ? 0 : 1) < (big ? 51 : 85));
    case "throw":
      return finish(o, g.random[1] < 85);
    case "first":
      return next("second", hold(0));
    case "second":
      return next("third", hold(1));
    case "third":
      return next("resolve", o.seal ? 1 + (bump(2) & 31) : bump(2) & 63);
    case "resolve":
      if (bump(0) & 128) return finish(d);
      return next("release", bump(1) & 63);
    case "release":
      return finish(o, g.random[2] < 128);
  }
}
// The game subtracts the integer coordinates and compares an inclusive
// lower bound and exclusive upper bound, with separate scans for proximity.
function overlap(o, d, w, h) {
  const x = Math.floor(d.x) - Math.floor(o.x),
    y = Math.floor(d.y) - Math.floor(o.y);
  return x >= -w && x < w && y >= -h && y < h;
}
function scanContacts(off, def) {
  const start = (2 * (g.live - 1)) % unitSize;
  const near = off[(g.live - 1) % unitSize];
  near.near = def.filter((d) => overlap(near, d, 28, 26)).slice(0, 4);
  for (let i = 0; i < 2; i++) {
    const o = off[(start + i) % unitSize];
    const hits = def.filter(
      (d) => overlap(o, d, 8, 6) && (o === g.carrier || canBlock(o, d)),
    );
    o.contacts = hits.filter((d) => !o.touching?.includes(d)).slice(0, 4);
    o.touching = hits;
    o.checked = g.live;
  }
}
function diveContact(c, d) {
  if (overlap(c, d, 8, 6)) return true;
  // Only the hands extend beyond the normal tackle box. A runner passing
  // behind a sprawled defender or cutting across another lane stays clear.
  if (!d.dive || d.dive <= 1 || d.leap == null) return false;
  const dx = c.x - d.x, dy = c.y - d.y;
  const [ux, uy] = unit(d.leap);
  const along = (dx * ux + dy * uy) / 2048;
  const across = (dy * ux - dx * uy) / 2048;
  if (along <= 0 || along > 14 || Math.abs(across) > 5.5) return false;
  return (c.dx * dx + c.dy * dy) > 0 && (along - 9) ** 2 + across ** 2 <= 30.25;
}

function contacts(off, def) {
  if (g.flight?.tip) return;
  if (g.recoveredAt != null && g.live - g.recoveredAt < 8) return;
  scanContacts(off, def);
  const c = g.carrier;
  // Two sprinting players can cross between rotating contact scans.
  // Check assigned blocks each tick, using the same collision box.
  const pocket = passPocket();
  if (kickReturn() || g.runPlan || pocket || g.scramble) {
    for (const o of off) {
      if (g.scramble && o === c) continue;
      if (
        pocket &&
        (o === c ||
          o === g.qb ||
          o === g.transfer?.b ||
          o.order != null ||
          (o.k < lineStart && o.task !== "protect"))
      )
        continue;
      if (g.runPlan && o.k < lineStart && o !== g.runPlan.lead) continue;
      const d = o.focus;
      if (
        d &&
        canBlock(o, d) &&
        d !== g.grab?.a &&
        !o.lock &&
        !o.fall &&
        !d.lock &&
        !d.fall &&
        !d.wind &&
        !d.dive &&
        overlap(o, d, 8, 6)
      )
        clash(o, d);
    }
  }
  for (const o of off) {
    if (
      o.checked !== g.live ||
      o.fall ||
      o.lock ||
      o === c ||
      o === g.qb ||
      o === g.transfer?.b ||
      o === g.flight?.a
    )
      continue;
    if (
      !g.completed &&
      !g.returning &&
      (o === g.runner ||
        o.order != null ||
        o.route.slice(o.step).some((x) => x[0] === "give" || x[0] === "pitch"))
    )
      continue;
    for (const d of o.contacts) {
      if (d.lock || d.fall || d.wind || d === g.grab?.a || d.jump || d.airRead)
        continue;
      if (d.dive) {
        knock(o, d, 55);
        break;
      }
      if (
        o.task === "block" &&
        o.assignment !== d.k &&
        !(g.runPlan && o.k >= lineStart)
      )
        continue;
      if (
        (o.task === "protect" || o.task === "pull") &&
        !(o.seek & (0x8000 >> d.k)) &&
        !(pocket && o.focus === d)
      )
        continue;
      clash(o, d);
      break;
    }
  }
  if (g.flight || g.transfer || g.live < g.exchange) return;
  if (g.pickReturn && g.live - g.returnAt < 8) {
    c.touching = [];
    return;
  }
  if (g.carryMove) {
    const m = g.carryMove;
    const hits = def.filter(
      (d) => !d.fall && !d.lock && !d.wind && diveContact(c, d),
    );
    if (!hits.length) return;
    const [ux, uy] = unit(m.angle);
    // Two opposing shoulder charges stop each other at the point of contact.
    const hitter = g.hitStick?.player;
    if (m.kind === "truck" && m.n <= 12 && hits.includes(hitter) &&
        chargingInto(hitter, c) && (hitter.x - c.x) * ux + (hitter.y - c.y) * uy >= 0) {
      return tackle(hitter, true);
    }
    const d = hits[0];
    const ahead = (d.x - c.x) * ux + (d.y - c.y) * uy;
    if (
      m.kind === "truck" &&
      m.n <= 12 &&
      hits.length === 1 &&
      !d.dive &&
      ahead > 0
    ) {
      knock(d, c, 48);
      d.truckedAt = ticks;
      broadcastMoment("broken");
      g.truckHit = { x: d.x, y: d.y, t: ticks };
      g.carryMove = null;
      tone("bigHit");
      return;
    }
    return tackle(d);
  }
  // A fast shoulder charge can cross the runner between contact scans.
  const hitter = g.hitStick?.player;
  if (hitter && overlap(c, hitter, 8, 6) && chargingInto(hitter, c))
    return tackle(hitter);
  // A diving tackler also checks the ball carrier directly on each dive tick.
  const diver = def.find(
    (d) => d.dive && !d.fall && !d.lock && diveContact(c, d),
  );
  if (diver) return tackle(diver);
  if (c.checked !== g.live) return;
  const close = c.contacts.filter(
    (d) => !d.fall && !d.lock && !d.wind && d !== g.grab?.a,
  );
  if (!close.length) return;
  if (g.grab || close.length > 1 || (g.pass && c === g.qb))
    return tackle(g.grab?.a || close[0]);
  const d = close[0],
    manual = playing(d.i) && d.k === g.chosen;
  if (!manual && playing(g.off) && c.hp - d.hp >= 32) {
    knock(d, c, 65);
    broadcastMoment("broken");
    tone("hit");
    return;
  }
  if (manual && !playing(g.off) && d.hp - c.hp >= 32) return tackle(d);
  g.hitStick = null;
  g.grab = { a: d, t: 0, power: 0, defTaps: 0, manual };
  tone("hit");
}
// Roll once per tackle. A monster hit supersedes the move that caused it.
function fumbleChance(security, impact) {
  const base = impact?.monster ? 0.12
    : impact?.hitStick ? 0.05
    : impact?.dive ? 0.015
    : 0.01;
  // The existing carry rating centers on 8. Each point changes the base by 5%.
  return base * (1 + (8 - security) * 0.05);
}
function tackle(defender = g.grab?.a, doubleHit = false) {
  g.stopper = defender?.p;
  if (defender) credit(defender, "tackles");
  let c = g.carrier;
  if (BFL_DATA.modern) {
    g.hitAt = ticks;
    // Record contact for the broadcast without changing the spot or velocities.
    const dx = c.x - (defender?.x ?? c.x),
      dy = c.y - (defender?.y ?? c.y);
    const len = Math.hypot(dx, dy);
    const speed = Math.hypot(
      (defender?.dx || 0) - c.dx,
      (defender?.dy || 0) - c.dy,
    );
    const hitStick = chargingInto(defender, c);
    const dive = !!defender?.dive;
    const hard = hitStick || dive || (g.pass && c === g.qb) || speed >= 1.6;
    // Only velocity into the runner counts. Glancing contact and pileups don't qualify.
    const closing =
      defender && len
        ? ((defender.dx - c.dx) * dx + (defender.dy - c.dy) * dy) / len
        : 0;
    const monster = !g.monsterUsed && !g.grab && closing >= 2.8;
    if (monster) g.monsterUsed = true;
    g.impact = {
      t: ticks,
      hard,
      hitStick,
      doubleHit,
      dive,
      monster,
      x: len ? dx / len : -dir(g.off),
      y: len ? dy / len : 0,
      defender: g.actors.indexOf(defender),
    };
  }
  tone(g.impact?.monster ? "monsterHit" : g.impact?.hard ? "bigHit" : "tackle");
  if (g.impact?.monster) tone("monsterCrowd");
  if (!g.returning && !g.pass && gameRandom() < fumbleChance(c.p.v, g.impact)) {
    return startFumble(defender);
  }
  if (defender?.dive && !g.pass && !overlap(c, defender, 8, 6) && diveContact(c, defender))
    broadcastMoment("shoes");
  else if (g.impact?.hitStick && !g.impact.monster) broadcastMoment("rocked");
  if (defender && g.pass && c === g.qb) credit(defender,"sacks");
  checkInjury(c);
  endOfPlay(c.x, g.pass && c === g.qb ? "SACK!" : "");
}
// Only the five offensive skill starters have a depth-chart replacement.
const reserves = { 0: 1, 2: 4, 6: 9, 7: 9, 10: 11 };
function checkInjury(c) {
  if (
    !g.injuryAt ||
    g.injury ||
    g.returning ||
    c.i !== g.off ||
    c.x <= 0 ||
    c.x >= 800
  )
    return;
  const backupSlot = reserves[c.r];
  if (backupSlot == null || c.p !== club(c.i).players[c.r]) return;
  if (--g.injuryAt) return;
  g.injury = {
    team: c.i,
    slot: c.r,
    starter: c.p,
    backup: club(c.i).players[backupSlot],
    pending: true,
  };
}
function startFumble(defender) {
  g.moment = null;
  g.hitStick = null;
  g.scramble = false;
  g.carryMove = null;
  const c = g.carrier,
    side = pick(2) ? 1 : -1;
  const vx = dir(g.off) * (pick(4) ? 1 : -1) * (0.66 + pick(40) / 100);
  g.firstDrop ??= { carrier: c, x: c.x };
  g.loose = {
    droppedAt: c.x,
    x: c.x,
    y: c.y,
    z: 6,
    vx,
    vy: side * (0.35 + pick(60) / 100),
    vz: 1.55,
    n: 0,
    hops: 0,
    spin: 2,
    pose: 2,
  };
  g.grab = g.runPlan = g.transfer = null;
  g.exchange = 0;
  g.open = true;
  g.recoveredAt = null;
  for (const a of g.actors) {
    a.partner = a.focus = null;
    a.lock = a.wind = a.dive = a.reach = a.jump = a.arm = a.tumble = 0;
    a.touching = [];
    a.contacts = [];
  }
  c.fall = 27;
  if (defender) defender.fall = 17;
  tone("tip");
}
function advanceFumble() {
  const b = g.loose;
  b.n++;
  if (b.hops < 4) {
    b.x += b.vx;
    b.y += b.vy;
    b.z += b.vz;
    b.vz -= 0.15;
    b.spin += Math.sign(b.vx) * (0.56 - 0.11 * b.hops);
    b.pose = Math.round(b.spin) & 7;
    if (b.z <= 0) {
      b.z = 0;
      b.hops++;
      b.vz = [0, 1.08, 0.7, 0.39, 0][b.hops];
      b.vx = b.vx * 0.57 + Math.sin(b.spin) * 0.29;
      b.vy = b.vy * 0.48 + Math.cos(b.spin) * 0.52;
      if (b.hops === 4) b.pose = 2;
      if (b.hops <= 2) tone("bounce");
    }
  }
  followBall(b.x);
  if (b.y < 0 || b.y > 160 || b.x < -80 || b.x > 880) {
    const i = g.off;
    g.hitAt = null;
    g.impact = null;
    if (yard(b.x, i) >= 100) {
      recordOffense(b.droppedAt);
      g.stats[i].turnovers++;
      return dead("TOUCHBACK", () => drive(1 - i, coord(touchbackYard, 1 - i)));
    }
    const spot = dir(i) * (b.x - g.carrier.x) > 0 ? g.carrier.x : b.x;
    return endOfPlay(spot, "OUT OF BOUNDS");
  }
  let winner = null,
    best = Infinity;
  for (const a of g.actors) {
    a.dx = a.dy = 0;
    if (a.fall) {
      if (--a.fall === 0) {
        a.diveRecovery = false;
        a.truckedAt = null;
      }
      continue;
    }
    if (b.n > 3 + stagger(a))
      toward(a, clamp(b.x + 4 * b.vx, -73, 873), clamp(b.y + 4 * b.vy, 2, 158));
    const gap = dist(a, b);
    if (b.n < 14 || b.z > 5 || gap > (b.hops === 4 ? 10 : 6)) continue;
    const score = gap - 0.08 * (a.def ? a.p.v : a.p.w) + pick(16) / 32;
    if (score < best) {
      best = score;
      winner = a;
    }
  }
  if (winner) recoverFumble(winner);
}
function recoverFumble(a) {
  const lost = a.i !== g.off,
    old = g.carrier;
  if (lost) recordOffense(g.loose.droppedAt);
  g.loose = g.impact = g.hitAt = null;
  g.recoveredAt = g.live;
  if (lost) {
    startTurnoverReturn(a, old.k, true);
    tone("interception");
  } else {
    g.runner = g.carrier = a;
    g.broken = true;
    for (const p of g.actors) {
      p.decision = 0;
      p.choice = p.assignment = null;
      p.seek = 0xffe0;
      p.touching = [];
      p.contacts = [];
      p.near = [];
    }
    a.f = dir(g.off);
    tone("catch");
  }
  if (yard(a.x, g.off) >= 100) return endOfPlay(a.x, "");
}
function throwBall() {
  if (!g.pass || g.flight || g.thrown || g.release || g.pending || g.grab)
    return;
  g.pending = true;
  if (g.open && g.carrier === g.qb) startThrow();
}
// Normalize the throw direction and convert to 1/256 pixel steps.
// The first solve estimates lead, the second supplies the released ball.
function ballVector(dx, dy, speed) {
  const distance = Math.hypot(dx, dy);
  const pace = speed * 8;
  const scale = pace / (distance || 1);
  return {
    vx: Math.trunc(dx * scale),
    vy: Math.trunc(dy * scale),
    angle: heading(dx, dy),
    t: Math.max(1, Math.floor(distance * 256 / pace)),
  };
}
function startThrow() {
  if (g.transfer || g.qb !== g.carrier) return;
  g.pending = false;
  const a = (g.send = g.targets[g.target]),
    q = g.qb;
  const first = ballVector(
    Math.floor(a.x) - Math.floor(q.x),
    Math.floor(a.y) - Math.floor(q.y),
    throwSpeed(q.p.v),
  );
  // Moving passes first calculate time to the receiver's current location.
  g.aim = {
    first,
    moving: a.moved >= g.live - 1,
    x: Math.floor(a.x),
    y: Math.floor(a.y),
  };
  g.release = g.aim.moving ? 9 : 7;
  q.f = Math.sign(a.x - q.x) || dir(q.i);
}
function aimPass() {
  const a = g.send,
    p = g.qb.p,
    aim = g.aim;
  const accuracy = p.ap / 15;
  const miss = 246 - 135 * accuracy, wild = 52 - 30 * accuracy;
  const over = Math.round(128 - 24 * accuracy);
  const under = Math.round(130 - 58 * accuracy);
  let off = g.random[0] < miss,
    wrong = off && g.random[1] < wild;
  if (!aim.moving && !wrong) return;
  let h = wrong ? g.random[2] : a.angle;
  let v = wrong ? 8 : Math.min(a.v, a.max);
  // Lead vertical routes more than crossers. Poor reads add a long tail
  // to the lead distance, particularly for inaccurate quarterbacks.
  const alignment = Math.cos((h - aim.first.angle) * radiansPerStep);
  const error = off ? (wrong ? g.random[1] % under : g.random[2] % over) / 128 : 0;
  const bias = 103 + 44 * error + 86 * error ** 8;
  const paceGap = clamp(v + 11 - throwSpeed(p.v) / 2, -16, 15);
  const lead = Math.floor((aim.first.t + 8) *
    (bias * (0.71 + 0.34 * alignment) + paceGap * (paceGap < 0 ? 2 : 1.15)) / 64);
  const [ux, uy] = unit(h);
  const vx = wrong ? Math.trunc((ux * v) / 256) : Math.round(a.dx * 256);
  const vy = wrong ? Math.trunc((uy * v) / 256) : Math.round(a.dy * 256);
  let x = Math.floor(a.x) + Math.trunc((lead * vx) / 256);
  let y = Math.floor(a.y) + Math.floor((lead * vy) / 256);
  // Lead a drifting target only as far as the chosen window. Inaccurate
  // throws still use the QB's normal over/underthrow and miss calculations.
  const goal = a.drill?.goal;
  if (goal && !off) {
    if ((x - goal.x) * vx > 0) x = Math.floor(goal.x);
    if ((y - goal.y) * vy > 0) y = Math.floor(goal.y);
  }
  if (x >= 872) x = 872 + pick(16);
  if (x <= -72) x = -72 - pick(16);
  aim.x = x;
  aim.y = clamp(y, -47, 208);
}
function releasePass() {
  const a = g.send,
    q = g.qb,
    p = q.p;
  if (!a || !g.pass || g.thrown) return;
  g.thrown = true;
  g.stats[g.off].passes++;
  credit(q, "attempts");
  let x = Math.floor(q.x),
    y = Math.floor(q.y),
    { x: toX, y: toY } = g.aim;
  const vector = ballVector(toX - x, toY - y, throwSpeed(p.v));
  const zSpeed = Math.round(390 - 14 * p.v) * 256;
  const f = (g.flight = {
    x,
    y,
    toX,
    toY,
    ...vector,
    n: 0,
    setup: 3,
    a,
    z: 0,
    vz: zSpeed,
    gravity: Math.floor(zSpeed / Math.max(1, vector.t >> 1)),
    span: Math.max(Math.abs(toX - x), Math.abs(toY - y)),
    readAt: Math.max(1, vector.t >> 2),
  });
  const [bx, by] = radial(g.aim.first.angle, 25);
  for (const d of defenders()) {
    if (d.fall || d.lock || d.dive || d.wind) continue;
    if (overlap({ x: x + bx, y: y + by }, d, 24, 24) && q.near?.includes(d)) {
      d.blockJump = true;
      d.canTip = g.random[2] < 80 - 4 * p.avoid;
    }
  }
  q.arm = 20;
  g.send = null;
  tone("throw");
}
const ballGap = (f, a) =>
  Math.max(
    Math.abs(f.toX - Math.floor(a.x)),
    Math.abs(f.toY - Math.floor(a.y)),
  );
function assignPass(f) {
  // The game samples the field one quarter into flight. Only the three
  // closest eligible defenders break off. Ties go to the earlier slot.
  const limit = Math.min(255, (f.span >> 1) + (f.span >> 2));
  const distance = (a) => ballGap(f, a);
  let group = defenders()
    .filter(
      (d) =>
        !d.lock &&
        !d.fall &&
        !d.dive &&
        !d.wind &&
        !d.blockJump &&
        distance(d) < limit,
    )
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, 3);
  group.push(f.a);
  group.sort((a, b) => distance(a) - distance(b));
  const approach = f.angle * radiansPerStep;
  group.forEach((a, i) => {
    const back = i === 0 ? 0 : i === 3 ? 7 : 4;
    const side = i === 1 ? -2 : i === 2 ? 2 : 0;
    const dx = Math.round(-back * Math.cos(approach) - side * Math.sin(approach));
    const dy = Math.round(-back * Math.sin(approach) + side * Math.cos(approach));
    a.airRead = { priority: i, x: f.toX + dx, y: f.toY + dy };
  });
  f.group = group;
}
function trackPass(a) {
  const f = g.flight,
    read = a.airRead,
    left = f.t - f.n,
    gap = ballGap(f, a);
  const remaining = Math.max(Math.abs(f.toX - f.x), Math.abs(f.toY - f.y));
  if (
    !a.reach &&
    !a.jump &&
    remaining >= 60 &&
    remaining < 76 &&
    Math.abs(a.x - f.x - f.vx / 64) < 10 &&
    Math.abs(a.y - f.y - f.vy / 64) < 8
  )
    a.jump = 1;
  if (a.jump) {
    a.jump++;
    return;
  }
  if (!a.reach && (left === 22 || left === 23) && gap >= 32 && gap < 58) {
    a.reach = 1;
    a.leap = heading(read.x - a.x, read.y - a.y);
  }
  if (a.reach) {
    const progress = Math.min(1, (a.reach++ - 1) / 35);
    a.diveSpeed = Math.round(58 * (1 - progress ** 1.15));
    moveAngle(a, a.leap, a.diveSpeed);
  } else {
    // Reading the throw must not give a beaten corner a pursuit speed boost.
    const speed =
      a.def && a.duty?.role === "man" && a.mark === f.a.k
        ? Math.min(a.v, sprintCap(a.p, false))
        : undefined;
    toward(a, read.x, read.y, speed);
  }
}
function jumpHeight(a) {
  const n = a.jump || 0;
  return n < 1
    ? 0
    : n <= 4
      ? [0, 3, 5, 6, 7][n]
      : n <= 17
        ? 7
        : n <= 20
          ? [6, 4, 2][n - 18]
          : 0;
}
// The same arc continues through first ground contact into the dead-ball hops.
function passPath(f, label) {
  const blocked = label === "PASS BLOCKED!",
    tipped = label === "PASS TIPPED!";
  let x = f.x,
    y = f.y,
    z = 6 + (f.z >> 8);
  const speed = Math.hypot(f.vx, f.vy) || 1;
  const ux = f.vx / speed,
    uy = f.vy / speed;
  const side = y < 22 ? 1 : y > 138 ? -1 : Math.floor(x + y + f.n) % 2 ? 1 : -1;
  const forward = blocked ? -0.86 : tipped ? 0.53 : 1.62;
  let vx = ux * forward,
    vy = uy * forward * 0.58 + side * (blocked ? 0.46 : tipped ? 0.77 : 0.12);
  let vz = blocked ? 1.28 : tipped ? 1.83 : -0.94;
  let spin = 2,
    rate = blocked ? -0.65 : tipped ? 0.58 : 0.38;
  const frames = [];
  let hops = 0;
  for (let n = 0; n <= 96; n++) {
    let touch = 0;
    if (n) {
      x += vx;
      y += vy;
      z += vz;
      vz -= 0.125;
      spin += rate;
      if (z <= 0) {
        z = 0;
        touch = ++hops;
        // An oblong ball kicks sideways off its point, then skips and settles.
        vz = [0, 1.46, 0.94, 0.52, 0][hops];
        vx = vx * 0.65 + side * Math.sin(spin) * 0.24;
        vy = vy * 0.48 + side * [0, 0.61, -0.48, 0.23, 0][hops];
        rate *= 0.73;
      }
    }
    frames.push({
      x,
      y,
      z,
      pose: hops === 4 ? 2 : Math.round(spin) & 7,
      touch,
    });
    if (hops === 4) break;
  }
  return frames;
}
function missedPass(f) {
  g.passBounce = passPath(f, "INCOMPLETE");
  g.flight = null;
  return endOfPlay(g.snapX, "INCOMPLETE");
}
function clearPassReads() {
  for (const a of g.actors) {
    a.jump = a.reach = a.decision = 0;
    a.airRead = null;
    a.blockJump = false;
  }
}
function tipPass(f, label) {
  const path = passPath(f, label),
    ground = path.findIndex((b) => b.touch);
  const landing = path[ground],
    pursuit = new Set();
  clearPassReads();
  // Break toward the descending ball, a few frames ahead of its shadow.
  const aim = path[ground - 3];
  for (const group of [offPlayers().slice(1, lineStart), defenders()]) {
    const free = group.filter((a) => canCover(a) && dist(a, aim) < ground + 9);
    free.sort((a, b) => dist(a, aim) - dist(b, aim));
    for (const a of free.slice(0, 3)) pursuit.add(a);
  }
  g.flight = {
    ...f,
    n: 0,
    t: ground,
    toX: landing.x,
    toY: landing.y,
    pose: 2,
    tip: { label, path, aim, pursuit, tried: new Set() },
  };
  tone("tip");
}
function pursueTip(a) {
  const { n, tip } = g.flight;
  if (tip.pursuit.has(a) && n >= 3 + stagger(a))
    toward(a, tip.aim.x, tip.aim.y);
}
function advanceTip(f) {
  const { path, label, tried } = f.tip,
    b = path[++f.n];
  f.x = b.x;
  f.y = b.y;
  f.z = Math.round((b.z - 6) * 256);
  f.pose = b.pose;
  const inBounds = (a) => a.y >= 0 && a.y <= 160 && a.x >= -80 && a.x <= 880;
  if (b.touch || !inBounds(b)) {
    g.passBounce = path.slice(f.n);
    g.flight = null;
    if (b.touch) tone("ground");
    return endOfPlay(g.snapX, label);
  }
  if (b.z > 13 || b.z >= path[f.n - 1].z) return;
  const candidates = [];
  for (const a of g.actors) {
    if (
      (!a.def && (a.k < 1 || a.k >= lineStart)) ||
      !canCover(a) ||
      !inBounds(a) ||
      tried.has(a)
    )
      continue;
    const gap = dist(a, b);
    if (gap > 6) continue;
    const hands = a.def ? a.p.v : a.p.w;
    candidates.push({ a, gap, hands, priority: gap - hands * 0.16 });
  }
  candidates.sort((a, b) => a.priority - b.priority);
  for (const { a, gap, hands } of candidates) {
    // One attempt per player. A bobble can fall through to another player.
    tried.add(a);
    if (
      randomRoll() >= clamp((a.def ? 110 : 159) + hands * 7 - gap * 10, 40, 245)
    )
      continue;
    if (a.def) return interception(a);
    g.flight = null;
    return completePass(a);
  }
}
function advancePass() {
  const f = g.flight;
  if (f.tip) return advanceTip(f);
  if (f.setup) {
    f.setup--;
    return;
  }
  f.n++;
  f.x += f.vx / 256;
  f.y += f.vy / 256;
  // Height is in 8.8 pixels. Vertical speed has eight more fractional bits.
  f.vz -= f.gravity;
  f.z = Math.max(0, f.z + Math.trunc(f.vz / 256));
  if (f.n === f.readAt) assignPass(f);
  for (let a of g.actors) {
    if (a.blockJump) a.jump = f.n;
    if (
      (a.jump === 5 || a.jump === 9) &&
      Math.abs(a.x - f.x) < 10 &&
      Math.abs(a.y - jumpHeight(a) - (f.y - (f.z >> 8) + 10)) < 10
    ) {
      if (a.blockJump) {
        if (a.canTip) {
          return tipPass(f, "PASS BLOCKED!");
        }
      } else if (a.def && !a.attemptedTip) {
        a.attemptedTip = true;
        const score = catchRoll(f.a, a, false);
        if (score < 3) {
          g.flight = null;
          return interception(a);
        }
        if (score < 15) {
          return tipPass(f, "PASS TIPPED!");
        }
      } else if (a === f.a) return receive(true);
    }
    if (a.blockJump && f.n >= 24) {
      a.blockJump = false;
      a.jump = 0;
    }
  }
  if (f.n >= f.t) receive();
}
function interception(d) {
  credit(g.qb, "picksThrown");
  credit(d, "interceptions");
  startTurnoverReturn(d, g.targets[g.target].k, false);
  tone("interception");
}
function startTurnoverReturn(d, chosen, fumble) {
  awardTrick(d.i);
  g.stats[g.off].turnovers++;
  // The former coverage unit becomes the return team at its current locations.
  // Keep slot numbers stable within each unit as the roles switch.
  g.actors = [...defenders(), ...offPlayers()];
  Object.assign(g, {
    off: d.i,
    hitStick: null,
    hitReady: 0,
    chosen,
    carrier: d,
    qb: null,
    runner: d,
    returning: true,
    pickReturn: !fumble,
    fumbleReturn: fumble,
    returnAt: g.live,
    spot: d.x,
    snapX: d.x,
    touchback: yard(d.x, d.i) <= 0,
    exchange: 0,
    open: true,
    broken: false,
    pass: false,
    completed: false,
    blitz: false,
    pending: false,
    release: 0,
    flight: null,
    grab: null,
    transfer: null,
    send: null,
  });
  for (const a of g.actors) {
    a.def = a.i !== g.off;
    a.max = sprintCap(a.p, a.def);
    a.start = a.p.rs;
    a.partner = a.choice = a.focus = a.assignment = a.task = a.airRead = null;
    a.lock = a.arm = a.wind = a.dive = a.decision = a.jump = a.reach = 0;
    a.blockJump = a.cut = false;
    a.seek = a.mask = 0xffe0;
    a.touching = [];
    a.near = [];
    a.contacts = [];
    a.hx = a.x;
    a.hy = a.y;
  }
  d.fall = d.tumble = 0;
  d.f = dir(g.off);
  if (fumble && playing(1 - g.off)) switchCoverage(true);
}
function catchRoll(a, d, inReach = true) {
  const value =
    catchSkill(g.qb.p.w) +
    (inReach ? catchSkill(a.p.w) : 0) -
    (d ? catchSkill(d.p.v) - 10 : 0);
  return (((d ? randomRoll() : g.random[2]) | 128) * Math.max(0, value)) >> 8;
}
function receive(jumping = false) {
  let f = g.flight,
    a = f.a,
    x = jumping ? f.x : f.toX,
    y = jumping ? f.y : f.toY;
  const close = (r, limit) =>
    Math.abs(r.x - x) < limit && Math.abs(r.y - y) < limit;
  const near = (f.group || []).filter(
    (d) => d.def && !d.fall && !d.lock && !d.dive && close(d, d.reach ? 6 : 7),
  );
  const diving = !!a.reach, leaping = jumping || !!a.jump || g.highCatch?.a === a;
  const reached = jumping || close(a, a.reach ? 6 : 10);
  g.flight = null;
  clearPassReads();
  if (y < 0 || y > 160 || x < -80 || x > 880) return missedPass(f);
  if (!reached) {
    for (const d of near)
      if (catchRoll(a, d, false) < 14) return interception(d);
    return missedPass(f);
  }
  if (!near.length && catchRoll(a) < 79) return missedPass(f);
  for (const d of near) {
    const r = catchRoll(a, d);
    if (r < 51) return interception(d);
    if (r < 80) return missedPass(f);
  }
  completePass(a, diving, leaping);
}
function completePass(a, diving = false, jumping = false) {
  a.touching = [];
  g.carrier = a;
  g.pass = false;
  g.completed = true;
  g.stats[g.off].completions++;
  broadcastMoment(catchMoment(a, diving, jumping));
  tone("catch");
  if (yard(a.x, g.off) >= 100) return endOfPlay(a.x, "");
}
function updateContacts(off, def) {
  for (let a of g.actors) {
    a.dx = a.dy = 0;
    if (a.fall) {
      if (--a.fall === 0) {
        a.diveRecovery = false;
        a.truckedAt = null;
      }
      if (a.tumble > 0) {
        let [vx, vy] = unit(a.recoil);
        a.x += (vx * a.tumble) / 12288;
        a.y = clamp(a.y + (vy * a.tumble) / 12288, 1, 159);
        a.tumble--;
      }
    }
  }
  for (const o of off) if (o.partner) stepBlock(o);
  if (g.grab) {
    let m = g.grab;
    if (++m.t >= 65) {
      const win = playing(g.off)
        ? m.manual
          ? m.power > m.defTaps
          : m.power >= 2
        : m.manual
          ? m.defTaps < 2
          : false;
      if (win) {
        knock(m.a, g.carrier, 65);
        broadcastMoment("broken");
        g.grab = null;
        tone("catch");
      } else tackle();
    }
  }
}
function followBall(x) {
  // Scroll only when the ball leaves the allowed area on screen.
  const left = g.off ? (g.returning ? 128 : 64) : 16;
  const right = g.off ? 240 : g.returning ? 128 : 192;
  const goal = clamp(g.cam, x - right, x - left);
  // Ease into the return window when possession changes downfield.
  g.cam = clamp(g.cam + clamp(goal - g.cam, -5, 5), -136, 680);
}
function live() {
  g.live++;
  advanceGameClock(3);
  if (g.loose) return advanceFumble();
  let off = offPlayers(),
    def = defenders(),
    s = dir(g.off);
  updateContacts(off, def);
  if (mode !== "live" || g.loose) return;
  if (g.transfer && ++g.transfer.n >= g.transfer.t) possession(g.transfer.b);
  if (kickReturn()) planReturn(off, def);
  for (let a of off)
    if (!a.fall && !a.lock && (!g.scramble || a === g.carrier)) offense(a);
  if (g.scramble) screenScramble(off, def, false);
  if (g.runPlan) moveRunBlockers(off, def);
  if (passPocket()) setPocket(off, def);
  if (g.pass && g.open && !g.flight && g.carrier === g.qb &&
      def.some(d => !d.fall && !d.lock && !d.wind && dist(d,g.qb) < 15))
    g.pressureAt = g.live;
  if (
    g.pass &&
    !g.flight &&
    g.open &&
    g.carrier === g.qb &&
    s * (g.qb.x - g.snapX) > 0
  ) {
    g.pass = false;
    g.broken = true;
    g.completed = true;
    g.release = 0;
    g.pending = false;
    g.scramble = true;
    if (g.pressureAt != null && g.live - g.pressureAt <= 85) broadcastMoment("escape");
    screenScramble(off, def, true);
  }
  for (let a of def) if (!a.fall && !a.lock && g.grab?.a !== a) defense(a, a.k);
  let c = g.carrier,
    x = c.x;
  if ((g.pickReturn || g.fumbleReturn) && yard(x, g.off) > 0)
    g.touchback = false;
  if (!g.flight && !g.transfer && yard(x, g.off) >= 100)
    return endOfPlay(x, "");
  contacts(off, def);
  if (mode !== "live" || g.loose) return;
  if (g.hitStick?.n >= 14) {
    const { player, beatBlock } = g.hitStick;
    if (!beatBlock) player.fall = 18;
    g.hitStick = null;
  }
  if (g.carryMove?.n >= 15) {
    if (g.carryMove.kind === "dive") {
      tone("ground");
      return endOfPlay(x, "");
    }
    g.carryMove = null;
  }
  if (g.release) {
    if (g.release === 5) aimPass();
    if (!--g.release) releasePass();
  }
  if (mode !== "live") return;
  if (g.flight) {
    let f = g.flight;
    advancePass();
    x = f.x;
  } else if (c.y < 0 || c.y > 160 || yard(x, g.off) < -9 || g.live > 1600)
    endOfPlay(x, "OUT OF BOUNDS");
  followBall(g.flight ? x : g.carrier.x);
}

// Use the actor's actual jersey, including replacements and special teams.
function credit(actor, stat, value = 1) {
  const { num, pos, name } = actor.p;
  // Keep the identity of the player who earned these stats, including backups.
  const row = (g.playerStats[actor.i][num] ??= { pos, name });
  row[stat] = (row[stat] || 0) + value;
}
// Record offensive yardage before a change of possession. Returns are separate.
function recordOffense(x) {
  if (g.returning) return;
  const i = g.off, stats = g.stats[i];
  const yards = Math.round(yard(clamp(x, 0, 800), i) - yard(g.snapX, i));
  stats.yards += yards;
  if (!g.thrown && !g.pass) stats.rushing += yards;
  stats.longest = Math.max(stats.longest, yards);

  // A teammate's fumble advance is neither a new rush nor a reception.
  const drop = g.firstDrop;
  const runner = drop?.carrier ?? g.carrier;
  const changed = runner !== g.carrier;
  const gain = changed
    ? Math.round(yard(clamp(drop.x, 0, 800), i) - yard(g.snapX, i))
    : yards;
  const td = !changed && yard(x, i) >= 100;
  if (g.thrown && g.completed) {
    credit(g.qb, "completions");
    credit(g.qb, "passYards", gain);
    credit(runner, "catches");
    credit(runner, "recYards", gain);
    if (td) {
      credit(g.qb, "passTD");
      credit(runner, "recTD");
    }
  } else if (!g.thrown && !g.pass) {
    credit(runner, "carries");
    credit(runner, "rushYards", gain);
    if (td) credit(runner, "rushTD");
  }
}
function endOfPlay(x, label) {
  let i = g.off,
    y = yard(x, i),
    gain = Math.round(((x - g.spot) * dir(i)) / 8);
  if (label === "SACK!") awardTrick(1 - i);
  if (g.returning && y >= 100) awardTrick(i);
  recordOffense(x);
  if (y >= 100) {
    g.score[i] += 6;
    return dead("TOUCHDOWN!", () => kick(i, "pat"));
  }
  if (y <= 0) {
    if ((g.pickReturn || g.fumbleReturn) && g.touchback)
      return dead("TOUCHBACK", () => drive(i, coord(touchbackYard, i)));
    g.score[1 - i] += 2;
    return dead("SAFETY!", () => kick(i, "kickoff"));
  }
  const hash = /^(INCOMPLETE|PASS BLOCKED!|PASS TIPPED!)$/.test(label)
    ? g.hash
    : clamp(Math.floor(g.carrier.y), 72, 88);
  if (g.returning)
    return dead("RETURN  " + gain + " YDS", () => drive(i, x, hash));

  let spot = clamp(Math.round(x / 8) * 8, 8, 792);
  const converted = (spot - g.line) * dir(i) >= 0;
  if (g.q !== 5 && (!label || label === "SACK!") && (converted || g.down < 4))
    g.clockRunoff = 10 * 60;
  if (converted) {
    g.stats[i].downs++;
    return dead("FIRST DOWN!  +" + gain, () => drive(i, spot, hash), {
      gain,
      goal: yard(spot, i) >= 90,
    });
  }
  if (g.down === 3 || g.down === 4) celebrateDownStop(g.down === 4);
  if (g.down === 4)
    return dead("TURNOVER ON DOWNS", () => drive(1 - i, spot, hash));
  g.hash = hash;
  g.spot = spot;
  g.down++;
  dead(label || (gain > 0 ? "+" : "") + gain + " YARDS", call);
}
function celebrateDownStop(turnover) {
  if (g.injury?.pending || !g.carrier) return;
  const side = 1 - g.off;
  const lead = g.actors[g.impact?.defender];
  const point = lead || g.passBounce?.[0] || g.carrier;
  const players = downCelebration(side, lead, point, turnover ? 5 : 3, turnover ? "downs" : "thirdStop");
  if (players) g.stopGroup = {players, turnover};
}
function downCelebration(side, lead, point, count, kind) {
  const players = g.actors.map((a, index) => ({a, index}))
    .filter(({a}) => a.i === side)
    .sort((a,b) => Number(b.a === lead) - Number(a.a === lead) || dist(a.a, point) - dist(b.a, point))
    .slice(0, count).map(({index}) => index);
  if (!players.length) return;
  // Use actor indices so the same group poses in saved highlights.
  g.boothCall = {kind, side, start:g.frame, announce:true, line:nextBoothLine(kind),
    right:point.y < 42 && point.x - g.cam < 128};
  g.boothCooldown = 5;
  return players;
}
function dead(msg, next, firstDown = null) {
  // Only celebrate a completed stop, never a first down, injury or loose ball.
  const hit = g.impact;
  if (hit && hit.defender >= 0 && hit.t === ticks && !firstDown &&
      !g.injury?.pending && !g.loose && msg !== "TOUCHDOWN!" && msg !== "TOUCHBACK" &&
      (hit.hard || hit.monster || msg === "SACK!")) {
    hit.celebration = msg === "SACK!" ? "sack" : hit.monster ? "monster" : "hit";
  }
  g.offenseCelebration = g.carrier && !g.injury?.pending
    ? msg === "TOUCHDOWN!" ? "spike" : firstDown ? "point" : null
    : null;
  g.firstDown = firstDown;
  if (g.offenseCelebration && g.down === 4 && !g.returning) {
    g.conversionGroup = downCelebration(g.off, g.carrier, g.carrier, 4,
      firstDown ? "fourthConversion" : "fourthScore");
  }
  if (g.rival) g.reaction = rivalReaction(msg, firstDown);
  g.msg = msg;
  g.next = next;
  phase("dead");
  // Extend only a call still on screen. Leave earlier replay frames untouched.
  if (boothHold() > 0) {
    const duration = Math.max(boothFrames, boothAge() + toastDuration() + boothAfterToast);
    g.boothCall = { ...g.boothCall, duration };
  }
  if (msg === "TOUCHDOWN!") {
    tone(g.completed && g.thrown && !g.pickReturn ? "passCrowd" : "runCrowd");
    tone("touchdown");
  } else if (!g.carrier && goalKick() && g.good) tone("goodCrowd");
  else {
    tone("whistle");
  }
  if (g.carrier && !g.passBounce) g.carrier.fall = 20;
  if (
    firstDown?.gain >= 25 ||
    (msg.startsWith("RETURN") &&
      g.carrier &&
      (g.carrier.x - g.snapX) * dir(g.off) >= 200)
  )
    tone(g.completed ? "passCrowd" : "runCrowd");
}
function halftimeLine() {
  const lines = [];
  const [a, b] = g.score;
  for (let i = 0; i < 2; i++) {
    const team = club(i).abbr,
      s = g.stats[i],
      yards = Math.round(s.rushing);
    if (s.turnovers >= 2)
      lines.push([
        team + " HAS GIVEN IT AWAY",
        s.turnovers + " TIMES!",
        "THE OTHER TEAM",
        "SAYS THANKS.",
      ]);
    if (yards >= 50)
      lines.push([
        team + " HAS " + yards,
        "RUSHING YARDS!",
        "HAVE THEY TRIED",
        "USING LINEBACKERS?",
      ]);
    if (s.completions >= 3 && s.completions * 4 >= s.passes * 3)
      lines.push([
        team + " HAS COMPLETED",
        s.completions + " OF " + s.passes + " PASSES!",
        "SOMEBODY COVER",
        "SOMEBODY!",
      ]);
    if (s.longest >= 30)
      lines.push([
        team + " BROKE OFF A",
        Math.round(s.longest) + "-YARD PLAY!",
        "I GOT TIRED",
        "JUST WATCHING.",
      ]);
  }
  if (a + b === 0)
    return [
      "ZERO TO ZERO",
      "AT THE HALF.",
      "HAS ANYONE TRIED",
      "THE END ZONE?",
    ];
  if (Math.abs(a - b) >= 21)
    lines.push([
      club(+(b > a)).abbr + " LEADS BY",
      Math.abs(a - b) + " POINTS!",
      "IS IT TOO EARLY",
      "TO START THE BUS?",
    ]);
  if (lines.length) return lines[pick(lines.length)];
  if (a === b)
    return [
      "ALL TIED UP AT",
      a + " APIECE!",
      "GOOD THING WE KEPT",
      "THE SECOND HALF.",
    ];
  const lead = Math.abs(a - b);
  return [
    club(+(b > a)).abbr + " LEADS BY",
    lead + (lead === 1 ? " POINT!" : " POINTS!"),
    ...(lead <= 8
      ? ["BLINK AND YOU MIGHT", "MISS THE LEAD CHANGE."]
      : ["TIME TO DUST OFF", "THE TRICK PLAYS."]),
  ];
}
function toastDuration() {
  if (g.conversionGroup) return 153;
  if (g.stopGroup) return g.stopGroup.turnover ? 153 : 120;
  if (celebrationHold() || g.firstDown || !g.carrier || g.injury?.pending ||
      ["TOUCHDOWN!", "SAFETY!", "SACK!", "TURNOVER ON DOWNS"].includes(g.msg))
    return resultFrames + celebrationHold();
  if (g.pickReturn || g.recoveredAt != null || Math.abs(g.carrier.x-g.snapX) >= 200)
    return 105;
  return Math.max(60, g.passBounce?.length || 0);
}
function resultDuration() {
  return Math.max(toastDuration(), g.age + boothHold());
}
function celebrationHold() {
  if (g.stopGroup) return g.stopGroup.turnover ? 100 : 62;
  return g.offenseCelebration ? celebrationFrames : g.impact?.celebration ? defenseCelebrationFrames : 0;
}
function proceed() {
  if (g.injury?.pending) {
    g.injury.pending = false;
    held.clear();
    phase("injury");
    return;
  }
  let next = g.next;
  const expired = g.time <= 0 && g.msg !== "TOUCHDOWN!";
  if (g.q === 5 || (g.q === 4 && expired)) {
    if (g.score[0] !== g.score[1]) {
      g.series[Number(g.score[1] > g.score[0])]++;
      if (g.rival) finishRival();
      else onGameFinished?.(g);
      phase("final");
      tone("start");
      return;
    }
    if (g.q === 5) return next();
  }
  if (expired) {
    g.points.forEach((scores, i) => {
      scores[g.q - 1] =
        g.score[i] - scores.slice(0, g.q - 1).reduce((a, b) => a + b, 0);
    });
    g.q++;
    g.time = g.q === 5 ? 0 : g.period;
    if (g.q === 3) next = () => kick(0, "kickoff");
    if (g.q === 5) next = () => kick(1, "kickoff");
    g.next = next;
    // The quarter counter already points at the upcoming period.
    g.sideline = g.q === 2 || g.q === 4;
    phase("break");
    if (g.q === 3) {
      held.clear();
      g.halfShow = { confetti: !!pick(2), line: halftimeLine() };
      tone("flyover");
    }
    return;
  }
  next();
}
function showQuarterStats() {
  if (mode !== "break" || !g.sideline) return;
  g.sideline = false;
  g.age = 0;
  held.clear();
}
function step() {
  ticks++;
  if (mode === "matching" && !overlay) return advanceSearch();
  if (overlay || !g || mode === "menu" || mode === "list") return;
  if (g.intro && mode === "kick") { g.intro--; return; }
  g.frame++;
  advanceRandom();
  g.age++;
  switch (mode) {
    case "call":
      // Advance in real seconds only while the player is deciding. A page
      // change and the CPU’s automatic selection both leave the clock running.
      if (g.clockRunoff > 0 && !g.waiting && g.calls[0] < 0 && g.q !== 5) {
        // Protect the last displayed second only while choosing a play.
        // Never add time if a live play ended with a fraction of a second.
        const protect = g.score[g.off] <= g.score[1 - g.off];
        if (protect && g.time <= 60) g.clockRunoff = 0;
        else {
          g.clockRunoff--;
          advanceGameClock(1);
        }
        if (g.time <= 0) {
          g.next = call;
          proceed();
          break;
        }
      }
      if (g.rival) {
        if (g.age === g.lockAt) tone("tap");
        if (g.waiting && g.age >= g.advanceAt) {
          const { i, kind } = g.waiting;
          g.waiting = null;
          held.clear();
          if (kind) kick(i, kind);
          else lineup();
          break;
        }
      }
      keys.forEach((pad, i) => {
        if (g.callWait[i])
          g.callWait[i] = pad.some((k) => held.has(k))
            ? releaseTicks
            : g.callWait[i] - 1;
      });
      break;
    case "kick":
      g.meter = 1 - Math.abs(1 - (g.age % 100) / 50);
      if (!playing(g.kicker) && g.age > 68) launch();
      break;
    case "airKick":
      if (goalKick()) {
        if (g.age === goalContact) tone("kick");
        if (g.age >= postStart + postFrames) land();
      } else advanceKick();
      break;
    case "ready":
      beforeSnap();
      if (g.snapAt != null && g.age >= g.snapAt) snap();
      break;
    case "live":
      live();
      break;
    case "dead":
      if (g.offenseCelebration === "spike") {
        if (g.age === 45) tone("ground");
        if (g.age === 66) tone("bounce");
      }
      if (g.passBounce?.[g.age]?.touch === 1) tone("ground");
      if (g.passBounce?.[g.age]?.touch === 2) tone("bounce");
      if (g.age >= resultDuration()) proceed();
      break;
    case "injury":
      if (g.age >= injuryFrames) proceed();
      break;
    case "break":
      if (g.sideline) {
        if (g.age >= sidelineFrames) showQuarterStats();
        break;
      }
      if (g.q === 3 && g.age === fanCue)
        tone(g.halfShow.confetti ? "goodCrowd" : "popcorn");
      if (g.age >= (g.q === 3 ? halfFrames : 221 + extraFrames)) g.next();
      break;
  }
  observePlay?.(false);
}
