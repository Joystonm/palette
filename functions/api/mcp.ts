const UPSTREAM = "https://oyoxonpupwdugnuxytyl.supabase.co/functions/v1/mcp";

export async function onRequest(context: {
  request: Request;
  env: { PALETTE_PROXY_SECRET?: string };
}): Promise<Response> {
  const proxySecret = context.env?.PALETTE_PROXY_SECRET;
  if (!proxySecret) {
    return new Response("Palette MCP proxy is not configured.", { status: 500 });
  }

  const incoming = new URL(context.request.url);
  const target = new URL(UPSTREAM);
  target.search = incoming.search;

  const headers = new Headers(context.request.headers);
  headers.delete("host");
  headers.delete("x-palette-proxy");
  headers.delete("x-palette-client-ip");
  headers.set("x-palette-proxy", proxySecret);
  headers.set("x-palette-client-ip", context.request.headers.get("cf-connecting-ip") ?? "");

  const init: RequestInit = {
    method: context.request.method,
    headers,
    redirect: "manual",
  };
  if (context.request.method !== "GET" && context.request.method !== "HEAD") {
    init.body = context.request.body;
  }

  const response = await fetch(target.toString(), init);
  const responseHeaders = new Headers(response.headers);
  responseHeaders.delete("set-cookie");
  responseHeaders.set("x-content-type-options", "nosniff");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}
