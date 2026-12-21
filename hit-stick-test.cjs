const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const url =
  process.argv.find((a) => a.startsWith("https://")) ||
  require("node:url").pathToFileURL(require("node:path").resolve("index.html"))
    .href;
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const ev = (s) => page.evaluate(s);
    const tap = (key) =>
      page.locator('#fire [data-key="Key' + key + '"]').tap({ timeout: 3000 });
    await page.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
    });
    await page.goto(url);
    await page.click("#startBtn");
    await ev("document.fonts.ready");
    await ev("newGame();render()");
    await page.setViewportSize({ width: 844, height: 390 });
    await ev("drive(1,400);g.calls=[2,1];lineup();render()");
    await tap("X");
    await tap("Z");
    assert.equal(await ev("g.chosen"), 6);
    await ev("snap();render()");
    assert.deepEqual(await ev("fireButtons.map(b=>b.dataset.action)"), [
      "DIVE",
      "HIT STICK",
    ]);
    if (process.argv.includes("--preview"))
      await page.screenshot({ path: "../../outputs/BFL-Hit-Stick.png" });
    await tap("Z");
    assert.ok(await ev("defenders()[6].wind"));
    await ev(`window.stageHit=(x=384)=>{
      newGame();drive(1,400);g.calls=[2,1];lineup();snap();
      Object.assign(g,{live:75,carrier:g.runner,runPlan:null,open:true,completed:true,exchange:0,transfer:null,injuryAt:0});
      for(const a of g.actors)a.fall=a===g.carrier?0:120;
      Object.assign(g.carrier,{x:400,y:80});
      window.hitter=defenders()[g.chosen];
      Object.assign(hitter,{x,y:80,fall:0});
      render();
    };stageHit()`);
    const reactions = await ev(`(() => {
      const rand = gameRandom, out = [];
      try {
        for (const kind of ["truck", "hit", "both", "fumble"]) {
          stageHit(394);
          gameRandom = () => kind === "fumble" ? 0 : .99;
          if (kind !== "hit") beginCarryMove("truck", heading(-1, 0));
          if (kind !== "truck") startHitStick(hitter);
          contacts(offPlayers(), defenders());
          const c = g.carrier;
          const frames = [];
          for (let j = 0; j <= 30; j += 5) {
            const p = tacklePose(c), q = tacklePose(hitter);
            frames.push([p?.pose, q?.pose, Math.sign(p?.x || 0), Math.sign(q?.x || 0)]);
            ticks += 5;
          }
          out.push([mode, !!g.loose, c.x, frames]);
        }
      } finally {gameRandom = rand; stageHit();}
      return out;
    })()`);
    const fall = [90,91,92,93,94,95,47];
    for (const [i, [mode, loose, x, frames]] of reactions.entries()) {
      assert.equal(mode, i === 0 || i === 3 ? "live" : "dead");
      assert.equal(loose, i === 3);
      assert.equal(x, 400);
      if (i !== 0) assert.deepEqual(frames.map(f=>f[0]), fall);
      if (i !== 1) assert.deepEqual(frames.map(f=>f[1]), fall);
      if (i >= 2) assert.deepEqual(frames[2].slice(2), [1,-1]);
    }
    assert.deepEqual(await ev(`(() => {
      const results = [];
      for (const sign of [-1, 1]) {
        const d = { dive: 8, leap: heading(sign, 0), x: 0, y: 0 };
        const c = { x: sign * 13, y: 0, dx: sign, dy: 0 };
        results.push(diveContact(c, d), diveContact({...c,y:7}, d),
          diveContact({...c,x:sign*15}, d), diveContact(c, {...d,dive:0}),
          diveContact(c, {...d,leap:heading(-sign,0)}));
      }
      hitter.dive = 40;
      hitter.leap = 0;
      defense(hitter, hitter.k);
      for (let t = 0; t < 60; t++) {
        if ([0,44,55].includes(t)) results.push(poseIndex(hitter,false,false,0));
        updateContacts(offPlayers(), defenders());
      }
      results.push(hitter.fall, hitter.diveRecovery);
      stageHit();
      return results;
    })()`), [true,false,false,false,false,true,false,false,false,false,47,43,42,0,false]);
    await tap("X");
    assert.ok(await ev("g.hitStick?.player===hitter"));
    await tap("Z");
    assert.equal(await ev("hitter.wind"), 0);
    await ev(`{
      const rand=Math.random;
      Math.random=()=>0.99;
      try {for(let n=0;n<14 && mode==="live";n++)step()} finally {Math.random=rand}
      render()
    }`);
    assert.deepEqual(
      await ev(
        "[mode,g.stopper===hitter.p,!!g.impact?.hard,!!g.grab,g.hitStick]",
      ),
      ["dead", true, true, false, null],
    );
    assert.equal(await ev("g.playerStats[0][hitter.p.num].tackles"), 1);
    await ev(
      'replay.open();replay.key("Home");replay.key("ArrowRight");replay.draw()',
    );
    assert.ok(
      await ev(
        'document.querySelector("#events").textContent.includes("Hit stick")',
      ),
    );
    await ev('replay.key("Escape");stageHit(330)');
    await tap("X");
    await ev(`window.blocker=k=>Object.assign(offPlayers()[k],{fall:0,x:hitter.x+4,y:hitter.y,hp:hitter.hp,cut:false});
      clash(blocker(6),hitter)`);
    assert.ok(
      await ev("g.hitStick?.beatBlock && offPlayers()[6].fall && tacklePose(offPlayers()[6])?.stagger && !hitter.lock"),
    );
    await ev("clash(blocker(7),hitter)");
    assert.ok(await ev("!g.hitStick && hitter.lock && !offPlayers()[7].fall"));
    await ev("stageHit(320)");
    await page.keyboard.down("ArrowUp");
    await tap("X");
    await page.keyboard.up("ArrowUp");
    await ev("for(let n=0;n<14;n++)step();render()");
    assert.deepEqual(await ev("[!!g.hitStick,hitter.y<80,hitter.fall]"), [
      false,
      true,
      18,
    ]);
    await tap("X");
    assert.equal(await ev("g.hitStick"), null);
    await ev("for(let n=0;n<18;n++)step();render()");
    assert.deepEqual(await ev("defenseActions(hitter)"), ["", "DIVE"]);
    await tap("X");
    assert.equal(await ev("g.hitStick"), null);
    await tap("Z");
    assert.ok(await ev("hitter.wind"), "Z can dive while X cools down");
    await ev("hitter.wind=0;g.live=g.hitReady;render()");
    await tap("X");
    assert.ok(await ev("g.hitStick?.player===hitter"));
    await ev("startFumble(hitter);render()");
    assert.equal(await ev("g.hitStick"), null);
    assert.deepEqual(errors, []);
    console.log(
      "Touch defense, hit stick, replay, blocker limit, recovery and fumble passed.",
    );
  } finally {
    await browser.close();
  }
})();
