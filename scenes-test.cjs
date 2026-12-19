const fs = require("fs"),
  { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const phone of [false, true]) {
      const page = await browser.newPage({
        viewport: phone
          ? { width: 844, height: 390 }
          : { width: 1440, height: 970 },
        isMobile: phone,
        hasTouch: phone,
      });
      await page.addInitScript(() => (window.requestAnimationFrame = () => 0));
      await page.goto(
        require("url").pathToFileURL(require("path").resolve("index.html"))
          .href,
      );
      const frames = await page.evaluate(async () => {
        await document.fonts.ready;
        document.querySelector("#startBtn").click();
        sound = false;
        selected = [17, 11];
        newGame();
        const shots = [];
        phase("break");
        g.q = 3;
        g.halfShow = { confetti: true, line: halftimeLine() };
        for (const age of [65, 183, 389, 572, 680, 907]) {
          g.age = age;
          render();
          shots.push(canvas.toDataURL());
        }
        for (let i = 0; i < 32; i++) {
          selected[0] = i;
          g.age = 490;
          render();
        }
        selected = [17, 11];
        g.q = 4;
        g.score = [20, 24];
        g.playerStats[1] = {
          17: { pos: "WR", recYards: 128, catches: 7, recTD: 2 },
          31: { pos: "RB", rushYards: 20, carries: 6 },
        };
        phase("final");
        if (gameStar(1).num !== 17) throw Error("wrong MVP");
        for (const age of [75, 309, 485]) {
          g.age = age;
          render();
          shots.push(canvas.toDataURL());
        }
        g.age = 5;
        press("Enter");
        if (g.age !== 480 || mode !== "final") throw Error("skip");
        return shots;
      });
      if (process.argv.includes("--preview"))
        frames.forEach((s, i) =>
          fs.writeFileSync(
            "../scene" + Number(phone) + "-" + i + ".png",
            Buffer.from(s.split(",")[1], "base64"),
          ),
        );
      await page.close();
    }
    console.log(
      "All stadiums, halftime shots, away MVP, final stats and skip passed",
    );
  } finally {
    await browser.close();
  }
})();
