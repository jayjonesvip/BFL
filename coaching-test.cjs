const fs = require("fs"),
  assert = require("node:assert/strict"),
  BFL_DATA = require("./data.cjs");
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");
function tone() {}
function test() {
  let seed = 123;
  gameRandom = () =>
    ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const results = {},
    profiles = new Set();
  for (const [i, t] of teams.entries()) {
    selected = [(i + 1) % teams.length, i];
    newGame();
    const c = t.coach;
    profiles.add(c.attack + "/" + c.coverage);
    assert(c.fronts.every((id) => defenseSlots.run.includes(id)));
    assert(c.shells.every((id) => defenseSlots.pass.includes(id)));
    for (const tier of [0, 4]) {
      g.road = tier ? { tier } : null;
      g.spot = 400;
      function sample(down, need, trend = []) {
        g.down = down;
        g.line = 400 + need * 8;
        g.recentSnaps = trend;
        const attack = new Set(),
          defense = new Set();
        let pass = 0,
          cover = 0,
          deep = 0,
          blitz = 0;
        const n = 5000;
        for (let j = 0; j < n; j++) {
          g.off = 1;
          const a = cityOffense(need);
          g.off = 0;
          const d = autoCoverage();
          attack.add(a);
          defense.add(d);
          pass += playSlots.pass.includes(a);
          cover += defenseSlots.pass.includes(d);
          deep += [14, 15].includes(a);
          blitz += d === 7;
        }
        if (down === 1 && !trend.length && g.q === 1) {
          assert.equal(attack.size, 16);
          assert.equal(defense.size, 16);
        }
        return [pass, cover, deep, blitz].map((v) => Math.round((v * 100) / n));
      }
      const normal = sample(1, 10),
        long = sample(3, 12),
        short = sample(3, 1);
      assert(long[0] > short[0] + 35 && long[1] > short[1] + 40, t.abbr);
      assert(sample(1, 10, Array(8).fill(true))[1] > normal[1] + 12);
      g.q = 4;
      g.time = 1500;
      g.score = [14, 7];
      assert(sample(1, 10)[0] >= 82);
      g.q = 1;
      g.score = [0, 0];
      g.time = 18000;
      if (!tier) results[t.abbr] = { normal, long, short };
    }
  }
  assert.equal(profiles.size, 32);
  console.log(results.TUC, results.AKR);
  assert(results.TUC.normal[0] > results.AKR.normal[0] + 35);
  assert(results.TUC.normal[2] > results.AKR.normal[2] + 12);
  assert(results.TUC.normal[3] > results.AKR.normal[3] + 6);
}
