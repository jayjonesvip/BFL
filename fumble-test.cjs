const fs = require("fs"),
  assert = require("node:assert/strict"),
  BFL_DATA = require("./data.cjs");
function test() {
  function tone() {}
  let seed = 237;
  Math.random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function setup(i) {
    newGame();
    drive(i, 400);
    g.calls = [1, 1];
    lineup();
    snap();
    g.live = 80;
    g.carrier = g.actors[1];
    Object.assign(g.carrier, { x: 410, y: 80 });
    startFumble(defenders()[1]);
    assert.equal(g.stats[i].turnovers, 0);
  }
  for (let i of [0, 1])
    for (let lost of [false, true]) {
      const next = lost ? 1 - i : i;
      setup(i);
      const winner = (lost ? defenders() : offPlayers())[2];
      for (const a of g.actors) if (a !== winner) a.fall = 150;
      winner.x = 410;
      winner.y = 80;
      for (let n = 0; n < 100 && g.loose; n++) step();
      assert.equal(g.carrier, winner);
      assert.equal(mode, "live");
      assert.equal(g.off, next);
      assert.equal(g.fumbleReturn, lost);
      assert.equal(g.stats[i].turnovers, +lost);
      assert.equal(g.stats[i].rushing, lost ? dir(i) : 0);
      const start = winner.x;
      held.add("ArrowRight");
      for (let n = 0; n < 20; n++) step();
      assert.ok(dir(next) * (winner.x - start) > 0, "advance after recovery");
      assert.equal(mode, "live");
      winner.x = coord(101, next);
      step();
      assert.equal(g.score[next], 6);
      assert.equal(g.stats[next].rushing, lost ? 0 : 50);
      proceed();
      assert.equal(g.kind, "pat");
      assert.equal(g.kicker, next);
      assert.equal(g.fumbleReturn, false);
    }
  setup(0);
  Object.assign(g.loose, { x: 435, y: 161, vy: 1 });
  step();
  assert.equal(mode, "dead");
  assert.equal(g.stats[0].turnovers, 0);
  assert.equal(g.spot, 408);
  setup(0);
  Object.assign(g.loose, { x: 820, y: 161, vy: 1 });
  step();
  assert.equal(g.msg, "TOUCHBACK");
  proceed();
  assert.equal(g.off, 1);
  setup(0);
  Object.assign(g.loose, { x: 879, y: 159, hops: 4, z: 0 });
  for (let k = 0; k < 2000 && g.loose; k++) step();
  assert.ok(!g.loose, "corner stalled");
  setup(0);
  g.down = 4;
  const r = offPlayers()[2];
  r.x = 420;
  recoverFumble(r);
  endOfPlay(r.x, "");
  assert.equal(g.msg, "TURNOVER ON DOWNS");
  console.log(
    "Fumble recoveries, advances and touchdowns both ways, fourth down, boundaries and touchback passed",
  );
}
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");
function tone() {}
