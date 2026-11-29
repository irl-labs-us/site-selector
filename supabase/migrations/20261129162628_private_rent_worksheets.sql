-- A preview login is shared. Each worksheet also requires its own random secret.
create table public.private_rent_worksheets (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  rent double precision check (rent >= 0 and rent < 'Infinity'),
  extras double precision check (extras >= 0 and extras < 'Infinity'),
  other double precision check (other >= 0 and other < 'Infinity'),
  days smallint check (days between 1 and 31),
  margin double precision check (margin >= 0.01 and margin < 'Infinity'),
  primary key (owner_id, key_hash)
);
alter table public.private_rent_worksheets enable row level security;
revoke all on public.private_rent_worksheets from public, anon, authenticated;
grant select, insert (key_hash, rent, extras, other, days, margin),
  update (key_hash, rent, extras, other, days, margin)
  on public.private_rent_worksheets to authenticated;

-- ALL policies reuse USING as WITH CHECK when no separate check is given.
create policy private_worksheet_access on public.private_rent_worksheets
  for all to authenticated using (
    owner_id = (select auth.uid()) and
    key_hash = encode(sha256(convert_to(nullif(
      current_setting('request.headers', true)::json ->> 'x-worksheet-key', ''
    ), 'UTF8')), 'hex')
    and length(current_setting('request.headers', true)::json ->> 'x-worksheet-key') = 32
  );
