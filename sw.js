const release = "1.0.39+95c43264df", files = [["index.html","sha256-Hd2V9ccwzrQimoBXvDdMERkPicBr/bAnwsxDS0UuKi8="],["web/fonts.css?v=af20b6213f","sha256-ryC2IT9j5aFeu6Fwe1IiB/DBUb6y7idk3+s1mmeMQgs="],["web/game.css?v=6343b1c00a","sha256-Y0OxwAr+msXgSoQfOMWaErPXhqZjB9Om77j9iC+ngRE="],["web/league.js?v=ed9ccdc95d","sha256-7ZzNyV1steW1oLL11sbahF8p8jE+uZZ/DThUr+P1vRc="],["web/engine.js?v=5570bf376c","sha256-VXC/N2yOuJ4KYhb6NlO1rqgLSurvgsvQmlaLxuSltKM="],["web/music.js?v=0d651bea87","sha256-DWUb6ocsVxXBwDgLhP+T7vqul2q2En0xu5mfRtM374o="],["web/crowd.js?v=2d2cb980d8","sha256-LSy5gNhclrYBWwfv+gZntKI9XcHChyHnxEN2UcFUsPs="],["web/audio.js?v=c1e7d111f0","sha256-wefREfAgSG+iBEjPRfycJMlvOfBNsTmY6gjVBYu4bU4="],["web/replay.js?v=dc07f682b9","sha256-3Af2grkt2ZTjiQEMjjRAFw+oAxqthbRL6zn16sUZwUI="],["web/motion.js?v=5ae0d3390d","sha256-WuDTOQ10k7RfrwRjscQZtuKpy50dRkIjhOLyMxc7atQ="],["web/field.js?v=02632fccae","sha256-AmMvzK6EPr+ILr5FnLqBv2pm9sziCqkBidCfzhlxVz8="],["web/broadcast.js?v=c289958555","sha256-womVhVUJt9JSNVSX+tEdTsf/aTKX45rTbU5sXDzn6qY="],["web/sideline.js?v=48ead44ab1","sha256-SOrUSrF8jp7XAPDrGWTmxNbC/zH+dszKWsoon769c1c="],["web/season.js?v=4ba0d439e6","sha256-S6DUOeZeHACLbbHaFMi6Hjigz9pJgWq3b4lVB/zlAjQ="],["web/game.js?v=7faf2e60b8","sha256-f68uYLi5rBO6JNQSUlmgAxmQdpU2UlztjBhPpRh6bgI="],["web/updates.js?v=17ae0677c0","sha256-F64Gd8C0MJUAC05iX6C7bveMlLi8UX1kgRkNq01j7Sg="],["site.webmanifest"],["icon-192.png"],["icon-512.png"],["icon-maskable-192.png"],["icon-maskable-512.png"],["coaches-0.png?v=c46231f0ef","sha256-xGIx8O8RDMiMBVM1qCZpXt9rgVX4a1F1M/HpMF25A6o="],["coaches-1.png?v=cf07b83b22","sha256-zwe4OyKBPj28AjaRfTgqUNN7R5utPNOLZygjctns3b4="]];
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
