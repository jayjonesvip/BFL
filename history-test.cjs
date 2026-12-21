const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const url =
  process.argv[2] ||
  require("node:url").pathToFileURL(require("node:path").resolve("index.html"))
    .href;
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(3500);
    await p.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
    });
    await p.goto(url);
    const ev = (expr) => p.evaluate(expr);
    await ev(
      'localStorage.setItem("bfl.record",JSON.stringify({wins:7,losses:3}))',
    );
    await p.reload();
    assert.equal(await p.textContent("#roadBtn span"), "New Season");
    await p.click("#trophyBtn");
    await p.click("#navRecord");
    assert(await p.isVisible("#history-note"));
    assert.equal(await p.locator(".past-game").count(), 0);
    await p.keyboard.press("Escape");
    await p.click("#prefBtn");
    await ev(
      '$("#crowd-level").value="41";$("#crowd-level").dispatchEvent(new Event("input"));$("#music-level").value="0";$("#music-level").dispatchEvent(new Event("input"))',
    );
    await p.click("#music-close");
    await p.reload();
    assert.equal(await ev('$("#crowd-level").value'), "41");
    await p.click("#startBtn");
    await p.evaluate(() => {
      window.started = [];
      window.stopped = [];
      const proto = AudioBufferSourceNode.prototype,
        start = proto.start,
        stop = proto.stop;
      proto.start = function (...args) {
        if (this.loop) started.push(this.buffer.length);
        return start.apply(this, args);
      };
      proto.stop = function (...args) {
        if (this.loop) stopped.push(this.buffer.length);
        return stop.apply(this, args);
      };
      newGame();
      drive(0, 320);
      render();
    });
    assert.deepEqual(await ev("started"), [144000, 96000]);
    assert(!(await p.isVisible("#navRecord")));
    await ev('$("#navRecord").click()');
    assert.equal(await ev("overlay"), "pause");
    assert.deepEqual(await ev("stopped"), [144000, 96000]);
    await p.keyboard.press("x");
    assert.equal(await ev("overlay"), "pause");
    await p.click("#close-history");
    await ev("pause();render();toggleSound();render();toggleSound();render()");
    assert.equal(await ev("started.length"), 6);
    assert.equal(await ev("stopped.length"), 4);
    await p.evaluate(() => {
      const finish = (i) => {
        selected = [11, i === 10 ? 24 : 22];
        newGame();
        Object.assign(g.stats[0], {
          yards: 180 + i,
          rushing: 60,
          passes: 17,
          completions: 12,
          turnovers: 1,
          downs: 7,
          longest: 32,
        });
        Object.assign(g.stats[1], {
          yards: 230,
          rushing: 78,
          passes: 20,
          completions: 9,
          turnovers: 2,
          downs: 8,
          longest: 42,
        });
        if (i === 10) {
          g.playerStats = [
            {
              12: {
                pos: "QB",
                attempts: 17,
                completions: 12,
                passYards: 130,
                passTD: 1,
                picksThrown: 1,
              },
              4: { pos: "HB", carries: 9, rushYards: 60, rushTD: 1 },
              88: { pos: "WR", catches: 12, recYards: 130, recTD: 1 },
              0: { pos: "CB", tackles: 4, interceptions: 2 },
            },
            { 12: { pos: "CB", interceptions: 1 } },
          ];
        } else delete g.playerStats; // saved before individual stats
        g.score = i % 2 ? [14, 21] : [23, 20];
        g.q = i === 10 ? 5 : 4;
        g.time = 0;
        dead("END", call);
        proceed();
        onGameFinished(g); // repeated notification must not count twice
        g.score[0] = 99;
        g.stats[0].yards = 500;
        if (i === 10) g.playerStats[0][12].attempts = 100;
      };
      for (let i = 0; i < 11; i++) finish(i);
    });
    await p.reload();
    assert.deepEqual(
      await ev('[$("#winCount").textContent,$("#lossCount").textContent]'),
      ["13", "8"],
    );
    await p.setViewportSize({ width: 320, height: 568 });
    assert.equal(await p.textContent("#roadBtn span"), "New Season");
    await p.click("#trophyBtn");
    await p.click("#navRecord");
    assert.equal(await p.locator(".past-game").count(), 10);
    const latest = p.locator(".past-game").first();
    assert.deepEqual(await latest.locator(".club span").allTextContents(), [
      "RENO",
      "ALBUQUERQUE",
    ]);
    assert.deepEqual(await latest.locator(".club b").allTextContents(), [
      "23",
      "20",
    ]);
    assert.match(await latest.locator(".length").textContent(), /OT/);
    assert.deepEqual(await latest.locator("tbody td").allTextContents(), [
      "190",
      "230",
      "60",
      "78",
      "130",
      "152",
      "12 / 17",
      "9 / 20",
      "7",
      "8",
      "32",
      "42",
      "1",
      "2",
    ]);
    assert.equal(
      await ev('$("#history").scrollWidth <= $("#history").clientWidth'),
      true,
    );
    const views = latest.locator(".stat-views button");
    assert.deepEqual(await views.allTextContents(), [
      "Team stats",
      "RNO players",
      "ABQ players",
    ]);
    await views.nth(1).click();
    assert(!(await latest.locator(".team-totals").isVisible()));
    const lines = latest.locator(".player-lines");
    assert.deepEqual(await lines.locator("tbody b").allTextContents(), [
      "#12",
      "#4",
      "#88",
      "#0",
    ]);
    assert.deepEqual(await lines.locator("td").allTextContents(), [
      "12/17",
      "130",
      "1",
      "1",
      "9",
      "60",
      "1",
      "12",
      "130",
      "1",
      "4",
      "2",
    ]);
    assert(await ev('$("#history").scrollWidth <= $("#history").clientWidth'));
    await views.nth(2).click();
    assert.deepEqual(await lines.locator("td").allTextContents(), ["0", "1"]);
    await views.first().click();
    assert(await latest.locator(".team-totals").isVisible());
    assert(!(await lines.isVisible()));
    await p.click("#older-games");
    assert.equal(await p.locator(".past-game").count(), 11);
    await p.locator("#history summary").last().click();
    assert(await p.locator(".past-game table").last().isVisible());
    assert(!(await p.locator(".stat-views").last().isVisible()));
    assert.deepEqual(errors, []);
    console.log(
      "Legacy record, history, stats, pagination, pause, crowd playback and saved volume passed",
    );
  } finally {
    await browser.close();
  }
})();
