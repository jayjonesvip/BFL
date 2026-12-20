const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const url = require("node:url").pathToFileURL(require("node:path").resolve("index.html")).href;
(async () => {
  const b = await chromium.launch({channel:"chrome"});
  try {
    for (const mobile of [false, true]) {
      const p = await b.newPage({
        isMobile: mobile, hasTouch: mobile,
        viewport: mobile ? {width:390,height:844} : {width:1366,height:768},
      });
      const errors = [];
      p.on("pageerror", e => { errors.push(e.message); console.error(e.message); });
      const ev = code => p.evaluate(code);
      const click = id => mobile ? p.tap("#"+id) : p.click("#"+id);
      const picture = async tag => {
        if (process.argv.includes("--preview"))
          await p.screenshot({path:"../film-"+tag+".png"});
      };
      await p.goto(url);
      await p.evaluate(() => document.fonts.ready);
      const before = await ev("JSON.stringify(localStorage)");
      await ev("window.originalRandom = gameRandom");
      await picture(mobile ? "title-phone" : "title");
      assert.equal(await p.locator("#filmBtn").count(), 0);
      assert.deepEqual(await ev("Array.from(document.querySelectorAll('#titleActions .extras button'), b => b.id)"),
        ["reelBtn", "trophyBtn"]);
      assert.equal(await ev("$('#filmDefense').options.length"), 0);
      await ev("openFilmRoom()");
      await p.waitForFunction(() => Number(document.querySelector("#filmSeek").value) > 0, null, {timeout:5000});
      await click("filmPlay");
      await ev("$('#filmSeek').value=76;$('#filmSeek').oninput()");
      await picture(mobile ? "portrait" : "desktop");
      assert.deepEqual(await ev("[$('#filmDefense').options.length,$('#filmOffense').options.length]"), [16,16]);
      await click("filmNext");
      assert.equal(await ev("$('#filmSeek').value"), "77");
      await click("filmPrev");
      assert.equal(await ev("$('#filmSeek').value"), "76");
      await p.selectOption("#filmSpeed", "1");
      await p.selectOption("#filmDefense", "14");
      await p.selectOption("#filmOffense", "8");
      await click("filmRestart");
      assert.equal(await ev("$('#filmSeek').value"), "0");
      await p.keyboard.press("x");
      assert(await ev("filmRoom.open && atTitle && !g && mode==='menu' && gameRandom===originalRandom"));
      if (mobile) {
        for (const [width,height] of [[844,390],[667,375],[568,320],[320,568],[600,740],[390,844]]) {
          await p.setViewportSize({width,height});
          await p.waitForTimeout(120);
          await ev("$('#filmSeek').value=90;$('#filmSeek').oninput()");
          await picture(width+"-"+height);
          const size = await ev("[filmRoom.clientWidth,filmRoom.scrollWidth,filmRoom.clientHeight,filmRoom.scrollHeight,rotationNotice.open]");
          console.log(width, height, size);
          assert(size[0] >= size[1] - 1 && size[2] >= size[3] - 1 && !size[4]);
        }
        await click("filmClose");
      } else {
        await p.evaluate(() => {
          const d = $("#filmDefense"), o = $("#filmOffense"), seek = $("#filmSeek");
          for(let i=0; i<16; i++) for(let j=0; j<16; j++){
            d.value=i;
            o.value=j;
            d.onchange();
            if (+seek.max < 1 || +seek.max > 180) throw Error("Invalid length");
            for (const frame of [seek.max, 10, 0]) {
              seek.value=frame;
              seek.oninput();
            }
            if (g || mode!=="menu" || !atTitle) throw Error("Leaked game");
          }
        });
        await p.keyboard.press("Escape");
      }
      await p.waitForFunction(() => !document.querySelector("#filmScreen canvas"));
      assert.equal(await ev("JSON.stringify(localStorage)"),before);
      await ev("openFilmRoom()");
      assert.equal(await ev("$('#filmDefense').options.length"), 16);
      await click("filmClose");
      await click("startBtn");
      assert(await ev("!atTitle && !g && !filmRoom.open && mode==='menu'"));
      assert.deepEqual(errors, []);
      await p.close();
    }
    console.log("Film Room playback, 256 pairings, state isolation and touch layouts passed");
  } finally { await b.close(); }
})();
