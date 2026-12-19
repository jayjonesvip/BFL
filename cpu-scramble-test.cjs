const fs = require("node:fs"), assert = require("node:assert/strict");
const BFL_DATA = require("./data.cjs");
function tone() {}
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");

function test() {
  function setup(j, speed) {
    let seed = 321 + j * 223123;
    gameRandom = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    selected = [(j * 3) % 32, (j * 7 + 5) % 32];
    newGame();
    drive(1, 400);
    g.calls = [(j >> 3) % 16, playSlots.pass[j % 8]];
    lineup();
    g.chosen = -1;
    snap();
    const a = g.qb;
    a.p = { ...a.p, ms: speed };
    a.max = sprintCap(a.p, false);
    return a;
  }

  const a = setup(0, 8);
  g.carrier = a;
  g.transfer = null;
  g.open = true;
  const def = defenders();
  for (const d of def) d.x = a.x - 100;
  assert.equal(cpuPressure(a), false);
  assert.ok(!a.pressureRead);
  Object.assign(def[0], { x: a.x - 20, y: a.y });
  g.targets.forEach((r, i) => {
    Object.assign(r, { x: a.x - 64, y: 20 + i * 32 });
    Object.assign(def[i + 1], { x: r.x, y: r.y });
  });
  def[1].x -= 50;
  g.target = 1;
  assert.ok(cpuPressure(a) && g.release && !a.rollout);
  assert.equal(g.target, 0);

  function sample(speed) {
    let attempts = 0, runs = 0, passes = 0, sacks = 0;
    for (let j = 0; j < 1024; j++) {
      const qb = setup(j, speed);
      for (let t = 0; t < 370 && mode === "live" && !g.thrown && !g.scramble; t++) step();
      assert.ok(mode !== "live" || g.thrown || g.scramble);
      if (qb.rollout) {
        attempts++;
        if (g.thrown) passes++;
      }
      if (g.scramble) {
        assert.ok(!g.pass && g.completed && g.carrier === qb);
        runs++;
      }
      if (mode === "dead" && g.msg === "SACK!") sacks++;
    }
    assert.ok(runs && passes && sacks);
    return { attempts, runs, passes, sacks };
  }
  const slow = sample(2), fast = sample(8);
  assert.ok(fast.attempts > slow.attempts && fast.runs > slow.runs);
  console.log({ slow, fast });
}
