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
      if (mobile) await p.setViewportSize({ width: 844, height: 390 });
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
          await p.locator("canvas").screenshot({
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
        assert.deepEqual(await ev("[mode, kickPrompt(), hits.length]"), [
          "call",
          false,
          4,
        ]);
      }
      const firstKick = await ev("117-Math.floor(kickRange(0))");
      assert.deepEqual(await ev("[1,3,10,11,75,99].map(fourthEstimate)"), [77,62,27,26,3,3]);
      for (const [spot, need, pct] of [[99,1,77],[50,3,62],[32,10,27]]) {
        await setup(spot);
        const labels = await ev(`(() => {
          g.line=coord(${spot+need},0);
          const original=lettering, seen=[];
          lettering=(text,...args)=>{seen.push(text);original(text,...args)};
          try { render(); } finally { lettering=original; }
          return seen;
        })()`);
        assert(labels.includes("EST.") && labels.includes(pct+"%"));
      }
      for (const [position, choice] of [
        [49, 0],
        [50, 2],
        [51, 2],
        [firstKick - 1, 2],
        [firstKick, 1],
        [firstKick + 2, 1],
        [firstKick + 3, 1],
        [95, 1],
      ]) {
        await setup(position);
        await key("1");
        assert.deepEqual(
          await ev(
            "[mode, kickPrompt(), kickChoice(), hits.length,g.calls[0]]",
          ),
          ["call", true, choice, 3, -1],
        );
        const color = await ev(
          `(()=>{const h=hits[kickChoice()];return Array.from(ctx.getImageData((h.x+3)*density,(h.y+10)*density,1,1).data)})()`,
        );
        assert.deepEqual(color, [255, 203, 84, 255]);
        if ([49, 50, firstKick - 1, firstKick, firstKick + 3].includes(position)) await picture(String(position));
      }
      await key("Escape");
      assert.deepEqual(await ev("[mode,overlay,kickPrompt(),hits.length]"), [
        "call",
        "",
        false,
        5,
      ]);
      await center(4);
      assert(await ev("kickPrompt()"));
      await center(2);
      assert(await ev("!kickPrompt() && mode==='call' && !overlay"));
      await center(1);
      await center(1);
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
      assert(await ev("mode==='call' && !kickPrompt() && hits.length===2"));
      await key("p");
      await key("f");
      await key("1");
      await key("1");
      assert(await ev("mode==='ready' && g.coverage===1"));
      // Reach fourth down from a real third-down whistle. A held button cannot choose a kick.
      await setup(42, 3);
      await ev(
        "choose(0,0);snap();held.add('KeyX');endOfPlay(g.spot,'');proceed();press('KeyX');render()",
      );
      assert(await ev("kickPrompt() && g.callWait[0]"));
      await key("Escape");
      assert(await ev("!kickPrompt() && !overlay && mode==='call'"));
      // The late prompt replaces the fourth-down menu, including the punt shortcut.
      await ev("g.q=4;g.time=420;g.score=[14,16]");
      for (let down = 1; down <= 4; down++) {
        await setup(72, down);
        await key("p");
        await key("1");
        assert.deepEqual(
          await ev(
            "[mode,kickSituation(),kickPrompt(),kickChoice(),hits.length,g.calls[0]]",
          ),
          ["call", "win", true, 1, 2, -1],
        );
        if (down === 1) await picture("Win");
        await key("ArrowUp");
        assert.equal(await ev("kickChoice()"), 2);
        await key("ArrowDown");
        assert.equal(await ev("kickChoice()"), 1);
        await key("Escape");
        assert(await ev("!kickPrompt() && !overlay && hits.length===5"));
        await center(4);
        assert(await ev("kickPrompt() && hits.length===2"));
        await center(1);
        await center(1);
        await center(1);
        assert(await ev("mode==='ready' && g.calls[0]===5"));
      }
      await ev("g.score=[14,17];g.time=180");
      await setup(79, 2);
      assert.equal(await ev("kickSituation()"), "tie");
      await picture("Tie");
      await center(0);
      assert(await ev("mode==='kick' && g.kind==='fg'"));
      await ev("launchAt(.5);land()");
      assert.deepEqual(await ev("g.score"), [17, 17]);
      await ev("g.q=2;g.score=[14,7];g.time=300");
      await setup(77, 3);
      await picture("Half");
      await key("f");
      assert(await ev("mode==='kick' && g.kind==='fg'"));
      await ev("drive(1,coord(77,1));render()");
      assert(await ev("mode==='call' && !kickPrompt() && hits.length===2"));
      await setup(77, 1);
      for (const [quarter, ticks, behind, expected] of [
        [1, 599, 1, null],
        [2, 600, 0, null],
        [2, 599, 0, "half"],
        [2, 1, 12, "half"],
        [2, 0, 2, null],
        [3, 540, 1, null],
        [4, 600, 1, null],
        [4, 599, 1, "win"],
        [4, 1, 3, "tie"],
        [4, 0, 1, null],
        [4, 300, -1, null],
        [4, 300, 0, null],
        [4, 300, 4, null],
        [5, 0, 0, null],
      ]) {
        await ev(
          `g.q=${quarter};g.time=${ticks};g.score=[14,14+${behind}];call();render()`,
        );
        assert.deepEqual(await ev("[kickSituation(),hits.length]"), [
          expected,
          expected ? 2 : 4,
        ]);
      }
      // Each kicker's longest makeable kick and the next yard outside it.
      assert(
        await ev(`(()=>{
        const old=selected[0];
        g.q=4; g.time=540; g.score=[14,15];
        try {
          return teams.every((team,i)=>{
            selected[0]=i;
            const max=Math.floor(39+team.players[28].v*1.75);
            g.q=3;
            drive(0,coord(117-max,0));g.down=4;call();
            if(kickSituation()!=='fourth'||kickChoice()!==1)return false;
            g.q=4;
            drive(0,coord(117-max,0));
            if(!kickPrompt())return false;
            specialCall(0,"fg");
            if(mode!=="kick")return false;
            launchAt(.5);
            if(!g.good)return false;
            drive(0,coord(116-max,0));
            specialCall(0,"fg");
            if(kickPrompt()||mode!=="call")return false;
            g.down=4;call();
            if(kickSituation()!=="fourth"||kickChoice()!==2)return false;
            specialCall(0,"fg");launchAt(.5);
            return g.short && !g.good;
          });
        } finally { selected[0]=old; }
      })()`),
      );
      await ev(
        "goMenu();showTitle();startSeason(11);season().opponent='ABQ';storeRecord(roadRecord());playRoad()",
      );
      await setup(67);
      await ev("leaveRoad(true)");
      await p.reload();
      await ev("playRoad();render()");
      assert(await ev("g.road && kickPrompt() && kickChoice()===1"));
      await key("Enter");
      assert(await ev("mode==='kick' && g.kind==='fg'"));
      assert.deepEqual(errors, []);
      await p.close();
    }
    console.log(
      "Late kicks, all kicker ranges, fourth-down recommendations, touch and keyboard, defense, early downs and season resume passed",
    );
  } finally {
    await browser.close();
  }
})();
