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
        require("path").resolve("BFL - Bigtime Football League.html"),
      ).href,
    );
    await p.click("#startBtn");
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
    await p.keyboard.press("2");
    await p.keyboard.press("5");
    await photo("field");
    await photo("action", "snap();for(let n=0;n<44;n++)step()");
    await photo(
      "fg",
      "drive(0,650);kick(0,'fg');g.meter=.5;launch();for(let n=0;n<105;n++)step()",
    );
    await photo("good", "for(let n=0;n<104;n++)step()");
    assert.equal(await ev("g.score[0]"), 3);
    await photo(
      "miss",
      "drive(1,150);kick(1,'fg');launchAt(.99);for(let n=0;n<214;n++)step()",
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
        "teams.every(t=>t.players.every(p=>p.name&&p.role&&p.pick)&&new Set(t.pool.map(p=>p.num)).size===t.pool.length)",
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
    await p.click("#homeBtn");
    await p.click("#prefBtn");
    await p.selectOption("#viewtype","classic");
    await p.click("#music-close");
    await p.click("#startBtn");
    await p.keyboard.press("Enter");
    await p.evaluate(() => {
      drive(0, 200);
      render();
    });
    await p.keyboard.press("1");
    await p.keyboard.press("1");
    await photo("classic");
    assert.equal(await ev("viewWidth()"), 298);
    await ev("goMenu()");
    await p.evaluate(() => {
      // Check every kit and pose, including mirrored two-digit jerseys.
      for (let team = 0; team < teams.length; team++) {
        selected = [team, (team + 1) % teams.length];
        for (const swap of [false, true]) {
          reverseKits = swap;
          const kit = club(0).uniforms[uniformSide(0)];
          const ink = playerPalette(kit).ink;
          for (let pose = 0; pose < 160; pose++) {
            const sprite = uniformSprite(pose, 0, 27, swap);
            const image = sprite.getContext("2d").getImageData(0, 0, 48, 40);
            const pixels = new Uint32Array(image.data.buffer);
            if (
              sprite.width !== 48 ||
              sprite.height !== 40 ||
              pixels.filter(Boolean).length < 180
            )
              throw Error("Invalid sprite " + [team, swap, pose]);
            const diagonal = pose >= 12 && pose < 24;
            if (diagonal) {
              const [x, y] = art.crests[pose];
              const mark = runningCrests[club(0).legacy];
              const accent = club(0).legacy === "KC" ? 0xffcd39 : parseInt(kit[1].slice(1), 16);
              for (let v = 0; v < 4; v++)
                for (let u = 0; u < 7; u++) {
                  if (!(mark[v] & (64 >> u))) continue;
                  const at = ((y + v) * 48 + x + u) * 4;
                  const [r, g, b, a] = image.data.subarray(at, at + 4);
                  if (a !== 255 || ((r << 16) | (g << 8) | b) !== accent)
                    throw Error("Missing helmet crest " + [team, swap, pose]);
                }
            }
            if (diagonal || pose === 0 || pose === 6 || pose === 42) {
              let cells = 0;
              for (let i = 0; i < 1920; i++) {
                const cell = art.recipes[playerPixels[pose * 1920 + i]]?.[0];
                if (!cell) continue;
                cells++;
                const col = (cell - 1) % 7,
                  row = Math.floor((cell - 1) / 7);
                const x = swap ? 6 - col : col;
                if (
                  ["1110111", "0010001", "1110001", "1000010", "1110010"][row][
                    x
                  ] === "1" &&
                  pixels[i] !== ink
                )
                  throw Error("Missing jersey pixel");
              }
              // An arm can cross the chest on the near sideline cut.
              const minimum = pose >= 18 && pose < 24 ? 28 : 35;
              if (cells < minimum) throw Error("Clipped jersey " + pose);
            }
          }
        }
      }
    });
    await ev(`(() => {
      for(let i=160;i<192;i++){
        if(!playerPixels.subarray(i*1920,(i+1)*1920).some(Boolean)) throw Error("Empty effect "+i);
      }
    })()`);
    console.log("All 160 poses across 64 uniforms and 32 effect cells passed");
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
