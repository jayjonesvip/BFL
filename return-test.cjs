// Run from the source folder with node return-test.cjs.
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  BFL_DATA = require("./data.cjs");
function tone() {}
// Mirror scripted inputs for the physics tests only.
let scripted = true;
eval(
  fs
    .readFileSync("engine.js", "utf8")
    .replace(
      "const playing = (i) => i === 0,",
      "const playing = (i) => i === 0 || scripted,",
    ) +
    "\nkeys.push(keys[0]);" +
    "\n(" +
    test.toString() +
    ")()",
);
function test() {
  // Change only top speed in a single lane, holding kick, team and timing fixed.
  for (const kind of ["kickoff", "punt"])
    for (const side of [0, 1]) {
      const player = person(side, coverageUnit[2]),
        original = player.ms;
      function sample(ms) {
        player.ms = ms;
        newGame();
        kick(side, kind);
        launchAt(0.66);
        const d = defenders()[2],
          start = d.x,
          frames = g.kickBall.frames;
        while (g.age < Math.floor(frames * 0.65)) step();
        const mid = (d.x - start) * dir(side),
          stride = d.anim;
        while (mode === "airKick") step();
        return {
          mid,
          stride,
          end: (d.x - start) * dir(side),
          land: g.land,
          frames,
        };
      }
      const slow = sample(3),
        fast = sample(9);
      player.ms = original;
      assert.equal(fast.frames, slow.frames);
      assert.equal(fast.land, slow.land);
      assert(
        fast.mid > slow.mid &&
          fast.stride > slow.stride &&
          fast.end > slow.end + 8,
      );
      console.log(
        kind,
        side,
        "coverage yards at catch, MS 3/9",
        [slow.end, fast.end].map((x) => (x / 8).toFixed(1)),
      );
    }
  function start(n, kind = "kickoff") {
    let seed = n * 400313 + 119;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    scripted = true;
    held.clear();
    const receiver = (n >> 1) % 32,
      other = (receiver + 7 + (n >> 6) * 5) % 32;
    selected = n % 2 ? [receiver, other] : [other, receiver];
    newGame();
    if (kind === "punt") g.spot = coord(30, n % 2);
    kick(n % 2, kind);
    g.meter = kind === "punt" ? (n % 11) / 10 : 0.5 + (n % 6) * 0.05;
    launch();
    if (kind === "punt")
      for (const d of defenders()) assert((d.hx - d.x) * dir(g.kicker) >= 0);
    while (mode === "airKick") step();
    assert.equal(mode, "live");
    // Script either returner while leaving all eight coverage players on AI.
    g.chosen = -1;
  }
  for (const kind of ["kickoff", "punt"])
    for (const path of ["straight", "angle", "cut", "cpu"]) {
      let gain = 0,
        peak = 0,
        moved = 0,
        second = 0,
        broken = 0,
        lanes = 0,
        runs = 0;
      for (let n = 0; n < 128; n++) {
        if (path === "cpu" && n % 2) continue;
        start(n, kind);
        if (path === "cpu") scripted = false;
        const spot = g.spot,
          runner = g.carrier,
          s = dir(g.off);
        let most = 0;
        const seen = new Map();
        while (mode === "live") {
          const t = g.live;
          held = new Set([keys[g.off][g.off ? 1 : 2]]);
          if (
            (path === "angle" && t < 45) ||
            (path === "cut" && t >= 33 && t < 80)
          )
            held.add(keys[g.off][n % 4 < 2 ? 0 : 3]);
          step();
          const blockers = offPlayers().slice(1);
          if (t === 0) {
            const targets = new Set(blockers.map((a) => a.focus));
            assert.equal(targets.size, 7);
            assert(
              !targets.has(undefined) &&
                !targets.has(null) &&
                !targets.has(defenders()[kickSlot]),
            );
          }
          const pairs = blockers.filter((a) => a.partner);
          most = Math.max(most, pairs.length);
          for (const a of pairs) {
            const d = a.partner;
            assert(d.def && d.partner === a && a.lock === d.lock && a.lock > 0);
            assert(!d.fall && !a.fall);
            if (seen.get(a)?.d !== d) {
              assert(overlap(a, d, 8, 6), "blocking without contact");
              if (seen.has(a)) second++;
              seen.set(a, { d, y: d.y });
            }
            if ((d.y - seen.get(a).y) * a.seal > 3) moved++;
          }
          if (t === 99 && !g.grab) {
            const ahead = (d) => (d.x - runner.x) * s;
            const open = !defenders().some(
              (d) =>
                !d.lock &&
                !d.fall &&
                ahead(d) >= 0 &&
                ahead(d) < 40 &&
                Math.abs(d.y - runner.y) < 10,
            );
            if (
              open &&
              [-1, 1].every((side) =>
                pairs.some((a) => ahead(a) > 0 && (a.y - runner.y) * side > 6),
              )
            )
              lanes++;
          }
        }
        assert(g.live < 1600 && mode === "dead");
        if (offPlayers().some((a) => a.fall)) broken++;
        gain += ((runner.x - spot) * s) / 8;
        peak += most;
        runs++;
      }
      console.log(kind, path, {
        runs,
        yards: +(gain / runs).toFixed(2),
        peakBlocks: +(peak / runs).toFixed(2),
        lanes,
        second,
        broken,
      });
      assert(peak / runs > 4 && moved > runs && broken > 0 && second > 0);
      if (path === "straight")
        assert(lanes > runs / 2 && gain / runs > 14 && gain / runs < 35);
    }
  // A controlled defender can still fight off a block.
  start(0);
  const o = offPlayers()[5],
    d = defenders()[5];
  g.chosen = d.k;
  d.x = o.x + dir(g.off) * 6;
  d.y = o.y;
  d.hp = o.hp;
  step();
  assert.equal(o.partner, d);
  shed(d);
  shed(d);
  for (let t = 0; t < 65; t++) step();
  assert(o.fall && !d.fall && !d.partner);
  start(1, "punt");
  assert(kickReturn());
  start(1);
  g.pickReturn = true;
  assert(!kickReturn());
  newGame();
  drive(0, 200);
  assert(!kickReturn());
}
