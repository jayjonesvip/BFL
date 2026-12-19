const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  BFL_DATA = require("./data.cjs");
function tone() {}
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");
function test() {
  function advance(n) {
    for (let j = 0; j < n; j++) step();
  }
  function setup(side, label = "", yards = 3, time = 7200, q = 1, down = 1) {
    selected = [0, 1];
    newGame();
    drive(side, 400);
    g.calls = [0, 0];
    lineup();
    snap();
    Object.assign(g, { time, q, down, injuryAt: 0 });
    g.carrier.x = 400 + dir(side) * yards * 8;
    endOfPlay(g.carrier.x, label);
    assert.equal(g.time, time);
    advance(12);
    assert.equal(g.time, time);
    proceed();
  }
  for (const side of [0, 1]) {
    for (const [label, yards] of [
      ["", 3],
      ["", 11],
      ["SACK!", -4],
    ]) {
      setup(side, label, yards);
      assert.equal(mode, "call");
      advance(60);
      assert.equal(g.time, 7140);
      g.bookPage = "run";
      advance(120);
      assert.equal(g.time, 7020);
      overlay = "help";
      advance(12);
      overlay = "";
      assert.equal(g.time, 7020);
      choose(0, 0);
      assert.equal(mode, "ready");
      advance(10);
      assert.equal(g.time, 7020);
    }
    setup(side);
    advance(720);
    assert.equal(g.time, 6600);
    for (const label of [
      "OUT OF BOUNDS",
      "INCOMPLETE",
      "PASS TIPPED!",
      "PASS BLOCKED!",
    ]) {
      setup(side, label, label === "OUT OF BOUNDS" ? 12 : 0);
      advance(100);
      assert.equal(g.time, 7200);
    }
    setup(side, "", 2, 7200, 1, 4);
    advance(120);
    assert.equal(g.time, 7200);
    setup(side, "", 2, 30, 1);
    advance(30);
    assert.equal(mode, "break");
    assert.equal(g.q, 2);
    advance(sidelineFrames + 221 + extraFrames);
    assert.equal(mode, "call");
    assert.equal(g.down, 2);
    assert.equal(g.off, side);
    assert.equal(g.time, g.period);
    setup(side, "", 3, 30, 4);
    advance(30);
    assert.equal(g.q, 5);
    assert.equal(mode, "break");
    setup(side, "", 3, 0, 5);
    advance(60);
    assert.equal(g.time, 0);
    assert.equal(mode, "call");
  }
  setup(0, "", 3, 30, 4);
  g.score = [7, 0];
  advance(30);
  assert.equal(mode, "final");
  console.log("Selection clock and quarter transitions passed");
}
