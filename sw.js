const release = "1.0.29+7334dbd595", files = [["index.html","sha256-1VJJzVUwHLfWGEGt/fDqBPvCow1hdyck/q/tlbWL0TA="],["web/fonts.css?v=af20b6213f","sha256-ryC2IT9j5aFeu6Fwe1IiB/DBUb6y7idk3+s1mmeMQgs="],["web/game.css?v=8863af9c7a","sha256-iGOvnHqNyh9vw2zWZySet1cJ9nPPVt+VRST8CjPLeRU="],["web/league.js?v=cd0c3f0e4e","sha256-zQw/Dk4DsJg+Mmn9zUBKu7T9/STY+j+R0AhB/CZvoDY="],["web/engine.js?v=e469815b20","sha256-5GmBWyAN/ctggUl70Cz220ad9fjrZQwN0UutwLyBFJE="],["web/music.js?v=6ccb36ac96","sha256-bMs2rJaFROM2kgB27YdOGlaKhCiuag9jCy3mmWxut+s="],["web/crowd.js?v=2d2cb980d8","sha256-LSy5gNhclrYBWwfv+gZntKI9XcHChyHnxEN2UcFUsPs="],["web/audio.js?v=fa7d87a432","sha256-+n2HpDKlR+efSVr9RijJAOReQsM5uLAXkBXjEYzpH+c="],["web/replay.js?v=dc07f682b9","sha256-3Af2grkt2ZTjiQEMjjRAFw+oAxqthbRL6zn16sUZwUI="],["web/motion.js?v=740fce37b0","sha256-dA/ON7Cm9Y4vHvAjrQAJcnWMHDZwZ9IpKZ8bhO7fPO4="],["web/field.js?v=135732df27","sha256-E1cy3ycpx3Y+YVkRK5bp2GeBu1ivFtokVZGcg9JxlSM="],["web/broadcast.js?v=3a56c90d3c","sha256-OlbJDTxaKCzjy/n4j1iGY+tdW0J7HHSnW8rRJWNzCJw="],["web/sideline.js?v=48ead44ab1","sha256-SOrUSrF8jp7XAPDrGWTmxNbC/zH+dszKWsoon769c1c="],["web/season.js?v=70856fd76a","sha256-cIVv12rvaJRoe7BdcudPmWyE8I+d0x1YOYyfoejmuRs="],["web/game.js?v=8fdccdc32d","sha256-j9zNwy0SOFkGKgukWrm+5NMGiNoUx62hFipcYe0mPMs="],["web/updates.js?v=17ae0677c0","sha256-F64Gd8C0MJUAC05iX6C7bveMlLi8UX1kgRkNq01j7Sg="],["site.webmanifest"],["icon-192.png"],["icon-512.png"],["icon-maskable-192.png"],["icon-maskable-512.png"]];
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
