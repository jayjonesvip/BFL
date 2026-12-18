const assert = require("node:assert/strict");
const {teams} = require("./data.cjs");
const roster = require("./roster.cjs");
const {chromium} = require("playwright-core");

const numbers = {
  QB: n => n <= 19,
  RB: n => n <= 49 || (n >= 80 && n <= 89),
  C: n => n >= 50 && n <= 79,
  DE: n => numbers.C(n) || n >= 90,
  LB: n => n <= 59 || n >= 90,
  CB: n => n <= 49,
  K: n => n <= 49 || n >= 90,
  LS: n => n >= 40 && n <= 59,
};
const groups = {FB:"RB",WR:"RB",TE:"RB",LG:"C",RG:"C",LT:"C",RT:"C",DT:"DE",FS:"CB",SS:"CB",P:"K"};
for (const team of teams) {
  assert.deepEqual(team.pool, roster(team.legacy));
  assert.equal(team.pool.length,60);
  assert.equal(new Set(team.pool.map(p => p.num)).size,60);
  assert.equal(team.players.length,30);
  for (const player of team.pool) {
    assert.match(player.num,/^(0|[1-9]\d?)$/);
    assert(numbers[groups[player.pos] || player.pos](Number(player.num)));
    for (const attr of ["rs","rp","ms","hp","v","w","ap","avoid"])
      assert(Number.isInteger(player[attr]) && player[attr]>=0 && player[attr]<=15);
  }
}
assert.equal(new Set(teams.map(t=>t.players.map(p=>p.ms).join(","))).size,32);
assert(teams.some(t=>t.players.some(p=>p.num==="0")));

(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const p = await browser.newPage();
    await p.addInitScript(() => window.requestAnimationFrame = () => 0);
    await p.goto(require("url").pathToFileURL(require("path").resolve("index.html")).href);
    await p.evaluate(() => {
      startSeason(0);
      season().opponent = "ABQ";
      const num = teams[0].players[0].num;
      season().players[num] = {pos:"WR", receptions:3};
      delete season().rosterEdition;
      storeRecord(roadRecord());
      playRoad();
      checkpoint();
      const old = JSON.parse(localStorage.getItem("bfl.roadCheckpoint"));
      delete old.rosterEdition;
      old.data.playerStats[0][num] = {pos:"WR", receptions:1};
      old.data.injury = {team:0,slot:2,starter:{},backup:{}};
      localStorage.setItem("bfl.roadCheckpoint",JSON.stringify(old));
    });
    await p.reload();
    assert(await p.evaluate(() => {
      playRoad();
      const qb = person(0,0);
      credit({i:0,p:qb},"attempts");
      const old = "old-"+qb.num;
      return season().players[old].receptions === 3 &&
        g.playerStats[0][old].receptions === 1 &&
        g.playerStats[0][qb.num].pos === "QB" &&
        person(0,2) === teams[0].players[4];
    }));
    console.log("All 1,920 jerseys, ratings, prior-season stats and injury migration passed.");
  } finally { await browser.close(); }
})();
