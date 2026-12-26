// Кеш за офлайн: страницата се търси първо в мрежата, а ако тя се бави или липсва – от телефона.
const B = "__BUILD__", CORE = "core-" + B, PICS = "pics", v = "?v=" + B;
const FILES = ["./", "app.css" + v, "map.js" + v, "extras.js" + v, "notes.js" + v, "codex.js" + v, "more.js" + v, "d3.js" + v, "app.js" + v, "data.json" + v, "markers.json" + v, "icons.svg" + v, "t/tiles.json" + v];
self.addEventListener("install", e => e.waitUntil(caches.open(CORE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("core-") && k !== CORE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url), own = u.origin === location.origin;
  if (r.method !== "GET" || r.headers.has("range") || u.pathname.includes("/music/")) return;
  if (!own && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return;
  if (r.mode === "navigate") {
    const slow = new Promise(ok => setTimeout(ok, 4000)).then(() => caches.match("./"));
    const net = fetch(r, { cache: "no-cache" }).then(x => { if (x.ok) { const y = x.clone(); caches.open(CORE).then(c => c.put("./", y)) } return x });
    e.respondWith(Promise.race([net, slow.then(x => x || net)]).catch(() => caches.match("./"))); return;
  }
  if (own && u.searchParams.has("v")) { e.respondWith(caches.match(r).then(x => x || fetch(r))); return }
  e.respondWith(caches.open(PICS).then(async c => {
    const old = await c.match(r), net = fetch(r).then(x => { if (x.ok || x.type === "opaque") c.put(r, x.clone()).catch(() => {}); return x });
    if (old) { e.waitUntil(net.catch(() => {})); return old }
    return net.catch(async () => (await caches.match(r)) || Response.error());
  }));
});
