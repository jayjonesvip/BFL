const release = "1.0.38+87d93de264", files = [["index.html","sha256-sPGBWqdHFl/ycD0nKHqC3jzNs4sZ/tNPfB8F5TZx/lg="],["web/fonts.css?v=af20b6213f","sha256-ryC2IT9j5aFeu6Fwe1IiB/DBUb6y7idk3+s1mmeMQgs="],["web/game.css?v=e1f7d3a33b","sha256-4ffTozujIOffLWb5vDXRn6PBRyYnBQE84COad22jobw="],["web/league.js?v=cd0c3f0e4e","sha256-zQw/Dk4DsJg+Mmn9zUBKu7T9/STY+j+R0AhB/CZvoDY="],["web/engine.js?v=8370a22fb7","sha256-g3CiL7dCY49TSg8czi5RKOvcEK3xstQfN9xkv6OAD9s="],["web/music.js?v=18ab682b52","sha256-GKtoK1KW2HnPt2awj8qmrS61/5NVlqKGK3IOBzWtilo="],["web/crowd.js?v=2d2cb980d8","sha256-LSy5gNhclrYBWwfv+gZntKI9XcHChyHnxEN2UcFUsPs="],["web/audio.js?v=5a29ce4fb5","sha256-WinOT7VRg342qa1UjJvkM2bBlz8gvMN48RgTyEOwO9Y="],["web/replay.js?v=dc07f682b9","sha256-3Af2grkt2ZTjiQEMjjRAFw+oAxqthbRL6zn16sUZwUI="],["web/motion.js?v=66af0c27c8","sha256-Zq8MJ8g/gsYt2bEbk1Q3POIEa7GoLQlmYD5/ui9aF6A="],["web/field.js?v=1f2dba49bb","sha256-Hy26Sbt99+TEpUOddEjdUKElTX652BlxQ8D+csvkfoU="],["web/broadcast.js?v=c289958555","sha256-womVhVUJt9JSNVSX+tEdTsf/aTKX45rTbU5sXDzn6qY="],["web/sideline.js?v=48ead44ab1","sha256-SOrUSrF8jp7XAPDrGWTmxNbC/zH+dszKWsoon769c1c="],["web/season.js?v=5c4e0f640f","sha256-XE4PZA/Zq1THQxNHrydVpr3YIr9T/TINnm87S8FqhnI="],["web/game.js?v=e717a28e97","sha256-5xeijpc5uwhvdjZFMyq91kX5FfQs7yWqECsrqe6JaIc="],["web/updates.js?v=17ae0677c0","sha256-F64Gd8C0MJUAC05iX6C7bveMlLi8UX1kgRkNq01j7Sg="],["site.webmanifest"],["icon-192.png"],["icon-512.png"],["icon-maskable-192.png"],["icon-maskable-512.png"]];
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
