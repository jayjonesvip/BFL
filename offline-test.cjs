const { chromium } = require("playwright-core");
const fs = require("node:fs"), http = require("node:http"), assert = require("node:assert/strict");
const { version } = require("./version.json");
(async () => {
  let corrupt = false;
  const server = http.createServer((req, res) => {
    const path = new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
    if (!/^(web\/)?[\w.-]+$/.test(path) || !fs.existsSync(path)) return res.writeHead(404).end();
    const types = {js:"text/javascript", css:"text/css", html:"text/html", json:"application/json"};
    res.setHeader("Content-Type", types[path.split(".").pop()] || "application/octet-stream");
    if (corrupt && path === "sw.js") return res.end(fs.readFileSync(path,"utf8").replace(version,"broken-test"));
    if (corrupt && path === "web/engine.js") return res.end("// partial deployment");
    res.end(fs.readFileSync(path));
  });
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  const root = process.env.BFL_TEST_URL || "http://127.0.0.1:" + server.address().port + "/";
  const b = await chromium.launch({channel:"chrome"});
  try {
    const c = await b.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
    const errors = [];
    c.on("weberror", e => errors.push(e.error().message));
    const p = await c.newPage();
    p.setDefaultTimeout(12000);
    await p.goto(root);
    await p.waitForFunction(() => document.querySelector("#offlineStatus")?.textContent === "Offline ready");
    assert.match(await p.textContent("#menuOffline"), /^Offline ready/);
    await c.setOffline(true);
    await p.waitForSelector('#menuOffline[data-state="offline"]');
    await c.setOffline(false);
    await p.waitForSelector('#menuOffline[data-state="ready"]');
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready;
      localStorage.setItem("bfl.sound","false");
      await document.fonts.ready;
    });
    if (process.env.BFL_PREVIEW) {
      await p.screenshot({path:"../mobile-menu.png"});
      const desktop = await b.newPage({viewport:{width:1440,height:860}});
      await desktop.goto(root);
      await desktop.waitForSelector('#menuOffline[data-state="ready"]');
      await desktop.evaluate(() => document.fonts.ready);
      await desktop.locator("#titleActions").screenshot({path:"../desktop-menu.png"});
    }
    if (!process.env.BFL_TEST_URL) {
      corrupt = true;
      const result = await p.evaluate(async () => {
        const reg = await navigator.serviceWorker.ready;
        const done = new Promise(resolve => reg.addEventListener("updatefound", () => {
          const candidate = reg.installing;
          candidate.onstatechange = () => {
            if (["redundant", "activated"].includes(candidate.state)) resolve(candidate.state);
          };
        }, {once:true}));
        await reg.update();
        return done;
      });
      assert.equal(result, "redundant", "A partial release must never activate");
    }
    await (await c.newCDPSession(p)).send("Network.clearBrowserCache");
    await p.close();
    await c.setOffline(true);
    server.close();
    const q = await c.newPage();
    q.setDefaultTimeout(8000);
    for (const path of ["", "index.html?from=app"]) {
      const response = await q.goto(root + path);
      assert(response.fromServiceWorker());
      await q.waitForSelector('#menuOffline[data-state="offline"]');
      assert.equal(await q.textContent("#menuOffline"), "Playing offline");
      assert.equal(await q.textContent("#buildVersion"),"v" + version);
      assert.equal(await q.evaluate(() => localStorage.getItem("bfl.sound")), "false");
      await q.evaluate(() => sidelineArt.decode());
      if (!path) {
        await q.click("#roadBtn");
        await q.waitForSelector("#road[open]");
        await q.click("#roadOffice");
        await q.evaluate(async () => {
          const img = new Image();
          img.src = getComputedStyle(document.querySelector(".oPhoto span")).backgroundImage.slice(5, -2);
          await img.decode();
        });
        await q.click("#officeClose");
      } else {
        await q.click("#startBtn");
        assert(await q.evaluate(() => { startExhibition(); return !!g; }));
      }
    }
    assert.deepEqual(errors, []);
    console.log(version, "Offline cold start, Road to Glory board, preferences and Exhibition passed.");
  } finally { server.close(); await b.close(); }
})();
