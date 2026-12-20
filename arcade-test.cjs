const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const url = require("url").pathToFileURL(
  require("path").resolve("BFL - Bigtime Football League.html"),
).href;
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1120, height: 810 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const ev = (s) => p.evaluate(s),
      key = (k) => p.keyboard.press(k);
    const snap = async (name) => {
      if (process.argv.includes("--preview"))
        await p.screenshot({ path: "../arcade-" + name + ".png" });
    };
    async function click(x, y) {
      const c = await p.locator("canvas").boundingBox(),
        [w, h] = await ev("[viewWidth(),viewHeight()]");
      const offset = h === 224 ? (w - 256) / 2 : 0;
      await p.mouse.click(
        c.x + ((x + offset) * c.width) / w,
        c.y + (y * c.height) / h,
      );
    }
    await p.goto(url);
    await p.click("#startBtn");
    await p.evaluate("document.fonts.ready");
    const stats = p.locator("#game-stats");
    assert.equal(await stats.isVisible(), false);
    await snap("menu");
    await key("q");
    await key("2");
    assert.equal(await ev("mode"), "menu");
    await key("Enter");
    assert.deepEqual(
      await ev("[mode,g.kind,g.kicker,g.time,quarters,playing(1)]"),
      ["kick", "kickoff", 1, 18000, 5, false],
    );
    for (const [width, height, wide] of [
      [1366, 768, true], [1024, 768, false], [900, 440, false], [1120, 810, true],
    ]) {
      await p.setViewportSize({ width, height });
      await ev(`$("#viewtype").value="${wide ? "wide" : "classic"}"; $("#viewtype").onchange();render()`);
      const field = await p.locator("canvas").boundingBox(),
        bar = await stats.boundingBox(),
        controls = await p.locator("nav").boundingBox();
      assert(Math.abs(field.width / field.height - (wide ? 16 / 9 : 4 / 3)) < 0.002);
      assert.equal(bar.width, field.width);
      assert(bar.y >= field.y + field.height && bar.y + bar.height <= height);
      assert.equal(controls,null);
      assert(await stats.evaluate((panel) => {
        const [home, away] = panel.querySelectorAll("tbody tr");
        return home.offsetTop === away.offsetTop &&
          home.cells[0].offsetLeft < away.cells[0].offsetLeft &&
          [...panel.querySelectorAll("td")].every((cell) =>
            cell.dataset.stat && cell.scrollWidth <= cell.clientWidth &&
            cell.scrollHeight <= cell.clientHeight);
      }));
    }
    await ev("drive(0,200);render()");
    await key("1");
    await key("1");
    await key("x");
    await ev("g.carrier.x=800;endOfPlay(800,'');render()");
    await snap("score");
    assert.equal(await ev("g.stats[0].longest"), 75);
    const totals = () => stats.locator("td").allTextContents();
    assert.deepEqual(await totals(), ["75", "0", "0", "0", "0", "0"]);
    await ev("proceed();g.meter=.5;launch();land();proceed();render()");
    assert.deepEqual(await ev("[g.score,g.spot,g.off,g.kicker,g.kind,mode]"), [
      [7, 0],
      280,
      0,
      0,
      "kickoff",
      "kick",
    ]);
    await key("x");
    assert.deepEqual(await ev("[mode,g.actors[0].i]"), ["airKick", 1]);
    await ev("land()");
    assert.equal(await ev("g.off"), 1);
    await ev("g.q=2;g.time=0;dead('END',call);proceed();g.next()");
    assert.deepEqual(await ev("[mode,g.time,g.off,g.spot]"), [
      "kick",
      18000,
      0,
      280,
    ]);
    const finish = (a, b, q = 4) =>
      ev(
        "g.q=" +
          q +
          ";g.time=0;g.score=[" +
          a +
          "," +
          b +
          "];dead('END',call);proceed();if(mode==='final')press('Enter');render()",
      );
    await finish(21, 7);
    await snap("result");
    assert.deepEqual(await ev("[mode,g.series]"), ["final", [1, 0]]);
    await key("Enter");
    assert.deepEqual(
      await ev(
        "[mode,g.series,g.score,g.q,g.time,selected,!replay.available()]",
      ),
      ["kick", [1, 0], [0, 0], 1, 18000, [11, 24], true],
    );
    assert.deepEqual(await totals(), ["0", "0", "0", "0", "0", "0"]);
    await finish(0, 7);
    await click(45, 200);
    assert.deepEqual(await ev("g.series"), [1, 1]);
    await finish(7, 7);
    assert.deepEqual(await ev("[mode,g.q,g.time]"), ["break", 5, 0]);
    await ev("g.next()");
    assert.deepEqual(await ev("[mode,g.kicker]"), ["kick", 1]);
    await finish(7, 7, 5);
    assert.notEqual(await ev("mode"), "final");
    await finish(10, 7, 5);
    assert.deepEqual(await ev("g.series"), [2, 1]);
    await click(130, 200);
    assert(
      await ev(
        "selected[0]===11&&![11,24].includes(selected[1])&&mode==='kick'&&g.kind==='kickoff'&&g.series.every(x=>x===0)",
      ),
    );
    await finish(0, 3);
    await key("Escape");
    assert.equal(await ev("mode"), "menu");
    const teams = await ev("selected.slice()");
    await p.click("#shuffle");
    const after = await ev("selected.slice()");
    assert(after.every((t) => !teams.includes(t)) && after[0] !== after[1]);
    await key("2");
    assert.deepEqual(await ev("[playing(0),playing(1)]"), [true, false]);
    await p.click("#quickOptions");
    await p.click("[data-min=\"1\"]");
    await p.click("#quickDone");
    await click(88, 212);
    assert.deepEqual(await ev("[mode,playing(1),g.time,quarters,g.kind]"), [
      "kick",
      false,
      3600,
      1,
      "kickoff",
    ]);
    await finish(21, 24, 5);
    await click(220, 200);
    await key("t");
    await key("Enter");
    assert.deepEqual(await ev("[mode,g.time,playing(1)]"), [
      "kick",
      7200,
      false,
    ]);
    await finish(3, 0);
    await key("n");
    assert.deepEqual(await ev("[mode,g.time,playing(1),g.series]"), [
      "kick",
      7200,
      false,
      [0, 0],
    ]);
    await p.setViewportSize({ width: 390, height: 820 });
    await p.reload();
    await p.click("#startBtn");
    // Shuffle does not set a favorite. Deliberate home picks do.
    assert.deepEqual(await ev("selected"), [11, 24]);
    await key("ArrowRight");
    await p.reload();
    await p.click("#startBtn");
    assert.deepEqual(await ev("selected"), [12, 24]);
    await ev("change(1,1);listOpen(0);selectTeam(24);render()");
    await p.reload();
    await p.click("#startBtn");
    assert.deepEqual(await ev("selected"), [24, 25]);
    await ev("shuffleTeams();change(1,-1);render()");
    const cpu = await ev("selected[1]");
    await p.reload();
    await p.click("#startBtn");
    assert.deepEqual(await ev("selected"), [24, cpu === 24 ? 11 : cpu]);
    await ev('localStorage.setItem("bfl.homeTeam","unknown");localStorage.removeItem("bfl.opponent")');
    await p.reload();
    await p.click("#startBtn");
    assert.deepEqual(await ev("selected"), [11, 24]);
    await key("o");
    assert.equal(await ev("mode"), "menu");
    await click(280, 210);
    assert.equal(await ev("mode"), "kick");
    await p.reload();
    await p.click("#startBtn");
    await click(65, 212);
    assert.deepEqual(await ev("[mode,g.time]"), ["kick", 7200]);
    assert.deepEqual(errors, []);
    console.log(
      "Standard kickoffs, post-score placement, halftime, OT, rematches, series, shuffle, single player and narrow screens passed.",
    );
  } finally {
    await browser.close();
  }
})();
