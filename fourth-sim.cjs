// Run with node fourth-sim.cjs to recalibrate the fourth-down menu.
const fs = require("node:fs"), BFL_DATA = require("./data.cjs");
function tone() {}
const engine = fs.readFileSync("engine.js", "utf8");
const human = "const playing = (i) => i === 0,";
if (!engine.includes(human)) throw Error("Check CPU control override");
eval(engine.replace(human, "const playing = (i) => false,") + "\n(" + sample.toString() + ")()");

function sample() {
  let seed = 48921;
  gameRandom = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  quarters = 5;
  for (const need of [1,2,3,4,5,6,7,8,9,10,12,15,20,25,30,40,50,65,75]) {
    let attempts = 0, success = 0;
    // All ordered matchups once per distance. Force a scrimmage play, never a kick.
    for (let j = 0; j < 31; j++) for (let i = 0; i < 32; i++) {
      selected = [i, (i + 1 + (j * 7) % 31) % 32];
      newGame();
      drive(0, coord(20 + pick(Math.min(60, 81 - need)), 0));
      g.down = 4;
      g.line = g.spot + need * 8;
      g.calls = [cityOffense(need), autoCoverage()];
      lineup();
      snap();
      for (let frame = 0; frame < 3600 && mode === "live"; frame++) step();
      if (mode !== "dead") throw Error(mode);
      attempts++;
      if (!g.returning && g.off === 0 && (g.firstDown || g.msg === "TOUCHDOWN!")) success++;
    }
    console.log(need, success, attempts, (100 * success / attempts).toFixed(1));
  }
}
