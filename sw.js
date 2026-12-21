const release = "1.0.52+da8982ef89", files = [["index.html","sha256-NKj5uihe4lstH8BvtbSKF7Asy7f+sVrDIxh4NokwL3Y="],["web/fonts.css?v=af20b6213f","sha256-ryC2IT9j5aFeu6Fwe1IiB/DBUb6y7idk3+s1mmeMQgs="],["web/game.css?v=11193d521c","sha256-ERk9Uhx7SqxAXv/zf0yc2avqn3DV75eBx/STfgJZhUk="],["web/league.js?v=ed9ccdc95d","sha256-7ZzNyV1steW1oLL11sbahF8p8jE+uZZ/DThUr+P1vRc="],["web/engine.js?v=2f1dab9b29","sha256-Lx2rmykr/4nU2g+Yj4xQ4aVFzf5P0nF8CPbBzYBvPbk="],["web/music.js?v=0d651bea87","sha256-DWUb6ocsVxXBwDgLhP+T7vqul2q2En0xu5mfRtM374o="],["web/crowd.js?v=2d2cb980d8","sha256-LSy5gNhclrYBWwfv+gZntKI9XcHChyHnxEN2UcFUsPs="],["web/audio.js?v=a5a95ed08f","sha256-pale0I8Oa0XkpdEsn4LgTCfjdegGDX9eaYS0D9OzRNg="],["web/replay.js?v=089562b81f","sha256-CJViuB+abuycZ9gmPC5undwpM4QhUvo7Mm6+f0a61NQ="],["web/motion.js?v=38f5041ca1","sha256-OPUEHKH3aKz26wkXKDFV1l7iIWpYq+LlE0aYLLeMa1k="],["web/field.js?v=1e7ac09a9a","sha256-HnrAmprTaR1I5cjqvW8bMPiHbvXqIhbPqOBus/JS2sA="],["web/broadcast.js?v=bd2635bca0","sha256-vSY1vKA5fvnFqZ+0/KXrABP5ZtGH0YqGSPqu9NcR11Y="],["web/sideline.js?v=48ead44ab1","sha256-SOrUSrF8jp7XAPDrGWTmxNbC/zH+dszKWsoon769c1c="],["web/season.js?v=e3c03b2b7b","sha256-48A7K3unf3MuUUivz78xi/zgNDHzyVlnsB0hauKF+5I="],["web/game.js?v=46392d0ef4","sha256-RjktDvRS+hpIrhWCCB42CJwVFkBDCO5llZJxNdpNWfs="],["web/updates.js?v=f8d8f1a7e0","sha256-+Njxp+APrRCIsHzIhcJSCJOe/YWBvTKqIb/1MX+sNw4="],["site.webmanifest"],["icon-192.png"],["icon-512.png"],["icon-maskable-192.png"],["icon-maskable-512.png"],["coaches-0.png?v=c46231f0ef","sha256-xGIx8O8RDMiMBVM1qCZpXt9rgVX4a1F1M/HpMF25A6o="],["coaches-1.png?v=cf07b83b22","sha256-zwe4OyKBPj28AjaRfTgqUNN7R5utPNOLZygjctns3b4="]];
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
