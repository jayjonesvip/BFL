const { chromium } = require("playwright-core"),
  fs = require("fs"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 830 } });
    const errors = [];
    p.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Browser Football League.html"),
      ).href,
    );
    const ev = (s) => p.evaluate(s);
    const photo = async (name, code = "") => {
      await ev(code + ";render()");
      if (process.argv.includes("--preview"))
        fs.writeFileSync(
          "../BFL-" + name + ".png",
          Buffer.from(await ev("canvas.toDataURL().split(',')[1]"), "base64"),
        );
    };
    await photo("menu");
    await photo("list", "listOpen(0)");
    await ev("selectTeam(0);render()");
    await p.keyboard.press("Enter");
    await p.evaluate(() => {
      drive(0, 200);
      render();
    });
    await photo("play");
    await p.keyboard.press("5");
    await photo("field");
    await photo("action", "snap();for(let n=0;n<44;n++)step()");
    await photo(
      "fg",
      "drive(0,650);kick(0,'fg');g.meter=.5;launch();for(let n=0;n<105;n++)step()",
    );
    await photo("good", "for(let n=0;n<74;n++)step()");
    assert.equal(await ev("g.score[0]"), 3);
    await photo(
      "miss",
      "drive(1,150);kick(1,'fg');launchAt(.99);for(let n=0;n<184;n++)step()",
    );
    assert.equal(await ev("g.score[1]"), 0);
    await photo(
      "touchdown",
      "newGame();drive(0,200);g.calls=[1,2];lineup();snap();g.carrier.x=800;endOfPlay(800,'');g.age=29",
    );
    await photo("final", "phase('final')");
    assert.equal(await ev("Object.keys(bflScore.songs).length"), 25);
    assert(
      await ev(
        "teams.every(t=>!t.pool.some(p=>p.full||p.name)&&new Set(t.pool.map(p=>p.num)).size===t.pool.length)",
      ),
    );
    assert(
      await ev(
        "teams.length===32 && new Set(teams.map(t=>t.name)).size===32 && teams.every(t=>t.players.length===30&&t.players.every(Boolean))",
      ),
    );
    assert(
      await ev(
        "!BFL_DATA.music&&!BFL_DATA.fieldImage&&!BFL_DATA.kickArt&&!BFL_DATA.logo&&teams.every(t=>!t.helmet&&!t.other)",
      ),
    );
    console.log("BFL roster, colors, branding, scores and cutaways passed");
    await ev("goMenu();render()");
    await p.click("#aspect");
    await p.keyboard.press("Enter");
    await p.evaluate(() => {
      drive(0, 200);
      render();
    });
    await p.keyboard.press("1");
    await photo("classic");
    assert.equal(await ev("viewWidth()"), 298);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
