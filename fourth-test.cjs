const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const url =
  process.argv.find((arg) => arg.startsWith("https://")) ||
  require("node:url").pathToFileURL(require("node:path").resolve("index.html"))
    .href;

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const mobile of [false, true]) {
      const p = await browser.newPage({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1120, height: 780 },
        hasTouch: mobile,
        isMobile: mobile,
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
      await p.goto(url);
      const ev = (s) => p.evaluate(s),
        key = (k) => p.keyboard.press(k);
      await p.click("#startBtn");
      await ev("document.fonts.ready");
      await ev("newGame();g.q=3;g.time=6770;g.score=[14,17]");
      const setup = (pos, down = 4) =>
        ev(
          `drive(0,coord(${pos},0));g.down=${down};g.line=coord(Math.min(100,${pos}+3),0);call();render()`,
        );
      const center = async (index) => {
        const pt = await p.evaluate((n) => {
          const { x, y, w, h } = hits[n],
            r = canvas.getBoundingClientRect();
          return [
            r.left + ((x + w / 2) * r.width) / viewWidth(),
            r.top + ((y + h / 2) * r.height) / viewHeight(),
          ];
        }, index);
        if (mobile) await p.touchscreen.tap(...pt);
        else await p.mouse.click(...pt);
      };
      const picture = async (name) => {
        if (process.argv.includes("--preview"))
          await p
            .locator("canvas")
            .screenshot({
              path:
                "../../outputs/BFL-Fourth-" +
                (mobile ? "Mobile-" : "") +
                name +
                ".png",
            });
      };
      for (let down = 1; down <= 3; down++) {
        await setup(72, down);
        await key("p");
        await key("f");
        assert.deepEqual(await ev("[mode, fourthPrompt(), hits.length]"), [
          "call",
          false,
          8,
        ]);
      }
      for (const [position, choice] of [
        [49, 0],
        [50, 2],
        [51, 2],
        [66, 2],
        [67, 1],
        [95, 1],
      ]) {
        await setup(position);
        await key("1");
        assert.deepEqual(
          await ev(
            "[mode, fourthPrompt(), fourthChoice(), hits.length,g.calls[0]]",
          ),
          ["call", true, choice, 3, -1],
        );
        const color = await ev(
          `(()=>{const h=hits[fourthChoice()];return Array.from(ctx.getImageData((h.x+3)*density,(h.y+10)*density,1,1).data)})()`,
        );
        assert.deepEqual(color, [255, 203, 84, 255]);
        if ([49, 50, 67].includes(position)) await picture(String(position));
      }
      await key("Escape");
      assert.deepEqual(await ev("[mode,overlay,fourthPrompt(),hits.length]"), [
        "call",
        "",
        false,
        9,
      ]);
      await center(8);
      assert(await ev("fourthPrompt()"));
      await center(2);
      assert(await ev("!fourthPrompt() && mode==='call' && !overlay"));
      await center(5);
      assert(await ev("mode==='ready' && g.calls[0]===5"));
      await setup(35);
      await center(1);
      assert(await ev("mode==='kick' && g.kind==='fg'"));
      await setup(85);
      await center(0);
      assert(await ev("mode==='kick' && g.kind==='punt'"));
      await setup(49);
      await key("ArrowDown");
      await key("Enter");
      assert(await ev("mode==='kick' && g.kind==='fg'"));
      for (const [k, kind] of [
        ["p", "punt"],
        ["f", "fg"],
      ]) {
        await setup(50);
        await key(k);
        assert.deepEqual(await ev("[mode,g.kind]"), ["kick", kind]);
      }
      await ev(
        "drive(1,coord(55,1));g.down=4;g.line=coord(56,1);call();render()",
      );
      assert(await ev("mode==='call' && !fourthPrompt() && hits.length===8"));
      await key("p");
      await key("f");
      await key("2");
      assert(await ev("mode==='ready' && g.coverage===1"));
      // Reach fourth down from a real third-down whistle. A held button cannot choose a kick.
      await setup(42, 3);
      await ev(
        "choose(0,0);snap();held.add('KeyX');endOfPlay(g.spot,'');proceed();press('KeyX');render()",
      );
      assert(await ev("fourthPrompt() && g.callWait[0]"));
      await key("Escape");
      assert(await ev("!fourthPrompt() && !overlay && mode==='call'"));
      await ev(
        "goMenu();showTitle();startSeason(11);season().opponent='SF';storeRecord(roadRecord());playRoad()",
      );
      await setup(67);
      await ev("leaveRoad(true)");
      await p.reload();
      await ev("playRoad();render()");
      assert(await ev("g.road && fourthPrompt() && fourthChoice()===1"));
      await key("Enter");
      assert(await ev("mode==='kick' && g.kind==='fg'"));
      assert.deepEqual(errors, []);
      await p.close();
    }
    console.log(
      "Fourth-down recommendations, touch and keyboard, defense, early downs and season resume passed",
    );
  } finally {
    await browser.close();
  }
})();
