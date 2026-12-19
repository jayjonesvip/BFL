const fs = require("node:fs"), assert = require("node:assert/strict");
const BFL_DATA = require("./data.cjs");
function tone() {}
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");

function test() {
  for (const side of [0, 1]) {
    selected = [1, 2];
    newGame();
    drive(side, 400);
    g.calls[side] = playSlots.pass[0];
    g.calls[1 - side] = 5;
    lineup();
    snap();
    const s = dir(side);
    const place = (a, depth, y) => Object.assign(a, {
      x: g.snapX + s * depth, y, dx: s * 0.8, dy: 0,
    });
    for (const r of g.targets) place(r, -10, 80);
    const [wide, seam] = g.targets;
    const corner = defenders().find(a => a.duty.lane === 131);
    const safeties = defenders().filter(a => a.duty.depth > 80);
    const help = safeties.find(a => a.duty.lane === 120);
    place(wide, 85, 146);
    place(corner, 81, 145);
    place(seam, 95, 80);
    corner.zoneThreat = wide;
    patrol(corner, corner.duty);
    assert.equal(corner.carrying, true);
    assert.ok(corner.zoneThreat === wide);
    assert.ok((corner.zoneAim[0] - wide.x) * s > 0);
    assert.equal(new Set(safeties.map(d => d.deepMark)).size, 2);

    place(seam, -10, 80);
    place(help, 98, 145);
    g.live += 20;
    patrol(corner, corner.duty);
    assert.ok(help.deepMark === wide);
    assert.equal(corner.carrying, false);
    assert.equal(corner.zoneThreat, null);
    corner.zoneThreat = wide;
    help.fall = 15;
    g.live += 20;
    patrol(corner, corner.duty);
    assert.equal(corner.carrying, true);
  }
}
