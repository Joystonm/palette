-- Per-client rate limits for the hosted Palette MCP endpoint.

create table if not exists public.palette_rate_limits (
  client_key text not null,
  bucket_start timestamptz not null,
  hits integer not null default 0,
  primary key (client_key, bucket_start)
);

create index if not exists palette_rate_limits_bucket_idx
  on public.palette_rate_limits (bucket_start);

alter table public.palette_rate_limits enable row level security;

create or replace function public.consume_palette_rate_limit(
  p_client text,
  p_limit integer,
  p_window_seconds integer default 60
)
returns table (
  allowed boolean,
  retry_after integer,
  remaining integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window integer := greatest(p_window_seconds, 1);
  v_now timestamptz := now();
  v_bucket timestamptz := to_timestamp(floor(extract(epoch from v_now) / v_window) * v_window);
  v_hits integer;
  v_reset timestamptz;
begin
  if p_limit < 1 then
    return query select false, 60, 0;
    return;
  end if;

  insert into public.palette_rate_limits as rl (client_key, bucket_start, hits)
  values (p_client, v_bucket, 1)
  on conflict (client_key, bucket_start)
  do update set hits = rl.hits + 1
  returning rl.hits into v_hits;

  v_reset := v_bucket + make_interval(secs => v_window);

  return query select
    v_hits <= p_limit,
    greatest(1, ceil(extract(epoch from (v_reset - v_now)))::integer),
    greatest(p_limit - v_hits, 0);

  if random() < 0.01 then
    delete from public.palette_rate_limits
    where bucket_start < v_now - interval '1 hour';
  end if;
end;
$$;

revoke all on function public.consume_palette_rate_limit(text, integer, integer) from public;
grant execute on function public.consume_palette_rate_limit(text, integer, integer) to service_role;
