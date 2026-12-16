const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } }),
      errors = [],
      ev = (s) => p.evaluate(s);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Browser Football League.html"),
      ).href,
    );
    await p.click("#startBtn");
    await ev("document.fonts.ready");
    await p.keyboard.press("Enter");
    await p.setViewportSize({ width: 844, height: 390 });
    const run =
      "newGame();drive(0,400);g.calls=[1,1];lineup();snap();g.live=75;g.carrier=g.runner;g.runPlan=null;g.open=true;g.completed=true;g.exchange=0;g.transfer=null;for(let a of g.actors){a.fall=a===g.carrier?0:120;}Object.assign(g.carrier,{x:400,y:80});render();";
    const testKey = async (code) => p.keyboard.press(code);
    await ev(run);
    await testKey("z");
    assert.equal(await ev("g.carryMove.kind"), "dive");
    await ev("for(let j=0;j<15;j++)step();render()");
    assert.deepEqual(await ev("[mode,g.down,g.spot]"), ["dead", 2, 424]);
    await ev(run + "g.carrier.x=790");
    await testKey("z");
    await ev("for(let j=0;j<9;j++)step();render()");
    assert.equal(await ev("g.score[0]"), 6);
    await ev(run + "Object.assign(defenders()[4],{x:408,y:80,fall:0});");
    await testKey("x");
    await ev("step();render()");
    assert.ok(await ev("!!g.truckHit&&defenders()[4].fall>0&&mode==='live'"));
    await testKey("x");
    assert.equal(await ev("g.carryMove"), null);
    await ev(
      run +
        "Object.assign(defenders()[4],{x:396,y:81,fall:0});Math.random=()=>.99;",
    );
    await testKey("x");
    await ev("step();render()");
    assert.equal(await ev("mode"), "dead");
    await ev(run + "g.grab={a:defenders()[1],power:0};");
    await testKey("x");
    assert.equal(await ev("g.grab.power"), 1);
    await ev("newGame();launchAt(.55);while(mode==='airKick')step();render()");
    await p.setViewportSize({ width: 830, height: 640 });
    await p.locator('#pad [data-key="KeyX"]').tap({ timeout: 2000 });
    assert.equal(await ev("g.carryMove?.kind"), "truck");
    await ev(
      "newGame();drive(0,400);g.calls=[0,2];lineup();snap();held.add('ArrowRight');for(let i=0;i<130&&mode==='live'&&!canCarryMove();i++)step();",
    );
    await testKey("z");
    assert.equal(await ev("g.carryMove?.kind"), "dive");
    assert.deepEqual(errors, []);
    console.log(
      "Runner keys, handoff, dive distance, TD, front and rear collisions, cooldown, grapple and kick return passed",
    );
  } finally {
    await b.close();
  }
})();
