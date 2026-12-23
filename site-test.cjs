const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { PNG } = require("pngjs");
const root = "https://bfl.rocks/";
const read = (name) => fs.readFileSync(name, "utf8");
const manifest = JSON.parse(read("site.webmanifest"));
const ico = fs.readFileSync("favicon.ico");
assert.equal(ico.readUInt16LE(2), 1);
assert.equal(ico.readUInt16LE(4), 3);
for (const [i, n] of [16, 32, 48].entries()) {
  const offset = 6 + 16 * i;
  assert.equal(ico[offset], n);
  assert.equal(ico[offset + 1], n);
  assert.equal(ico.readUInt32LE(ico.readUInt32LE(offset + 12) + 4), n);
}
assert.ok(read("robots.txt").includes("Sitemap: " + root + "sitemap.xml"));
assert.ok(read("sitemap.xml").includes("<loc>" + root + "</loc>"));
assert.equal(new URL(manifest.start_url, root).href, root);
assert.equal(manifest.name, "Bigtime Football League");
assert.match(manifest.description, /install.*offline/i);
for (const purpose of ["any", "maskable"]) {
  for (const n of [192, 512]) {
    const icon = manifest.icons.find(
      (i) => i.sizes === n + "x" + n && i.purpose === purpose,
    );
    const image = PNG.sync.read(fs.readFileSync(icon.src));
    assert.equal(image.width, n);
    assert.equal(image.height, n);
    if (purpose === "maskable") assert.equal(image.data[3], 255);
  }
}
const offline = read("BFL - Bigtime Football League.html");
for (const page of [read("index.html"), offline]) {
  const head = page.split("</head>")[0];
  assert.equal(page.split("googletagmanager.com/gtm.js").length, 2);
  assert.ok(head.includes('<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-MTGK6GJT"></script>'));
  assert.equal(head.split("gtag('js', new Date());").length, 2);
}
assert.match(offline, /name="robots" content="noindex"/);
assert.match(offline, /href="data:image\/svg\+xml;base64,/);
assert.doesNotMatch(
  offline,
  /<link rel="(manifest|apple-touch-icon|mask-icon)"/,
);
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    // Inspect the unexecuted HTML as a link unfurler would, without DNS.
    const p = await b.newPage({ javaScriptEnabled: false });
    await p.route(root + "**", (route) => {
      const name =
        new URL(route.request().url()).pathname.slice(1) || "index.html";
      if (!/^(?:web\/)?[a-z0-9.-]+$/.test(name) || !fs.existsSync(name))
        return route.abort();
      return route.fulfill({ path: name });
    });
    await p.goto(root);
    const meta = (key) =>
      p
        .locator('meta[name="' + key + '"],meta[property="' + key + '"]')
        .getAttribute("content");
    assert.equal(
      await p.locator("link[rel=canonical]").getAttribute("href"),
      root,
    );
    assert.equal(await meta("og:url"), root);
    assert.equal(await meta("og:title"), await p.title());
    assert.equal(await meta("twitter:title"), await p.title());
    assert.match(await p.title(), /American Football Game/);
    assert.match(await meta("description"), /8-on-8 American football/);
    assert.match(await p.textContent("#gameType"), /8-on-8 American football/);
    assert.doesNotMatch(await meta("robots"), /noindex/);
    assert.ok((await meta("description")).includes("32 teams"));
    for (const tag of ["description", "og:description", "twitter:description"])
      assert.match(await meta(tag), /online or offline/i);
    assert.equal(await meta("twitter:card"), "summary_large_image");
    assert.ok((await p.locator("h1").textContent()).includes(manifest.name));
    const graph = JSON.parse(
      await p.locator('script[type="application/ld+json"]').textContent(),
    )["@graph"];
    assert.equal(graph.find((x) => x["@type"] === "VideoGame").url, root);
    const game = graph.find(x => x["@type"] === "VideoGame");
    assert.equal(game.description, await meta("description"));
    assert.equal(game.offers.price, "0");
    assert.equal(graph.find(x => x["@type"] === "WebSite").mainEntity["@id"], game["@id"]);
    for (const [tag, height] of [
      ["og:image", 630],
      ["twitter:image", 600],
    ]) {
      const link = await meta(tag);
      assert.equal(new URL(link).origin + "/", root);
      assert.ok(await meta(tag + ":alt"));
      const file = fs.readFileSync(new URL(link).pathname.slice(1));
      const image = PNG.sync.read(file);
      assert.deepEqual([image.width, image.height], [1200, height]);
      assert.ok(file.length < 1000000);
    }
    for (const path of await p
      .locator("link:not([rel=canonical])")
      .evaluateAll((links) => links.map((el) => el.getAttribute("href")))) {
      assert.ok(fs.existsSync(new URL(path, root).pathname.slice(1)), path);
      assert.ok(
        new URL(path, "https://example.org/BFL/").pathname.startsWith("/BFL/"),
      );
    }
    console.log(
      "Static search metadata, cards, sitemap, icons, manifest and offline head passed.",
    );
  } finally {
    await b.close();
  }
})();
