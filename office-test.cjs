const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const file = (name) =>
  require("url").pathToFileURL(require("path").resolve(name)).href;
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const [w, h] of [
      [1280, 840],
      [390, 844],
      [320, 680],
      [768, 900],
    ]) {
      const mobile = w < 600,
        p = await b.newPage({
          viewport: { width: w, height: h },
          hasTouch: mobile,
          isMobile: mobile,
          offline: true,
        });
      let errors = [];
      p.on("pageerror", (e) => {
        errors.push(e.message);
        console.log(e.message);
      });
      p.setDefaultTimeout(4000);
      await p.goto(
        file(w === 320 ? "BFL - Bigtime Football League.html" : "index.html"),
      );
      await p.evaluate(() => document.fonts.ready);
      const photo = async (name) => {
        if (process.env.BFL_PREVIEW)
          await p.screenshot({ path: "../hq-" + name + w + ".png" });
      };
      await p.click("#startBtn");
      await p.evaluate(() => {
        selected = [roadIndex("TUC"), roadIndex("AKR")];
        side = 0;
        render();
      });
      await photo("entry");
      const start = await p.evaluate(() => selected.slice());
      await p.click("#quickOptions");
      await p.click("#officeBtn");
      await p.waitForSelector(".oPhoto span");
      await p.evaluate(async () => {
        let img = new Image();
        img.src = getComputedStyle($(".oPhoto span")).backgroundImage.slice(
          5,
          -2,
        );
        await img.decode();
      });
      await photo("coach");
      await p.selectOption(
        ".oOpponent",
        await p.evaluate(() => String(roadIndex("AKR"))),
      );
      assert.match(await p.locator(".oOdds").innerText(), /65\.6%.*52\.2%/);
      await p.click(".oGo");
      await photo("roster");
      assert.equal(await p.locator(".oCard h3").textContent(), "Wyatt Mercer");
      const check = await p.evaluate(() => {
        const issues = [];
        const test = () => {
          for (const el of document.querySelectorAll(
            "#office,#officeBody,.oCard,.oBio,.oList,.oRanks,.oRow",
          ))
            if (el.scrollWidth > el.clientWidth + 1)
              issues.push(el.className || el.id);
        };
        const first = selected[0];
        for (let i = 0; i < teams.length; i++) {
          const t = teams[i];
          if (
            !t.players.every(
              (p, j) =>
                [...positions, ...defensiveSlots].includes(j) === p.pick <= 512,
            )
          )
            throw Error(t.city);
          if (
            t.players
              .filter((p) => p.pick > 512 && p.pick <= 576)
              .some((p) => p.group !== "Kick")
          )
            throw Error("specialists");
          const odd =
            Object.values(t.power.opponents)
              .flat()
              .reduce((sum, x) => sum + x, 0) / 62;
          if (Math.abs(odd - t.power.win) > 0.001)
            throw Error(t.city + " odds");
        }
        for (let i = 0; i < 4; i++) {
          document.querySelector('[data-group="' + i + '"]').click();
          test();
          for (const button of document.querySelectorAll("[data-slot]")) {
            button.click();
            if (
              $(".oCard h3").textContent !==
              teams[first].players[+button.dataset.slot].name
            )
              throw Error("Wrong card");
          }
        }
        document.querySelector('[data-office="rankings"]').click();
        test();
        return issues;
      });
      assert.deepEqual(check, []);
      await photo("ranks");
      await p.click(".oRow[data-team]");
      await p.click("#officeNext");
      await p.click("#officePrev");
      await p.keyboard.press("Escape");
      await p.waitForSelector("#office", { state: "hidden" });
      assert.deepEqual(await p.evaluate(() => selected.slice()), start);
      await p.click("#homeBtn");
      await p.click("#roadBtn");
      await p.waitForSelector("#road canvas");
      await photo("road");
      await p.click("#roadOffice");
      await p.waitForSelector("#office[open]");
      await p.click("#officeClose");
      assert(await p.locator("#road").isVisible());
      await p.evaluate(() => {
        startSeason(roadIndex("TUC"));
        season().opponent = "AKR";
        roadBoard.open();
      });
      await p.waitForSelector("#roadStats:visible");
      await photo("season");
      await p.evaluate(() => {
        season().players[teams[roadIndex("TUC")].players[0].num] = {
          attempts: 3,
          completions: 2,
          passYards: 44,
        };
      });
      await p.click("#roadOffice");
      await p.selectOption(
        "#officeCity",
        await p.evaluate(() => String(roadIndex("TUC"))),
      );
      await p.click('[data-office="roster"]');
      assert.match(await p.locator(".oSeason").textContent(), /44 pass yds/);
      await p.click("#officeClose");
      assert.deepEqual(errors, []);
      console.log("Coach's Office passed", w);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
