const fs = require("fs"),
  BFL_DATA = require("./data.cjs");
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");
function test() {
  function tone() {}
  let count = {},
    scores = 0,
    comps = 0,
    att = 0,
    phases = 0;
  for (let n = 0; n < teams.length; n++) {
    selected = [n, (n + teams.length / 2) % teams.length];

    quarters = 1;
    newGame();
    for (let i = 0; i < 55000 && mode !== "final"; i++) {
      if (mode === "kick" && playing(g.kicker)) {
        g.meter = g.kind === "kickoff" ? 0.9 : 0.5;
        launch();
      }
      if (mode === "call") {
        let o = g.off;
        choose(o, pick(8));
        choose(1 - o, pick(8));
      }
      if (mode === "ready" && playing(g.off)) snap();
      if (mode === "live") {
        if (g.actors.length !== 22) throw Error("actors");
        if (g.pass && g.live === 49 && playing(g.off)) throwBall();
        if (g.grab && g.live % 6 === 0 && playing(g.off)) g.grab.power++;
        held = new Set(["ArrowRight"]);
      }
      if (mode === "dead") {
        let m = g.msg.split(" ")[0];
        if (!/[0-9]/.test(m)) count[m] = (count[m] || 0) + 1;
        phases++;
        proceed();
      }
      if (mode === "break") g.next();
      step();
      if (
        !Number.isFinite(g.spot) ||
        !Number.isFinite(g.cam) ||
        g.actors.some((a) => !Number.isFinite(a.x + a.y))
      )
        throw Error("bad coordinates " + n + " " + mode);
    }
    if (mode !== "final") throw Error(mode + " " + g.time + " " + g.q);
    scores += g.score[0] + g.score[1];
    comps += g.stats[0].completions + g.stats[1].completions;
    att += g.stats[0].passes + g.stats[1].passes;
  }
  console.log({ phases, count, scores, comps, att });
}
function tone() {}
