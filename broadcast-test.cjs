const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("fs");
(async () => {
  // Repeated pixel reads can switch Chrome from GPU to software antialiasing
  // mid-sample. Use one renderer throughout the exact pulse comparisons.
  const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-gpu"] });
  try {
    const p = await b.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Bigtime Football League.html"),
      ).href,
    );
    await p.click("#startBtn");
    await p.evaluate(async () => {
      await document.fonts.ready;
      selected = [0, 24];

      newGame();
      drive(0, 200);
      render();
    });
    for (const reduced of [true, false]) {
      await p.emulateMedia({
        reducedMotion: reduced ? "reduce" : "no-preference",
      });
      const samples = await p.evaluate(() => {
        const before = { frame: g.frame, shieldAt: g.shieldAt, mode };
        mode = "live";
        g.shieldAt = 0;
        ctx.save();
        ctx.resetTransform();
        const frames = [0, 8, 16].map((t) => {
          g.frame = t;
          ctx.clearRect(0, 0, 64, 96);
          playerShields(0, { x: 32, y: 17, i: 0, p: {num:"30"} }, null);
          const pixels = (y, h) =>
            ctx
              .getImageData(0, y, 64, h)
              .data.filter((v, i) => i % 4 === 3 && v).length;
          return [pixels(0, 52), pixels(52, 44)];
        });
        ctx.restore();
        g.frame = before.frame;
        g.shieldAt = before.shieldAt;
        mode = before.mode;
        render();
        return frames;
      });
      assert(samples.every(([shield, feet]) => shield > 0 && feet === 0));
      assert.deepEqual(samples[0], samples[2]);
      assert.equal(samples[1][0] > samples[0][0], !reduced);
      const target = await p.evaluate(() => {
        const saved = ticks;
        ctx.save();
        ctx.resetTransform();
        const snapshots = [0, 36, 72].map((t) => {
          ticks = t;
          ctx.clearRect(0, 0, 100, 120);
          routePointer({ x: 50, y: 45, p: person(0, 6) }, 0);
          return ctx.getImageData(0, 0, 100, 120).data.join("");
        });
        ctx.restore();
        ticks = saved;
        render();
        return [
          receiverInk !== yellow && receiverInk !== sky,
          snapshots[0] === snapshots[1],
          snapshots[0] === snapshots[2],
        ];
      });
      assert.deepEqual(target, [true, reduced, true]);
    }
    const photo = async (name, code) => {
      await p.evaluate(code + ";render()");
      if (process.argv.includes("--preview"))
        fs.writeFileSync(
          "../bfl-new-" + name + ".png",
          Buffer.from(
            await p.evaluate("canvas.toDataURL().split(',')[1]"),
            "base64",
          ),
        );
    };
    for (const wide of [true, false]) {
      const key = wide ? "W" : "N";
      const strip = await p.evaluate((wide) => {
        wideField = wide;
        newGame();
        drive(0, 224);
        g.calls = [1, 5];
        lineup();
        g.down = 3;
        g.line = 272;
        const labels = [], original = lettering;
        lettering = (...args) => {
          const [text, x, y] = args, m = ctx.getTransform();
          const row = (m.d * y + m.f) * viewHeight() / canvas.height;
          if (row > viewHeight() - 42 && row < viewHeight() - 12)
            labels.push([text, (m.a * x + m.e) / canvas.width]);
          original(...args);
        };
        try {
          render();
          return [club(0).abbr, club(1).abbr, clock(), labels];
        } finally {
          lettering = original;
        }
      }, wide);
      const [home, away, time, labels] = strip;
      assert.deepEqual(labels.map(([s]) => s), [home, 0, away, 0, "Q1", time, "OWN 28", "3RD & 6"]);
      assert(labels.at(-1)[1] > 0.9);
      const preview = await p.evaluate((wide) => {
        wideField = wide;
        newGame();
        drive(0, 400, 72);
        g.calls = [7, 0];
        lineup();
        const original = drawFieldRoute;
        const drawn = [];
        const receivers = g.targets.map((_, index) => index);
        drawFieldRoute = (a, cam, ink) => {
          const role = g.pass ? g.targets.indexOf(a) : a === g.runner ? "runner" : "back";
          drawn.push([role, ink || null]);
          original(a, cam, ink);
        };
        const team = selected[0];
        function hike() {
          press("KeyX");
          for (let frame = 0; frame < hikeFrames; frame++) step();
          if (mode !== "live") throw Error("Expected a snap after the hike call");
          render();
        }
        try {
          render();
          press("KeyZ");
          render();
          hike();
          drive(0, 400);
          g.calls = [1, 0];
          lineup();
          render();
          hike();
          // Check the pitch path as well as the inside handoff.
          drive(0, 400);
          const saved = club(0).book[0];
          club(0).book[0] = 6;
          g.calls = [0, 0];
          lineup();
          club(0).book[0] = saved;
          render();
          hike();
          drive(1, 400);
          g.calls = [0, 7];
          lineup();
          render();
        } finally {
          selected[0] = team;
          drawFieldRoute = original;
        }
        drive(0, 400, 72);
        const a = {
          i: 0, x: 388, y: 60,
          route: [
            ["move", 24, -4, "snap"],
            ["move", 40, 8, "relative"],
            ["move", 80, 0, "middle"],
            ["move", 64, 0, "relative"],
            ["repeat", "last"],
          ],
        };
        const points = fieldRoute(a, 312);
        return { drawn, receivers, points, runInk, receiverInk, edge: 256 + fieldPad() - 7 };
      }, wide);
      assert(preview.receivers.length > 1);
      // Target change, regular run, then pitch. No routes after snaps or on defense.
      const frame = (selected) => [
        ...preview.receivers.filter((i) => i !== selected).map((i) => [i, null]),
        [selected, preview.receiverInk],
      ];
      assert.deepEqual(preview.drawn, [
        ...frame(0),
        ...frame(1),
        ["runner", preview.runInk],
        ["runner", preview.runInk],
      ]);
      assert.deepEqual(preview.points.slice(0, 4), [
        [76, 107], [112, 115], [152, 123], [168, 127],
      ]);
      assert.deepEqual(preview.points.at(-1), [preview.edge, 127]);
      const tracking = await p.evaluate(() => {
        newGame();
        drive(1, 400);
        g.calls = [0, 5];
        lineup();
        const saved = drawShield, pointer = pointerTriangle,
          trace = [];
        let markers = [], looseX;
        drawShield = (x, y, color, num, pop) => {
          markers.push({ x, y, color, num, pop });
          saved(x, y, color, num, pop);
        };
        pointerTriangle = (x,y,color) => { looseX = x; pointer(x,y,color); };
        function check(expectedX) {
          markers = [];
          render();
          const reds = markers.filter((m) => m.color === ballInk);
          if (expectedX == null) return reds.length === 0;
          return (
            reds.length === 1 &&
            reds[0].num === g.carrier.p.num &&
            Math.abs(reds[0].x - (expectedX - fieldCam())) <= 10
          );
        }
        try {
          trace.push(check(g.carrier.x));
          snap();
          g.shotgun = true;
          g.exchange = 12;
          g.live = 7;
          trace.push(check(null));
          g.exchange = 0;
          const runner = g.carrier,
            d = defenders()[g.chosen];
          d.x = runner.x;
          d.y = runner.y;
          trace.push(check(runner.x));
          const blueMark = markers.find((m) => m.color === defenderInk),
            redMark = markers.find((m) => m.color === ballInk);
          trace.push(blueMark.num === d.p.num, Math.abs(blueMark.x - redMark.x) >= 18);
          const y = runner.y;
          runner.y = d.y = 3;
          render();
          const sideline = markers.slice(-2);
          trace.push(sideline.every(m => m.y - 18 + fieldInset() >= 0),
            Math.abs(sideline[0].x - sideline[1].x) >= 18);
          runner.y = d.y = y;
          g.transfer = { a: runner, b: g.actors[2], n: 1, t: 2 };
          trace.push(check(null));
          g.transfer = null;
          g.flight = {
            a: g.actors[3],
            x: 380,
            y: 80,
            z: 15 * 256,
            toX: 325,
            toY: 70,
            tip: false,
          };
          trace.push(check(null), markers.some((m) => m.color === defenderInk));
          g.flight.tip = true;
          g.flight.y = 1;
          trace.push(check(null));
          interception(d);
          trace.push(check(null), markers.some(m => m.color === carrierInk && m.num === d.p.num));
          startTurnoverReturn(defenders()[1], 0, true);
          trace.push(check(g.carrier.x));
          startFumble(defenders()[2]);
          trace.push(check(null));
          Object.assign(g.loose, { hops: 4, z: 0 });
          trace.push(check(null), looseX === g.loose.x - fieldCam());
          dead("END", call);
          trace.push(check(null));
          for (const kind of ["kickoff", "punt"]) {
            kick(0, kind);
            launchAt(0.9);
            trace.push(check(null), markers.some((m) => m.color === defenderInk));
          }
        } finally {
          drawShield = saved;
          pointerTriangle = pointer;
        }
        return trace;
      });
      assert(tracking.every(Boolean), key + JSON.stringify(tracking));
      await photo(
        key + "power",
        "wideField=" + wide + ";newGame();g.meter=.87",
      );
      // Sample the character layer without the stadium behind it.
      const signals = await p.evaluate(() => {
        ctx.save();
        ctx.resetTransform();
        function bounds(draw) {
          ctx.clearRect(0, 0, 398, 150);
          draw();
          const pixels = ctx.getImageData(0, 0, 398, 150).data;
          let min = 398,
            max = -1,
            top = 150;
          for (let y = 0; y < 150; y++)
            for (let x = 0; x < 398; x++) {
              if (!pixels[(y * 398 + x) * 4 + 3]) continue;
              min = Math.min(min, x);
              max = Math.max(max, x);
              top = Math.min(top, y);
            }
          return { min, max, top };
        }
        const x = viewWidth() === 298 ? 110 : 100;
        const ref = (signal, t) =>
          bounds(() => cutCast.referee(x, 73, 1, t, signal));
        const point = (dir) =>
          bounds(() => cutCast.referee(199 - dir * 125, 71, dir, 16, "point"));
        const kit = club(0).uniforms[uniformSide(0)];
        const hero = (t) => bounds(() => cutCast.player(t, kit, "17", true));
        const result = {
          right: point(1),
          left: point(-1),
          raised: ref("score", 17),
          missed: ref("miss", 17),
          open: ref("score", 8.2),
          runner: hero(8.2),
          jump: hero(17),
        };
        ctx.restore();
        return result;
      });
      for (const { min, max, top } of Object.values(signals)) {
        assert(
          min > 0 && min < max && max < 397 && top > 0,
          key + JSON.stringify(signals),
        );
      }
      assert(signals.raised.top < signals.missed.top);
      assert(signals.jump.top < signals.runner.top);
      assert(signals.open.max < signals.runner.min);
      assert(Math.abs(signals.left.min + signals.right.max - 397) <= 1);
      await photo(key + "aim", 'drive(0,600);kick(0,"fg");g.meter=.47');
      await photo(
        key + "pass",
        "drive(0,320);g.calls=[5,6];lineup();snap();for(let j=0;j<24;j++)step()",
      );
      await photo(key + "help", "help()");
      await p.keyboard.press("Escape");
      await photo(
        key + "sack",
        "g.carrier=g.qb;g.carrier.x=g.snapX-48;tackle(defenders()[1]);g.age=38",
      );
      assert.deepEqual(
        await p.evaluate("[g.msg,g.stopper.num]"),
        await p.evaluate('["SACK!",defenders()[1].p.num]'),
      );
      await p.keyboard.press("Enter");
      assert.equal(await p.evaluate("mode"), "dead");
      await p.evaluate("for(let j=0;j<134&&mode==='dead';j++)step()");
      await photo(
        key + "fumble",
        "drive(1,440);g.calls=[2,3];lineup();snap();g.pass=false;{let prev=Math.random;try{Math.random=()=>0;tackle(defenders()[3])}finally{Math.random=prev}};for(let j=0;j<8;j++)step()",
      );
      assert.equal(await p.evaluate("!!g.loose && mode==='live'"), true);
      await photo(
        key + "takeaway",
        "for(const a of offPlayers())a.fall=90;for(let j=0;j<85&&g.loose;j++)step()",
      );
      assert.equal(await p.evaluate("g.fumbleReturn"), true);
      assert.equal(await p.evaluate("g.off"), 0);
      await photo(
        key + "downs",
        'drive(1,440);g.down=4;g.calls=[1,2];lineup();snap();endOfPlay(440,"");g.age=49',
      );
      await photo(
        key + "safety",
        'drive(0,24);g.calls=[1,2];lineup();snap();endOfPlay(-3,"");g.age=49',
      );
      await photo(
        key + "big",
        'drive(1,440);g.calls=[1,2];lineup();snap();endOfPlay(200,"");g.age=49',
      );
      await photo(
        key + "half",
        'g.q=1;g.time=0;g.score=[7,3];proceed();g.next();g.time=0;g.score=[10,10];dead("END",call);proceed()',
      );
      assert.deepEqual(await p.evaluate("g.points"), [
        [7, 3],
        [3, 7],
      ]);
      await photo(
        key + "final",
        'g.score=[27,10];g.series=[2,1];phase("final")',
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      "Wide and classic broadcasts, pre-snap routes, turnovers, sack, safety, controls, quarter scoring and final passed",
    );
  } finally {
    await b.close();
  }
})();
