const fs = require("node:fs");
const { createHash } = require("node:crypto");
const league = require("./data.cjs");
const site = require("./site.cjs");
const read = file => fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const hash = content => createHash("sha256").update(content).digest("hex").slice(0, 10);
const join = (...files) => files.map(read).join("\n");
const data = (name, value) => "const " + name + "=" + JSON.stringify(value) + ";\n";
const fonts = JSON.parse(read("fonts.json"));
const type = fonts.map(f =>
  "@font-face{font-family:'" + f.name + "';src:url(data:font/woff2;base64," +
  f.data + ") format('woff2');font-weight:100 900;font-display:swap}"
).join("\n");
const licenses = fonts.map(f =>
  "<!-- " + f.name + "\n" + f.license.replaceAll("--", "—") + " -->"
).join("\n");
// Bake the debris paths into both editions so the title needs no frame loop.
const chips = Array.from({length:14}, (_, i) => {
  const right = i % 2, angle = Math.sin(i * 33);
  const dx = (right ? 1 : -1) * (60 + i * 4) * .39;
  return `<rect x="${right ? 167 : 0}" y="${Math.round(-20 + angle * 15)}" width="4" height="3" fill="${right ? "#ff7742" : "#ffe38b"}" style="--dx:${Math.round(dx)}px;--dy:${Math.round(angle * 23)}px;animation-delay:${Math.round(768 - 43.2 * i)}ms"/>`;
});
const template = read("template.html").replace("</head>", () => licenses + "</head>")
  .replace("__ROCKS__", fs.readFileSync("aftershock.png").toString("base64"))
  .replace("__CHIPS__", chips.join("\n          "));
const layout = read("layout.css").replace("/* __SHELL_STYLES__ */", () => join("shell.css", "film.css"));
const engine = read("engine.js");
const motion = require("./play-motion.cjs")(league, engine);

// Classic scripts share the game's globals. Keep the same execution order in both editions.
const scripts = {
  "league.js": data("BFL_DATA", league),
  "engine.js": engine,
  "music.js": read("music.js"),
  "crowd.js": data("crowdAudio", require("./crowd.cjs")),
  "audio.js": join("crowd-player.js", "music-player.js"),
  "replay.js": read("replay.js"),
  "motion.js": data("playMotion", motion),
  "field.js": join("idle.js", "uniform-render.js", "graphics.js", "stadium.js",
    "venues.js", "matchup-art.js", "cut-actors.js"),
  "broadcast.js": join("arcade.js", "booth.js", "rivals.js", "playbook.js",
    "broadcast.js", "broadcast-scenes.js", "halftime.js", "title-art.js"),
  "sideline.js": data("cheerSheet", fs.readFileSync("cheer-sprites.png").toString("base64")) + read("sideline.js"),
  "season.js": join("history.js", "league-sim.js", "season.js", "city-selector.js",
    "season-board.js", "film.js", "highlights.js"),
  "game.js": join("shell.js", "display.js", "office.js"),
};
const styles = { "fonts.css": type, "game.css": layout };
fs.mkdirSync("web", {recursive:true});
function asset(name, content) {
  const path = "web/" + name;
  fs.writeFileSync(path, content);
  return path + "?v=" + hash(content);
}
const portraits = [0, 1].map(n => {
  const path = "coaches-" + n + ".png", bytes = fs.readFileSync(path);
  return { url: path + "?v=" + hash(bytes), bytes };
});
function edition(offline) {
  const office = read("office.css");
  const portraitStyles = portraits.map(({url, bytes}, i) =>
    ".oPhoto .atlas" + i + "{background-image:url(" +
    (offline ? "data:image/png;base64," + bytes.toString("base64") : url) + ")}");
  const css = Object.entries({...styles, "game.css": layout + "\n" + office}).map(([name, content]) => offline
    ? "<style>\n" + content + "\n</style>"
    : '<link rel="stylesheet" href="' + asset(name, content) + '">');
  const files = offline ? scripts : {...scripts, "updates.js": read("updates.js")};
  const js = Object.entries(files).map(([name, content]) => offline
    ? "<script>\n" + content + "\n</script>"
    : '<script defer src="' + asset(name, content) + '"></script>');
  return template.replace("__HEAD__", () => site.head(offline))
    .replace("__OFFLINE__", offline ? "Playing offline" : "Preparing offline play…")
    .replace("__STYLES__", () => css.join("\n") + "\n<style>" + portraitStyles.join("\n") + "</style>")
    .replace("__SCRIPTS__", () => js.join("\n"));
}
site.writeDiscoveryFiles();
const worker = read("sw-source.js");
const web = edition(false);
const version = require("./package.json").version + "+" + hash(web + worker);
fs.writeFileSync("index.html", web.replace("__VERSION__", version));
fs.writeFileSync("BFL - Bigtime Football League.html", edition(true).replace("__VERSION__", version));
fs.writeFileSync("version.json", JSON.stringify({ version }) + "\n");
// Verify the playable release before replacing the previous offline copy.
const paths = ["index.html", ...Array.from(web.matchAll(/(?:src|href)="(web\/[^"]+)"/g), m => m[1])];
const precache = paths.map(url => [url, "sha256-" + createHash("sha256")
  .update(read(url.split("?")[0])).digest("base64")]);
precache.push(["site.webmanifest"], ...JSON.parse(read("site.webmanifest")).icons.map(icon => [icon.src]));
for (const {url, bytes} of portraits)
  precache.push([url, "sha256-" + createHash("sha256").update(bytes).digest("base64")]);
fs.writeFileSync("sw.js", "const release = " + JSON.stringify(version) +
  ", files = " + JSON.stringify(precache) + ";\n" + worker);
