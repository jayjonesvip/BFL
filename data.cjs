const fs = require("fs"),
  read = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "");
const league = JSON.parse(read("league.json"));
const roster = require("./roster.cjs");
const founders = require("./founders.json");
league.playerArt = require("./player-art.cjs");
league.plays = require("./offense.cjs");
// Saved season choices use these menu slots.
league.playSlots = { run: [0, 1, 2, 3, 8, 9, 10, 11], pass: [4, 5, 6, 7, 12, 13, 14, 15] };
for (const t of league.teams) {
  const { profile, power, draft } = founders[t.abbr];
  t.coach = { ...require("./coaching.cjs")(t.abbr), ...profile };
  const [passing, deep, scramble, powerRun, blitz, aggression, fourth, clock, adapt] = profile.tendencies;
  t.coach.style = { passing, deep, scramble, powerRun, blitz, aggression, fourth, clock, adapt };
  t.power = power;
  t.book = [];
  for(const [page,slots] of Object.entries(league.playSlots))
    slots.forEach((slot,i)=>t.book[slot]=i+(page==="pass"?8:0));
  t.pool = roster(t.legacy);
  // The destination slot owns the jersey, injury substitution and play assignments.
  // The founding pick owns the player's attributes, name and draft history.
  if (draft.length !== league.slots.length) throw Error("Incomplete draft for " + t.abbr);
  draft.forEach((player, slot) => {
    if (player.pos !== t.pool[slot].pos) throw Error("Draft position mismatch " + t.abbr);
    Object.assign(t.pool[slot], player);
  });
  t.players = t.pool.slice(0, league.slots.length);
}
module.exports = league;
