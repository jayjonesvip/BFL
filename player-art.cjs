// Expand the material pass once during the website build. The renderer uses
// the same palette lookup for desktop, mobile, offline games and highlights.
const { inks, recipes, crests, tiles } = require("./players.json");
const cells = require("node:zlib").inflateSync(Buffer.from(tiles, "base64"));
const pixels = Buffer.alloc(cells.length * 2);
for (let i = 0; i < cells.length; i++) pixels.writeUInt16LE(cells[i], i * 2);
module.exports = { inks, recipes, crests, tiles: pixels.toString("base64") };
