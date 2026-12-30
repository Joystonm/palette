-- Palette MCP live skill catalog.
-- New skills are added by inserting/updating rows with published = true.

create table if not exists public.palette_skills (
  id text primary key,
  slug text not null unique,
  name text not null,
  summary text not null default '',
  description text not null default '',
  category text not null default 'other',
  domain text not null default 'Other',
  niche text,
  tags text[] not null default '{}',
  link text,
  install_command text,
  has_full_skill boolean not null default false,
  content_status text not null default 'catalog-only',
  download_url text,
  content text not null default '',
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists palette_skills_slug_idx on public.palette_skills (slug);
create index if not exists palette_skills_category_idx on public.palette_skills (category);
create index if not exists palette_skills_published_idx on public.palette_skills (published);

create or replace function public.set_palette_skill_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists palette_skills_updated_at on public.palette_skills;
create trigger palette_skills_updated_at
  before update on public.palette_skills
  for each row execute function public.set_palette_skill_updated_at();

alter table public.palette_skills enable row level security;

drop policy if exists "Public read published Palette skills" on public.palette_skills;
create policy "Public read published Palette skills"
  on public.palette_skills
  for select
  to anon, authenticated
  using (published = true);

grant select on public.palette_skills to anon, authenticated;
