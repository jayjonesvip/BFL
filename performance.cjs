const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Bigtime Football League.html"),
      ).href,
    );
    await p.click("#prefBtn");
    await p.click("#tracks summary");
    await p.click("#listen");
    const audio = await p.evaluate(() => {
      const all = [];
      for (const which of ["songs", "effects"])
        for (const id of Object.keys(bflScore[which])) {
          const start = performance.now(),
            pcm =
              which === "songs"
                ? renderSong(bflScore, +id).pcm
                : renderEffect(bflScore, id),
            duration = performance.now() - start;
          let peak = 0,
            rms = 0;
          for (const v of pcm) {
            peak = Math.max(peak, Math.abs(v));
            rms += v * v;
          }
          all.push({ id, peak, rms: Math.sqrt(rms / pcm.length), duration });
        }
      return {
        count: all.length,
        peak: Math.max(...all.map((a) => a.peak)),
        min: Math.min(...all.map((a) => a.rms)),
        maxTime: Math.max(...all.map((a) => a.duration)),
        audio: ac.state,
        playing: document.querySelector("#music-state").textContent,
      };
    });
    console.log(audio);
    assert(
      audio.min > 0.005 &&
        audio.peak < 1 &&
        audio.audio === "running" &&
        audio.playing.startsWith("Playing"),
    );
    await p.click("#music-close");
    await p.click("#startBtn");
    assert.equal(await p.locator("#lineups, #lineup-panel").count(), 0);
    await p.keyboard.press("Enter");
    await p.evaluate(() => {
      drive(0, 200);
      render();
    });
    await p.keyboard.press("2");
    await p.keyboard.press("5");
    const data = await p.evaluate(async () => {
      const stadium = stands;
      const test = async (animate) => {
        stands = animate ? stadium : () => {};

        newGame();
        drive(0, 200);
        g.calls = [0, 2];
        lineup();
        snap();
        held.add("ArrowRight");
        const time = [],
          interval = [];
        let prev;
        for (let i = 0; i < 70; i++) {
          const now = await new Promise(requestAnimationFrame);
          if (prev && i > 9) interval.push(now - prev);
          prev = now;
          const start = performance.now();
          render();
          if (i > 9) time.push(performance.now() - start);
        }
        function stats(a) {
          a.sort((x, y) => x - y);
          return [
            a[Math.floor(a.length * 0.5)],
            a[Math.floor(a.length * 0.95)],
          ].map((x) => Math.round(x * 100) / 100);
        }
        return { render: stats(time), interval: stats(interval) };
      };
      await test(true);
      const on = await test(true),
        off = await test(false);
      stands = stadium;
      return {
        off,
        on,
        crowdFrames: [...artCache.keys()].filter((k) => k.startsWith("fans"))
          .length,
      };
    });
    console.log(data);
    assert.equal(data.crowdFrames, 4);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
