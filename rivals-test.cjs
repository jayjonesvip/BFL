const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1000, height: 780 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
      let seed = 4451;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    });
    await p.goto(
      process.argv[2]?.startsWith("https")
        ? process.argv[2]
        : require("url").pathToFileURL(require("path").resolve("index.html"))
            .href,
    );
    await p.click("#startBtn");
    const ev = (s) => p.evaluate(s),
      key = (k) => p.keyboard.press(k);
    const pic = async (n) => {
      await ev("render()");
      if (process.argv.includes("--preview"))
        await p
          .locator("canvas")
          .screenshot({ path: "../rival-" + n + ".png" });
    };
    await ev("document.fonts.ready");
    await pic("menu");
    await ev("findRival();render()");
    assert.equal(await ev("mode"), "matching");
    await key("Escape");
    assert.equal(await ev("mode"), "menu");
    await ev("findRival();render()");
    assert(await ev("search.found>=180&&search.found<=540"));
    await ev("for(let i=0;i<125;i++)step()");
    await pic("search");
    await ev("while(search.age<search.found+110)step()");
    await pic("profile");
    await ev("while(mode==='matching')step()");
    assert(await ev("g.rival && mode==='kick' && selected[0]!==selected[1]"));
    await ev("drive(0,200)");
    await pic("calls");
    await key("2");
    await key("2");
    await key("1");
    await key("p");
    assert(await ev("mode==='call' && g.waiting && g.calls[0]===5"));
    await pic("wait");
    await ev("while(g.age<g.lockAt)step()");
    await pic("locked");
    await ev("for(let i=0;i<24;i++)step()");
    assert.equal(await ev("mode"), "ready");
    await pic("field");
    await ev("wideField=false;drive(1,540);for(let i=0;i<190;i++)step()");
    await pic("defense");
    await key("2");
    await key("4");
    await ev("for(let i=0;i<24;i++)step()");
    assert(await ev("mode==='ready' && g.coverage===2"));
    await ev(
      "drive(0,200);g.down=4;call();press('KeyP')",
    );
    assert(await ev("g.waiting?.kind==='punt' && g.advanceAt===g.lockAt+24"));
    await ev("for(let i=0, n=g.advanceAt; i<n; i++)step()");
    assert(await ev("mode==='kick' && g.kind==='punt'"));
    const results = await ev(`rivalStyles.map(style=>{
 g.rival.style=style;drive(1,400);let passes=0,blitz=0;
 for(let n=0;n<1000;n++){if(playSlots.pass.includes(rivalOffense(10)))passes++;if(autoCoverage()===7)blitz++}
 g.down=4;g.line=384;call();
 const fourth=g.waiting?.kind||'go';
 return [style.name,passes,blitz,fourth]})`);
    console.log(results);
    assert(
      results[0][1] > 700 &&
        results[1][1] < 320 &&
        results[2][2] > 500 &&
        results[3][3] === "punt" &&
        results[4][3] === "go",
    );
    await ev("while(mode==='call'&&g.age<350)step()");
    assert.equal(await ev("mode"), "kick");
    const handle = await ev("g.rival.handle");
    await ev("g.score=[7,0];g.q=4;g.time=0;dead('END',call);proceed();press('Enter')");
    await pic("final");
    assert.deepEqual(await ev("simRecord"), [1, 0]);
    await key("Enter");
    assert.equal(await ev("g.rival.handle"), handle);
    await ev("g.score=[0,7];g.q=4;g.time=0;dead('END',call);proceed();press('Enter')");
    await key("n");
    assert.equal(await ev("mode"), "matching");
    await key("Escape");
    await key("Enter");
    assert.equal(await ev("g.rival"), null);
    await p.reload();
    await p.click("#startBtn");
    assert.deepEqual(await ev("simRecord"), [1, 1]);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
