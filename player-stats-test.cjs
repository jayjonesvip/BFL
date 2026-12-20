const fs = require("fs"),
  assert = require("node:assert/strict"),
  BFL_DATA = require("./data.cjs");
function tone() {}
function test() {
  Math.random = () => 0.8;
  for (const i of [0, 1]) {
    newGame();
    const play = (passing) => {
      drive(i, 400);
      g.calls = [1, 1];
      if (passing) g.calls[i] = 5;
      lineup();
      snap();
      if (passing) {
        g.carrier = g.qb;
        startThrow();
        releasePass();
      }
    };
    const stat = (a) => g.playerStats[a.i][a.p.num];
    play(true);
    const qb = g.qb;
    const wr = g.targets[1]; // different from the target after a deflection
    const defender = defenders()[0];
    g.flight = null;
    completePass(wr);
    wr.x = coord(63, i);
    tackle(defender);
    assert.equal(stat(wr).recYards, 13);
    assert.equal(stat(defender).tackles, 1);
    play(true);
    g.flight = null;
    g.targets[1].x = coord(102, i);
    completePass(g.targets[1]);
    assert.equal(stat(wr).recTD, 1);
    assert.equal(stat(wr).catches, 2);
    assert.equal(stat(wr).recYards, 63);
    play(true);
    missedPass(g.flight);
    play(true);
    const db = defenders()[7];
    interception(db);
    endOfPlay(coord(102, 1 - i), "");
    assert.equal(stat(db).interceptions, 1);
    assert.equal(stat(db).rushYards, undefined);
    assert.deepEqual(stat(qb), {
      pos: "QB",
      name: qb.p.name,
      attempts: 4,
      completions: 2,
      passYards: 63,
      passTD: 1,
      picksThrown: 1,
    });
    play(false);
    g.pass = true;
    g.carrier = g.qb;
    g.carrier.x = coord(47, i);
    tackle(defenders()[0]);
    assert.equal(stat(qb).carries, undefined);
    assert.equal(stat(qb).attempts, 4);
    assert.equal(stat(defender).tackles, 2);
    play(false);
    g.carrier = g.qb;
    endOfPlay(coord(55, i), "");
    assert.equal(stat(qb).rushYards, 5);
    play(false);
    const rb = (g.carrier = offPlayers().find((a) => a.r === 2));
    rb.x = coord(48, i);
    startFumble(defenders()[1]);
    recoverFumble(offPlayers()[3]);
    endOfPlay(coord(55, i), "");
    assert.equal(stat(rb).rushYards, -2);
    play(false);
    g.carrier = offPlayers().find((a) => a.r === 2);
    g.carrier.x = coord(53, i);
    startFumble(defenders()[1]);
    const recoverer = defenders()[3];
    recoverFumble(recoverer);
    endOfPlay(coord(70, 1 - i), "");
    assert.equal(stat(rb).rushYards, 1);
    assert.equal(stat(rb).carries, 2);
    assert.equal(stat(recoverer)?.interceptions, undefined);
    g.injury = { team: i, slot: 2, starter: rb.p, backup: club(i).players[4] };
    play(false);
    const backup = (g.carrier = offPlayers().find((a) => a.r === 2));
    endOfPlay(coord(101, i), "");
    assert.equal(stat(backup).rushYards, 50);
    assert.equal(stat(backup).rushTD, 1);
    assert.equal(stat(backup).name, backup.p.name);
    assert.notEqual(stat(backup).name, stat(rb).name);
    assert.equal(stat(rb).rushTD, undefined);
    newGame();
    assert.deepEqual(g.playerStats, [{}, {}]);
  }
  console.log(
    "Passing, receiving, turnovers, sacks, tackles, rushing and injury replacements passed",
  );
}
eval(fs.readFileSync("engine.js", "utf8") + "\n(" + test.toString() + ")()");
