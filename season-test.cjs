const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const url =
  process.argv[2] ||
  require("node:url").pathToFileURL(require("node:path").resolve("index.html"))
    .href;
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(9000);
    const ev = (expr) => p.evaluate(expr),
      click = (id) => p.locator("#" + id).click();
    const portrait = () => p.setViewportSize({ width: 390, height: 844 });
    const landscape = async () => {
      await p.waitForFunction(()=>!!g && !rotationNotice.open);
      assert(await ev("!overlay && g.frame >= (g.road ? roadCheckpoint(season()).data.frame : 0) && ['kick','call'].includes(mode)"));
      await p.setViewportSize({ width: 844, height: 390 });
      await p.locator("#rotate").waitFor({state:"hidden"});
      assert(await ev("!overlay"));
    };
    const action = async (label) => {
      await p.waitForFunction(
        (label) =>
          document.querySelector("#roadAction").getAttribute("aria-label") ===
          label,
        label,
      );
      await click("roadAction");
      if (["START GAME","REMATCH","RESUME GAME"].includes(label)) await landscape();
    };
    const finish = async (win, yds) =>
      ev(
        `g.playerStats[0]={12:{pos:"QB",passYards:${yds},attempts:1,completions:1}};g.q=5;g.time=0;g.score=${win ? "[20,17]" : "[17,20]"};dead('END',call);proceed();onGameFinished(g);render();press('Enter');render()`,
      );
    await p.goto(url);
    await ev("setQuarterLength(2)");
    await click("roadBtn");
    await p.waitForFunction(
      () =>
        document.querySelector("#roadAction").getAttribute("aria-label") ===
        "START SEASON",
    );
    const b = await p.locator("#roadStage canvas").boundingBox();
    await p.touchscreen.tap(b.x + b.width * 0.13, b.y + b.height * 0.23);
    await click("roadAction");
    assert.equal(await ev("season().team"), "HFD");
    await action("DRAW OPPONENT");
    const opponent = await ev("season().opponent");
    assert(opponent && opponent !== "HFD");
    const schedule = await ev("season().venues");
    assert.equal(schedule.length, 31);
    assert([15,16].includes(schedule.filter(n=>n===0).length));
    assert.equal(await ev("new Set(teams.map(parkName)).size"),32);
    await action("START GAME");
    assert.equal(await ev("hostClub().abbr"), schedule[0] ? opponent : "HFD");
    await p.waitForFunction("!!document.fullscreenElement");
    assert.deepEqual(await ev("[g.road.team,club(1).abbr,g.period]"), [
      "HFD",
      opponent,
      7200,
    ]);
    await ev(
      "drive(1,400);g.calls=[2,0];lineup();g.chosen=7;snap();drive(0,320);g.q=3;g.time=1234;g.score=[10,14];g.down=3;g.stats[0].rushing=19;call();render()",
    );
    await click("exitGame");
    await click("confirmYes");
    await portrait();
    await p.waitForFunction("!document.fullscreenElement");
    await p.waitForSelector('#roadAction[aria-label="RESUME GAME"]');
    assert.match(await p.textContent("#roadStatus"), /Q3.*HFD 10.*14/);
    for (const [width, height] of [[320, 568], [390, 710], [390, 844]]) {
      await p.setViewportSize({ width, height });
      assert(await ev(`(() => {
        const road = $("#road"), bounds = road.getBoundingClientRect();
        const buttons = [...document.querySelectorAll("#roadNav button:not([hidden])")];
        return bounds.width === innerWidth && bounds.height === innerHeight &&
          getComputedStyle(road).borderWidth === "0px" &&
          road.scrollHeight === road.clientHeight &&
          buttons.length === 2 && buttons.every(btn => {
            const b = btn.getBoundingClientRect();
            return b.height >= 44 && b.bottom <= innerHeight && b.right <= innerWidth &&
              btn.scrollWidth <= btn.clientWidth && btn.scrollHeight <= btn.clientHeight;
          });
      })()`), "Season board and footer fit " + width + "x" + height);
    }
    await click("roadHome");
    const snap = await ev("JSON.stringify(season())");
    await click("startBtn");
    assert.deepEqual(await ev("selected"), [11, 24]);
    await ev("setQuarterLength(1);newGame();render()");
    await landscape();
    assert.equal(await ev("homeSide()"), 0);
    await finish(true, 999);
    assert.equal(await ev("JSON.stringify(season())"), snap);
    await portrait();
    await p.reload();
    await click("roadBtn");
    await action("RESUME GAME");
    assert(await ev("g.lastDefender === defensiveSlots[7]"));
    assert.deepEqual(
      await ev(
        "[g.q,g.time,g.down,g.score,g.spot,g.stats[0].rushing,g.period,club(1).abbr,mode]",
      ),
      [3, 1234, 3, [10, 14], 320, 19, 7200, opponent, "call"],
    );
    await finish(false, 25);
    await p.keyboard.press("Enter");
    await portrait();
    assert(await p.isVisible("#roadRedraw"));
    const marker = async (abbr, type) => p.waitForFunction(({abbr, type}) => {
      const canvas = document.querySelector("#roadStage canvas");
      if (!canvas || canvas.width !== 960) return false;
      const k = teams[roadIndex(abbr)].order;
      const x = 12 + (k % 4) * 115, y = 187 + (k >> 3) * 136 + (k % 8 >= 4 ? 60 : 0);
      // Probe the mark itself. Counting nearby red pixels also counts Branson's helmet.
      const ctx = canvas.getContext("2d");
      const [r,g,b] = ctx.getImageData(2*x + (type === "loss" ? 26 : 22), 2*y + 24, 1, 1).data;
      return type === "loss" ? r > 180 && g < 150 && b < 150 : r === 83 && g === 240 && b === 212;
    }, {abbr, type});
    await marker(opponent, "loss");
    const lossTile = p.locator('#roadWins button[aria-label^="View loss"]');
    await lossTile.tap();
    const losses = p.locator("#roadDetails .past-game");
    assert.deepEqual(await losses.locator(".club b").allTextContents(), ["17", "20"]);
    assert(await losses.locator(".team-totals").isVisible());
    await losses.locator(".stat-views button").nth(1).tap();
    assert.match(await losses.locator(".player-lines").textContent(), /25/);
    await click("roadDone");
    // A newer loss should open first. Exclude other seasons and Quick Game.
    await ev(`{
      const games = roadRecord().games, loss = games[0];
      games.unshift({...loss,season:undefined}, {...loss,season:99}, {...loss,round:2,score:[7,14]});
    }`);
    await lossTile.click();
    assert.equal(await losses.count(), 2);
    assert.deepEqual(await losses.locator(".club b").allTextContents(), ["7","14","17","20"]);
    assert.equal(await losses.first().evaluate(el => el.open), true);
    await losses.last().locator("summary").click();
    assert(await losses.last().locator(".team-totals").isVisible());
    await click("roadDone");
    await ev("roadRecord().games.splice(0,3)");
    await action("REMATCH");
    assert.deepEqual(await ev("[club(1).abbr,g.road.round,g.score]"), [
      opponent,
      2,
      [0, 0],
    ]);
    await finish(true, 32);
    await p.keyboard.press("Enter");
    await portrait();
    await marker(opponent, "win");
    assert.equal(await lossTile.count(), 0);
    await click("seasonMenu");
    await click("roadStats");
    assert.deepEqual(
      await ev(
        "[season().wins,season().losses,season().players[12].passYards,season().streak]",
      ),
      [[opponent], 1, 57, 1],
    );
    assert.match(await p.locator("#roadDetails").textContent(), /57/);
    await click("roadDone");
    await click("roadHome");
    assert.equal(await p.textContent("#roadBtn span"), "HFD");
    assert.match(await p.textContent("#roadBtn strong"), /1 W.*1 L/);
    assert(await p.isVisible("#roadBtn img"));
    assert.equal(await p.locator("#titleActions > button:visible").count(), 2);
    await click("trophyBtn");
    await click("navRecord");
    assert.deepEqual(await p.locator(".game-mode").allTextContents(), [
      "Road to Glory · S1 · Game 2",
      "Road to Glory · S1 · Game 1",
      "Quick Game",
    ]);
    await click("close-history");
    await click("roadBtn");
    await action("DRAW OPPONENT");
    const next = await ev("season().opponent");
    assert.notEqual(next, opponent);
    assert.equal(await p.locator("#roadWins button").count(), 0);
    await p.reload();
    await click("roadBtn");
    const wins = p.locator("#roadWins button");
    const boxScore = p.locator("#roadDetails .past-game");
    // Simulate a more recent exhibition with the same teams.
    await p.evaluate(() => {
      const games = roadRecord().games;
      games.unshift({ ...games[0], season: undefined, score: [42, 0] });
    });
    const before = await ev("JSON.stringify(roadRecord())");
    await wins.first().tap();
    assert.equal(await wins.count(), 1);
    assert.deepEqual(await boxScore.locator(".club b").allTextContents(), [
      "20",
      "17",
    ]);
    assert.equal(
      await boxScore.locator(".game-mode").textContent(),
      "Road to Glory · S1 · Game 2",
    );
    assert.match(await boxScore.locator(".length").textContent(), /OT/);
    assert(await boxScore.locator(".team-totals").isVisible());
    const views = boxScore.locator(".stat-views button");
    await views.nth(1).tap();
    assert.match(await boxScore.locator(".player-lines").textContent(), /32/);
    await views.nth(2).tap();
    assert.equal(await views.nth(2).getAttribute("aria-pressed"), "true");
    await click("roadDone");
    assert.equal(await ev("JSON.stringify(roadRecord())"), before);
    assert.equal(await ev("season().opponent"), next);
    await ev("roadRecord().games.shift()");
    // A pruned box score must not fall back to the loss.
    await ev("window.savedWin = roadRecord().games.shift()");
    await wins.first().click();
    assert.match(await p.locator("#roadDetails").textContent(), /no longer/);
    await click("roadDone");
    await ev("roadRecord().games.unshift(window.savedWin)");
    await action("START GAME");
    assert.equal(await ev("club(1).abbr"), next);
    await ev("kick(0,'punt');leaveRoad(false)");
    await portrait();
    await p.reload();
    await click("roadBtn");
    await action("RESUME GAME");
    assert.deepEqual(await ev("[mode,g.kind,g.kicker]"), ["kick", "punt", 0]);
    await finish(true, 2);
    await p.keyboard.press("Enter");
    await portrait();
    // Advance through every remaining draw and a perfect second season.
    const complete = () =>
      p.evaluate(async () => {
        const tiers = [];
        while (season().wins.length < roadLimit) {
          await roadBoard.open();
          $("#roadAction").click();
          if (
            !season().opponent ||
            season().wins.includes(season().opponent) ||
            season().opponent === season().team
          )
            throw Error("ineligible opponent");
          await roadBoard.open(); // returning to the board must retain the draw
          $("#roadAction").click();
          tiers.push(g.road.tier);
          drive(1, 440);
          g.calls[0] = 3;
          lineup();
          snap();
          for (let n = 0; n < 90 && mode === "live"; n++) step();
          g.injury = null;
          g.q = 4;
          g.time = 0;
          g.score = [14, 7];
          dead("END", call);
          proceed();
          leaveRoad(false);
        }
        return tiers;
      });
    const tiers = await complete();
    assert.deepEqual(tiers, [
      ...Array(6).fill(0),
      ...Array(8).fill(1),
      ...Array(8).fill(2),
      ...Array(6).fill(3),
      4,
    ]);
    assert.equal(await ev("new Set(season().wins).size"), 31);
    await action("SEASON BOARD");
    assert.equal(await wins.count(), 31);
    const desktop = await p.context().newCDPSession(p);
    await desktop.send("Emulation.setTouchEmulationEnabled", { enabled:false });
    await p.setViewportSize({ width: 1280, height: 850 });
    await p.waitForFunction(
      () => document.querySelector("#roadStage canvas").width === 1920,
    );
    await wins.first().focus();
    await p.keyboard.press("Enter");
    assert.match(await boxScore.locator(".game-mode").textContent(), /S1/);
    await p.keyboard.press("Escape");
    assert(await p.locator("#road").isVisible());
    await action("NEW SEASON");
    await action("START SEASON");
    assert.deepEqual(
      await ev("[quarters,season().number,season().wins,season().players]"),
      [1, 2, [], {}],
    );
    assert.equal((await complete()).length, 31);
    await portrait();
    await p.reload();
    assert.equal(await p.textContent("#roadBtn span"), "New Season");
    await click("roadBtn");
    await p.waitForSelector('#roadAction[aria-label="START SEASON"]');
    await click("roadHome");
    await wins.first().click();
    assert.match(await boxScore.locator(".game-mode").textContent(), /S2/);
    await click("roadDone");
    await click("roadHome");
    await click("trophyBtn");
    assert.equal(await p.locator(".roadRow").count(), 2);
    await p.locator("#roadDetails summary").last().click();
    await p.waitForSelector("#roadDetails .player-lines table");
    assert.match(
      await p.locator(".roadRow").first().textContent(),
      /Perfect season/,
    );
    assert.deepEqual(
      await ev(
        "[loadRecord().wins,loadRecord().losses,loadRecord().games.length]",
      ),
      [63, 1, 64],
    );
    // Leave two opponents. A redraw must skip the last loss exactly once.
    await p.reload();
    await ev(`startSeason(roadIndex("SYR"));
      const state = season();
      state.wins = roadTeams.filter(a=>!["SYR","FWA","BOI"].includes(a));
      for (const code of state.wins) addLeagueWeek(state,code,[21,7],0);
      addLeagueWeek(state,"FWA",[10,14],1);
      state.opponent="FWA"; state.retry=true; state.losses=1;
      storeRecord(roadRecord());`);
    await click("roadBtn");
    await click("roadRedraw");
    assert.deepEqual(await ev("[season().opponent,season().retry,season().losses,season().wins.length]"),["BOI",false,1,29]);
    await p.reload();
    await click("roadBtn");
    await p.waitForSelector('#roadAction[aria-label="START GAME"]');
    assert(await p.isHidden("#roadRedraw"));
    assert.equal(await ev("season().opponent"),"BOI");
    await marker("FWA", "loss");
    await lossTile.tap();
    assert.match(await p.locator("#roadDetails").textContent(), /no longer/);
    await click("roadDone");
    await action("START GAME");
    await finish(true, 0);
    await p.keyboard.press("Enter");
    await portrait();
    await action("DRAW OPPONENT");
    assert.equal(await ev("season().opponent"),"FWA");
    await action("START GAME");
    await finish(false, 0);
    await p.keyboard.press("Enter");
    await portrait();
    await p.waitForSelector('#roadAction[aria-label="REMATCH"]');
    assert(await p.isHidden("#roadRedraw"));
    assert.equal(await ev("season().wins.length"),30);
    assert.deepEqual(errors, []);
    console.log(
      "Season draw, checkpoint, exhibition isolation, retries, history, tiers, all 31 opponents and both championships passed",
    );
  } finally {
    await browser.close();
  }
})();
