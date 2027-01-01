create table if not exists public.palette_runs (
  id uuid primary key default gen_random_uuid(),
  task text not null,
  intent text not null default 'general',
  confidence text,
  strategy text,
  plan jsonb not null default '[]'::jsonb,
  loaded_steps jsonb not null default '[]'::jsonb,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);

create index if not exists palette_runs_expires_at_idx on public.palette_runs (expires_at);
create index if not exists palette_runs_status_idx on public.palette_runs (status);

alter table public.palette_runs enable row level security;
revoke all on table public.palette_runs from anon, authenticated;
grant all on table public.palette_runs to service_role;
