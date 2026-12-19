const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  BFL_DATA = require("./data.cjs");
function tone() {}
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");
function test() {
  // Leave the default coverage player stationary so coverage can't depend on
  // perfect user pursuit. Vary power, punt spot and all 32 receiving clubs.
  for (const kind of ["kickoff", "punt"]) {
    let n = 0,
      td = 0,
      long = 0;
    for (let j = 0; j < 512; j++) {
      let seed = j * 139801 + 1234567;
      gameRandom = () =>
        ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      selected = [j % 32, ((j % 32) + 5 + Math.floor(j / 32)) % 32];
      held.clear();
      newGame();
      g.spot = coord(20 + (j % 26), 0);
      kick(0, kind);
      launchAt(0.52 + (j % 24) * 0.02);
      while (mode === "airKick") step();
      if (mode !== "live") continue;
      n++;
      const runner = g.carrier,
        start = runner.x;
      while (mode === "live" && !g.loose) {
        assert(g.live < 1300);
        step();
      }
      if (start - runner.x >= 320) long++;
      if (mode === "dead" && g.msg === "TOUCHDOWN!") td++;
    }
    console.log(kind, { n, long, td });
    assert(n > 400 && td / n < 0.02 && long / n < 0.06 && long > td && td > 0);
  }
}
