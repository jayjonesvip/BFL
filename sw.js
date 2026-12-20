const release = "1.0.40+573dba482a", files = [["index.html","sha256-//qCZUyYzTikWYY237e7kEBgmJgiKSLphNG96PGSdN8="],["web/fonts.css?v=af20b6213f","sha256-ryC2IT9j5aFeu6Fwe1IiB/DBUb6y7idk3+s1mmeMQgs="],["web/game.css?v=355efbdf17","sha256-NV773xcDTgYqjJRI/2jwVg8uItdSI3aFolzRF+6cOSw="],["web/league.js?v=ed9ccdc95d","sha256-7ZzNyV1steW1oLL11sbahF8p8jE+uZZ/DThUr+P1vRc="],["web/engine.js?v=ae62a71c5d","sha256-rmKnHF1jMsXdwDyuOjRRy010+mcxQ7NX475b40Hewuo="],["web/music.js?v=0d651bea87","sha256-DWUb6ocsVxXBwDgLhP+T7vqul2q2En0xu5mfRtM374o="],["web/crowd.js?v=2d2cb980d8","sha256-LSy5gNhclrYBWwfv+gZntKI9XcHChyHnxEN2UcFUsPs="],["web/audio.js?v=c1e7d111f0","sha256-wefREfAgSG+iBEjPRfycJMlvOfBNsTmY6gjVBYu4bU4="],["web/replay.js?v=49f7554509","sha256-SfdVRQmlH6gGyEupxh6/pFCn+Zc/rUZ9KVWyi9VnyeY="],["web/motion.js?v=5ae0d3390d","sha256-WuDTOQ10k7RfrwRjscQZtuKpy50dRkIjhOLyMxc7atQ="],["web/field.js?v=b23426db30","sha256-sjQm2zCqC59NcHtwkbgOg8+lqQ7/AJxX6Y7avwzgXH4="],["web/broadcast.js?v=5a37d22328","sha256-WjfSIygJ1hHgRxUSVYANzDD8Y/v735P6gyCmK1ZCKX0="],["web/sideline.js?v=48ead44ab1","sha256-SOrUSrF8jp7XAPDrGWTmxNbC/zH+dszKWsoon769c1c="],["web/season.js?v=9c4c8786de","sha256-nEyHht63A3sc3U3OUb7G3XYCAQXfhbyb/82Ri95kshs="],["web/game.js?v=ded516923a","sha256-3tUWkjpMP5gSlFLbuIxS6GyztXUj1R4fDvdW8TzZQlg="],["web/updates.js?v=17ae0677c0","sha256-F64Gd8C0MJUAC05iX6C7bveMlLi8UX1kgRkNq01j7Sg="],["site.webmanifest"],["icon-192.png"],["icon-512.png"],["icon-maskable-192.png"],["icon-maskable-512.png"],["coaches-0.png?v=c46231f0ef","sha256-xGIx8O8RDMiMBVM1qCZpXt9rgVX4a1F1M/HpMF25A6o="],["coaches-1.png?v=cf07b83b22","sha256-zwe4OyKBPj28AjaRfTgqUNN7R5utPNOLZygjctns3b4="]];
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
