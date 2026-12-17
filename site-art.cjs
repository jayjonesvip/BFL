// Reproduce the share cards and icon set from the game's own artwork.
// Run after build.cjs, with the same Chrome installation as the game tests.
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");
const { PNG } = require("pngjs");

function makeIco(sizes, files) {
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  const bitmaps = sizes.map((n, i) => {
    // Bottom-up BGRA and the padded transparency mask for older Windows clients.
    const pixels = PNG.sync.read(files["favicon-" + n + "x" + n + ".png"]).data;
    const row = Math.ceil(n / 32) * 4;
    const bmp = Buffer.alloc(40 + n * n * 4 + n * row);
    bmp.writeUInt32LE(40, 0);
    bmp.writeUInt32LE(n, 4);
    bmp.writeUInt32LE(2 * n, 8);
    bmp.writeUInt16LE(1, 12);
    bmp.writeUInt16LE(32, 14);
    bmp.writeUInt32LE(n * n * 4, 20);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const a = 4 * ((n - 1 - y) * n + x),
          b = 40 + 4 * (y * n + x);
        bmp.set([pixels[a + 2], pixels[a + 1], pixels[a], pixels[a + 3]], b);
        if (!pixels[a + 3])
          bmp[40 + n * n * 4 + y * row + (x >> 3)] |= 128 >> (x % 8);
      }
    const p = 6 + i * 16;
    head[p] = head[p + 1] = n;
    head.writeUInt16LE(1, p + 4);
    head.writeUInt16LE(32, p + 6);
    head.writeUInt32LE(bmp.length, p + 8);
    head.writeUInt32LE(offset, p + 12);
    offset += bmp.length;
    return bmp;
  });
  return Buffer.concat([head, ...bitmaps]);
}
async function artwork() {
  const result = {};
  const surface = (width, height = width) =>
    Object.assign(document.createElement("canvas"), { width, height });
  async function load(src) {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  }
  const svg = (body, box = "0 0 256 256") =>
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
    box +
    '">' +
    body +
    "</svg>";
  const vector = (src) =>
    load("data:image/svg+xml;charset=utf-8," + encodeURIComponent(src));
  const save = (name, c) => (result[name] = c.toDataURL().split(",")[1]);
  const B = document.querySelector("#mark").getAttribute("d").split("M261")[0];
  const face = document.querySelector("#face").outerHTML;
  const spark = document.querySelector("#spark").getAttribute("d");
  const monogram = '<path fill-rule="evenodd" d="' + B + '"/>';
  const badge =
    '<g transform="translate(0 16) skewX(-12) translate(101 32) scale(1.34) translate(-132 0)">' +
    '<g fill="#2bdbca" transform="translate(0 8)">' +
    monogram +
    '</g><g fill="url(#face)">' +
    monogram +
    "</g></g>";
  const stripes =
    '<path fill="#64f1d8" d="M17 81H70L65 103H32Z"/><path fill="#ffcb53" d="M27 115H63L58 137H42Z"/><path fill="#ff7859" d="M37 149H56L51 171Z"/>';
  const base = "<defs>" + face + "</defs>";
  result["favicon.svg"] = svg(
    base +
      '<rect width="256" height="256" rx="48" fill="#091b32"/>' +
      stripes +
      badge,
  );
  result["safari-pinned-tab.svg"] = svg(
    stripes.replace(/ fill="[^"]+"/g, "") +
      '<g transform="translate(0 16) skewX(-12) translate(101 32) scale(1.34) translate(-132 0)">' +
      monogram +
      "</g>",
  );
  const star = (x, y, size, color) =>
    '<path d="' +
    spark +
    '" transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    size +
    ')" fill="' +
    color +
    '"/>';
  const app = (maskable) =>
    svg(
      base +
        '<rect width="256" height="256" fill="#081931"/>' +
        '<path fill="#0d2440" d="M0 0H256V54L0 222Z"/>' +
        '<g transform="translate(128 128) scale(' +
        (maskable ? 0.76 : 0.92) +
        ') translate(-128 -112)">' +
        star(149, 25, 0.83, "#ffcc55") +
        star(108, 29, 0.55, "#63edd4") +
        star(190, 29, 0.55, "#63edd4") +
        stripes +
        badge +
        "</g>",
    );
  const icon = await vector(result["favicon.svg"]),
    large = await vector(app(false)),
    safe = await vector(app(true));
  function png(name, n, img) {
    const c = surface(n);
    c.getContext("2d").drawImage(img, 0, 0, n, n);
    save(name + ".png", c);
  }
  for (const n of [16, 32, 48, 96]) png("favicon-" + n + "x" + n, n, icon);
  png("apple-touch-icon", 180, large);
  png("mstile-150x150", 150, large);
  for (const n of [192, 512]) {
    png("icon-" + n, n, large);
    png("icon-maskable-" + n, n, safe);
  }

  const logo = await vector(
    svg(
      document.querySelector("body svg defs").outerHTML +
        '<use href="#brandArt"/>',
      "0 0 610 195",
    ),
  );
  await Promise.all(
    ["Anton", "Jersey 10"].map((name) =>
      document.fonts.load('48px "' + name + '"'),
    ),
  );
  selected = [2, 24];
  reverseKits = false;
  const background = await load(stadiumBackdrop(1200, 630));
  for (const height of [630, 600]) {
    const c = surface(1200, height),
      q = c.getContext("2d");
    q.imageSmoothingEnabled = false;
    q.drawImage(background, 0, 0, 1200, height);
    const rect = (x, y, w, h, color) => {
      q.fillStyle = color;
      q.fillRect(x, y, w, h);
    };
    const shade = q.createLinearGradient(0, 210, 0, 490);
    shade.addColorStop(0, "#05132900");
    shade.addColorStop(0.65, "#06142b48");
    shade.addColorStop(1, "#06142b00");
    rect(0, 210, 1200, 300, shade);
    function player(x, side, frame, num, scale) {
      q.save();
      q.translate(x, height - 70);
      q.scale(side ? -scale : scale, scale);
      rect(-14, 0, 29, 3, "#04293696");
      rect(-10, -2, 21, 3, "#04132990");
      const random = seedStream(1623 + side);
      for (let j = 0; j < 36; j++) {
        const u = random(),
          v = random();
        rect(
          -Math.round(10 + 18 * u),
          -Math.round(v * u * 9),
          1 + Math.floor(random() * 2),
          1,
          ["#b4efa2", "#57cb87", "#095448", "#dec589"][j % 4],
        );
      }
      q.drawImage(uniformSprite(frame, side, num, !!side), -24, -34);
      if (!side) {
        const colors = [
          "",
          "#120f23",
          "#85321e",
          "#cb582c",
          "#ff9853",
          "#fff5d2",
        ];
        [
          "000011110000",
          "001144441100",
          "013535353510",
          "153355553351",
          "153333333351",
          "012222222210",
          "001122221100",
          "000011110000",
        ].forEach((line, y) =>
          [...line].forEach((k, x) => {
            if (+k) rect(x + 1, y - 19, 1, 1, colors[k]);
          }),
        );
      }
      q.restore();
    }
    player(230, 0, 6, 22, 8);
    player(954, 1, 37, 54, 8);
    q.imageSmoothingEnabled = true;
    q.drawImage(logo, 235, 27, 730, 233);
    function title(text, y, font, color, spacing) {
      q.font = font;
      q.letterSpacing = spacing + "px";
      q.textAlign = "center";
      q.lineJoin = "round";
      q.strokeStyle = "#06142c";
      q.lineWidth = 11;
      q.strokeText(text, 600, y + 3);
      q.strokeText(text, 600, y);
      q.fillStyle = color;
      q.fillText(text, 600, y);
    }
    title("BIGTIME FOOTBALL LEAGUE", 299, "40px Anton", "#fffceb", 4);
    title("BFL.ROCKS", height - 80, '58px "Jersey 10"', "#ffcf57", 2);
    save(height === 630 ? "bfl-share.png" : "bfl-twitter.png", c);
  }
  return result;
}
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage();
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(
      pathToFileURL(require("node:path").resolve("index.html")).href,
    );
    const raw = await p.evaluate(artwork);
    const files = {};
    for (const [name, value] of Object.entries(raw))
      files[name] = Buffer.from(
        value,
        name.endsWith(".svg") ? "utf8" : "base64",
      );
    files["favicon.ico"] = makeIco([16, 32, 48], files);
    for (const [name, bytes] of Object.entries(files))
      fs.writeFileSync(name, bytes);
  } finally {
    await b.close();
  }
})();
