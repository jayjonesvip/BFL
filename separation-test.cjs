const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  BFL_DATA = require("./data.cjs");
function tone() {}
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");
function test() {
  // Isolate the outside fly on Shotgun XY Bomb, with help and pressure removed.
  function rep(side, wr, db, coverage, throwAt) {
    let seed = 127;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    newGame();
    drive(side, coord(20, side));
    club(side).book[7] = 15;
    g.calls = side ? [coverage, 7] : [7, coverage];
    lineup();
    snap();
    const r = g.actors[3],
      d = defenders().find((a) => a.mark === 3);
    for (const [a, ms] of [
      [r, wr],
      [d, db],
    ]) {
      a.p = { ...a.p, ms };
      a.max = sprintCap(a.p, a.def);
      a.start = 5;
      a.rp = 8;
    }
    for (const a of defenders()) if (a !== d) a.fall = 1000;
    const depth = () => (dir(side) * (r.x - g.snapX)) / 8;
    const lead = () => (dir(side) * (r.x - d.x)) / 8;
    g.chosen = -1;
    // Use the same drop and release in either direction.
    g.open = true;
    g.carrier = g.qb;
    g.exchange = 0;
    g.qb.route = [];
    g.target = g.targets.indexOf(r);
    for (let n = 0; n < 450 && depth() < throwAt; n++) step();
    assert(depth() >= throwAt);
    const gap = lead();
    throwBall();
    for (let n = 0; n < 15 && !g.flight; n++) {
      // Isolate speed from QB accuracy. The next tick adds 131 before aimPass.
      if (g.release === 5) g.random[0] = 120;
      step();
    }
    assert(g.flight && g.flight.a === r);
    let late;
    while (g.flight && !g.flight.tip) {
      late = lead();
      step();
    }
    return [gap, late].map((x) => Math.round(10 * x) / 10);
  }
  for (const side of [0, 1])
    for (const coverage of [0, 1, 7]) {
      const fast = rep(side, 9, 3, coverage, 25),
        even = rep(side, 6, 6, coverage, 25),
        slow = rep(side, 3, 9, coverage, 25);
      console.log({ side, coverage, fast, even, slow });
      assert(fast[0] > 3 && fast[1] > 3);
      assert(even[0] < 1.5 && slow[0] < 1.5);
    }
}
