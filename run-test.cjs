// Exercise every run against every defensive call, mirrored on both sides.
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  BFL_DATA = require("./data.cjs");
function tone() {}
// Mirror scripted inputs for the physics tests only.
let scripted = true;
eval(
  fs
    .readFileSync("engine.js", "utf8")
    .replace(
      "const playing = (i) => i === 0,",
      "const playing = (i) => i === 0 || scripted,",
    ) +
    "\nkeys.push(keys[0]);" +
    "\n(" +
    test.toString() +
    ")()",
);
function test() {
  const stats = Array.from({ length: 2 }, () => ({
    runs: 0,
    yards: 0,
    lead: 0,
    holes: 0,
    losses: 0,
    drive: 0,
  }));
  let blitzes = 0,
    stops = 0;
  // Rotate the teams independently of the run so each drafted line faces
  // every defensive call with all eight runs, in both directions.
  const rotations = playSlots.run.length;
  for (let n = 0; n < 1024 * rotations; n++) {
    let seed = n * 400313 + 119;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    let i = (n >> 8) % 2,
      slot = playSlots.run[n % 8], id = (n + Math.floor(n / 1024)) % 32,
      d = (n >> 5) % 8 + ((n >> 9) % 2) * 8;
    scripted = true;
    selected = [(id + 3 * d) % 32, (id + 13 + d * 2) % 32];
    newGame();
    drive(i, 240 + 320 * i);
    g.calls[i] = slot;
    g.calls[1 - i] = d;
    lineup();
    g.chosen = -1;
    while (mode === "ready" && g.age < 80) step();
    snap();
    const c = g.runner,
      s = dir(i),
      spot = g.spot,
      { lead, gap } = g.runPlan;
    assert(
      lead &&
        lead !== g.runner &&
        lead !== g.snapTo &&
        !lead.route.some(([cmd]) => cmd === "give" || cmd === "pitch"),
    );
    let downfield = false,
      opened = false,
      crossed = false,
      pushed = false;
    const seen = new Map();
    let fumbleSpot;
    const blitz = g.blitz;
    while (mode === "live") {
      const depth = (c.x - spot) * s;
      held = new Set([keys[i][i ? 1 : 2]]);
      if (depth < -1 && Math.abs(c.y - gap) > 2)
        held.add(keys[i][c.y < gap ? 3 : 0]);
      step();
      if (g.loose) {
        // The original blocking plan ends here. Finish the scramble and return
        // separately so a changed offense isn't measured as the running line.
        fumbleSpot = c.x;
        assert.equal(g.runPlan, null);
        while (mode === "live" && g.live < 1600) {
          held = new Set([g.off ? "ArrowLeft" : "ArrowRight"]);
          step();
        }
        assert(g.recoveredAt != null || g.loose);
        break;
      }
      assert(!g.carrier.partner && !c.partner);
      const front = [...offPlayers().slice(5), lead];
      const marks = front.map((a) => a.focus).filter(Boolean);
      assert.equal(new Set(marks).size, marks.length);
      for (const a of front) {
        const b = a.partner;
        if (!b) continue;
        assert(b.def && b.partner === a && a.lock === b.lock && a.lock > 0);
        if (seen.get(a)?.b !== b) {
          assert(overlap(a, b, 8, 6) && canBlock(a, b), "block before contact");
          seen.set(a, { b, y: b.y });
        }
        if (a === lead && s * (a.x - spot) > 8 && s * (a.x - c.x) > 3)
          downfield = true;
        if (a.k >= 5 && (b.y - seen.get(a).y) * a.seal > 3) pushed = true;
      }
      if (!crossed && g.open && (c.x - spot) * s >= -6) {
        crossed = true;
        opened = !defenders().some(
          (a) =>
            !a.fall &&
            !a.lock &&
            Math.abs(a.y - c.y) < 10 &&
            (a.x - c.x) * s >= -6 &&
            (a.x - c.x) * s < 20,
        );
      }
    }
    assert(mode === "dead" && g.live < 1600);
    const yards = (((fumbleSpot ?? g.carrier.x) - spot) * s) / 8;
    if (blitz) {
      blitzes++;
      if (yards < 0) stops++;
      continue;
    }
    const t = stats[i];
    t.runs++;
    t.yards += yards;
    t.lead += downfield;
    t.holes += opened;
    t.drive += pushed;
    t.losses += yards < 0;
  }
  for (const t of stats) {
    console.log(
      "Run blocking",
      t.runs,
      "runs",
      t.holes,
      "clear lanes",
      t.lead,
      "lead blocks beyond a yard",
      t.losses,
      "losses",
      (t.yards / t.runs).toFixed(2),
      "yards per run",
    );
    assert(
      t.runs === 448 * rotations &&
        t.drive > t.runs * 0.9 &&
        t.holes > t.runs * 0.7 &&
        t.lead > t.runs * 0.5,
    );
    assert(t.losses > 0 && t.losses < t.runs * 0.25);
  }
  assert(blitzes === 128 * rotations && stops > blitzes * 0.6);
  console.log(blitzes, "blitzes tested,", stops, "stops behind the line");
  kick(1, "kickoff");
  assert(!g.runPlan);
  drive(0, 400);
  g.calls = [4, 6];
  lineup();
  snap();
  assert(!g.runPlan && g.pass);
}
