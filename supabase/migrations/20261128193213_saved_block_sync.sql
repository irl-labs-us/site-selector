create table public.saved_blocks (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  block_id text not null check (length(block_id) between 1 and 350),
  primary key (owner_id, block_id)
);
alter table public.saved_blocks enable row level security;
revoke all on public.saved_blocks from public, anon, authenticated;
grant select, delete on public.saved_blocks to authenticated;
grant insert (block_id) on public.saved_blocks to authenticated;
create policy read_own_blocks on public.saved_blocks for select to authenticated
  using (owner_id = (select auth.uid()));
create policy save_own_blocks on public.saved_blocks for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy remove_own_blocks on public.saved_blocks for delete to authenticated
  using (owner_id = (select auth.uid()));
