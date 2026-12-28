/** Build a service worker that precaches relative URLs. Paths stay relative so GitHub Pages' /Multi-Board-Games/ base works. */
export function buildServiceWorker(assetPaths: readonly string[]): string {
  const unique = [...new Set(assetPaths.map((path) => (path.startsWith("./") ? path : `./${path.replace(/^\//, "")}`)))];
  const cacheName = `mbg-${hash(unique.join("|"))}`;
  return `const CACHE = ${JSON.stringify(cacheName)};
const ASSETS = ${JSON.stringify(unique)};

function stored(response) {
  const headers = new Headers(response.headers);
  headers.delete("content-encoding");
  headers.delete("content-length");
  headers.delete("vary");
  return response.blob().then((body) => new Response(body, { status: 200, statusText: "OK", headers }));
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ASSETS.map(async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(url);
      await cache.put(url, await stored(response));
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cached = await caches.match(request, { ignoreVary: true, ignoreSearch: true })
      || (request.mode === "navigate" ? await caches.match("./index.html", { ignoreVary: true }) : undefined);
    if (cached) return stored(cached);
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === "basic") {
        const copy = await stored(response);
        const cache = await caches.open(CACHE);
        await cache.put(request, copy.clone());
        return copy;
      }
      return response;
    } catch (error) {
      if (request.mode === "navigate") {
        const fallback = await caches.match("./index.html", { ignoreVary: true });
        if (fallback) return stored(fallback);
      }
      return new Response("offline", { status: 503, headers: { "content-type": "text/plain" } });
    }
  })());
});
`;
}

function hash(text: string): string {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return (value >>> 0).toString(16);
}
