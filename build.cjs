const fs = require("fs"),
  read = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "");
const league = require("./data.cjs");
const fonts = JSON.parse(read("fonts.json"));
let page = read("template.html");
page = page
  .replace("__TYPE__", () =>
    fonts
      .map(
        (f) =>
          "@font-face{font-family:'" +
          f.name +
          "';src:url(data:font/woff2;base64," +
          f.data +
          ") format('woff2');font-weight:100 900;font-display:swap}",
      )
      .join("\n"),
  )
  .replace(
    "</head>",
    () =>
      fonts
        .map(
          (f) =>
            "<!-- " + f.name + "\n" + f.license.replaceAll("--", "—") + " -->",
        )
        .join("\n") + "</head>",
  );
for (const [id, content] of Object.entries({
  SHELL: read("shell.css") + "\n" + read("film.css"),
  DATA: JSON.stringify(league),
  ENGINE: read("engine.js"),
  SYNTH: read("music.js"),
  CROWD: JSON.stringify(require("./crowd.cjs")),
  PLAYER: read("crowd-player.js") + "\n" + read("music-player.js"),
  REPLAY: read("replay.js"),

  DISPLAY: "const playMotion = " + JSON.stringify(require("./play-motion.cjs")(league, read("engine.js"))) + ";\n" + [
    "idle.js",
    "uniform-render.js",
    "graphics.js",
    "stadium.js",
    "venues.js",
    "matchup-art.js",
    "cut-actors.js",
    "arcade.js",
    "booth.js",
    "rivals.js",
    "playbook.js",
    "broadcast.js",
    "broadcast-scenes.js",
    "halftime.js",
    "title-art.js",
    "history.js",
    "league-sim.js",
    "season.js",
    "city-selector.js",
    "season-board.js",
    "film.js",
    "highlights.js",
    "shell.js",
    "display.js",
  ]
    .map(read)
    .join("\n"),
}))
  page = page.replace("__" + id + "__", () => content);
const site = require("./site.cjs");
site.writeDiscoveryFiles();
const web = page.replace("__HEAD__", () => site.head(false))
  .replace("</body>", () => "<script>\n" + read("updates.js") + "\n</script></body>");
// The same inputs always produce the same release, including rebuilds in tests.
const hash = require("node:crypto").createHash("sha256").update(web).digest("hex").slice(0, 10);
const version = require("./package.json").version + "+" + hash;
fs.writeFileSync("index.html", web.replace("__VERSION__", version));
fs.writeFileSync("BFL - Bigtime Football League.html",
  page.replace("__HEAD__", () => site.head(true)).replace("__VERSION__", version));
fs.writeFileSync("version.json", JSON.stringify({ version }) + "\n");
