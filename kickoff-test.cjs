const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("fs");
const file = require("url").pathToFileURL(
  require("path").resolve("BFL - Bigtime Football League.html"),
).href;
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(file);
    await p.click("#startBtn");
    await p.evaluate("document.fonts.ready");
    const result = await p.evaluate(() => {
      let samples = 0,
        returns = 0,
        touchbacks = 0;
      const sheet = document.createElement("canvas");
      sheet.width = 256 * 3;
      sheet.height = 224 * 2;
      const c = sheet.getContext("2d");
      function check(ok, name) {
        if (!ok) throw Error(name);
      }
      ctx.save();
      ctx.resetTransform();
      const displayBall = ball;
      // Inspect the painted poses, not just the animation counter.
      for (let i = 0; i < 4; i++) {
        ctx.clearRect(0, 0, 32, 48);
        displayBall(16, 40, 24, false, i);
        const data = ctx.getImageData(12, 12, 8, 8).data,
          x = [],
          y = [];
        let slope = 0;
        for (let j = 0; j < 64; j++)
          if (data[4 * j + 3]) {
            x.push(j % 8);
            y.push(j >> 3);
            slope += ((j % 8) - 3.5) * ((j >> 3) - 3.5);
          }
        const w = Math.max(...x) - Math.min(...x) + 1,
          h = Math.max(...y) - Math.min(...y) + 1;
        check([h > w, slope > 0, w > h, slope < 0][i], "kickoff sprite " + i);
        check(ctx.getImageData(16, 43, 1, 1).data[3] === 255, "ground shadow");
      }
      ctx.restore();
      let pos;
      ball = (x, y, z, carried, pose = null) => {
        pos = [
          Math.floor(x + ctx.getTransform().e / density),
          Math.floor(y - z),
          !!carried,
          pose,
        ];
        displayBall(x, y, z, carried, pose);
      };

      for (let k = 0; k < 2; k++) {
        for (const [kind, power] of [
          ["kickoff", 0.4],
          ["kickoff", 0.75],
          ["kickoff", 1],
          ["punt", 0.5],
          ["punt", 1],
        ]) {
          newGame();
          if (kind === "punt") g.spot = coord(power === 1 ? 80 : 30, k);
          kick(k, kind);
          if (kind === "punt") {
            const unit = defenders();
            check(unit.length === 8 && unit[4].r === 29, "punter");
            check((g.spot - unit[4].x) * dir(k) === 112, "long snap depth");
            check(
              unit.filter((a) => Math.abs(a.x - g.spot) <= 8).length === 5,
              "five on line",
            );
          }
          g.meter = power;
          render();
          const start = pos[0];
          launchAt(g.meter);
          const r = g.actors[0],
            list = g.actors.slice(),
            frames = g.kickBall.frames;
          const base = clamp(
            55 + Math.round(Math.abs(g.land - g.spot) / 6),
            92,
            150,
          );
          check(
            frames ===
              (kind === "kickoff"
                ? Math.round(1.2 * base)
                : base + puntContact),
            "flight timing",
          );
          let lastCam = g.cam,
            prev = pos.slice(),
            inView = 0;
          const timeline = [];
          for (let n = 0; n <= frames; n++) {
            pos = null;
            render();
            if (kind === "punt" && n === 22)
              check(
                Math.abs(g.kickBall.x - defenders()[4].x) === 4,
                "snap received",
              );
            const cam = g.cam;
            const poses = k ? [0, 3, 2, 1] : [0, 1, 2, 3];
            const elapsed = n - (kind === "punt" ? puntContact : 0);
            if (kind === "punt") {
              check(r.f === -dir(k), "returner faces incoming punt");
              for (const blocker of list.slice(1, 8)) {
                if (n === frames)
                  check(
                    blocker.f === -dir(k) && !blocker.dx,
                    "plant and turn on catch",
                  );
                else if (blocker.dx)
                  check(
                    blocker.f === Math.sign(blocker.dx),
                    "punt blocker faces travel",
                  );
              }
            }
            const pose =
              elapsed < 0
                ? 2
                : n < frames
                  ? poses[Math.floor(elapsed / 4) % 4]
                  : null;
            check(pos && pos[3] === pose, "tumble phase at " + n);
            check(
              pos && pos[2] === (n === frames),
              "carried ball at the catch",
            );
            check(
              pos &&
                pos[0] > 4 &&
                pos[0] < viewWidth() - 4 &&
                pos[1] > 35 &&
                pos[1] < 200,
              "lost ball at " + n,
            );
            check(
              !n
                ? start === pos[0]
                : Math.abs(pos[0] - prev[0]) <= 6 &&
                    Math.abs(pos[1] - prev[1]) <= 4,
              "ball discontinuity",
            );
            check(
              Math.abs(cam - lastCam) < 6 && dir(k) * (cam - lastCam) >= -0.001,
              "pan",
            );
            check(
              list.every((a, i) => g.actors[i] === a),
              "actors replaced",
            );
            const rx = r.x - fieldCam() + fieldPad();
            if (rx > 4 && rx < viewWidth() - 4) inView++;
            if (kind === "kickoff" && power === 0.75) {
              const index = [
                0,
                Math.floor(frames / 2),
                frames - 7,
                frames,
                frames + 1,
              ].indexOf(n);
              if (index >= 0 && index < 3)
                c.drawImage(
                  canvas,
                  fieldPad() * density,
                  0,
                  256 * density,
                  224 * density,
                  index * 256,
                  k * 224,
                  256,
                  224,
                );
            }
            samples++;
            prev = pos;
            lastCam = cam;
            timeline.push(pos.slice());
            if (n < frames) step();
          }
          check(
            g.carrier === r &&
              Math.abs(pos[0] - (r.x + 4 * r.f - fieldCam() + fieldPad())) <
                1.01 &&
              pos[1] === 122,
            "catch position",
          );
          check(inView >= 12, "returner arrival");
          if (mode === "live") {
            returns++;
            const before = r.x;
            if (k) held.add("ArrowRight");
            step();
            held.clear();
            check((r.x - before) * dir(1 - k) > 0, "first tick control");
            check(Math.abs(g.cam - lastCam) <= 5, "live cut");
            dead("RETURN", call);
            observePlay(false);
          } else {
            touchbacks++;
            check(g.msg === "TOUCHBACK", "result");
          }
          render();
          replay.open();
          replay.key("Home");
          for (let n = 0; n <= frames; n++) {
            pos = null;
            replay.draw();
            check(
              pos && timeline[n].every((v, i) => v === pos[i]),
              "replay at " + n,
            );
            replay.key("ArrowRight");
          }
          replay.key("Escape");
          if (g.msg === "TOUCHBACK") {
            proceed();
            check(
              g.off === 1 - k && g.spot === coord(25, 1 - k) && g.line === coord(35, 1 - k),
              "touchback spot",
            );
          }
        }
      }
      ball = displayBall;
      // Read the effective pose after each camera's transform. A leftward
      // attempt mirrors the whole stadium once the view cuts to the posts.
      const spin = spinningBall;
      let shown,
        goalFrames = 0;
      spinningBall = (x, y, pose, palette) => {
        const m = ctx.getTransform();
        shown = [
          (pose * Math.sign(m.a)) & 3,
          (m.a * x + m.e) / density,
          // Compare field coordinates across the live and replay canvas heights.
          (m.d * y + m.f) / density - fieldInset(),
        ];
        spin(x, y, pose, palette);
      };
      const closeups = document.createElement("canvas");
      closeups.width = 32 * 8;
      closeups.height = 32 * 4;
      const view = closeups.getContext("2d");
      for (const k of [0, 1]) {
        for (const [kind, power, spot] of [
          ["fg", 0.5, 90],
          ["fg", 0.02, 90],
          ["fg", 0.98, 90],
          ["fg", 0.5, 20],
          ["pat", 0.5, 98],
          ["pat", 0.99, 98],
        ]) {
          newGame();
          drive(k, coord(spot, k));
          kick(k, kind);
          g.meter = power;
          launchAt(g.meter);
          const timeline = [];
          for (let age = 0; age < 188; age++) {
            shown = null;
            render();
            check(mode === "airKick" && g.age === age, "kick duration");
            if (age < 32) check(shown === null, "snap must not tumble");
            else {
              const expected =
                age < 50 ? 0 : (dir(k) * Math.floor((age - 50) / 4)) & 3;
              check(
                shown && shown[0] === expected,
                "tumble at " + kind + " " + age,
              );
              if (kind === "fg" && power === 0.5 && spot === 90) {
                const col = [50, 54, 58, 62, 74, 78, 82, 86].indexOf(age);
                if (col >= 0)
                  view.drawImage(
                    canvas,
                    (shown[1] - 16) * density,
                    (shown[2] + fieldInset() - 16) * density,
                    32 * density,
                    32 * density,
                    col * 32,
                    k * 32,
                    32,
                    32,
                  );
              }
              if (
                kind === "fg" &&
                power === 0.98 &&
                age >= 110 &&
                age < 142 &&
                (age - 110) % 4 === 0
              )
                view.drawImage(
                  canvas,
                  (shown[1] - 16) * density,
                  (shown[2] + fieldInset() - 16) * density,
                  32 * density,
                  32 * density,
                  8 * (age - 110),
                  (k + 2) * 32,
                  32,
                  32,
                );
              goalFrames++;
            }
            timeline.push(shown);
            step();
          }
          const pts = power === 0.5 && spot > 20 ? (kind === "pat" ? 1 : 3) : 0;
          check(mode === "dead" && g.score[k] === pts, "kick result");
          render();
          replay.open();
          replay.key("Home");
          for (const frame of timeline) {
            shown = null;
            replay.draw();
            check(
              // Raster alignment can differ by a fraction of a pixel after resizing.
              frame === shown || (frame && shown && frame[0] === shown[0] &&
                Math.abs(frame[1] - shown[1]) < 0.5 && Math.abs(frame[2] - shown[2]) < 0.5),
              "goal replay mismatch "+JSON.stringify([frame,shown,fieldInset()]),
            );
            replay.key("ArrowRight");
          }
          replay.key("Escape");
        }
      }
      spinningBall = spin;
      return {
        samples,
        goalFrames,
        goals: closeups.toDataURL().split(",")[1],
        returns,
        touchbacks,
        img: sheet.toDataURL().split(",")[1],
      };
    });
    if (process.argv.includes("--preview"))
      fs.writeFileSync(
        "../kick-sequence.png",
        Buffer.from(result.img, "base64"),
      );
    assert(result.returns >= 4 && result.touchbacks >= 2);
    if (process.argv.includes("--preview"))
      fs.writeFileSync(
        "../goal-spins.png",
        Buffer.from(result.goals, "base64"),
      );
    console.log(
      result.goalFrames,
      "field goal and extra point poses verified in live play and replay",
    );
    assert.deepEqual(errors, []);
    console.log(
      result.samples,
      "kick frames plus replays,",
      result.returns,
      "returns and",
      result.touchbacks,
      "touchbacks passed.",
    );
  } finally {
    await browser.close();
  }
})();
