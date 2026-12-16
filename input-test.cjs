const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const url = require("url").pathToFileURL(
  require("path").resolve("BFL - Browser Football League.html"),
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
    await key("ArrowLeft");
    await key("z");
    assert.deepEqual(await ev("[mode,g.calls[0]]"), ["ready", 5]);
    await key("x");
    await down("ArrowRight");
    await ev("dead('END',call);render()");
    await key("x");
    await tick(40);
    await key("z");
    await key("Enter");
    await p.locator("canvas").tap();
    await tick(93);
    assert.deepEqual(await ev("[mode,g.age]"), ["dead", 133]);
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
    await key("z");
    assert.deepEqual(await ev("[mode,g.target]"), ["ready",0]);
    await ev("drive(0,200);render()");
    const tap = (code) => p.locator('#pad [data-key="' + code + '"]').tap();

    await clickAt("[fieldPad()+44+Math.round(-.75*fieldPad()),151]");
    const actions = () => ev("fireButtons.map(b => b.dataset.action)");
    assert.deepEqual(await actions(), ["TARGET", "SNAP"]);
    await tap("KeyZ");
    assert.deepEqual(await ev("[mode,g.target]"), ["ready",1]);
    await tap("KeyX");
    assert.deepEqual(await ev("[mode,g.target]"), ["live",1]);
    assert.deepEqual(await actions(), ["TARGET", "THROW"]);
    await tap("KeyZ");
    assert(await ev("g.target === 2 % g.targets.length"));
    await tap("KeyX");
    assert(await ev("g.pending"));
    assert.deepEqual(await actions(), ["", ""]);
    await ev("dead('END',call);proceed();render()");
    await tap("ArrowLeft");
    await tap("KeyZ");
    await idle();
    await tick(12);
    await tap("ArrowLeft");
    await tap("KeyZ");
    assert.equal(await ev("g.calls[0]"), 5);
    await p.setViewportSize({ width: 1280, height: 810 });
    await ev("newGame();drive(1,400);render()");
    const cpu = await ev("g.calls[1]");
    assert(cpu >= 0 && cpu < 8);
    for (const code of ["w", "a", "s", "d", "k", "j", "l"]) await key(code);
    assert.deepEqual(await ev("[mode,g.calls]"), ["call", [-1, cpu]]);
    await key("2");
    assert.deepEqual(await ev("[mode,g.coverage]"), ["ready", 1]);
    await tick(100);
    assert.equal(await ev("mode"), "live");
    await ev("newGame();drive(0,400);g.calls[1]=0;render()");
    await key("5");
    const count = await ev("g.targets.length");
    assert(count > 1);
    for (let j = 1; j <= count + 1; j++) {
      await key("z");
      assert.deepEqual(await ev("[mode,g.target,g.pending]"), [
        "ready", j % count, false,
      ]);
    }
    const receiver = await ev("g.targets[g.target].p.num");
    await key("x");
    assert.deepEqual(
      await ev("[mode,g.target,g.targets[g.target].p.num,g.pending]"),
      ["live", 1, receiver, false],
    );
    await key("x");
    await key("z");
    assert(await ev("g.pending && g.target===1"));
    await ev("for(let i=0;i<240 && !g.flight && mode==='live';i++)step();render()");
    assert(await ev("g.flight && g.flight.a===g.targets[1]"));
    await key("z");
    assert.equal(await ev("g.target"), 1);
    await ev("newGame();drive(0,400);render()");
    await key("5");
    assert.equal(await ev("g.target"), 0);
    await key("x");
    await key("z");
    assert(await ev("g.target===1 && !g.pending && !g.thrown"));
    await ev("interception(defenders()[9]);render()");
    await key("c");
    assert.equal(
      await ev("g.chosen"),
      await ev(
        "defenders().sort((a,b)=>dist(a,g.carrier)-dist(b,g.carrier))[0].k",
      ),
    );
    for (const kind of ["kickoff", "punt"])
      for (const side of [0]) {
        const a = "x",
          b = "z";
        await ev(
          ";newGame();g.spot=400;kick(" +
            side +
            ",'" +
            kind +
            "');g.meter=.45;render()",
        );
        await key(a);
        const chosen = () => ev("g.chosen");
        assert.equal(
          await chosen(),
          await ev(
            "defenders().sort((a,b)=>Math.hypot(a.hx-g.land,a.hy-80)-Math.hypot(b.hx-g.land,b.hy-80))[0].k",
          ),
        );
        const seen = new Set([await chosen()]);
        for (let i = 0; i < 10; i++) {
          await key(a);
          seen.add(await chosen());
        }
        assert.equal(seen.size, 11);
        await tick(8);
        await clickAt(
          "(()=>{const d=defenders()[3];return [fieldPad()+d.x-fieldCam(),47+d.y-8]})()",
        );
        assert.equal(await chosen(), 3);
        await snap(kind + "air" + side);
        await ev("while(mode==='airKick')step();render()");
        assert.deepEqual(await ev("[mode,g.chosen]"), ["live", 3]);
        await key(a);
        const closest = await chosen();
        assert.equal(
          closest,
          await ev(
            "defenders().filter(d=>d.k!==3).sort((a,b)=>dist(a,g.carrier)-dist(b,g.carrier))[0].k",
          ),
        );
        await snap(kind + "return" + side);
        const y = await ev("defenders()[g.chosen].y");
        await down("ArrowUp");
        await tick(3);
        await up("ArrowUp");
        assert.ok((await ev("defenders()[g.chosen].y")) < y);
        await key(b);
        assert.ok(await ev("defenders()[g.chosen].wind"));
        await key(a);
        assert.notEqual(await chosen(), closest);
        await ev(
          "(()=>{const d=defenders()[g.chosen];d.lock=4;d.partner=g.actors[1];d.taps=0})()",
        );
        const locked = await chosen();
        await key(a);
        assert.equal(await chosen(), locked);
        assert.equal(await ev("defenders()[g.chosen].taps"), 1);
        await key("c");
        assert.equal(
          await chosen(),
          await ev(
            "defenders().filter(canCover).sort((a,b)=>dist(a,g.carrier)-dist(b,g.carrier))[0].k",
          ),
        );
      }
    // Normal downs against the CPU.
    for (const side of [0]) {
      const cycle = "x",
        nearest = "c",
        chosen = () => ev("g.chosen");
      async function lineupFor(call) {
        await p.evaluate(
          ({ side, call }) => {
            newGame();
            drive(0, 200);
            drive(1 - side, 400);
            g.calls[1 - side] = call;
            g.calls[side] = 2;
            lineup();
            render();
          },
          { side, call },
        );
      }
      await lineupFor(0);
      await key(cycle);
      assert.equal(await chosen(), 5, "pre-snap cycle");
      await ev("snap();render()");
      const order = await ev(
        "defenders().filter(d=>d.k!==5).sort((a,b)=>dist(a,g.carrier)-dist(b,g.carrier)).map(d=>d.k)",
      );
      await key(cycle);
      assert.equal(await chosen(), order[0], "closest free defender");
      await key(cycle);
      assert.equal(await chosen(), order[1], "rapid second tap");
      await key(nearest);
      const first = await ev(
        "defenders().sort((a,b)=>dist(a,g.carrier)-dist(b,g.carrier))[0].k",
      );
      assert.equal(await chosen(), first);
      await key(nearest);
      assert.equal(await chosen(), first, "nearest stays selected");
      await down("ArrowDown");
      const y = await ev("defenders()[g.chosen].y");
      await tick(1);
      assert.ok((await ev("defenders()[g.chosen].y")) > y);
      await up("ArrowDown");
      await snap("defense" + side);
      await ev(`defenders().forEach((d,k)=>{
        d.x=g.carrier.x+dir(g.off)*(10+k*8);d.y=80;
        d.fall=d.dive=d.wind=d.lock=0;
      });
      g.chosen=0;
      Object.assign(defenders()[0],{lock:10,partner:g.actors[6],taps:0});
      defenders()[1].fall=5;defenders()[2].wind=5;defenders()[3].dive=3;
      render()`);
      await key(cycle);
      assert.deepEqual(await ev("[g.chosen,defenders()[0].taps]"), [0, 1]);
      await key(nearest);
      assert.equal(
        await chosen(),
        4,
        "switch off block and skip unavailable players",
      );
      await clickAt(
        "(()=>{const d=defenders()[7];return [fieldPad()+d.x-fieldCam(),47+d.y-8]})()",
      );
      assert.equal(await chosen(), 7);
      await ev(
        "g.actors[1].x=defenders()[9].x;g.actors[1].y=80;possession(g.actors[1]);render()",
      );
      await key(cycle);
      assert.equal(await chosen(), 9, "handoff");
      await ev("g.grab={a:defenders()[9],defTaps:0};render()");
      await key(nearest);
      await key(cycle);
      assert.deepEqual(await ev("[g.chosen,g.grab.defTaps]"), [9, 1]);
      await lineupFor(4);
      await ev("snap();render()");
      await key(cycle);
      await snap("pass-defense" + side);
      await ev(`g.send=g.targets[g.target];
        g.aim={x:400+dir(g.off)*110,y:65,first:{angle:0}};
        releasePass();g.chosen=1;
        for(const d of defenders()){
          d.x=g.flight.toX-dir(g.off)*(10-d.k)*7;d.y=g.flight.toY;
        }
        defenders()[10].blockJump=true;
        render()`);
      await key(cycle);
      assert.equal(
        await chosen(),
        9,
        "select near the pass destination, skipping jump",
      );
      await ev("interception(defenders()[9]);render()");
      {
        const selected = await chosen();
        await key("x");
        await key("c");
        assert.equal(
          await chosen(),
          selected,
          "returner cannot switch CPU players",
        );
      }
    }
    // Follow actual CPU drives through exchanges, throws and changes of possession.
    const checks = await p.evaluate(() => {
      let checks = 0;
      for (let team = 0; team < 32; team++) {
        selected = [team, (team + 1) % 32];
        newGame();
        drive(0, 200);
        drive(1, 400);
        g.calls = [(team + 3) % 8, team % 8];
        lineup();
        snap();
        for (let frame = 0; frame < 360 && mode === "live"; frame++) {
          if (g.loose) {
            const previous = g.chosen;
            press("KeyC");
            if (g.chosen !== previous)
              throw Error("Manual switch during automatic fumble pursuit");
          } else if (g.off === 1 && !g.grab && frame % 7 === 0) {
            const target = g.flight
              ? { x: g.flight.toX, y: g.flight.toY }
              : g.transfer?.b || g.carrier;
            const free = defenders().filter(canCover);
            press("KeyC");
            if (free.length) {
              const d = defenders()[g.chosen];
              if (
                !free.includes(d) ||
                free.some((other) => dist(other, target) < dist(d, target))
              )
                throw Error("Incorrect live switch on team " + team);
              checks++;
            }
          }
          step();
        }
      }
      return checks;
    });
    assert.ok(checks >= 32);
    console.log(checks, "live nearest-player checks across 32 teams");
    assert.deepEqual(errors, []);
    console.log(
      "Play inputs, kickoff and punt coverage and post-snap switching against the CPU passed, including blocks, handoffs, passes and interceptions.",
    );
  } finally {
    await browser.close();
  }
})();
