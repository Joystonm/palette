-- Domain-aware semantic search for the hierarchical palette_browse tool.

create or replace function public.match_palette_skills_filtered(
  query_embedding vector(384),
  match_count integer default 24,
  match_category text default null,
  match_domain text default null
)
returns table (
  id text,
  slug text,
  name text,
  summary text,
  description text,
  category text,
  domain text,
  niche text,
  tags text[],
  link text,
  install_command text,
  has_full_skill boolean,
  content_status text,
  similarity double precision
)
language sql
stable
set search_path = public, extensions
as $$
  select
    s.id,
    s.slug,
    s.name,
    s.summary,
    s.description,
    s.category,
    s.domain,
    s.niche,
    s.tags,
    s.link,
    s.install_command,
    s.has_full_skill,
    s.content_status,
    1 - (s.embedding <=> query_embedding) as similarity
  from public.palette_skills s
  where s.published = true
    and s.embedding is not null
    and (match_category is null or lower(s.category) = lower(match_category))
    and (match_domain is null or lower(s.domain) = lower(match_domain))
  order by s.embedding <=> query_embedding
  limit least(greatest(match_count, 1), 50);
$$;

grant execute on function public.match_palette_skills_filtered(vector, integer, text, text)
  to anon, authenticated, service_role;
