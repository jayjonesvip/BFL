const release = "1.0.55+7e6cbe764e", files = [["index.html","sha256-QzsqGPf1a0J1GCoaOVLsm4C/k48eRizRitnVQuTJswY="],["web/fonts.css?v=af20b6213f","sha256-ryC2IT9j5aFeu6Fwe1IiB/DBUb6y7idk3+s1mmeMQgs="],["web/game.css?v=da0f616801","sha256-2g9haAGuV9NoEyM15AuxMtPthuY/XN4zVeoWAuSTo6k="],["web/league.js?v=61de2bb408","sha256-Yd4rtAiAJ0XoDKaZsUKMBxWjk9vTqEXXzKm28AKG0wM="],["web/engine.js?v=f82f82b52d","sha256-+C+CtS0roF7TNegne2Jjgj9zYH46CstHr6F8Kmz/InE="],["web/music.js?v=0d651bea87","sha256-DWUb6ocsVxXBwDgLhP+T7vqul2q2En0xu5mfRtM374o="],["web/crowd.js?v=2d2cb980d8","sha256-LSy5gNhclrYBWwfv+gZntKI9XcHChyHnxEN2UcFUsPs="],["web/audio.js?v=a5a95ed08f","sha256-pale0I8Oa0XkpdEsn4LgTCfjdegGDX9eaYS0D9OzRNg="],["web/replay.js?v=4ebef0d523","sha256-Tr7w1SPGkbzaD+gGXnrMzYaFQHU8idZNdGpTn9lEn5k="],["web/motion.js?v=38f5041ca1","sha256-OPUEHKH3aKz26wkXKDFV1l7iIWpYq+LlE0aYLLeMa1k="],["web/field.js?v=c1643a1cb4","sha256-wWQ6HLT547FxibqehAU1E1OQvU7HVT/XBhQFl6exgUI="],["web/broadcast.js?v=02b040a6a9","sha256-ArBApqmwA2eeoLdyOurO0qS+8TQ1vjfnlAvCin9WPJY="],["web/sideline.js?v=0a5cced403","sha256-ClzO1AOJQq6pp62LWF7I35dIRFPe66XLEKNiB5Nc+ys="],["web/season.js?v=130ad7461f","sha256-EwrXRh+OwAy4qzqBMilwuVVBPDQuUpzoeMvDT0IBos4="],["web/game.js?v=31057e13b7","sha256-MQV+E7ej4jrmB4zNPxoHX0ooRU6MXMi8W5UCbdDaY1o="],["web/updates.js?v=f8d8f1a7e0","sha256-+Njxp+APrRCIsHzIhcJSCJOe/YWBvTKqIb/1MX+sNw4="],["site.webmanifest"],["icon-192.png"],["icon-512.png"],["icon-maskable-192.png"],["icon-maskable-512.png"],["coaches-0.png?v=c46231f0ef","sha256-xGIx8O8RDMiMBVM1qCZpXt9rgVX4a1F1M/HpMF25A6o="],["coaches-1.png?v=cf07b83b22","sha256-zwe4OyKBPj28AjaRfTgqUNN7R5utPNOLZygjctns3b4="]];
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
