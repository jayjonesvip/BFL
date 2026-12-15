const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  BFL_DATA = require("./data.cjs");
function tone() {}
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");
function test() {
  let seed = 1337;
  Math.random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (const k of [0, 1]) {
    for (const power of [0, 0.1, 0.18, 0.2, 0.38, 0.4]) {
      let wins = 0,
        returns = 0;
      for (let n = 0; n < (power < 0.2 ? 100 : 1); n++) {
        selected = [n % 32, (n + 11) % 32];
        newGame();
        kick(k, "kickoff");
        const start = g.spot;
        launchAt(power);
        const b = g.kickBall;
        assert.equal(
          b.style,
          power < 0.2 ? "ONSIDE" : power < 0.4 ? "SQUIB" : "DEEP",
        );
        let frames = 0;
        while (mode === "airKick") {
          assert(!g.carrier);
          step();
          assert(++frames < 180);
          if ((b.x - start) * dir(k) < 80) assert.equal(mode, "airKick");
        }
        if (power < 0.2) {
          assert((b.x - start) * dir(k) >= 80 && b.z <= 5);
          assert.equal(g.carrier.i, g.off);
          if (g.off === k) {
            wins++;
            assert.equal(mode, "dead");
            proceed();
            assert.equal(mode, "call");
            assert.equal(g.off, k);
            assert.equal(g.down, 1);
            assert(Math.abs(g.spot - b.x) <= 4);
          } else {
            returns++;
            assert.equal(mode, "live");
            assert(g.returning);
            for (let j = 0; j < 30 && mode === "live"; j++) step();
          }
        } else if (power < 0.4) {
          assert.equal(b.hop, 5);
          assert.equal(mode, "live");
          assert.equal(g.off, 1 - k);
          assert((g.spot - start) * dir(k) < 46 * 8);
        }
      }
      if (power < 0.2) {
        assert(wins > 0 && returns > 0);
        console.log({ k, power, wins, returns });
      }
    }
  }
}
