// Eight pass calls across 32 teams in both directions against every defensive call.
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
  function setup(n) {
    let seed = n * 400313 + 119;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const i = (n >> 8) % 2,
      slot = playSlots.pass[n % 8], id = n % 32,
      d = (n >> 5) % 8 + (n >> 9) * 8;
    scripted = true;
    held.clear();
    selected = [(id + 3 * d) % 32, (id + 13 + d * 2) % 32];
    newGame();
    drive(i, 400);
    g.calls[i] = slot;
    g.calls[1 - i] = d;
    lineup();
    // Both QBs use scripted inputs. All defenders remain AI controlled.
    g.chosen = -1;
    while (mode === "ready" && g.age < 80) step();
    snap();
  }
  const stats = Array.from({ length: 2 }, () => ({
    calls: 0,
    arc: 0,
    throws: 0,
    blitzStops: 0,
    pickups: 0,
    drive: 0,
  }));
  for (let n = 0; n < 1024; n++) {
    setup(n);
    const result = stats[g.off],
      s = dir(g.off),
      line = offPlayers().slice(5);
    const positions = new Map(),
      matchups = new Map();
    let pushed = false,
      pickup = false;
    while (mode === "live" && g.live < 320 && !g.thrown) {
      if (g.live === 200) throwBall();
      step();
      assert(!g.qb.partner && g.targets.every((a) => !a.partner));
      const blocks = line
        .filter((a) => !a.lock && !a.fall && a.focus)
        .map((a) => a.focus);
      assert.equal(new Set(blocks).size, blocks.length);
      for (const o of line) {
        const d = o.partner;
        if (!d) continue;
        assert(d.partner === o && o.lock === d.lock && !d.fall && !o.fall);
        if (matchups.get(o) !== d) {
          if (matchups.has(o)) pickup = true;
          assert(overlap(o, d, 8, 6) && canBlock(o, d));
          matchups.set(o, d);
          positions.set(o, d.y);
        }
        if (o.k !== 6 && (d.y - positions.get(o)) * (o.k === 5 ? -1 : 1) > 4)
          pushed = true;
      }
      if (!g.blitz && g.live === 80) {
        const [lt, center, rt] = line.map((a) => s * (a.x - g.qb.x));
        if (
          center > lt + 5 &&
          center > rt + 5 &&
          Math.min(lt, rt) > 0 &&
          line[0].y < g.hash - 15 &&
          line[2].y > g.hash + 15
        )
          result.arc++;
      }
    }
    if (g.thrown) assert(!passPocket() && g.stats[g.off].passes === 1);
    if (g.blitz) {
      if (!g.thrown) result.blitzStops++;
      continue;
    }
    result.calls++;
    result.throws += g.thrown;
    result.pickups += pickup;
    result.drive += pushed;
  }
  console.log("200-frame throw attempts and 80-frame pocket checks", stats);
  for (const t of stats) {
    assert.equal(t.calls, 448);
    assert(
      t.arc > t.calls * 0.8 && t.throws > t.calls * 0.8 && t.throws < t.calls,
    );
    assert(t.blitzStops >= 20 && t.pickups > 0 && t.drive > t.calls * 0.5);
  }
  // Hold the ball deliberately so quick CPU decisions don't mask long blocks.
  const pockets = Array.from({ length: 2 }, () => ({
    calls: 0, at2: 0, at3: 0, at4: 0, at5: 0, at7: 0,
  }));
  for (let n = 0; n < 1024; n++) {
    setup(n);
    const t = pockets[g.off];
    if (g.blitz) continue;
    t.calls++;
    for (const seconds of [2, 3, 4, 5, 7]) {
      while (mode === "live" && g.pass && !g.thrown && g.live < seconds * 60) step();
      if (mode !== "live" || !g.pass || g.thrown) break;
      t["at" + seconds]++;
    }
  }
  console.log("Standard rush, QB still holding the ball", pockets);
  for (const t of pockets) {
    assert.equal(t.calls, 448);
    assert(t.at2 > .9 * t.calls && t.at3 > .8 * t.calls);
    assert(t.at4 > .35 * t.calls && t.at4 < .7 * t.calls);
    assert(t.at5 < .25 * t.calls && t.at7 < .01 * t.calls);
  }
  // A quarterback can still step up, cross the line, and become a runner.
  for (const i of [0, 1]) {
    setup(28 + i * 256);
    for (const d of defenders()) d.fall = 500;
    held.add(i ? "ArrowLeft" : "ArrowRight");
    while (mode === "live" && g.pass && g.live < 220) step();
    assert(g.broken && !passPocket() && g.carrier === g.qb);
  }
  // A player-controlled rusher can engage, fight through and get free.
  setup(28);
  const o = offPlayers()[6],
    d = defenders()[1];
  g.chosen = d.k;
  d.hp = o.hp;
  d.x = o.x + 5;
  d.y = o.y;
  step();
  assert.equal(o.partner, d);
  shed(d);
  shed(d);
  for (let i = 0; i < 65; i++) step();
  assert(!d.lock && !d.fall && o.fall);
}
