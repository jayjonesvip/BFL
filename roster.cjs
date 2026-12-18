// Fictional, reproducible BFL depth charts. No player data enters the seed.
// Keep slot order stable for play assignments, substitutions and saves.
const { createHash } = require("node:crypto");
const ranges = {
  QB: [[0,19]], Skill: [[0,49],[80,89]], OL: [[50,79]],
  DL: [[50,79],[90,99]], LB: [[0,59],[90,99]], DB: [[0,49]],
  Kick: [[0,49],[90,99]], LS: [[40,59]],
};
// Position baselines for start, acceleration, top speed, contact,
// arm/security/interception, control/hands, accuracy and evasion (0–15).
const profiles = {
  QB: [4,10,5,3,10,10,10,9],
  RB: [7,11,8,6,9,7,5,8],
  FB: [5,10,6,9,9,6,5,6],
  WR: [7,11,9,4,7,10,5,8],
  TE: [5,10,7,7,8,9,5,6],
  OL: [3,8,4,10,5,3,4,4],
  DL: [4,7,5,10,3,4,4,5],
  LB: [5,8,7,8,6,6,5,6],
  DB: [7,8,8,5,8,8,5,8],
  Kick: [3,8,4,2,10,9,9,5],
};
const positions = [
  "QB","QB","RB","FB","RB","RB","WR","WR","WR","WR","TE","TE",
  "C","LG","RG","LT","RT","DE","DT","DE","LB","LB","LB","LB",
  "CB","CB","FS","SS","K","P",
  "QB","RB","FB","WR","WR","WR","TE","C","LG","RG","LT","RT","LS",
  "DE","DT","DT","DE","LB","LB","LB","LB","LB","CB","CB","CB","CB",
  "FS","SS","FS","SS",
];
const room = {
  C:"OL", LG:"OL", RG:"OL", LT:"OL", RT:"OL", LS:"OL",
  DE:"DL", DT:"DL", CB:"DB", FS:"DB", SS:"DB", K:"Kick", P:"Kick",
};
const backups = new Set([1,4,5,9,11]);
module.exports = function roster(abbr) {
  let counter = 0;
  function roll(size) {
    const digest = createHash("sha256").update("bfl-1/" + abbr + "/" + counter++).digest();
    return Math.floor(digest.readUInt32LE(0) / 4294967296 * size);
  }
  const used = new Set();
  return positions.map((pos, slot) => {
    const role = room[pos] || pos;
    const category = pos === "LS" ? "LS" : ranges[role] ? role : "Skill";
    const numbers = ranges[category].flatMap(([a,b]) =>
      Array.from({length:b-a+1}, (_,i) => a+i)).filter(n => !used.has(n));
    if (!numbers.length) throw Error("No available number for " + pos);
    const num = numbers[roll(numbers.length)];
    used.add(num);
    const group = role === "LB" || role === "DL" ? "Front"
      : role === "OL" ? "OL" : category;
    const depth = slot >= 30 ? -2 : backups.has(slot) ? -1 : 0;
    const talent = roll(3) - 1 + depth;
    const [rs,rp,ms,hp,v,w,ap,avoid] = profiles[role].map(base =>
      Math.max(1, Math.min(15, base + talent + roll(3) - roll(3))));
    const key = role === "QB" ? [v,w,ap,avoid] : role === "Kick" ? [v,w]
      : role === "OL" || role === "DL" ? [hp,hp,rs,rp]
      : role === "LB" ? [hp,ms,rs,v] : [ms,rs,w,v];
    const ovr = Math.min(99, Math.round(50 + 4 * key.reduce((a,b) => a+b) / key.length));
    return {id:slot+1,pos,group,num:String(num),ovr,rs,rp,ms,hp,v,w,ap,avoid};
  });
};
