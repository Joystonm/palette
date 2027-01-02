import { fetchPaletteRest, jsonResponse, methodNotAllowed } from "../_shared";

export async function onRequestGet(context: {
  request: Request;
  env?: { PALETTE_PROXY_SECRET?: string };
  params: { slug?: string | string[] };
}) {
  const slug = Array.isArray(context.params.slug)
    ? context.params.slug.join("/")
    : context.params.slug ?? "";
  if (!/^[a-z0-9-]{2,200}$/i.test(slug)) {
    return jsonResponse({ error: "Invalid skill slug." }, 400);
  }
  const url = new URL(context.request.url);
  return fetchPaletteRest(context, {
    rest: "skill",
    slug,
    section: url.searchParams.get("section") ?? undefined,
    max_chars: url.searchParams.get("max_chars") ?? undefined,
  });
}

export async function onRequest() {
  return methodNotAllowed();
}
