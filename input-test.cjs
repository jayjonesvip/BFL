const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const url = require("url").pathToFileURL(
  require("path").resolve("BFL - Bigtime Football League.html"),
).href;
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({
        viewport: { width: 390, height: 820 },
        hasTouch: true,
      }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
    });
    const ev = (s) => p.evaluate(s),
      key = (k) => p.keyboard.press(k),
      down = (k) => p.keyboard.down(k),
      up = (k) => p.keyboard.up(k),
      tick = (n) => ev("for(let i=0;i<" + n + ";i++)step();render()"),
      idle = async () =>
        assert.deepEqual(await ev("[mode,g.calls[0],g.hover]"), [
          "call",
          -1,
          -1,
        ]);
    async function clickAt(expression) {
      const [x, y] = await ev(
        "(()=>{const [x,y]=" +
          expression +
          ",r=canvas.getBoundingClientRect();return [r.left+x*r.width/viewWidth(),r.top+y*r.height/viewHeight()]})()",
      );
      await p.mouse.click(x, y);
    }
    const snap = async (name) => {
      if (process.argv.includes("--preview"))
        await p.screenshot({ path: "../inputs-" + name + ".png" });
    };
    await p.goto(url);
    await p.click("#startBtn");
    await ev("render()");
    await key("Enter");
    await p.setViewportSize({ width: 820, height: 390 });
    await ev("drive(0,200);render()");
    await key("z");
    await key("ArrowLeft");
    await key("x");
    assert.deepEqual(await ev("[mode,g.calls[0]]"), ["ready", 5]);
    await key("x");
    await tick(14);
    await down("ArrowRight");
    await ev("dead('END',call);render()");
    await key("x");
    await tick(40);
    await key("z");
    await key("Enter");
    await p.locator("canvas").tap();
    await tick(19);
    assert.deepEqual(await ev("[mode,g.age]"), ["dead", 59]);
    await tick(1);
    await key("3");
    await clickAt("[fieldPad()+44+Math.round(-.75*fieldPad()),80]");
    await idle();
    await up("ArrowRight");
    for (let n = 0; n < 6; n++) {
      await tick(7);
      await key("ArrowUp");
      await key("x");
    }
    await idle();
    await tick(12);
    await key("x");
    await key("ArrowDown");
    await key("x");
    assert.deepEqual(await ev("[mode,g.calls[0]]"), ["ready", 3]);
    await key("x");
    await down("ArrowUp");
    await ev("dead('END',call)");
    await tick(136);
    await key("x");
    await idle();
    await tick(10);
    await clickAt("[viewWidth()/6,100]");
    await clickAt("[fieldPad()+44+Math.round(-.75*fieldPad()),80]");
    assert.deepEqual(await ev("[mode,g.calls[0],vector(0)]"), [
      "ready",
      0,
      [0, 0],
    ]);
    await up("ArrowUp");
    await ev("dead('END',call);proceed();render()");
    await tick(20);
    await snap("menu");
    await ev('localStorage.setItem("bfl.mouseOnly","true")');
    await p.setViewportSize({ width: 390, height: 820 });
    await p.reload();
    await p.click("#startBtn");
    await ev("render()");
    await key("Enter");
    await p.setViewportSize({ width: 820, height: 390 });
    await ev("drive(0,200);render()");
    assert.equal(await p.locator("#play-input").count(), 0);
    await key("1");
    await key("1");
    await key("z");
    assert.deepEqual(await ev("[mode,g.target]"), ["ready", 0]);
    await ev("drive(0,200);render()");
    const tap = (code) => p.locator('#pad [data-key="' + code + '"]').tap();

    await clickAt("[viewWidth()*3/8,100]");
    await clickAt("[fieldPad()+44+Math.round(-.75*fieldPad()),80]");
    const actions = () => ev("fireButtons.map(b => b.dataset.action)");
    assert.deepEqual(await actions(), ["TARGET", "SNAP"]);
    await tap("KeyZ");
    assert.deepEqual(await ev("[mode,g.target]"), ["ready", 1]);
    await tap("KeyX");
    assert.deepEqual(await actions(), ["TARGET", "HIKE!"]);
    await tick(13);
    assert.equal(await ev("mode"), "ready");
    await tick(1);
    assert.deepEqual(await ev("[mode,g.target]"), ["live", 1]);
    assert.deepEqual(await actions(), ["TARGET", "THROW"]);
    await tap("KeyZ");
    assert(await ev("g.target === 2 % g.targets.length"));
    await tap("KeyX");
    assert(await ev("g.pending"));
    assert.deepEqual(await actions(), ["", ""]);
    await ev("dead('END',call);proceed();render()");
    assert.equal(await p.locator("#cross").isVisible(), false);
    await idle();
    await tick(12);
    await clickAt("[viewWidth()*3/8,100]");
    await clickAt("[viewWidth()*0.375,80]");
    assert.equal(await ev("g.calls[0]"), 5);
    await p.setViewportSize({ width: 1280, height: 810 });
    await ev("newGame();drive(1,400);render()");
    const cpu = await ev("g.calls[1]");
    assert(cpu >= 0 && cpu < 16);
    for (const code of ["w", "a", "s", "d", "k", "j", "l"]) await key(code);
    assert.deepEqual(await ev("[mode,g.calls]"), ["call", [-1, cpu]]);
    await key("1");
    await key("1");
    assert.deepEqual(await ev("[mode,g.coverage]"), ["ready", 1]);
    await tick(104);
    assert.equal(await ev("mode"), "live");
    await ev("newGame();drive(0,400);g.calls[1]=0;render()");
    await key("2");
    await key("5");
    const count = await ev("g.targets.length");
    assert(count > 1);
    for (let j = 1; j <= count + 1; j++) {
      await key("z");
      assert.deepEqual(await ev("[mode,g.target,g.pending]"), [
        "ready",
        j % count,
        false,
      ]);
    }
    const receiver = await ev("g.targets[g.target].p.num");
    await key("x");
    await tick(14);
    assert.deepEqual(
      await ev("[mode,g.target,g.targets[g.target].p.num,g.pending]"),
      ["live", 1, receiver, false],
    );
    await key("x");
    await key("z");
    assert(await ev("g.pending && g.target===1"));
    await ev(
      "for(let i=0;i<240 && !g.flight && mode==='live';i++)step();render()",
    );
    assert(await ev("g.flight && g.flight.a===g.targets[1]"));
    await key("z");
    assert.equal(await ev("g.target"), 1);
    await ev("newGame();drive(0,400);render()");
    await key("2");
    await key("5");
    assert.equal(await ev("g.target"), 0);
    await key("x");
    await tick(14);
    await key("z");
    assert(await ev("g.target===1 && !g.pending && !g.thrown"));
    const chosen = () => ev("g.chosen");
    const clickDefender = (k) =>
      clickAt(
        "(()=>{const d=defenders()[" +
          k +
          "];return [fieldPad()+d.x-fieldCam(),47+d.y-8+fieldInset()]})()",
      );
    async function checkDisabledC() {
      const before = await chosen();
      await down("c");
      assert.equal(await ev('held.has("KeyC")'), false);
      await up("c");
      assert.equal(await chosen(), before);
    }
    await ev("interception(defenders()[6]);render()");
    await checkDisabledC();
    await key("z");
    assert.ok(await ev("defenders()[g.chosen].wind"));
    for (const kind of ["kickoff", "punt"]) {
      await ev(
        "newGame();g.spot=400;kick(0,'" + kind + "');g.meter=.45;render()",
      );
      await key("x");
      const nearest = await ev(
        "defenders().sort((a,b)=>Math.hypot(a.hx-g.land,a.hy-80)-Math.hypot(b.hx-g.land,b.hy-80))[0].k",
      );
      assert.equal(await chosen(), nearest);
      const seen = new Set([nearest]);
      for (let i = 0; i < 10; i++) {
        await key("x");
        seen.add(await chosen());
      }
      assert.equal(seen.size, 8);
      await checkDisabledC();
      await key("z");
      assert.equal(await chosen(), nearest);
      await tick(8);
      await clickDefender(3);
      assert.equal(await chosen(), 3);
      await snap(kind + "air");
      await ev("while(mode==='airKick')step();render()");
      assert.deepEqual(await ev("[mode,g.chosen]"), ["live", 3]);
      await checkDisabledC();
      await clickDefender(4);
      assert.equal(await chosen(), 3);
      await snap(kind + "return");
      const y = await ev("defenders()[g.chosen].y");
      await down("ArrowUp");
      await tick(3);
      await up("ArrowUp");
      assert.ok((await ev("defenders()[g.chosen].y")) < y);
      await key("z");
      assert.ok(await ev("defenders()[3].wind"));
      await key("x");
      assert.deepEqual(await ev("[g.chosen, g.hitStick]"), [3, null]);
      await ev("defenders()[3].wind=0");
      await key("x");
      assert.ok(await ev("g.hitStick?.player===defenders()[3]"));
    }
    async function lineupFor(call) {
      await ev(
        "newGame();drive(1,400);g.calls=[2," + call + "];lineup();render()",
      );
    }
    await lineupFor(0);
    await key("x");
    assert.equal(await chosen(), 5);
    await key("z");
    assert.equal(await chosen(), 6);
    await checkDisabledC();
    await clickDefender(7);
    assert.equal(await chosen(), 7);
    await ev("snap();render()");
    await clickDefender(1);
    await checkDisabledC();
    assert.equal(await chosen(), 7);
    await snap("defense");
    await ev(
      "Object.assign(defenders()[7],{lock:10,partner:g.actors[6],taps:0});render()",
    );
    await key("z");
    await key("x");
    await checkDisabledC();
    assert.deepEqual(await ev("[g.chosen,defenders()[7].taps,g.hitStick]"), [
      7,
      1,
      null,
    ]);
    await ev(
      "Object.assign(defenders()[7],{lock:0,partner:null});possession(g.actors[1]);render()",
    );
    await clickDefender(1);
    assert.equal(await chosen(), 7);
    await ev("g.grab={a:defenders()[7],defTaps:0};render()");
    await key("x");
    await key("x");
    assert.deepEqual(await ev("[g.chosen,g.grab.defTaps]"), [7, 2]);
    await lineupFor(4);
    await ev("snap();render()");
    await snap("pass-defense");
    await ev(`g.send=g.targets[g.target];
      g.aim={x:400+dir(g.off)*110,y:65,first:{angle:0}};
      releasePass();render()`);
    const locked = await chosen();
    await checkDisabledC();
    await clickDefender(1);
    await key("x");
    await key("z");
    assert.deepEqual(
      await ev("[g.chosen,!!defenders()[g.chosen].wind,g.hitStick]"),
      [locked, false, null],
    );
    await ev("interception(defenders()[6]);render()");
    await checkDisabledC();
    assert.equal(await ev("g.off"), 0);
    await lineupFor(0);
    await clickDefender(7);
    const previousDefender = await ev("defenders()[g.chosen].p.num");
    await ev("snap(); drive(1,415); g.calls=[12,9]; lineup(); render()");
    assert.equal(await chosen(), 7);
    assert.equal(await ev("defenders()[g.chosen].p.num"), previousDefender);
    await key("z");
    assert.equal(await chosen(), 0);
    await ev("snap(); drive(0,320); g.calls=[0,2]; lineup(); snap(); kick(0,'punt'); drive(1,400); g.calls=[3,0]; lineup(); render()");
    assert.equal(await chosen(), 0);
    await lineupFor(0);
    assert.equal(await chosen(), 4);
    // Follow real CPU drives, including handoffs and passes.
    const checks = await p.evaluate(() => {
      let checks = 0;
      for (let team = 0; team < 32; team++) {
        selected = [team, (team + 1) % 32];
        newGame();
        drive(1, 400);
        g.calls = [(team + 3) % 8, team % 8];
        lineup();
        press("KeyZ");
        const locked = g.chosen;
        snap();
        for (
          let frame = 0;
          frame < 360 && mode === "live" && g.off === 1;
          frame++
        ) {
          press("KeyC");
          if (g.chosen !== locked) throw Error("Lost defender on team " + team);
          checks++;
          step();
        }
      }
      return checks;
    });
    assert.ok(checks >= 32);
    console.log(checks, "locked-defender checks across 32 teams");
    assert.deepEqual(errors, []);
    console.log(
      "Two-button controls passed on normal downs, turnovers, kickoffs and punts.",
    );
  } finally {
    await browser.close();
  }
})();
