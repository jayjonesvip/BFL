const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage();
    const ev = (s) => p.evaluate(s);
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(
      process.argv[2]?.startsWith("https")
        ? process.argv[2]
        : require("url").pathToFileURL(require("path").resolve("index.html"))
            .href,
    );
    await p.click("#startBtn");
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await p.locator("#lineups, #lineup-panel").count(), 0);
    await ev(
      `window.setupTest=(i)=>{newGame();drive(i,400);g.calls=[4,4];lineup();snap();g.injuryAt=1;g.carrier=g.qb;g.carrier.x=400;g.pass=true;}`,
    );
    for (let i of [0, 1]) {
      await ev(
        `setupTest(${i});g.q=4;g.time=0;dead("END",call);proceed();render();`,
      );
      assert.deepEqual(await ev("[mode,g.q,g.time]"), ["break", 5, 0]);
      await ev("g.next();render()");
      assert.equal(await ev("g.kicker"), 1);
      for (const kind of ["td", "safety", "fg", "miss"]) {
        await ev(`setupTest(${i});g.q=5;g.time=0;g.injuryAt=0;`);
        if (kind === "td" || kind === "safety")
          await ev(
            `endOfPlay(coord(${kind === "td" ? 101 : -1},g.off),"");proceed();render()`,
          );
        else
          await ev(
            `g.spot=coord(89,g.off);kick(g.off,"fg");launchAt(${kind === "fg" ? 0.5 : 0});land();proceed();render()`,
          );
        const win = kind === "safety" ? 1 - i : i;
        if (kind === "miss")
          assert.deepEqual(await ev("[mode,g.q,g.off]"), ["call", 5, 1 - i]);
        else
          assert.deepEqual(
            await ev("[mode,g.series[" + win + "],g.score[" + win + "]]"),
            ["final", 1, { td: 6, safety: 2, fg: 3 }[kind]],
          );
      }
      for (const r of [0, 2, 3, 6, 7, 10]) {
        await ev(
          `setupTest(${i});g.carrier=g.actors.find(a=>a.i===g.off&&a.r===${r});g.carrier.y=${i ? 42 : 112}; g.carrier.x=400; checkInjury(g.carrier); endOfPlay(400,"");proceed();render()`,
        );
        assert.equal(await ev("mode"), "injury");
        await ev("for(let n=0;n<60;n++)step();render()");
        if (!i && !r && process.argv.includes("--preview"))
          require("fs").writeFileSync(
            "../injury.png",
            Buffer.from(await ev("canvas.toDataURL().split(',')[1]"), "base64"),
          );
        await ev("for(let n=0;n<224;n++){step();if(n%30===0)render()}");
        assert(
          await ev(
            `mode==="call" && person(g.off,${r})===g.injury.backup && g.injury.starter!==g.injury.backup`,
          ),
        );
        await ev("g.calls=[4,4];lineup();render()");
        assert(
          await ev(
            `g.actors.some(a=>a.p===g.injury.backup&&a.i===g.off)&&!g.actors.some(a=>a.p===g.injury.starter&&a.i===g.off)`,
          ),
        );
        await ev("newGame()");
        assert(
          await ev(`!g.injury && person(${i},${r})===club(${i}).players[${r}]`),
        );
      }
      await ev(
        `setupTest(${i});for(const a of g.actors)if(a.def||a.r>=12)checkInjury(a); for(let r of [1,4,5,8,9,11])checkInjury({i:g.off,r,p:person(g.off,r),x:400})`,
      );
      assert.equal(await ev("g.injury"), null);
      await ev("tackle(defenders()[0]);for(let n=0;n<134;n++)step();render()");
      assert.equal(await ev("mode"), "injury");
    }
    console.log(
      "Sudden death scoring, missed kicks, receiving first, injury animation, substitutions, eligibility and rematches passed",
    );
  } finally {
    await b.close();
  }
})();
