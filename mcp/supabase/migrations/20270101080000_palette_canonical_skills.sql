-- Canonical skill identities and legacy alias resolution.

create table if not exists public.palette_skill_aliases (
  alias_slug text primary key,
  canonical_slug text not null,
  reason text not null default 'duplicate_name',
  created_at timestamptz not null default now()
);

create index if not exists palette_skill_aliases_canonical_idx
  on public.palette_skill_aliases (canonical_slug);

alter table public.palette_skill_aliases enable row level security;
revoke all on table public.palette_skill_aliases from anon, authenticated;
grant select on table public.palette_skill_aliases to anon, authenticated, service_role;
grant all on table public.palette_skill_aliases to service_role;

create or replace function public.canonicalize_palette_skills()
returns integer
language plpgsql
set search_path = public
as $$
declare
  alias_count integer;
begin
  with normalized as (
    select
      id,
      slug,
      btrim(regexp_replace(lower(name), '[^a-z0-9]+', ' ', 'g')) as name_key,
      length(coalesce(content, '')) as content_len
    from public.palette_skills
    where published = true
  ),
  ranked as (
    select
      slug,
      first_value(slug) over (
        partition by name_key
        order by content_len desc, length(slug) asc, slug asc
      ) as canonical_slug
    from normalized
    where name_key <> ''
  )
  insert into public.palette_skill_aliases (alias_slug, canonical_slug, reason)
  select slug, canonical_slug, 'duplicate_name'
  from ranked
  where slug <> canonical_slug
  on conflict (alias_slug) do update
    set canonical_slug = excluded.canonical_slug,
        reason = excluded.reason;

  get diagnostics alias_count = row_count;

  update public.palette_skills as s
  set published = false
  where s.published = true
    and exists (
      select 1
      from public.palette_skill_aliases a
      where a.alias_slug = s.slug
    );

  return alias_count;
end;
$$;

revoke all on function public.canonicalize_palette_skills() from public;
grant execute on function public.canonicalize_palette_skills() to service_role;

select public.canonicalize_palette_skills();
