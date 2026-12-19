const {chromium} = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {version} = require("./version.json");
const html = fs.readFileSync("index.html", "utf8");
const offline = fs.readFileSync("BFL - Bigtime Football League.html", "utf8");
assert(offline.includes("v" + version) && !offline.includes("./version.json?t="));
assert(html.includes("v" + version));
assert.doesNotMatch(offline, /<(?:script|link)[^>]+(?:src|href)="web\//);
const assets = [...html.matchAll(/(?:src|href)="(web\/[a-z-]+\.(?:css|js))\?v=([a-f0-9]{10})"/g)];
assert(assets.some(([,path]) => path === "web/engine.js"));
assert(assets.some(([,path]) => path === "web/game.css"));
for (const [,path,tag] of assets) {
  const content = fs.readFileSync(path, "utf8").replace(/\r\n/g,"\n");
  assert.equal(require("node:crypto").createHash("sha256").update(content).digest("hex").slice(0,10),tag,path);
  if (path !== "web/updates.js") assert(offline.replace(/\r\n/g,"\n").includes(content),path);
}
(async () => {
  const b = await chromium.launch({channel:"chrome"});
  try {
    // Keep the production worker out of mocked routes. offline-test covers real installs.
    const p = await b.newPage({serviceWorkers:"block",isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
    const root = "https://bfl.rocks/";
    const old = "1.0.0+aaaaaaaaaa";
    let visits = 0, live = false, checks = 0, advertised = version;
    const errors = [], checksAtNavigation = [];
    p.on("pageerror", e => errors.push(e.message));
    await p.route(root + "**", route => {
      const url = new URL(route.request().url());
      if (url.pathname === "/version.json") {
        checks++;
        if (!live) return route.abort();
        return route.fulfill({json:{version:advertised}});
      }
      if (/^\/web\/[a-z-]+\.(js|css)$/.test(url.pathname))
        return route.fulfill({path: url.pathname.slice(1)});
      if (url.pathname !== "/") return route.abort();
      checksAtNavigation.push(checks);
      visits++;
      return route.fulfill({contentType:"text/html",body:visits === 1 ? html.replace(version,old) : html});
    });
    await p.goto(root + "?from=app");
    await p.waitForLoadState("networkidle");
    assert(checks > 0);
    await p.evaluate(() => localStorage.setItem("bfl.sound","false"));
    await p.click("#startBtn");
    await p.evaluate(() => startExhibition());
    live = true;
    const checkEvent = async name => {
      await Promise.all([
        p.waitForResponse(r => r.url().includes("version.json"), {timeout:3000}),
        p.evaluate(type => (type === "resume" ? document : window).dispatchEvent(new Event(type)), name),
      ]);
      await p.waitForLoadState("networkidle");
    };
    await checkEvent("online");
    await checkEvent("resume");
    assert.equal(await p.evaluate(() => !!g),true);
    assert.equal(visits,1);
    const beforeReturn = checks;
    await Promise.all([
      p.waitForURL(u => u.searchParams.get("bflVersion") === version, {waitUntil:"commit"}),
      p.evaluate(() => { goMenu(); showTitle(); }),
    ]);
    assert.equal(checksAtNavigation[1],beforeReturn);
    await p.waitForLoadState("networkidle");
    assert.equal(await p.textContent("#buildVersion"),"v"+version);
    assert.equal(await p.evaluate(() => localStorage.getItem("bfl.sound")),"false");
    assert.equal(new URL(p.url()).searchParams.get("from"),"app");
    assert.equal(visits,2);
    // A second mismatch immediately after reload must not cause a loop.
    advertised = "9.0.0+bbbbbbbbbb";
    await checkEvent("pageshow");
    assert.equal(visits,2);
    await p.evaluate(() => history.replaceState(null,"","/"));
    advertised = old;
    await checkEvent("focus");
    assert.equal(visits,2,"Stale metadata must not downgrade an install");
    await p.evaluate(() => document.querySelector("#music-panel").showModal());
    advertised = version.split("+")[0] + "+bbbbbbbbbb";
    await checkEvent("resume");
    assert.equal(visits,2,"Settings must stay open");
    await Promise.all([
      p.waitForURL(u => u.searchParams.get("bflVersion") === advertised, {timeout:3000}),
      p.evaluate(() => document.querySelector("#music-panel").close()),
    ]);
    assert.equal(visits,3);
    assert.deepEqual(errors,[]);
    console.log("Update checks, offline recovery, game deferral and saved preferences passed.");
  } finally { await b.close(); }
})();
