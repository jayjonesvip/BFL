const fs = require("fs"),
  read = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "");
const league = JSON.parse(read("league.json"));
league.playerArt = require("./player-art.cjs");
// The league's most frequent calls. Keep the first four runs and passes
// in their original slot ranges for saved Road to Glory CPU decisions.
const run = [28, 8, 9, 18, 1, 0, 21, 30];
const pass = [38, 44, 54, 33, 50, 51, 62, 56];
league.playSlots = { run: [0, 1, 2, 3, 8, 9, 10, 11], pass: [4, 5, 6, 7, 12, 13, 14, 15] };
for (const t of league.teams) {
  t.book = [];
  for (let i = 0; i < 8; i++) {
    t.book[league.playSlots.run[i]] = run[i];
    t.book[league.playSlots.pass[i]] = pass[i];
  }
  t.players = t.starters.map((id) => t.pool[id - 1]);
  delete t.starters;
}
module.exports = league;
