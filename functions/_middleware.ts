type Bucket = { start: number; count: number };

const WINDOW_MS = 60_000;
const buckets = new Map<string, Bucket>();

const SCRAPER_UA =
  /(python-requests|python-urllib|scrapy|httpx|aiohttp|go-http-client|curl\/|wget\/|libwww|mechanize|playwright|puppeteer|selenium|headlesschrome)/i;

function rateLimited(key: string, limit: number): boolean {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || now - current.start >= WINDOW_MS) {
    buckets.set(key, { start: now, count: 1 });
    if (buckets.size > 5000) {
      for (const [bucketKey, bucket] of buckets) {
        if (now - bucket.start >= WINDOW_MS) buckets.delete(bucketKey);
      }
    }
    return false;
  }
  current.count += 1;
  return current.count > limit;
}

function tooMany(cors = false): Response {
  const headers: Record<string, string> = {
    "content-type": "text/plain; charset=utf-8",
    "retry-after": "60",
    "x-content-type-options": "nosniff",
  };
  if (cors) headers["access-control-allow-origin"] = "*";
  return new Response("Too Many Requests", { status: 429, headers });
}

function forbidden(): Response {
  return new Response("Forbidden", {
    status: 403,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

export async function onRequest(context: {
  request: Request;
  next: () => Promise<Response>;
}): Promise<Response> {
  const url = new URL(context.request.url);
  const ip = context.request.headers.get("cf-connecting-ip") ?? "unknown";
  const userAgent = context.request.headers.get("user-agent") ?? "";

  if (url.pathname.startsWith("/api/")) {
    if (rateLimited(`api:${ip}`, url.pathname.startsWith("/api/mcp") ? 120 : 180)) return tooMany(true);
  }

  if (url.pathname.startsWith("/skill-bundles/")) {
    const origin = context.request.headers.get("origin") ?? "";
    const referer = context.request.headers.get("referer") ?? "";
    const sameSite = referer.startsWith(`${url.origin}/`);
    if (SCRAPER_UA.test(userAgent) || (!sameSite && origin !== url.origin)) {
      return forbidden();
    }
    if (rateLimited(`bundles:${ip}`, 60)) return tooMany();
  }

  return context.next();
}
