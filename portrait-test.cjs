const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await page.goto(
      require("node:url").pathToFileURL(
        require("node:path").resolve("index.html"),
      ).href,
    );
    await page.click("#startBtn");
    const ev = (code) => page.evaluate(code);
    await ev("document.fonts.ready");
    await ev("render()");
    const visibleNav = () =>
      page
        .locator("nav button:visible,nav select:visible")
        .evaluateAll((elements) => elements.map((el) => el.id));
    assert.deepEqual(await visibleNav(), ["homeBtn", "help", "music"]);
    const tapMenu = async (x, y) => {
      const field = await page.locator("canvas").boundingBox();
      const [w, h] = await ev("[viewWidth(),viewHeight()]");
      await page.touchscreen.tap(
        field.x + (field.width * x) / w,
        field.y + (field.height * y) / h,
      );
    };
    const art = page.locator("#matchup-art img");
    await page.waitForFunction(
      () => document.querySelector("#matchup-art img").naturalWidth === 256,
      null,
      { polling: 40, timeout: 3000 },
    );
    const imageKey = () => art.evaluate((img) => img.src);
    const initial = await imageKey();
    for (const [i, x] of [
      [0, 87],
      [1, 265],
    ]) {
      for (const y of [100, 162, 183]) {
        await tapMenu(x, y);
        assert.deepEqual(await ev("[mode,side]"), ["list", i]);
        await tapMenu(315, 241);
        assert.equal(await ev("mode"), "menu");
      }
      const team = await ev("selected[" + i + "]");
      await tapMenu(x + 55, 86);
      assert.equal(await ev("mode"), "menu");
      assert.notEqual(await ev("selected[" + i + "]"), team);
      assert.notEqual(await imageKey(), initial);
      await tapMenu(x - 55, 86);
      assert.equal(await ev("selected[" + i + "]"), team);
    }
    await tapMenu(87, 183);
    await tapMenu(28, 46);
    assert.deepEqual(await ev("[mode,selected[0]]"), ["menu", 0]);
    const beforeSwap = await imageKey();
    await tapMenu(165, 240);
    assert.notEqual(await imageKey(), beforeSwap);
    await tapMenu(165, 240);
    const notice = page.locator("#rotate");
    async function rotate(width, height) {
      await page.setViewportSize({ width, height });
      await ev("render()");
      await page.waitForFunction(
        () => !wideField && rotationNotice.open === needsRotation(),
        null, { polling: 40, timeout: 2500 },
      );
    }
    await ev("selected=[11,24];render()");
    await tapMenu(175, 212);
    assert(await notice.isVisible());
    assert(await ev("g.frame===0 && mode==='kick' && !overlay"));
    await page.keyboard.press("Escape");
    await page.keyboard.press("Enter");
    assert(await notice.isVisible());
    assert(await ev("frame(200);g.frame===0 && !overlay"));
    await page.tap("#rotate-back");
    assert(await ev("!g && mode==='menu' && !rotationNotice.open"));
    await tapMenu(175, 212);
    await rotate(844, 390);
    assert(await ev("mode==='kick' && !overlay && !rotationNotice.open"));
    await ev("drive(0,320);g.calls=[1,6];lineup();render()");
    assert.equal(await art.isVisible(), false);
    assert.deepEqual(await visibleNav(), ["pause"]);
    const totals = () => ev(
      "Array.from(document.querySelectorAll('#game-stats tbody tr'), row => Array.from(row.cells, c => c.textContent))",
    );
    assert.deepEqual(await totals(), [["LV", "0", "0", "0"], ["SF", "0", "0", "0"]]);
    const frame = await ev("g.frame");
    await page.tap("#pause");
    assert.deepEqual(await ev("step();[overlay,g.frame]"), ["pause", frame]);
    assert.deepEqual(await visibleNav(), ["pause"]);
    const soundOn = await ev("sound");
    await tapMenu(195, 133);
    assert.equal(await ev("sound"), !soundOn);
    await tapMenu(100, 133);
    assert.equal(await ev("overlay"), "help");
    await tapMenu(149, 199);
    assert.equal(await ev("overlay"), "pause");
    await tapMenu(149, 95);
    assert.equal(await ev("overlay"), "");
    const client = await page.context().newCDPSession(page);
    const touch = (type, ...touchPoints) =>
      client.send("Input.dispatchTouchEvent", { type, touchPoints });
    const center = async (selector, id) => {
      const r = await page.locator(selector).boundingBox();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, id };
    };
    const dir = await center('[data-key="ArrowRight"]', 1),
      up = await center('[data-key="ArrowUp"]', 1);
    const x = await center('[data-key="KeyX"]', 2);
    await touch("touchStart", dir);
    await touch("touchMove", { ...dir, y: up.y });
    await page.waitForFunction("vector(0)[1]===-1", null, {
      polling: 20,
      timeout: 1200,
    });
    assert.deepEqual(await ev("vector(0)"), [1, -1]);
    await touch("touchStart", { ...dir, y: up.y }, x);
    assert.deepEqual(await ev("[mode,vector(0),held.has('KeyX')]"), [
      "live",
      [1, -1],
      true,
    ]);
    await touch("touchEnd", x);
    await touch("touchMove", up);
    await page.waitForFunction("vector(0)[0]===0", null, {
      polling: 20,
      timeout: 1200,
    });
    assert.deepEqual(await ev("[vector(0),held.has('KeyX')]"), [
      [0, -1],
      false,
    ]);
    await touch("touchStart", up, await center('[data-key="KeyZ"]', 3));
    assert.deepEqual(await ev("[vector(0),held.has('KeyZ')]"), [[0, -1], true]);
    await touch("touchCancel");
    assert.equal(await ev("held.size"), 0);
    await ev(
      "for(let i=0;i<20;i++)step();endOfPlay(340,'');for(let i=0;i<134&&mode==='dead';i++)step();render()",
    );
    assert.equal(await ev("replay.available()"), true);
    await page.tap("#pause");
    await tapMenu(149, 148);
    assert.equal(await ev("overlay"), "replay");
    assert.equal(await page.locator("#game-stats").isVisible(), false);
    const replayBox = await page.locator("#review").boundingBox();
    const replayField = await page.locator("canvas").boundingBox();
    assert(replayBox.y >= replayField.y + replayField.height);
    assert(replayBox.y + replayBox.height <= 390);
    await page.tap("#replay-exit");
    await ev(`
      newGame();
      drive(0,320);g.calls=[1,1];lineup();snap();endOfPlay(360,"");
      drive(1,400);g.calls=[1,5];lineup();snap();g.thrown=true;
      completePass(g.targets[0]);endOfPlay(280,"");
      drive(1,400);g.calls=[1,5];lineup();snap();endOfPlay(432,"SACK!");
      drive(0,320);g.calls=[5,1];lineup();snap();interception(defenders()[0]);
      endOfPlay(200,"");render();
    `);
    assert.deepEqual(await totals(), [["LV", "5", "0", "1"], ["SF", "0", "11", "0"]]);
    await ev("newGame();drive(0,320);render()");
    assert.deepEqual(await totals(), [["LV", "0", "0", "0"], ["SF", "0", "0", "0"]]);
    for (const [width, height] of [
      [568,320], [600,360], [667,375], [714,392], [844,390], [1024,768],
    ]) {
      await rotate(width, height);
      const bounds = (selector) => page.locator(selector).boundingBox();
      const field = await bounds("canvas");
      const pad = await bounds("#cross");
      const gear = await bounds("#pause");
      const top = await bounds('#fire [data-key="KeyX"]');
      const bottom = await bounds('#fire [data-key="KeyZ"]');
      assert(!(await page.locator("#game-stats").isVisible()));
      assert(Math.abs(field.width / field.height - 4 / 3) < 0.002);
      assert(Math.abs(field.x * 2 + field.width - width) < 1);
      assert(Math.abs(field.y * 2 + field.height - height) < 1);
      assert(pad.x >= 0 && pad.x + pad.width < field.x);
      const left = await bounds('#cross [data-key="ArrowLeft"]');
      const right = await bounds('#cross [data-key="ArrowRight"]');
      const gap = field.x - 6 - (right.x + right.width);
      assert(gap >= 8 && Math.abs(gap - left.x) < 1);
      assert(right.x + right.width <= pad.x + pad.width - 3);
      assert(top.x > field.x + field.width && top.x === bottom.x);
      assert(gear.y + gear.height < top.y && top.y + top.height < bottom.y);
      assert(bottom.y + bottom.height + 24 < height);
      assert.equal(await ev("viewWidth()"), 298);
      assert(await ev("document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight"));
    }
    await ev('g.calls=[1,1];lineup();snap();step();render();held.add("KeyX")');
    const at = await ev("g.frame");
    await rotate(390, 844);
    assert(await notice.isVisible());
    assert(!(await page.locator("canvas").isVisible()));
    await page.keyboard.press("Escape");
    await page.keyboard.press("Enter");
    assert(await notice.isVisible());
    assert.deepEqual(await ev("frame(400);[g.frame, held.size, overlay]"), [at, 0, "pause"]);
    await rotate(844, 390);
    assert(!(await notice.isVisible()));
    assert.equal(await ev("overlay"), "pause");
    await tapMenu(149, 95);
    assert.deepEqual(await ev("step();[overlay,g.frame]"), ["", at + 1]);
    assert.equal(await ev("viewWidth()"), 298);
    await ev("goMenu();render()");
    assert(await notice.isVisible());
    await rotate(390,844);
    assert(await ev("!rotationNotice.open && mode==='menu' && !g"));
    assert.equal(await ev('localStorage.getItem("bfl.field")'), null);
    assert.deepEqual(errors, []);
    console.log(
      "Portrait menus, landscape gameplay, diagonal steering, simultaneous actions, cancellation and rotation passed",
    );
  } finally {
    await browser.close();
  }
})();
