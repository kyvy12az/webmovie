begin;
create table public.mori_data (
  owner_id text not null default (auth.jwt()->>'sub'),
  category text not null check (category in (
    'favorites','history','playlists','ratings','searches','notifications',
    'chats','rooms','comments','profiles','settings'
  )),
  payload jsonb not null,
  revision integer not null default 1 check (revision > 0),
  primary key (owner_id, category),
  check (octet_length(payload::text) <= 2097152),
  check (jsonb_typeof(payload) = case when category in ('profiles','settings')
    then 'object' else 'array' end)
);
alter table public.mori_data enable row level security;
revoke all on public.mori_data from public, anon, authenticated;
grant select, insert, update(payload, revision) on public.mori_data to authenticated;
create policy own_library on public.mori_data for all to authenticated
  using (owner_id = (select auth.jwt()->>'sub') and owner_id like 'user\_%')
  with check (owner_id = (select auth.jwt()->>'sub') and owner_id like 'user\_%');
commit;
