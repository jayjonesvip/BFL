const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage();
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(
      require("node:url").pathToFileURL(
        require("node:path").resolve("index.html"),
      ).href,
    );
    await p.click("#startBtn");
    const count = await p.evaluate(async () => {
      await document.fonts.ready;
      const boards = new Set();
      for (let i = 0; i < teams.length; i++) {
        selected = [i, (i + 1) % teams.length];
        newGame();
        drive(0, 240);
        for (const host of [0, 1]) {
          g.host = host;
          arena();
          const idle = crowdFrame(0),
            loud = crowdFrame(7);
          if (idle !== crowdFrame(0) || idle.toDataURL() === loud.toDataURL())
            throw Error("Crowd animation " + i);
          const board = idle.getContext("2d").getImageData(81, 42, 78, 9);
          const key = board.data.join(",");
          if (host === 0) boards.add(key);
          else if (i < teams.length - 1 && boards.has(key))
            throw Error("Stale away venue " + i);
          g.intro = 130;
          stadiumIntro();
          paintField(70);
        }
      }
      return boards.size;
    });
    assert.equal(count, 32);
    console.log(
      "Stadium ribbons, cache changes and crowd reactions passed for all 32 home and away venues.",
    );
  } finally {
    await browser.close();
  }
})();
