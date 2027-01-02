import { fetchPaletteRest, methodNotAllowed } from "./_shared";

export async function onRequestGet(context: {
  request: Request;
  env?: { PALETTE_PROXY_SECRET?: string };
}) {
  const url = new URL(context.request.url);
  return fetchPaletteRest(context, {
    rest: "search",
    q: url.searchParams.get("q") ?? url.searchParams.get("query") ?? undefined,
    category: url.searchParams.get("category") ?? undefined,
    model: url.searchParams.get("model") ?? undefined,
    output_kind: url.searchParams.get("output_kind") ?? undefined,
    input_modality: url.searchParams.get("input_modality") ?? undefined,
    duration_range: url.searchParams.get("duration_range") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
  });
}

export async function onRequest() {
  return methodNotAllowed();
}
