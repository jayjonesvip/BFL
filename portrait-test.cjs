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
    // The gold down panel reaches the lower-right corner of the field.
    const bottomBar = () => page.evaluate(() => {
      const [r,g,b] = ctx.getImageData(canvas.width - 22, canvas.height - 12, 1, 1).data;
      return r > 245 && g > 195 && g < 220 && b < 100;
    });
    await ev("document.fonts.ready");
    await ev("render()");
    const visibleNav = () =>
      page
        .locator("nav button:visible,nav select:visible")
        .evaluateAll((elements) => elements.map((el) => el.id));
    assert.deepEqual(await visibleNav(), []);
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
    const client = await page.context().newCDPSession(page);
    async function swipe(x, dx) {
      const b = await page.locator("canvas").boundingBox();
      const pos = n => [{x:b.x+(x+n)*b.width/352, y:b.y+b.height*.36}];
      for(const [type,touchPoints] of [["touchStart",pos(0)],["touchMove",pos(dx)],["touchEnd",[]]])
        await client.send("Input.dispatchTouchEvent",{type,touchPoints});
    }
    for (const [i, x] of [
      [0, 87],
      [1, 265],
    ]) {
      for (const y of [100, 162, 183]) {
        await tapMenu(x, y);
        assert.deepEqual(await ev("[mode,side]"), ["list", i]);
        await tapMenu(315, 517);
        assert.equal(await ev("mode"), "menu");
      }
      const team = await ev("selected[" + i + "]");
      await swipe(x,-50);
      assert.equal(await ev("mode"), "menu");
      assert.notEqual(await ev("selected[" + i + "]"), team);
      assert.notEqual(await imageKey(), initial);
      await swipe(x,50);
      assert.equal(await ev("selected[" + i + "]"), team);
    }
    await tapMenu(87, 183);
    await tapMenu(28, 60);
    assert.deepEqual(await ev("[mode,selected[0]]"), ["menu", 4]);
    // Pick cities directly over the Start Game button underneath the list.
    for (const [sideX, cityX, sideIndex, order] of [[87, 130, 0, 13], [265, 215, 1, 14]]) {
      await tapMenu(sideX, 183);
      await tapMenu(cityX, 219);
      assert.deepEqual(await ev(`[mode, !!g, selected[${sideIndex}] === cityOrder[${order}]]`), ["menu", false, true]);
    }
    const beforeSwap = await imageKey();
    await page.tap("#quickOptions");
    await page.tap("#swapBtn");
    await page.tap("#quickDone");
    assert.notEqual(await imageKey(), beforeSwap);
    await page.tap("#quickOptions");
    await page.tap("#swapBtn");
    await page.tap("#quickDone");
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
    assert(!(await notice.isVisible()));
    assert(await ev("g.frame===0 && mode==='kick' && !overlay"));
    await ev("drive(0,320);g.calls=[1,6];lineup();render()");
    for(const [w,h] of [[653,1280],[375,600],[768,1024],[320,568],[390,844]]){
      await rotate(w,h);
      assert(await bottomBar());
      const [field,stats,stick,x,z]=await Promise.all(["canvas","#game-stats","#cross","[data-key=KeyX]","[data-key=KeyZ]"].map(sel=>page.locator(sel).boundingBox()));
      assert(Math.abs(field.width/field.height-4/3)<.002 && field.y===0);
      assert(stats.y>=field.height && stats.y+stats.height<=Math.min(stick.y,x.y));
      assert(stick.x+stick.width<z.x && x.x>z.x && x.y<z.y && z.y+z.height<h);
    }
    await page.tap('[data-key="KeyX"]');
    assert.equal(await ev("mode"),"ready");
    await ev("for(let i=0;i<hikeFrames;i++)step();render()");
    assert.equal(await ev("mode"),"live");
    await ev("drive(1,320);openBook('pass');render()");
    assert(await bottomBar());
    const actions=await page.locator("#playTools button").evaluateAll(buttons=>buttons.map(b=>b.getBoundingClientRect().toJSON()));
    const cards=await page.locator("canvas").boundingBox();
    const stats=await page.locator("#game-stats").boundingBox();
    assert.equal(actions.length,4);
    for(const [i,button] of actions.entries()){
      assert(button.y===actions[0].y && button.height>=44);
      assert(button.y>=cards.y+cards.height && button.y+button.height<=stats.y);
      if(i)assert(actions[i-1].right<button.x);
    }
    await page.tap("#playGuide");
    assert(await page.isVisible("#guide"));
    await page.tap("#closeGuide");
    await ev("newGame();render()");
    await rotate(844, 390);
    assert(await ev("mode==='kick' && !overlay && !rotationNotice.open"));
    await ev("drive(0,320);g.calls=[1,6];lineup();render()");
    assert.equal(await art.isVisible(), false);
    assert.deepEqual(await visibleNav(), []);
    const totals = () => ev(
      "Array.from(document.querySelectorAll('#game-stats tbody tr'), row => Array.from(row.cells, c => c.textContent))",
    );
    assert.deepEqual(await totals(), [["RNO", "0", "0", "0"], ["ABQ", "0", "0", "0"]]);
    assert(!(await page.isVisible("#playTools")));
    await ev("drive(0,320);render()");
    assert(await bottomBar());
    const soundOn = await ev("sound");
    await page.tap("#audio");
    assert.equal(await ev("sound"), !soundOn);
    await page.tap("#playGuide");
    assert(await page.isVisible("#guide"));
    await page.tap("#closeGuide");
    await ev("g.calls=[1,6];lineup();render()");
    const touch = (type, ...touchPoints) =>
      client.send("Input.dispatchTouchEvent", { type, touchPoints });
    const center = async (selector, id) => {
      const r = await page.locator(selector).boundingBox();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, id };
    };
    const dir = await center('[data-key="ArrowRight"]', 1),
      up = await center('[data-key="ArrowUp"]', 1);
    const x = await center('[data-key="KeyX"]', 2);
    const stick = () => ev(`(() => {
      const m = new DOMMatrix(getComputedStyle(cross, "::after").transform);
      return [m.m41, m.m42];
    })()`);
    const neutral = await center("#cross", 1);
    await touch("touchStart", neutral);
    assert.deepEqual(await ev("vector(0)"), [0, 0]);
    await touch("touchEnd");
    await touch("touchStart", dir);
    await touch("touchMove", { ...dir, y: up.y });
    await page.waitForFunction("vector(0)[1]===-1", null, {
      polling: 20,
      timeout: 1200,
    });
    assert.deepEqual(await ev("vector(0)"), [1, -1]);
    const [dx, dy] = await stick();
    assert(dx > 0 && dy < 0 && Math.hypot(dx, dy) < dir.x - neutral.x);
    await touch("touchStart", { ...dir, y: up.y }, x);
    await ev("for(let i=0;i<hikeFrames;i++)step();render()");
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
    assert.deepEqual(await stick(), [0, 0]);
    await ev(
      "for(let i=0;i<20;i++)step();endOfPlay(340,'');for(let i=0;i<134&&mode==='dead';i++)step();render()",
    );
    assert.equal(await ev("replay.available()"), true);
    await page.tap("#lastPlay");
    assert.equal(await ev("overlay"), "replay");
    assert.equal(await page.locator("#game-stats").isVisible(), false);
    const replayBox = await page.locator("#review").boundingBox();
    const replayField = await page.locator("canvas").boundingBox();
    assert(replayBox.y >= replayField.y + replayField.height);
    assert(replayBox.y + replayBox.height <= 390);
    await page.tap("#replay-exit");
    // No controller targets compete with playbook taps.
    await ev("drive(0,320);render()");
    assert.equal(await page.locator("#cross").isVisible(), false);
    assert.equal(await page.locator("#fire").isVisible(), false);
    await tapMenu(244, 100);
    assert.equal(await page.locator("#fire").isVisible(), false);
    assert.deepEqual(await ev("[g.bookPage,held.size]"), ["special", 0]);
    await ev(`
      newGame();
      drive(0,320);g.calls=[1,1];lineup();snap();endOfPlay(360,"");
      drive(1,400);g.calls=[1,5];lineup();snap();g.thrown=true;
      completePass(g.targets[0]);endOfPlay(280,"");
      drive(1,400);g.calls=[1,5];lineup();snap();endOfPlay(432,"SACK!");
      drive(0,320);g.calls=[5,1];lineup();snap();interception(defenders()[0]);
      endOfPlay(200,"");render();
    `);
    assert.deepEqual(await totals(), [["RNO", "5", "0", "1"], ["ABQ", "0", "11", "0"]]);
    await ev("newGame();drive(0,320);render()");
    assert.deepEqual(await totals(), [["RNO", "0", "0", "0"], ["ABQ", "0", "0", "0"]]);
    for (const [width, height] of [
      [568,320], [600,360], [667,375], [714,392], [844,390], [1024,768],
    ]) {
      await rotate(width, height);
      const bounds = (selector) => page.locator(selector).boundingBox();
      const field = await bounds("canvas");
      assert.equal(await bounds("#cross"), null);
      assert.equal(await bounds("#fire button:first-child"), null);
      await ev("drive(1,400);g.calls=[1,5];lineup();render()");
      const pad = await bounds("#cross");
      assert.equal(await bounds("#playTools"), null);
      const top = await bounds('#fire [data-key="KeyX"]');
      const bottom = await bounds('#fire [data-key="KeyZ"]');
      assert(!(await page.locator("#game-stats").isVisible()));
      assert(Math.abs(field.width / field.height - 4 / 3) < 0.002);
      assert(Math.abs(field.x * 2 + field.width - width) < 1);
      assert(Math.abs(field.y * 2 + field.height - height) < 1);
      assert(pad.x >= 0 && pad.x + pad.width < field.x);
      assert(pad.y + pad.height / 2 > height * 0.7 && pad.y + pad.height <= height - 12);
      const left = await bounds('#cross [data-key="ArrowLeft"]');
      const right = await bounds('#cross [data-key="ArrowRight"]');
      const gap = field.x - 6 - (right.x + right.width);
      assert(gap >= 8 && Math.abs(gap - left.x) < 1);
      assert(right.x + right.width <= pad.x + pad.width - 3);
      assert(top.x > field.x + field.width && top.x === bottom.x);
      assert(top.y + top.height < bottom.y);
      assert(bottom.y + bottom.height + 24 < height && bottom.y + bottom.height > height * 0.83);
      assert.equal(await ev("viewWidth()"), 298);
      assert(await ev("document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight"));
      // Calls use the classic canvas. The shorter field keeps both sidelines
      // and moves the selected player number out of the playing area.
      const live = await bounds("canvas");
      const cross = await bounds("#cross");
      const info = await bounds("#fieldInfo");
      const fire = await bounds('#fire [data-key="KeyX"]');
      assert.equal(await ev("viewHeight()"), 215);
      assert(await bottomBar());
      assert(Math.abs(live.width / live.height - 298 / 215) < 0.002);
      assert.equal(live.width, field.width);
      assert(live.y >= -1);
      assert(live.y + live.height <= height + 1);
      assert(cross.x >= 0 && cross.x + cross.width < live.x);
      assert(info.y + info.height < cross.y && cross.y + cross.height <= height - 12);
      assert(cross.y + cross.height / 2 > height * 0.7);
      assert(info.x + info.width < live.x && fire.x > live.x + live.width);
      assert.equal(await page.locator("#fieldInfo").textContent(), await ev("fieldPlayer(defenders()[g.chosen].p)"));
      assert((await page.locator("#fieldInfo").textContent()).includes(await ev("defenders()[g.chosen].p.name.toUpperCase()")));
      await ev("snap();render()");
      assert.deepEqual(await bounds("#cross"), pad);
      await ev("drive(0,320);render()");
    }
    await rotate(858,396);
    await ev("drive(1,400);g.calls=[2,5];lineup();render()");
    const socket = await page.locator("#cross").boundingBox();
    assert(socket.width > 130);
    await touch("touchStart", {x: socket.x + socket.width/2, y:socket.y - 12, id:1});
    assert.deepEqual(await ev("vector(0)"), [0,-1]);
    await touch("touchEnd");
    const defender = await ev("defenders()[5].k");
    const coords = await ev("[defenders()[5].x-fieldCam()+fieldPad(),47+defenders()[5].y-7+fieldInset()]");
    await tapMenu(...coords);
    assert.equal(await ev("g.chosen"), defender);
    await ev("drive(0,320);g.calls=[7,1];lineup();render()");
    const target = await page.locator("#fieldInfo").textContent();
    await page.tap('[data-key="KeyZ"]');
    await ev("render()");
    assert.notEqual(await page.locator("#fieldInfo").textContent(), target);
    assert.equal(await page.locator("#fieldInfo").textContent(), await ev("'TO '+fieldPlayer(g.targets[g.target].p)"));
    const inset = await page.addStyleTag({content:"main.live.classic.field-view{--safe-left:42px;--safe-bottom:21px}"});
    const safePad = await page.locator("#cross").boundingBox();
    const safeZ = await page.locator('#fire [data-key="KeyZ"]').boundingBox();
    assert(safePad.x >= 42 && safePad.x + safePad.width < (await page.locator("canvas").boundingBox()).x);
    assert(safePad.y + safePad.height <= 396 - 21 - 12);
    assert(safeZ.y + safeZ.height + 28 <= 396 - 21);
    await inset.evaluate(el => el.remove());
    // Hold the football state fixed and advance just the presentation clock.
    assert.equal(await ev("snap();render();runZoom()"), 1);
    await ev("for(let n=0;n<40;n++)updateRunCamera(false)");
    assert.equal(await ev("runZoom()"), 1);
    await ev("completePass(g.targets[0]);for(let n=0;n<20;n++)updateRunCamera(false)");
    assert.equal(await ev("render();render();runZoom()"), 1.06);
    await ev("for(let n=0;n<40;n++)updateRunCamera(false)");
    assert.equal(await ev("runZoom()"), 1.12);
    await page.emulateMedia({reducedMotion:"reduce"});
    assert.equal(await ev("runZoom()"), 1);
    await page.emulateMedia({reducedMotion:"no-preference"});
    assert.equal(await ev("endOfPlay(320,'');updateRunCamera(false);runZoom() < 1.12 && runZoom() > 1"), true);
    assert.equal(await ev("for(let n=0;n<40;n++)updateRunCamera(false);runZoom()"), 1);
    await ev("drive(0,320);render()");
    await ev('g.calls=[1,1];lineup();snap();step();render();held.add("KeyX")');
    const at = await ev("g.frame");
    await rotate(390, 844);
    assert(!(await notice.isVisible()));
    assert(await page.locator("canvas").isVisible());
    assert.deepEqual(await ev("[g.frame,held.size,overlay]"),[at,0,""]);
    await page.tap("#portraitPause");
    assert.equal(await ev("overlay"),"pause");
    await rotate(844, 390);
    assert(!(await notice.isVisible()));
    assert.equal(await ev("overlay"), "pause");
    await tapMenu(149, 122);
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
