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

  DISPLAY: [
    "idle.js",
    "uniform-render.js",
    "graphics.js",
    "stadium.js",
    "matchup-art.js",
    "cut-actors.js",
    "arcade.js",
    "rivals.js",
    "playbook.js",
    "broadcast.js",
    "halftime.js",
    "title-art.js",
    "history.js",
    "season.js",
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
fs.writeFileSync("index.html", page.replace("__HEAD__", () => site.head(false)));
fs.writeFileSync("BFL - Bigtime Football League.html", page.replace("__HEAD__", () => site.head(true)));
