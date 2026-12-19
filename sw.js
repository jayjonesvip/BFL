const release = "1.0.36+6cb657d1c6", files = [["index.html","sha256-/AQqAz5pALGhD2/eReVfkFdpq+flunZCEEQXKUr6a5w="],["web/fonts.css?v=af20b6213f","sha256-ryC2IT9j5aFeu6Fwe1IiB/DBUb6y7idk3+s1mmeMQgs="],["web/game.css?v=e1f7d3a33b","sha256-4ffTozujIOffLWb5vDXRn6PBRyYnBQE84COad22jobw="],["web/league.js?v=cd0c3f0e4e","sha256-zQw/Dk4DsJg+Mmn9zUBKu7T9/STY+j+R0AhB/CZvoDY="],["web/engine.js?v=b0040392c5","sha256-sAQDksUiMmYL2RixqKDYXwwjRKbYtGJR8BAlaKDO1KU="],["web/music.js?v=6ccb36ac96","sha256-bMs2rJaFROM2kgB27YdOGlaKhCiuag9jCy3mmWxut+s="],["web/crowd.js?v=2d2cb980d8","sha256-LSy5gNhclrYBWwfv+gZntKI9XcHChyHnxEN2UcFUsPs="],["web/audio.js?v=fa7d87a432","sha256-+n2HpDKlR+efSVr9RijJAOReQsM5uLAXkBXjEYzpH+c="],["web/replay.js?v=dc07f682b9","sha256-3Af2grkt2ZTjiQEMjjRAFw+oAxqthbRL6zn16sUZwUI="],["web/motion.js?v=3e54180f79","sha256-PlQYD3k1oLLBg2D9YYUJ3l5BLFet8u6tqSqN15rmV54="],["web/field.js?v=1f2dba49bb","sha256-Hy26Sbt99+TEpUOddEjdUKElTX652BlxQ8D+csvkfoU="],["web/broadcast.js?v=c289958555","sha256-womVhVUJt9JSNVSX+tEdTsf/aTKX45rTbU5sXDzn6qY="],["web/sideline.js?v=48ead44ab1","sha256-SOrUSrF8jp7XAPDrGWTmxNbC/zH+dszKWsoon769c1c="],["web/season.js?v=5c4e0f640f","sha256-XE4PZA/Zq1THQxNHrydVpr3YIr9T/TINnm87S8FqhnI="],["web/game.js?v=04ea49f843","sha256-BOpJ+EO5SLyOQkm9A8yHzS6830Du9K3BTqiXMsbCPg4="],["web/updates.js?v=17ae0677c0","sha256-F64Gd8C0MJUAC05iX6C7bveMlLi8UX1kgRkNq01j7Sg="],["site.webmanifest"],["icon-192.png"],["icon-512.png"],["icon-maskable-192.png"],["icon-maskable-512.png"]];
// build.cjs supplies release and files. Keep version checks and unrelated requests on the network.
const prefix = "bfl-game-";
const nameForRelease = prefix + release;
const absolute = path => new URL(path, self.registration.scope).href;
const assets = new Set(files.map(([url]) => absolute(url)));
const entry = absolute("index.html");
self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(nameForRelease);
  await cache.addAll(files.map(([url, integrity]) =>
    new Request(absolute(url), { cache: "reload", integrity: integrity || "" })));
  await self.skipWaiting();
})()));

self.addEventListener("activate", event => event.waitUntil((async () => {
  await self.clients.claim();
  const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== nameForRelease);
  await Promise.all(old.map(key => caches.delete(key)));
})()));

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const page = req.mode === "navigate" && [absolute("./"), entry].includes(url.origin + url.pathname);
  if (!page && !assets.has(req.url)) return;
  event.respondWith((async () => {
    // A release refresh must be able to load the next build through the old worker.
    const target = url.searchParams.get("bflVersion");
    if (page && target && target !== release) {
      try {
        const res = await fetch(req);
        if (res.ok) return res;
      } catch { /* Disconnected during an update. */ }
    }
    const cached = await caches.match(page ? entry : req, {cacheName: nameForRelease});
    return cached || fetch(req);
  })());
});
