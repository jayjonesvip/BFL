const fs = require("fs"),
  read = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "");
const league = JSON.parse(read("league.json"));
const roster = require("./roster.cjs");
league.playerArt = require("./player-art.cjs");
league.plays = require("./offense.cjs");
// Saved season choices use these menu slots.
league.playSlots = { run: [0, 1, 2, 3, 8, 9, 10, 11], pass: [4, 5, 6, 7, 12, 13, 14, 15] };
for (const t of league.teams) {
  t.coach = require("./coaching.cjs")(t.abbr);
  t.book = [];
  for(const [page,slots] of Object.entries(league.playSlots))
    slots.forEach((slot,i)=>t.book[slot]=i+(page==="pass"?8:0));
  t.pool = roster(t.legacy);
  t.players = t.pool.slice(0, league.slots.length);
}
module.exports = league;
