-- Allow public slug resolution through legacy aliases.

drop policy if exists "Palette aliases are publicly readable" on public.palette_skill_aliases;
create policy "Palette aliases are publicly readable"
  on public.palette_skill_aliases
  for select
  using (true);
