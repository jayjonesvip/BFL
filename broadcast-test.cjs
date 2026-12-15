const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("fs");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Browser Football League.html"),
      ).href,
    );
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
        const before = ticks;
        ctx.save();
        ctx.resetTransform();
        const frames = [0, 36, 72].map((t) => {
          ticks = t;
          ctx.clearRect(0, 0, 64, 96);
          marker(32, 64, sky);
          const pixels = (y, h) =>
            ctx
              .getImageData(0, y, 64, h)
              .data.filter((v, i) => i % 4 === 3 && v).length;
          return [pixels(0, 52), pixels(52, 44)];
        });
        ctx.restore();
        ticks = before;
        render();
        return frames;
      });
      assert(samples.every(([arrow, feet]) => arrow > 0 && feet === 0));
      assert.deepEqual(samples[0], samples[2]);
      assert.equal(samples[1][0] > samples[0][0], !reduced);
      const target = await p.evaluate(() => {
        const saved = ticks;
        ctx.save();
        ctx.resetTransform();
        const snapshots = [0, 36, 72].map((t) => {
          ticks = t;
          ctx.clearRect(0, 0, 100, 120);
          passPointer({ x: 50, y: 45, p: person(0, 6) }, 0);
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
      await photo(
        key + "power",
        "wideField=" + wide + ";newGame();g.meter=.87",
      );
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
      await p.evaluate("for(let j=0;j<104&&mode==='dead';j++)step()");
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
      "Wide and classic broadcasts, turnovers, sack, safety, controls, quarter scoring and final passed",
    );
  } finally {
    await b.close();
  }
})();
