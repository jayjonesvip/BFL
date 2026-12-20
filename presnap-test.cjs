const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  let browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage(),
      ev = (s) => p.evaluate(s),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Bigtime Football League.html"),
      ).href,
    );
    await p.click("#startBtn");
    await ev("document.fonts.ready");
    for (const reduced of [true, false]) {
      await p.emulateMedia({
        reducedMotion: reduced ? "reduce" : "no-preference",
      });
      const result = await p.evaluate(() => {
        const original = stanceFrame,
          seen = [new Set(), new Set()],
          feet = [new Set(), new Set()];
        const transitions = [[], []];
        const prev = [];
        const before = ticks;
        try {
          stanceFrame = (a, ...args) => {
            const frame = original(a, ...args);
            seen[a.i].add(frame);
            if (frame !== prev[a.i]) transitions[a.i].push(ticks);
            prev[a.i] = frame;
            feet[a.i].add(
              frame.getContext("2d").getImageData(0, 28, 48, 12).data.join(),
            );
            return frame;
          };
          for (ticks = 0; ticks < 1080; ticks += 6) previewKits();
        } finally {
          stanceFrame = original;
          ticks = before;
        }
        return [
          seen.map((set) => set.size),
          feet.map((set) => set.size),
          transitions,
        ];
      });
      assert(result[0].every((n) => (reduced ? n === 1 : n > 1)));
      assert.deepEqual(result[1], [1, 1]);
      if (!reduced) {
        assert.notDeepEqual(...result[2]);
        assert(result[0].every((n) => n >= 6));
      }
    }
    const setup = "newGame();drive(1,400);g.calls=[3,6];lineup();render()";
    await p.evaluate(() => {
      window.cues = [];
      window.originalTone = tone;
      tone = name => {
        cues.push([name, ticks]);
        originalTone(name);
      };
    });
    await ev("newGame();drive(0,400);g.calls=[8,2];lineup();cues.length=0;for(let j=0;j<180;j++)step()");
    assert.deepEqual(await ev("[mode,cues]"), ["ready", []]);
    const start = await ev("ticks");
    await p.keyboard.press("x");
    await ev("for(let j=0;j<7;j++)step()");
    await p.keyboard.press("x");
    await ev("for(let j=0;j<6;j++)step()");
    assert.deepEqual(await ev("[mode,cues,g.pending]"), ["ready", [["hike",start]], false]);
    await ev("step()");
    assert.deepEqual(await ev("[mode,cues,g.pending]"), ["live", [["hike",start],["snap",start+14]], false]);
    await ev(setup);
    await ev("for(let j=0;j<89;j++)step()");
    assert.equal(await ev("mode"), "ready");
    await p.keyboard.press("x");
    await ev("for(let j=0;j<89;j++)step()");
    assert.equal(await ev("mode"), "ready");
    await p.keyboard.press("z");
    await ev("for(let j=0;j<89;j++)step()");
    assert.equal(await ev("mode"), "ready");
    await ev("step()");
    assert.deepEqual(await ev("[mode,cues.at(-1)[0]]"), ["ready", "hike"]);
    await p.keyboard.press("x");
    await ev("for(let j=0;j<14;j++)step()");
    assert.equal(await ev("cues.filter(c=>c[0]==='hike').length"), 2);
    assert.equal(await ev("mode"), "live");
    await ev(setup);
    await ev("for(let j=0;j<88;j++)step();render()");
    const pos = await ev(
      "(()=>{let a=defenders()[7];return [(a.x-fieldCam()+fieldPad())/viewWidth(),(a.y+39+fieldInset())/viewHeight()]})()",
    );
    let box = await p.locator("canvas").boundingBox();
    await p.mouse.click(
      box.x + box.width * pos[0],
      box.y + box.height * pos[1],
    );
    assert.deepEqual(await ev("[g.chosen,g.snapAt]"), [7, 192]);
    await ev("tone=originalTone");
    const result = await p.evaluate(() => {
      let contacts = 0;
      for (const side of [0, 1])
        for (let k = 4; k < 8; k++) {
          newGame();
          drive(side, 400);
          g.calls = side ? [2, k] : [k, 2];
          lineup();
          snap();
          const q = g.qb,
            s = dir(side);
          g.open = true;
          g.live = 80;
          g.exchange = 0;
          g.carrier = q;
          g.transfer = null;
          q.x = g.snapX - 5 * s;
          q.y = 80;
          for (let a of defenders()) {
            a.x = g.snapX + s * 98;
            a.y = 8 + a.k * 13;
          }
          held.add(side ? "ArrowLeft" : "ArrowRight");
          step();
          if (g.scramble) throw Error("early transition");
          q.x = g.snapX + 3 * s;
          step();
          if (!g.scramble || g.pass) throw Error("scramble not detected");
          const o = offPlayers()[3],
            d = defenders()[6];
          o.x = g.snapX + 25 * s;
          o.y = 63;
          d.x = g.snapX + 31 * s;
          d.y = 63;
          step();
          if (!o.partner || o.partner !== d)
            throw Error("receiver failed to block " + side + " " + k);
          contacts++;
          const marks = offPlayers()
            .filter((a) => !a.lock)
            .map((a) => a.focus)
            .filter(Boolean);
          if (new Set(marks).size !== marks.length)
            throw Error("duplicate target");
          kick(side, "kickoff");
          if (g.scramble) throw Error("stale scramble");
        }
      return contacts;
    });
    assert.equal(result, 8);
    assert.deepEqual(errors, []);
    console.log(
      "CPU timer, keyboard and click selection, pocket transition and receiver blocks on both sides passed",
    );
  } finally {
    await browser.close();
  }
})();
