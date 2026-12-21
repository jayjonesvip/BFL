const fs = require("node:fs");
const assert = require("node:assert/strict");
const BFL_DATA = require("./data.cjs");
function tone() {}
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");

function test() {
  for (const off of [0, 1]) {
    const sign = dir(off);
    function setup(gap, speed, lateral = 0) {
      newGame();
      drive(off, 400);
      g.calls = [1, 1];
      lineup();
      snap();
      g.live = 80;
      g.random[0] = 0;
      g.completed = true;
      g.transfer = null;
      const c = g.carrier, d = defenders()[0];
      Object.assign(c, {x:400, y:80, dx:sign * speed, dy:lateral, near:[d]});
      Object.assign(d, {x:400 - sign * gap, y:80, decision:0, choice:0});
      chase(d, true);
      return {c,d};
    }
    for (const [gap,speed] of [[24,0.75],[18,1],[14,1.2],[7,1]]) {
      const {d} = setup(gap, speed);
      assert(!d.wind && d.dx * sign > 0, "Stay on feet and pursue");
    }
    assert(!setup(13,0.8,0.45).d.wind, "Runner cutting out of the dive lane");
    assert(setup(13,0.8,0.9).d.wind, "Crossing dive");
    assert(setup(-20,1).d.wind, "Head-on dive");
    const manual = setup(24,1).d;
    dive(manual);
    assert.equal(manual.wind, 7, "Manual dive remains available");
    for (const [gap,speed] of [[15,0.6],[14,1],[11,1.2]]) {
      const {c,d} = setup(gap,speed);
      assert.equal(d.wind, 7);
      let hit = false;
      for (let n=1; n<=17; n++) {
        g.live++;
        c.x += c.dx;
        defense(d,d.k);
        if (d.dive && diveContact(c,d)) { hit = true; break; }
      }
      assert(hit, "Reach the runner in the first ten dive frames");
    }
  }
  console.log("Mirrored pursuits, runner speeds, cutbacks, head-on and manual dives passed.");
}
