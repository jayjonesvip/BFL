const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  BFL_DATA = require("./data.cjs");
function tone() {}
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");
function test() {
  function setup(kind) {
    held.clear();
    selected = [3, 11];
    newGame();
    if (kind) {
      g.spot = 240;
      kick(0, kind);
      launchAt(0.75);
      while (mode === "airKick") step();
    } else {
      drive(1, 400);
      g.calls = [0, playSlots.run[0]];
      lineup();
      snap();
      Object.assign(g, {
        carrier: g.runner,
        transfer: null,
        pass: false,
        open: true,
        completed: true,
      });
    }
    Object.assign(g, { live: 90, exchange: 0, line: 320, chosen: -1 });
    const a = g.carrier;
    Object.assign(a, { x: 400, y: 80, fall: 0 });
    for (const d of defenders())
      Object.assign(d, { x: 250, y: 80, fall: 0, lock: 0 });
    defenders()[0].x = 390;
    gameRandom = () => 0;
    return a;
  }
  for (const kind of [null, "punt", "kickoff"]) {
    const a = setup(kind);
    offense(a);
    assert.equal(g.carryMove.kind, "truck");
    assert.equal(g.carryMove.n, 1);
    assert.equal(g.truckReady, 155);
    g.carryMove = null;
    g.live = 154;
    cpuCarryDecision(a);
    assert(!g.carryMove);
    g.live = 155;
    cpuCarryDecision(a);
    assert.equal(g.carryMove.kind, "truck");
  }
  for (const goal of [false, true]) {
    const a = setup();
    a.x = goal ? 16 : 336;
    defenders()[0].x = a.x - 10;
    g.down = 3;
    offense(a);
    assert.equal(g.carryMove.kind, "dive");
    assert(a.dx < 0);
  }
  let a = setup();
  defenders()[1].x = 385;
  offense(a);
  assert(!g.carryMove);
  a = setup();
  a.x = 336;
  defenders()[0].x = 350;
  offense(a);
  assert(!g.carryMove);
  a = setup();
  g.grab = {};
  cpuCarryDecision(a);
  assert(!g.carryMove);
  function sample(hp, ms, qb = false) {
    const a = setup();
    a.p = { ...a.p, hp, ms };
    if (qb) g.qb = a;
    let count = 0;
    for (let i = 0; i < 100; i++) {
      gameRandom = () => i / 100;
      g.truckReady = 0;
      g.carryMove = null;
      a.nextMoveRead = 0;
      cpuCarryDecision(a);
      if (g.carryMove) count++;
    }
    return count;
  }
  const strong = sample(9, 7),
    normal = sample(6, 7),
    fast = sample(6, 10),
    qb = sample(6, 7, true);
  assert(strong > normal && normal > fast && fast > qb && strong < 100);
  console.log("CPU truck attempts per 100 isolated approaches", {
    strong,
    normal,
    fast,
    qb,
  });
}
