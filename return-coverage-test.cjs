const fs = require("node:fs");
const assert = require("node:assert/strict");
const BFL_DATA = require("./data.cjs");
function tone() {}
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");

function test() {
  // Mirror the coverage unit. On player kicks, steer a different defender
  // so both the free safety and specialist remain under CPU control.
  for (const kind of ["kickoff", "punt"]) {
    for (const kicker of [0, 1]) {
      selected = [3, 15];
      newGame();
      g.spot = coord(30, kicker);
      kick(kicker, kind);
      launchAt(0.75);
      while (mode === "airKick") step();
      assert.equal(mode, "live");
      g.chosen = 3;
      held = new Set(["ArrowDown"]);
      const unit = defenders();
      // Fix depth to isolate pursuit from speed differences during flight.
      unit[returnSafetySlot].x = g.carrier.x - dir(kicker) * 165;
      const initial = unit.map((d) => ({ x: d.x, y: d.y }));
      step();
      const forward = (d) => (d.x - initial[d.k].x) * dir(kicker);
      for (const slot of [returnSafetySlot, kickSlot]) {
        assert.equal(unit[slot].x, initial[slot].x);
        assert.equal(typeof unit[slot].readLow, "boolean");
      }
      for (const slot of [0, unitSize - 1]) assert(forward(unit[slot]) > 0);
      if (kicker === 0) assert(unit[3].y > initial[3].y);
      held.clear();
    }
  }
  // Repeat the same late cut with each of the 32 clubs against CPU kicks.
  for (const kind of ["kickoff", "punt"]) {
    let returns = 0,
      scores = 0,
      big = 0,
      trucks = 0,
      yards = 0;
    for (let j = 0; j < 512; j++) {
      let seed = 1234567 + j * 139801;
      gameRandom = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      held.clear();
      selected = [j % 32, ((j % 32) + 1 + Math.floor(j / 32)) % 32];
      newGame();
      if (kind === "punt") g.spot = coord(20 + (j % 26), 1);
      kick(1, kind);
      launch();
      while (mode === "airKick") step();
      if (mode !== "live") continue;
      returns++;
      const runner = g.carrier,
        start = runner.x,
        coverage = defenders();
      while (mode === "live" && !g.loose && g.recoveredAt == null) {
        const t = g.live;
        assert(t < 1400);
        held = new Set(["ArrowRight"]);
        if (t >= 65 && t < 155) held.add(j % 2 ? "ArrowUp" : "ArrowDown");
        if (g.grab && t % 10 === 0) g.grab.power++;
        if (
          canCarryMove() &&
          coverage.some((d) => !d.lock && !d.fall && dist(d, runner) < 15)
        )
          startCarryMove("truck");
        step();
        if (g.truckHit?.t === ticks) trucks++;
      }
      const gain = (runner.x - start) / 8;
      yards += gain;
      if (gain > 40) big++;
      if (mode === "dead" && g.msg === "TOUCHDOWN!") scores++;
    }
    console.log(kind, {
      returns,
      scores,
      big,
      trucks,
      average: yards / returns,
    });
    assert(returns > 300 && scores > 0 && scores / returns < 0.02 && big / returns < 0.06);
    assert(big > scores && trucks > 0 && yards / returns > 15);
  }
}
