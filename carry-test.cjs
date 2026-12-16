const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Browser Football League.html"),
      ).href,
    );
    await p.click("#startBtn");
    await p.evaluate("document.fonts.ready");
    const counts = await p.evaluate(() => {
      function check(ok, msg) {
        if (!ok) throw Error(msg);
      }
      // Check the actual painted footprint on an empty canvas.
      function measure(carry) {
        ctx.save();
        ctx.resetTransform();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ball(10, 12, 5, carry);
        const rgba = ctx.getImageData(0, 0, 20, 20).data,
          x = [],
          y = [];
        for (let i = 0; i < 400; i++)
          if (rgba[4 * i + 3]) {
            x.push(i % 20);
            y.push(Math.floor(i / 20));
          }
        ctx.restore();
        return [
          Math.max(...x) - Math.min(...x) + 1,
          Math.max(...y) - Math.min(...y) + 1,
        ];
      }
      check(measure(true).join() === "5,3", "carried footprint");
      check(measure(false)[0] === 8, "flight width");
      let image;
      const draw = ball;
      ball = (x, y, z, carry) => {
        image = [x, y, z, !!carry];
        draw(x, y, z, carry);
      };
      const totals = { pitch: 0, pass: 0, carry: 0, frames: 0 };

      for (const id of [7, 28, 32]) {
        newGame();
        drive(0, 280);
        club(0).book[id >> 3] = id;
        g.calls = [id >> 3, 6];
        lineup();
        render();
        for (const d of defenders()) d.fall = 500;
        snap();
        held.add("ArrowRight");
        if (g.pass) throwBall();
        const record = [];
        for (let n = 0; n < 160 && mode === "live"; n++) {
          image = null;
          render();
          check(image, "missing football");
          if (g.flight || g.transfer) {
            check(!image[3], "small ball in flight");
            totals[g.flight ? "pass" : "pitch"]++;
          } else if (g.open && g.carrier === g.runner && !g.release) {
            check(image[3], "full size ball on runner");
            totals.carry++;
          }
          record.push(image);
          step();
        }
        if (mode === "live") {
          dead("END", call);
          observePlay(false);
        }
        replay.open();
        replay.key("Home");
        for (const frame of record) {
          image = null;
          replay.draw();
          check(
            image && image.every((v, i) => v === frame[i]),
            "replay football mismatch",
          );
          totals.frames++;
          replay.key("ArrowRight");
        }
        replay.key("Escape");
      }
      return totals;
    });
    assert(counts.carry && counts.pass && counts.pitch, JSON.stringify(counts));
    assert.deepEqual(errors, []);
    console.log("Ball size and replay agreement", counts);
  } finally {
    await browser.close();
  }
})();
