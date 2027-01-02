const UPSTREAM = "https://oyoxonpupwdugnuxytyl.supabase.co/functions/v1/mcp";

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=60",
      "x-content-type-options": "nosniff",
      "access-control-allow-origin": "*",
    },
  });
}

export function methodNotAllowed() {
  return jsonResponse({ error: "Use GET for this read-only endpoint." }, 405);
}

export async function fetchPaletteRest(
  context: {
    request: Request;
    env?: { PALETTE_PROXY_SECRET?: string };
  },
  params: Record<string, string | undefined>,
) {
  const proxySecret = context.env?.PALETTE_PROXY_SECRET;
  if (!proxySecret) return jsonResponse({ error: "Palette read API is not configured." }, 500);
  const target = new URL(UPSTREAM);
  for (const [key, value] of Object.entries(params)) {
    if (value) target.searchParams.set(key, value);
  }
  const response = await fetch(target.toString(), {
    method: "GET",
    headers: {
      "x-palette-proxy": proxySecret,
      "x-palette-client-ip": context.request.headers.get("cf-connecting-ip") ?? "",
    },
  });
  return new Response(await response.text(), {
    status: response.status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": response.ok ? "public, max-age=60" : "no-store",
      "x-content-type-options": "nosniff",
      "access-control-allow-origin": "*",
    },
  });
}
