/* =============================================================================
   Dino Run - service worker (offline support)

   HOW IT CACHES
     - On install every game file listed in PRECACHE_URLS is stored in a cache.
     - Images / audio / icons ........ cache-first (instant, works offline).
     - HTML / CSS / JS / manifest .... stale-while-revalidate (served from cache at once, then
                                       refreshed in the background for the next visit).
     - Google Fonts (cross-origin) ... stale-while-revalidate in a runtime cache.
     - Opening the game offline always falls back to the cached index.html.

   WHEN YOU CHANGE ANY GAME FILE: bump VERSION below so players get the new files.
   (Service workers only run on https:// or http://localhost, never on file://.)
   ============================================================================= */

const VERSION = "dino-run-v5.5.0";
const PRECACHE = VERSION + "-precache";
const RUNTIME = VERSION + "-runtime";

const PRECACHE_URLS = [
    "./",
    "./README.md",
    "./audio/chest.mp3",
    "./audio/coin.wav",
    "./audio/explosion.mp3",
    "./audio/game-backsound.mp3",
    "./audio/hit.mp3",
    "./audio/jump.mp3",
    "./audio/lobby-backsound.mp3",
    "./audio/powerup.mp3",
    "./audio/spin-coin.mp3",
    "./audio/spin-key.mp3",
    "./audio/spin-the-wheel.mp3",
    "./audio/spin-zonk.mp3",
    "./icons/apple-touch-icon.png",
    "./icons/icon-192.png",
    "./icons/icon-512.png",
    "./icons/icon-maskable-512.png",
    "./images/background/bg1.jpg",
    "./images/background/bg2.jpg",
    "./images/background/bg3.jpg",
    "./images/background/bg4.jpg",
    "./images/background/bg5.jpg",
    "./images/background/bg6.jpg",
    "./images/chest/chest_diamond.png",
    "./images/chest/chest_gold.png",
    "./images/chest/chest_silver.png",
    "./images/chest/chest_wood.png",
    "./images/coin/coin.png",
    "./images/dino/dino1.png",
    "./images/dino/dino2.png",
    "./images/dino/dino3.png",
    "./images/dino/dino4.png",
    "./images/dino/dino5.png",
    "./images/effect/explosion.png",
    "./images/floor/floor1.png",
    "./images/floor/floor2.png",
    "./images/floor/floor3.png",
    "./images/floor/floor4.png",
    "./images/floor/floor5.png",
    "./images/floor/floor6.png",
    "./images/item/goldpack.png",
    "./images/item/heart.png",
    "./images/item/heart_empty.png",
    "./images/item/key_diamond.png",
    "./images/item/key_gold.png",
    "./images/item/key_silver.png",
    "./images/item/key_wood.png",
    "./images/item/shield.png",
    "./images/item/star.png",
    "./images/item/surprise.png",
    "./images/item/time.png",
    "./images/trap/bird.png",
    "./images/trap/bomb.png",
    "./images/trap/spikes.png",
    "./images/trap/thorn.png",
    "./images/ui/wheel.png",
    "./index.html",
    "./manifest.json",
    "./script.js",
    "./style.css"
];

self.addEventListener("install", (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(PRECACHE);
        // add files one by one so a single missing file can never break the whole install
        await Promise.all(PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: "reload" })).catch((err) => console.warn("[sw] could not cache", url, err))
        ));
        await self.skipWaiting();
    })());
});

self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names.filter((n) => !n.startsWith(VERSION)).map((n) => caches.delete(n)));   // drop old versions
        await self.clients.claim();
    })());
});

/** Answers a Range request (audio / video) from a full cached response with a 206. */
async function rangeResponse(request, response) {
    const header = request.headers.get("range");
    const m = /bytes=(\d*)-(\d*)/.exec(header || "");
    if (!m) return response;
    const buf = await response.arrayBuffer();
    const start = m[1] ? parseInt(m[1], 10) : 0;
    const end = m[2] ? Math.min(parseInt(m[2], 10), buf.byteLength - 1) : buf.byteLength - 1;
    return new Response(buf.slice(start, end + 1), {
        status: 206,
        statusText: "Partial Content",
        headers: {
            "Content-Type": response.headers.get("Content-Type") || "application/octet-stream",
            "Content-Range": "bytes " + start + "-" + end + "/" + buf.byteLength,
            "Content-Length": String(end - start + 1),
        },
    });
}

async function cacheFirst(request, cacheName) {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return request.headers.has("range") ? rangeResponse(request, cached) : cached;
    const response = await fetch(request);
    if (response && response.status === 200 && !request.headers.has("range")) {
        const cache = await caches.open(cacheName);
        cache.put(request, response.clone());
    }
    return response;
}

async function staleWhileRevalidate(request, cacheName) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request, { ignoreSearch: true }) || await caches.match(request, { ignoreSearch: true });
    // 'no-cache' makes the background refresh ask the server instead of the browser's HTTP cache,
    // otherwise an updated file could stay hidden behind a heuristically "fresh" copy
    const network = (request.mode === "navigate" ? fetch(request.url, { cache: "no-cache" }) : fetch(request, { cache: "no-cache" })).then((response) => {
        if (response && (response.status === 200 || response.type === "opaque")) cache.put(request, response.clone());
        return response;
    }).catch(() => null);
    if (cached) { network.catch(() => {}); return cached; }
    const fresh = await network;
    if (fresh) return fresh;
    throw new Error("offline and not cached");
}

self.addEventListener("fetch", (event) => {
    const req = event.request;
    if (req.method !== "GET") return;
    const url = new URL(req.url);

    // Fonts from Google: runtime cache
    if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
        event.respondWith(staleWhileRevalidate(req, RUNTIME).catch(() => Response.error()));
        return;
    }
    if (url.origin !== self.location.origin) return;       // everything else cross-origin: leave to the browser

    // Opening the game (navigation): cached page first, refreshed in the background; offline fallback
    if (req.mode === "navigate") {
        event.respondWith((async () => {
            try { return await staleWhileRevalidate(req, PRECACHE); }
            catch (e) { return (await caches.match("./index.html")) || Response.error(); }
        })());
        return;
    }

    const path = url.pathname;
    if (/\.(html|css|js|json)$/i.test(path)) {            // code: stale-while-revalidate
        event.respondWith(staleWhileRevalidate(req, PRECACHE).catch(() => Response.error()));
    } else {                                              // images, audio, icons: cache-first
        event.respondWith(cacheFirst(req, RUNTIME).catch(() => Response.error()));
    }
});
