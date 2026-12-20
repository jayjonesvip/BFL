const release = "1.0.47+3fa60ed647", files = [["index.html","sha256-gzgGjav9CF8Z7ZYTJhPmYNlyQnzVoJVclWabu7d+6Yk="],["web/fonts.css?v=af20b6213f","sha256-ryC2IT9j5aFeu6Fwe1IiB/DBUb6y7idk3+s1mmeMQgs="],["web/game.css?v=143146f7f8","sha256-FDFG9/ggMroSUlpPCia7WOi+WeBnl8FLw9JrimJSEv0="],["web/league.js?v=ed9ccdc95d","sha256-7ZzNyV1steW1oLL11sbahF8p8jE+uZZ/DThUr+P1vRc="],["web/engine.js?v=ae62a71c5d","sha256-rmKnHF1jMsXdwDyuOjRRy010+mcxQ7NX475b40Hewuo="],["web/music.js?v=0d651bea87","sha256-DWUb6ocsVxXBwDgLhP+T7vqul2q2En0xu5mfRtM374o="],["web/crowd.js?v=2d2cb980d8","sha256-LSy5gNhclrYBWwfv+gZntKI9XcHChyHnxEN2UcFUsPs="],["web/audio.js?v=c1e7d111f0","sha256-wefREfAgSG+iBEjPRfycJMlvOfBNsTmY6gjVBYu4bU4="],["web/replay.js?v=49f7554509","sha256-SfdVRQmlH6gGyEupxh6/pFCn+Zc/rUZ9KVWyi9VnyeY="],["web/motion.js?v=5ae0d3390d","sha256-WuDTOQ10k7RfrwRjscQZtuKpy50dRkIjhOLyMxc7atQ="],["web/field.js?v=bb002f3ba0","sha256-uwAvO6C75JyVg8AOCjagZHWN7ciU8vfG/v3qh7SnUsY="],["web/broadcast.js?v=ebfc18d761","sha256-6/wY12ECSyEqq2alz0uhx4+AAwMQI95LMAXlPgcRxcI="],["web/sideline.js?v=48ead44ab1","sha256-SOrUSrF8jp7XAPDrGWTmxNbC/zH+dszKWsoon769c1c="],["web/season.js?v=6b25eae12a","sha256-ayXq4Sob/3A2JBxgAt5huOKzeo3qNcM7+Ng0vRHdF14="],["web/game.js?v=1536aebf40","sha256-FTauv0C8P1HN55xvGx0IcRnJ7vonfNKmL8Le6DioZz0="],["web/updates.js?v=17ae0677c0","sha256-F64Gd8C0MJUAC05iX6C7bveMlLi8UX1kgRkNq01j7Sg="],["site.webmanifest"],["icon-192.png"],["icon-512.png"],["icon-maskable-192.png"],["icon-maskable-512.png"],["coaches-0.png?v=c46231f0ef","sha256-xGIx8O8RDMiMBVM1qCZpXt9rgVX4a1F1M/HpMF25A6o="],["coaches-1.png?v=cf07b83b22","sha256-zwe4OyKBPj28AjaRfTgqUNN7R5utPNOLZygjctns3b4="]];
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
