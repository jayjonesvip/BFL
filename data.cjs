const fs = require("fs"),
  read = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "");
const league = JSON.parse(read("league.json"));
league.playerArt = require("./player-art.cjs");
for (const t of league.teams) {
  t.players = t.starters.map((id) => t.pool[id - 1]);
  delete t.starters;
}
module.exports = league;
