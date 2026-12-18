const fs = require("fs"),
  read = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "");
const league = JSON.parse(read("league.json"));
const roster = require("./roster.cjs");
league.playerArt = require("./player-art.cjs");
// Preserve call IDs and saved season choices across personnel changes.
league.plays = require("./offense.cjs");
const run = [28, 8, 9, 18, 1, 0, 21, 30];
const pass = [38, 44, 54, 33, 50, 51, 62, 56];
league.playSlots = { run: [0, 1, 2, 3, 8, 9, 10, 11], pass: [4, 5, 6, 7, 12, 13, 14, 15] };
for (const t of league.teams) {
  t.book = [];
  for (let i = 0; i < 8; i++) {
    t.book[league.playSlots.run[i]] = run[i];
    t.book[league.playSlots.pass[i]] = pass[i];
  }
  t.pool = roster(t.abbr);
  t.players = t.pool.slice(0, league.slots.length);
}
module.exports = league;
