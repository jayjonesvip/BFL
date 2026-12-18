const fs = require("node:fs"),
  assert = require("node:assert/strict");
const BFL_DATA = require("./data.cjs");
function tone() {}
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");
function test() {
  // Hold the CPU quarterback in the pocket for the same throw timing on both sides.
  cpuPass = () => {};
  let seed = 37;
  Math.random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function setup(side, id = 54) {
    selected = [11, 24];
    newGame();
    drive(side, 400);
    const slot = id >> 3;
    club(side).book[slot] = id;
    g.calls[side] = slot;
    g.calls[1 - side] = 1;
    lineup();
    snap();
    Object.assign(g, { open: true, carrier: g.qb, exchange: 0, chosen: -1 });
    g.qb.route = [];
    g.qb.x = g.snapX - dir(side) * 45;
    for (const d of defenders()) d.fall = 2000;
    return g.targets.find((a) => a.k === 2);
  }
  function stepMany(n) {
    for (let j = 0; j < n; j++) step();
    assert.equal(mode, "live");
  }
  function coverWith(a) {
    const d = defenders()[6];
    Object.assign(d, {
      x: a.x + dir(g.off) * 5,
      y: a.y,
      fall: 0,
      mark: a.k,
      duty: { role: "man" },
    });
    return d;
  }
  for (const side of [0, 1]) {
    let a = setup(side);
    stepMany(180);
    assert(a.drill);
    const origin = { x: a.x, y: a.y };
    stepMany(270);
    assert.equal(dist(a, origin), 0, "open target holds after the final wait");
    const d = coverWith(a);
    for (let j = 0; j < 20 && !a.drill.goal; j++) step();
    const goal = a.drill.goal;
    assert(goal && dist(goal, origin) >= 24 && dist(goal, origin) <= 48.01);
    d.fall = 1000;
    stepMany(105);
    assert(dist(a, goal) < 1.6);
    assert(dist(a, origin) >= 24 && dist(a, origin) <= 48.01);
    assert(!a.drill.goal, "settles again when free");
    for (const sign of [-1, 1]) {
      a = setup(side);
      stepMany(170);
      const y = a.y;
      g.qb.y = g.hash + sign * 46;
      stepMany(25);
      assert(
        (a.y - y) * sign > 2 && (a.y - y) * sign < 18,
        "gradual rollout response",
      );
      stepMany(76);
      assert(Math.abs(a.y - y - sign * 34) < 2);
      // A fly keeps going while shading toward a rollout.
      setup(side, 56);
      const fly = g.actors[sign === 1 ? 3 : 4];
      const start = fly.y;
      g.qb.y = g.hash + sign * 42;
      stepMany(120);
      assert((fly.x - g.snapX) * dir(side) > 65);
      assert((fly.y - start) * sign > 8);
    }
    // At the back corner of either end zone, break inward and stay in bounds.
    a = setup(side);
    stepMany(180);
    Object.assign(a, { x: coord(108, side), y: 6 });
    a.drill = { x: a.x, y: a.y, read: g.live };
    coverWith(a);
    stepMany(1);
    assert(a.drill.goal && a.drill.goal.y > 6);
    assert(
      yard(a.drill.goal.x, side) >= 100 && yard(a.drill.goal.x, side) < 110,
    );
    // Screens and delayed patterns must finish before any improvisation.
    setup(side, 38);
    const screen = g.actors[1];
    stepMany(36);
    assert.equal(screen.task, "wait");
    assert(!screen.drill);
    stepMany(325);
    assert(screen.drill);
    // On a moving throw, never lead an accurate pass beyond the break.
    for (const remaining of [6, 32]) {
      a = setup(side);
      stepMany(180);
      const marker = coverWith(a);
      for (let j = 0; j < 20 && !a.drill.goal; j++) step();
      marker.fall = 2000;
      const spot = a.drill.goal;
      assert(spot);
      for (let j = 0; j < 110 && a.drill.goal && dist(a, spot) > remaining; j++)
        step();
      g.target = g.targets.indexOf(a);
      const atThrow = { x: a.x, y: a.y };
      throwBall();
      assert(g.aim.moving);
      g.qb.y += 23;
      for (let j = 0; j < 12 && !g.flight; j++) {
        if (g.release === 5) g.random[0] = 120;
        step();
      }
      const f = g.flight;
      assert(f && f.a === a);
      assert(Math.hypot(f.toX - atThrow.x, f.toY - atThrow.y) > 2);
      assert(
        Math.hypot(f.toX - atThrow.x, f.toY - atThrow.y) <=
          dist(spot, atThrow) + 1.5,
      );
      for (let i = 0; i < 130 && g.flight; i++) {
        if (f.n + 1 === f.t) g.random[2] = 238;
        step();
      }
      assert(
        g.completed && g.carrier === a,
        "drifting receiver catches in stride",
      );
    }
    a = setup(side);
    stepMany(180);
    const marker = coverWith(a);
    for (let j = 0; j < 20 && !a.drill.goal; j++) step();
    assert(a.drill.goal);
    g.qb.x = g.snapX + dir(side) * 2;
    step();
    assert(g.scramble && !g.pass);
    assert(g.targets.every((r) => !r.drill && r.task === "screen"));
    marker.x = a.x + 4 * dir(side);
    marker.y = a.y;
    step();
    assert.equal(a.partner, marker);
  }
  console.log(
    "Scramble drill passed in both directions, including delayed screens, both rollouts, catches and downfield blocking.",
  );
}
