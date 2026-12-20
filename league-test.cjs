const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const mobile of [true, false]) {
      const p = await b.newPage({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1150, height: 880 },
        hasTouch: mobile,
        isMobile: mobile,
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(12000);
      await p.goto(
        require("url").pathToFileURL(require("path").resolve("index.html"))
          .href,
      );
      const snap = await p.evaluate(() => {
        sound = false;
        startSeason(roadIndex("HFD"));
        const s = season();
        s.leagueSeed = 244;
        const check = (c, m) => {
          if (!c) throw Error(m);
        };
        const old = [];
        for (let i = 0; i < 10; i++) {
          s.opponent = roadTeams.filter((c) => c !== s.team && c !== "TUC")[
            s.wins.length
          ];
          const won = i % 3 !== 1;
          const game = {
            teams: [s.team, s.opponent],
            score: won ? [24, 14] : [7, 10],
            playerStats: [{}, {}],
          };
          const match = {
            road: {
              round: i + 1,
              team: s.team,
              opponent: s.opponent,
              number: s.number,
            },
          };
          finishRoad(roadRecord(), match, game);
          finishRoad(roadRecord(), match, game);
          old.push(game);
        }
        check(s.weeks.length === 10, "duplicate");
        for (const week of s.weeks) {
          check(
            week.length === 16 &&
              new Set(week.flatMap((g) => g.slice(0, 2))).size === 32,
            "schedule",
          );
          check(
            week.every((g) => Number.isFinite(g[2] + g[3]) && g[2] !== g[3]),
            "scores",
          );
        }
        const table = leagueTable(s),
          user = table.find((r) => r.code === s.team);
        check(
          table.every((r) => r.w + r.l === 10) &&
            table.reduce((n, r) => n + r.pf - r.pa, 0) === 0,
          "balance",
        );
        check(
          user.w === 7 && user.l === 3 && user.pf === 189 && user.pa === 128,
          "user record",
        );
        const legacy = structuredClone(s);
        delete legacy.weeks;
        restoreLeague(legacy, old);
        check(
          legacy.weeks.every((w, i) => w[0].join() === s.weeks[i][0].join()),
          "backfill",
        );
        delete legacy.weeks;
        restoreLeague(legacy, old.slice(5));
        check(
          leagueTable(legacy).find((r) => r.code === s.team).w === 7,
          "missing history",
        );
        storeRecord(roadRecord());
        return JSON.stringify(s.weeks);
      });
      await p.reload();
      assert.equal(
        await p.evaluate(() => JSON.stringify(season().weeks)),
        snap,
      );
      await p.click("#roadBtn");
      await p.click("#seasonMenu");
      await p.click("#roadScores");
      assert.equal(await p.locator(".league-score").count(), 17);
      await p.click(".week-nav button:first-child");
      assert.equal(await p.textContent("#roadPanelTitle"), "Week 9 scores");
      await p.click("#roadDone");
      await p.click("#seasonMenu");
      await p.click("#roadRanks");
      if (mobile) {
        await p.click("#roadAction");
        assert.equal(
          await p.getAttribute("#roadAction", "aria-label"),
          "Ranks 1–16",
        );
      } else assert(await p.isHidden("#roadAction"));
      await p.click("#roadBack");
      await p.click("#roadAction");
      await p.waitForFunction(
        () =>
          !document.querySelector("#roadAction").disabled && document.querySelector("#roadAction").getAttribute("aria-label") ===
          "START GAME",
      );
      // The reveal fills the viewport even when the buttons are in a narrower column.
      const banner = await p.locator("#roadStage canvas").boundingBox();
      assert(Math.abs(banner.x) < 1 && Math.abs(banner.width - p.viewportSize().width) < 1);
      assert(await p.locator("#road").evaluate(d => d.scrollHeight === d.clientHeight));
      await p.click("#roadBack");
      assert(await p.isVisible('#seasonMenu'));
      assert.deepEqual(errors, []);
      await p.close();
    }
    console.log(
      "Weekly scores, standings, legacy migration, replay protection and reveal passed",
    );
  } finally {
    await b.close();
  }
})();
