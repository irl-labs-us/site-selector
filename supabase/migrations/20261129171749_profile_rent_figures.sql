-- The operator designates which authenticated preview account may admit personal profiles.
create table public.preview_enrollers (user_id uuid primary key references auth.users on delete cascade);
alter table public.preview_enrollers enable row level security;
revoke all on public.preview_enrollers from public, anon, authenticated;
grant select on public.preview_enrollers to authenticated;
create policy see_own_enrollment_role on public.preview_enrollers for select to authenticated
  using (user_id = (select auth.uid()));

create table public.preview_profile_invitations (
  email text primary key check (email = lower(trim(email)) and length(email) between 3 and 254)
);
alter table public.preview_profile_invitations enable row level security;
revoke all on public.preview_profile_invitations from public, anon, authenticated;
grant insert, select on public.preview_profile_invitations to authenticated;
create policy admit_profiles on public.preview_profile_invitations for insert to authenticated
  with check (exists (select from public.preview_enrollers where user_id=(select auth.uid())));
create policy see_own_invitation on public.preview_profile_invitations for select to authenticated
  using (email = lower((select auth.jwt())->>'email'));

create table public.profile_rent_figures (
  owner_id uuid primary key default auth.uid() references auth.users on delete cascade,
  rent double precision check (rent >= 0 and rent < 'Infinity'),
  extras double precision check (extras >= 0 and extras < 'Infinity'),
  other double precision check (other >= 0 and other < 'Infinity'),
  days smallint check (days between 1 and 31),
  margin double precision check (margin >= 0.01 and margin < 'Infinity'),
  scenario jsonb check (jsonb_typeof(scenario)='object' and octet_length(scenario::text)<=2048)
);
alter table public.profile_rent_figures enable row level security;
revoke all on public.profile_rent_figures from public, anon, authenticated;
grant select,insert (rent,extras,other,days,margin,scenario),update (rent,extras,other,days,margin,scenario)
  on public.profile_rent_figures to authenticated;
create policy access_own_profile_figures on public.profile_rent_figures for all to authenticated
  using (owner_id=(select auth.uid())
    and exists(select from public.preview_profile_invitations where email=lower((select auth.jwt())->>'email'))
    and not exists(select from public.preview_enrollers where user_id=(select auth.uid())));
