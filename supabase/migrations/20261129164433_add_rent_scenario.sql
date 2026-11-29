alter table public.private_rent_worksheets add column scenario jsonb
  check (jsonb_typeof(scenario) = 'object' and octet_length(scenario::text) <= 2048);
grant insert (scenario), update (scenario) on public.private_rent_worksheets to authenticated;
