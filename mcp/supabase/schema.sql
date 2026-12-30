-- Palate MCP dynamic skill catalog
-- Run this in the Supabase SQL editor before seeding.

create table if not exists public.palate_skills (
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

create index if not exists palate_skills_slug_idx on public.palate_skills (slug);
create index if not exists palate_skills_category_idx on public.palate_skills (category);
create index if not exists palate_skills_published_idx on public.palate_skills (published);

alter table public.palate_skills enable row level security;

drop policy if exists "Public read published Palate skills" on public.palate_skills;
create policy "Public read published Palate skills"
  on public.palate_skills
  for select
  to anon, authenticated
  using (published = true);

grant select on public.palate_skills to anon, authenticated;
