import { describe, expect, it } from "vitest";
import { buildServiceWorker } from "../../src/pwa/sw-script";

const ORIGIN = "https://games.example";

type FetchHandler = (event: {
  request: Request;
  respondWith: (value: Promise<Response> | Response) => void;
}) => void;

type WaitUntilEvent = {
  waitUntil: (value: Promise<unknown>) => void;
};

function cacheKey(input: RequestInfo | URL): string {
  const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const url = new URL(raw, `${ORIGIN}/`);
  url.search = "";
  url.hash = "";
  return url.href;
}

function sameOriginResponse(body: string, contentType: string, extraHeaders: Record<string, string> = {}) {
  const response = new Response(body, {
    status: 200,
    headers: { "content-type": contentType, ...extraHeaders },
  });
  Object.defineProperty(response, "type", { value: "basic" });
  return response;
}

function createCache() {
  const entries = new Map<string, Response>();
  return {
    async put(request: RequestInfo, response: Response) {
      entries.set(cacheKey(request), response.clone());
    },
    async match(request: RequestInfo) {
      const hit = entries.get(cacheKey(request));
      return hit ? hit.clone() : undefined;
    },
  };
}

async function bootWorker(script: string, network: Map<string, Response>) {
  const listeners = new Map<string, FetchHandler | ((event: WaitUntilEvent) => void)>();
  const cache = createCache();
  const caches = {
    open: async () => cache,
    match: (request: RequestInfo) => cache.match(request),
    keys: async () => ["mbg-test"],
    delete: async () => true,
  };
  const fetchImpl = async (input: RequestInfo) => {
    const hit = network.get(cacheKey(input));
    if (!hit) throw new Error(`offline ${cacheKey(input)}`);
    const clone = hit.clone();
    Object.defineProperty(clone, "type", { value: "basic" });
    return clone;
  };
  const selfObj = {
    location: { origin: ORIGIN, href: `${ORIGIN}/` },
    addEventListener(type: string, handler: FetchHandler | ((event: WaitUntilEvent) => void)) {
      listeners.set(type, handler);
    },
    skipWaiting: async () => undefined,
    clients: { claim: async () => undefined },
  };

  const run = new Function("self", "caches", "fetch", script);
  run(selfObj, caches, fetchImpl);

  const pending: Promise<unknown>[] = [];
  const install = listeners.get("install") as ((event: WaitUntilEvent) => void) | undefined;
  install?.({
    waitUntil(value) {
      pending.push(Promise.resolve(value));
    },
  });
  await Promise.all(pending);

  return {
    cache,
    async dispatch(request: Request) {
      let responded: Promise<Response> | undefined;
      const fetchHandler = listeners.get("fetch") as FetchHandler | undefined;
      fetchHandler?.({
        request,
        respondWith(value) {
          responded = Promise.resolve(value);
        },
      });
      return responded;
    },
  };
}

function navigateRequest(url: string) {
  const request = new Request(url);
  Object.defineProperty(request, "mode", { value: "navigate" });
  return request;
}

describe("generated PWA service worker", () => {
  it("does not add a wildcard Access-Control-Allow-Origin header", () => {
    const script = buildServiceWorker(["./index.html", "assets/index.js"]);
    expect(script).not.toMatch(/access-control-allow-origin/i);
  });

  it("keeps same-origin precache, runtime cache, and navigation fallback without intercepting cross-origin GETs", async () => {
    const script = buildServiceWorker(["./index.html", "./assets/index.js"]);
    expect(script).toContain("./index.html");
    expect(script).toContain("./assets/index.js");
    expect(script).toContain('response.type === "basic"');
    expect(script).toContain('caches.match("./index.html", { ignoreVary: true })');
    expect(script).toContain("new URL(request.url).origin !== self.location.origin");

    const network = new Map<string, Response>([
      [`${ORIGIN}/index.html`, sameOriginResponse("<html id=root></html>", "text/html", { "content-encoding": "gzip" })],
      [`${ORIGIN}/assets/index.js`, sameOriginResponse("console.log('app')", "text/javascript")],
      [`${ORIGIN}/assets/late.js`, sameOriginResponse("console.log('late')", "text/javascript")],
    ]);
    const worker = await bootWorker(script, network);

    const precachedHtml = await worker.cache.match("./index.html");
    const precachedJs = await worker.cache.match("./assets/index.js");
    expect(await precachedHtml?.text()).toContain("id=root");
    expect(await precachedJs?.text()).toContain("app");
    expect(precachedHtml?.headers.get("access-control-allow-origin")).toBeNull();
    expect(precachedJs?.headers.get("access-control-allow-origin")).toBeNull();
    expect(precachedHtml?.headers.get("content-encoding")).toBeNull();

    const cachedHit = await worker.dispatch(new Request(`${ORIGIN}/assets/index.js`));
    expect(cachedHit).toBeDefined();
    const cachedResponse = await cachedHit!;
    expect(await cachedResponse.text()).toContain("app");
    expect(cachedResponse.headers.get("Access-Control-Allow-Origin")).toBeNull();

    const runtime = await worker.dispatch(new Request(`${ORIGIN}/assets/late.js`));
    expect(runtime).toBeDefined();
    const runtimeResponse = await runtime!;
    expect(await runtimeResponse.text()).toContain("late");
    expect(runtimeResponse.headers.get("access-control-allow-origin")).toBeNull();
    expect(await (await worker.cache.match("./assets/late.js"))?.text()).toContain("late");

    const crossOrigin = await worker.dispatch(new Request("https://cdn.example/lib.js"));
    expect(crossOrigin).toBeUndefined();
    expect(await worker.cache.match("https://cdn.example/lib.js")).toBeUndefined();

    network.clear();
    const offlineNav = await worker.dispatch(navigateRequest(`${ORIGIN}/play/chess`));
    expect(offlineNav).toBeDefined();
    const offlineResponse = await offlineNav!;
    expect(await offlineResponse.text()).toContain("id=root");
    expect(offlineResponse.headers.get("access-control-allow-origin")).toBeNull();
  });
});
