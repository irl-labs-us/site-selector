-- Table upsert's explicit conflict target (and RETURNING) invokes SELECT RLS.
-- The registrar can admit another email but cannot SELECT that invitation.
-- Preserve privacy: omit the target and returned rows; keep existing INSERT RLS.
create function public.register_preview_profile(profile_email text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select from public.preview_enrollers where user_id = (select auth.uid())
  ) then
    raise insufficient_privilege using message = 'Preview registration requires the designated registrar.';
  end if;
  if profile_email is null or length(trim(profile_email)) not between 3 and 254 then
    raise invalid_parameter_value using message = 'A valid profile email is required.';
  end if;
  insert into public.preview_profile_invitations(email)
    values(lower(trim(profile_email))) on conflict do nothing;
end;
$$;
revoke all on function public.register_preview_profile(text) from public,anon,authenticated;
grant execute on function public.register_preview_profile(text) to authenticated;
