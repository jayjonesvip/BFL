const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const [width, height] of [
      [1280, 800],
      [390, 844],
      [844, 390],
      [320, 568],
    ]) {
      const phone = width < 1000;
      const page = await browser.newPage({
        viewport: { width, height },
        isMobile: phone,
        hasTouch: phone,
      });
      const shot = async (label) => {
        if (process.env.BFL_PREVIEW)
          await page.screenshot({ path: "../names-" + label + width + ".png" });
      };
      page.setDefaultTimeout(3500);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(() => (window.requestAnimationFrame = () => 0));
      await page.goto(
        require("node:url").pathToFileURL(
          require("node:path").resolve("index.html"),
        ).href,
      );
      const labels = await page.evaluate(async () => {
        await document.fonts.ready;
        $("#startBtn").click();
        sound = false;
        selected = [roadIndex("TUC"), roadIndex("AKR")];
        newGame();
        drive(0, 320);
        g.calls = [7, 1];
        lineup();
        const drawn = [];
        const paint = ctx.fillText.bind(ctx);
        ctx.fillText = (s, ...args) => {
          drawn.push(s);
          paint(s, ...args);
        };
        render();
        const target = g.targets[g.target].p;
        return {
          expected: "TO #" + target.num + " " + target.name.toUpperCase(),
          drawn,
          info: fieldInfo.textContent,
        };
      });
      assert(
        phone
          ? labels.info === labels.expected
          : labels.drawn.includes(labels.expected),
      );
      await shot("field");
      if (phone) {
        assert(
          await page.evaluate(() => {
            const target = g.targets[g.target].p;
            const saved = target.name;
            target.name = "Christopher Ewing";
            render();
            const info = fieldInfo.getBoundingClientRect();
            const box = canvas.getBoundingClientRect();
            const fits =
              fieldInfo.scrollWidth <= fieldInfo.clientWidth + 1 &&
              (landscape.matches
                ? info.right < box.left &&
                  info.bottom < $("#cross").getBoundingClientRect().top
                : info.top >= box.bottom &&
                  info.right <
                    $("#portraitPause").getBoundingClientRect().left);
            target.name = saved;
            return fits;
          }),
        );
      }
      const coords = await page.evaluate(() => {
        const rush = person(0, 2),
          qb = person(0, 0),
          wr = person(0, 6),
          cb = person(1, 24);
        const record = (i, p, stats) => {
          for (const [key, n] of Object.entries(stats))
            credit({ i, p }, key, n);
        };
        record(0, qb, {
          attempts: 12,
          completions: 8,
          passYards: 161,
          passTD: 2,
        });
        record(0, rush, { carries: 6, rushYards: 34, rushTD: 1 });
        record(0, wr, { recYards: 114, catches: 5, recTD: 2 });
        record(1, cb, { tackles: 4, interceptions: 1 });
        Object.assign(g.stats[0], {
          yards: 195,
          passing: 161,
          rushing: 34,
          completions: 8,
          passes: 12,
          longest: 57,
          downs: 9,
        });
        Object.assign(g.stats[1], {
          yards: 111,
          rushing: 27,
          completions: 6,
          passes: 10,
          longest: 32,
          downs: 5,
        });
        g.score = [21, 7];
        g.q = 4;
        phase("final");
        g.age = 480;
        render();
        const button = hits.find((r) => r.act === showGamePlayers);
        const box = canvas.getBoundingClientRect();
        return [
          box.x + ((button.x + button.w / 2) * box.width) / viewWidth(),
          box.y + ((button.y + button.h / 2) * box.height) / viewHeight(),
          cb.name,
        ];
      });
      await shot("final");
      await page.mouse.click(coords[0], coords[1]);
      const report = page.locator("#roadPanel");
      await report.waitFor();
      assert.match(await report.innerText(), /wyatt mercer/i);
      await shot("stats");
      await report.locator(".stat-views button").nth(1).click();
      assert((await report.textContent()).includes(coords[2]));
      await page.click("#roadDone");
      await page.evaluate(() => onGameFinished(g));
      if (phone && width > height)
        await page.setViewportSize({ width: height, height: width });
      await page.reload();
      await page.evaluate(() => {
        teams[roadIndex("TUC")].players[0].name = "Future QB";
      });
      await page.click("#trophyBtn");
      await page.click("#navRecord");
      await page.click("#history .stat-views button:nth-child(2)");
      const lines = page.locator("#history .player-lines");
      assert.match(await lines.textContent(), /Wyatt Mercer#1 QB/);
      assert(
        await lines.evaluate((el) =>
          Array.from(el.querySelectorAll("th,td")).every(
            (cell) => cell.scrollWidth <= cell.clientWidth + 1,
          ),
        ),
      );
      await shot("history");
      assert.deepEqual(errors, []);
      console.log("Player labels, box score and history passed", width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
