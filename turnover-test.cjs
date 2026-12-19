const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("fs");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
      window.voices = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        voices.push([this.buffer.length, this.loop]);
        return start.apply(this, args);
      };
    });
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Bigtime Football League.html"),
      ).href,
    );
    await p.click("#startBtn");
    await p.keyboard.press("Enter");
    await p.evaluate(() => {
      drive(0, 200);
      render();
    });
    await p.evaluate(() => {
      selected = [24, 0];
      render();
    });
    const music = await p.evaluate(() => {
      function cue(down, spot, q, lead) {
        drive(0, coord(spot, 0));
        Object.assign(g, { down, q, time: 60 * 60, score: [lead, 0] });
        render();
        g.calls = [5, 6];
        lineup();
        voices.length = 0;
        render();
        snap();
        render();
        return voices.filter(([, loop]) => loop).map(([length]) =>
          [60, 62, 64, 66].find((id) => {
            const song = bflScore.songs[id];
            return song.step * song.roots.length * 16 === length;
          }),
        );
      }
      const themes = [
        cue(1, 40, 1, 0),
        cue(3, 40, 1, 0),
        cue(4, 40, 1, 0),
        cue(2, 80, 1, 0),
        cue(1, 40, 4, 8),
        cue(1, 40, 4, 9),
        cue(1, 40, 5, 0),
      ];
      const field = document.querySelector("#field-mode");
      field.value = "64";
      field.onchange();
      themes.push(cue(1, 40, 1, 0));
      field.value = "auto";
      field.onchange();
      return themes;
    });
    assert.deepEqual(music, [
      [60, 66], [60, 64], [60, 64], [60, 64],
      [60, 62], [60, 66], [60, 62], [64],
    ]);
    for (let i of [0, 1]) {
      const result = await p.evaluate((i) => {
        wideField = !i;
        drive(i, 400);
        g.calls = [5, 6];
        lineup();
        snap();
        render();
        const d = defenders()[7];
        voices.length = 0;
        interception(d);
        g.live += 7;
        render();
        const toast = canvas.toDataURL(),
          cue = bflScore.songs[36];
        const sounds = voices.slice();
        voices.length = 0;
        g.live += 110;
        render();
        const repeats = voices.length;
        d.x = coord(100, d.i);
        endOfPlay(d.x, "");
        g.age = 39;
        render();
        return {
          toast,
          td: canvas.toDataURL(),
          score: g.score,
          who: g.off,
          sounds,
          repeats,
          expected: [
            ...(d.i !== homeSide() ? [[atob(crowdAudio.awayPick).length, false]] : []),
            [renderEffect(bflScore, "interception").length, false],
            [cue.step * cue.roots.length * 16, true],
          ],
          ending: voices.slice(),
        };
      }, i);
      assert.equal(result.who, 1 - i);
      assert.equal(result.score[1 - i], 6);
      assert.deepEqual(result.sounds, result.expected);
      assert.equal(result.repeats, 0);
      assert.ok(result.ending.length > 0);
      if (process.argv.includes("--preview"))
        for (const k of ["toast", "td"])
          fs.writeFileSync(
            "../" + k + "-test" + i + ".png",
            Buffer.from(result[k].split(",")[1], "base64"),
          );
      await p.keyboard.press("Enter");
      assert.equal(await p.evaluate("mode"), "dead");
      await p.evaluate("for(let j=0;j<resultFrames+celebrationFrames&&mode==='dead';j++)step()");
      assert.deepEqual(await p.evaluate(() => [g.kicker, g.kind]), [
        1 - i,
        "pat",
      ]);
    }
    await p.evaluate(() => {
      for (let id = 0; id < 32; id++) {
        selected = [id, (id + 1) % 32];
        newGame();
        drive(0, 200);
        g.calls = [5, 2];
        lineup();
        snap();
        g.carrier = g.actors[1];
        endOfPlay(800, "");
        g.age = 34;
        render();
      }
    });
    assert.deepEqual(errors, []);
    console.log(
      "Interception effects, looping return music, pick-six and extra point on both sides, plus all 32 celebrations passed",
    );
  } finally {
    await b.close();
  }
})();
