create schema if not exists mori;
revoke all on schema mori from public, anon, authenticated;
grant usage on schema mori to authenticated, anon;
create table mori.users (
 id text primary key, display_name text, email text, role text not null default 'user' check(role in ('user','moderator','admin')),
 event_time bigint not null default 0, disabled boolean not null default false
);
create table mori.profiles (
 id uuid primary key default gen_random_uuid(), owner_id text not null references mori.users on delete cascade,
 position integer not null, name text not null check(length(trim(name)) between 1 and 100),
 avatar integer not null, unique(owner_id,position)
);
create table mori.favorites(profile_id uuid references mori.profiles on delete cascade, slug text, pos int not null, primary key(profile_id,slug));
create table mori.history(profile_id uuid references mori.profiles on delete cascade, slug text, episode text, seconds float8 not null, duration float8 not null, watched bigint not null, primary key(profile_id,slug,episode));
create table mori.playlists(id uuid primary key default gen_random_uuid(),profile_id uuid references mori.profiles on delete cascade not null, name text not null, pos int not null, unique(profile_id,pos));
create table mori.playlist_items(playlist_id uuid references mori.playlists on delete cascade,slug text,pos int not null,primary key(playlist_id,slug));
create table mori.preferences(profile_id uuid references mori.profiles on delete cascade, category text, payload jsonb not null,primary key(profile_id,category));
create table mori.versions(profile_id uuid references mori.profiles on delete cascade,category text,revision int not null default 0,primary key(profile_id,category));
create table mori.comments (
 id uuid primary key default gen_random_uuid(), slug text not null, author uuid not null references mori.profiles on delete cascade,
 parent_id uuid, body text not null check(length(trim(body)) between 1 and 1500), hidden boolean not null default false,
 created_at timestamptz default now() not null,unique(slug,id), foreign key(slug,parent_id) references mori.comments(slug,id) on delete cascade
);
create index on mori.comments(slug,created_at desc);
create index on mori.comments(author);
create index on mori.comments(parent_id);
create table mori.likes(comment_id uuid references mori.comments on delete cascade, actor text references mori.users on delete cascade,primary key(comment_id,actor));
create table mori.reports(comment_id uuid references mori.comments on delete cascade, actor text references mori.users on delete cascade,reason text not null check(length(trim(reason)) between 1 and 300),primary key(comment_id,actor));
create table mori.ratings(slug text,actor text references mori.users on delete cascade,score smallint not null check(score between 1 and 10),primary key(slug,actor));
create table mori.views(slug text,actor text,slot bigint,created_at timestamptz default now() not null, primary key(slug,actor,slot));
create index on mori.views(created_at,slug);
create index on mori.likes(actor);
create index on mori.reports(actor);
create index on mori.ratings(actor);
create index on mori.views(actor);
do $$ declare t text; begin
 for t in select tablename from pg_tables where schemaname='mori' loop
 execute format('alter table mori.%I enable row level security',t);
 execute format('revoke all on mori.%I from public,anon,authenticated',t);
 end loop;
end $$;
insert into mori.users(id) select distinct owner_id from public.mori_data;
insert into mori.profiles(owner_id,position,name,avatar)
 select owner_id, n-1, coalesce(nullif(trim(x->>'name'),''),'Tôi'), (x->>'avatar')::int
 from public.mori_data, lateral jsonb_array_elements(payload->'profiles') with ordinality a(x,n) where category='profiles';

create function mori.library(op text, pid uuid, args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid text:=auth.jwt()->>'sub'; cat text:=args->>'category'; val jsonb:=args->'payload'; ver int; item record; pl uuid; profiles jsonb; result jsonb; my_role text;
begin
 if uid is null or left(uid,5)<>'user_' then raise exception 'Unauthorized'; end if;
 insert into mori.users(id) values(uid) on conflict do nothing;
 select role into strict my_role from mori.users where id=uid and not disabled;
 if op='open' then
  insert into mori.profiles(owner_id,position,name,avatar) values(uid,0,'Tôi',16) on conflict do nothing;
  if pid is null then select id into pid from mori.profiles where owner_id=uid order by position limit 1; end if;
 end if;
 if not exists(select from mori.profiles where id=pid and owner_id=uid) then raise exception 'Invalid profile'; end if;
 if op='open' then
  select jsonb_agg(jsonb_build_object('id',id,'name',name,'avatar',avatar) order by position) into profiles from mori.profiles where owner_id=uid;
  select jsonb_build_object('role',my_role,'profiles',profiles,'active',pid,
    'revisions',coalesce((select jsonb_object_agg(category,revision) from mori.versions where profile_id=pid),'{}'),
    'items',coalesce((select jsonb_object_agg(category,payload) from mori.preferences where profile_id=pid),'{}') ||
    jsonb_build_object('favorites',(select jsonb_agg(slug order by pos) from mori.favorites where profile_id=pid),
    'history',(select jsonb_agg(jsonb_build_object('slug',slug,'episode',episode,'time',seconds,'duration',duration,'date',watched) order by watched desc) from mori.history where profile_id=pid),
    'playlists',(select jsonb_agg(jsonb_build_object('name',name,'movies',coalesce((select jsonb_agg(slug order by pos) from mori.playlist_items where playlist_id=p.id),'[]')) order by pos) from mori.playlists p where profile_id=pid),
    'ratings',(select jsonb_agg(jsonb_build_object('slug',slug,'score',score)) from mori.ratings where actor=uid))) into result;
  return result;
 elsif op='profile' then
  perform 1 from mori.users where id=uid for update;
  if args->>'id' is null then
   insert into mori.profiles(owner_id,position,name,avatar) select uid,max(position)+1,trim(args->>'name'),(args->>'avatar')::int from mori.profiles where owner_id=uid having count(*)<12 returning id into pl;
  else
   update mori.profiles set name=trim(args->>'name'),avatar=(args->>'avatar')::int where owner_id=uid and id=(args->>'id')::uuid returning id into pl;
  end if;
  if pl is null then raise exception 'Invalid profile'; end if;
  return to_jsonb(pl);
 elsif op='save' then
  if octet_length(val::text)>2097152 then raise exception 'Too large'; end if;
  insert into mori.versions(profile_id,category) values(pid,cat) on conflict do nothing;
  update mori.versions set revision=revision+1 where profile_id=pid and category=cat and revision=(args->>'revision')::int returning revision into ver;
  if not found then raise exception 'Stale data'; end if;
  case cat
  when 'favorites' then
   delete from mori.favorites where profile_id=pid;
   insert into mori.favorites select pid,v,n from jsonb_array_elements_text(val) with ordinality a(v,n);
  when 'history' then
   delete from mori.history where profile_id=pid;
   insert into mori.history select pid,v->>'slug',v->>'episode',(v->>'time')::float8,(v->>'duration')::float8,(v->>'date')::bigint from jsonb_array_elements(val) a(v);
  when 'playlists' then
   delete from mori.playlists where profile_id=pid;
   for item in select * from jsonb_array_elements(val) with ordinality a(v,n) loop
    insert into mori.playlists(profile_id,name,pos) values(pid,item.v->>'name',item.n) returning id into pl;
    insert into mori.playlist_items select pl,v,n from jsonb_array_elements_text(item.v->'movies') with ordinality a(v,n);
   end loop;
  when 'settings','searches','rooms','chats','notifications' then
   insert into mori.preferences values(pid,cat,val) on conflict(profile_id,category) do update set payload=excluded.payload;
  else raise exception 'Invalid data';
  end case;
  return to_jsonb(ver);
 end if;
 raise exception 'Unknown operation';
end $$;
create function mori.social(op text, film text, args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid text:=auth.jwt()->>'sub'; my_role text; pid uuid:=(args->>'profile')::uuid; cid uuid:=(args->>'comment')::uuid; result jsonb; cutoff timestamptz;
begin
 select role into my_role from mori.users where id=uid and not disabled;
 if op='role' then return to_jsonb(coalesce(my_role,'user')); end if;
 if op='top' then
  cutoff:=date_trunc(case args->>'period' when '1' then 'week' when '2' then 'month' else 'day' end,now(),'Asia/Ho_Chi_Minh');
  return coalesce((select jsonb_agg(t) from (select slug,count(*) as views from mori.views where created_at>=cutoff group by slug order by count(*) desc,slug limit 10)t),'[]');
 end if;
 if op='moderation' and my_role in ('admin','moderator') then
  return coalesce((select jsonb_agg(t) from (select c.id,c.slug,c.body,c.hidden,array_agg(r.reason) as reasons from mori.comments c join mori.reports r on r.comment_id=c.id group by c.id order by c.created_at desc limit 200)t),'[]');
 end if;
 if op='users' and my_role='admin' then
  return coalesce((select jsonb_agg(t) from (select id,display_name,email,role from mori.users where not disabled order by id limit 500)t),'[]');
 end if;
 if op='set_role' and my_role='admin' and uid<>args->>'id' then
  update mori.users set role=args->>'role' where id=args->>'id' and not disabled;
  if not found then raise exception 'Unknown user';end if;
  return 'true';
 end if;
 if film is null or film !~ '^[a-z0-9_-]{1,220}$' then raise exception 'Invalid slug'; end if;
 if op='read' then
  select jsonb_build_object('views',(select count(*) from mori.views where slug=film),
   'average',(select round(avg(score),1) from mori.ratings where slug=film),
   'votes',(select count(*) from mori.ratings where slug=film),
   'mine',(select score from mori.ratings where slug=film and actor=uid),
   'comments',coalesce((select jsonb_agg(t) from (
     select c.id,c.parent_id,c.created_at,c.hidden,case when c.hidden then '' else c.body end body,
       case when c.hidden then '' else p.name end name,p.avatar,
       (select count(*) from mori.likes where comment_id=c.id) likes,
       exists(select from mori.likes where comment_id=c.id and actor=uid) liked,
       exists(select from mori.reports where comment_id=c.id and actor=uid) reported
     from mori.comments c join mori.profiles p on p.id=c.author where c.slug=film order by c.created_at,c.id)t),'[]')) into result;
  return result;
 end if;
 if my_role is null then raise exception 'Authentication required'; end if;
 if op='moderate' and my_role in ('moderator','admin') then
  update mori.comments set hidden=(args->>'hidden')::boolean where id=cid and slug=film;
  return 'true';
 end if;
 if not exists(select from mori.profiles where id=pid and owner_id=uid) then raise exception 'Invalid profile'; end if;
 if cid is not null and not exists(select from mori.comments where id=cid and slug=film and not hidden) then raise exception 'Invalid comment'; end if;
 case op
 when 'post' then
  if exists(select from mori.comments where author=pid and created_at>now()-interval '2 seconds') then raise exception 'Slow down';end if;
  insert into mori.comments(slug,author,parent_id,body) values(film,pid,cid,trim(args->>'body'));
 when 'like' then
  if (args->>'liked')::boolean then insert into mori.likes values(cid,uid) on conflict do nothing;
  else delete from mori.likes where comment_id=cid and actor=uid;end if;
 when 'report' then insert into mori.reports values(cid,uid,trim(args->>'reason')) on conflict do nothing;
 when 'rate' then insert into mori.ratings values(film,uid,(args->>'score')::smallint) on conflict(slug,actor) do update set score=excluded.score;
 when 'view' then insert into mori.views(slug,actor,slot) values(film,uid,floor(extract(epoch from now())/1800)) on conflict do nothing;
 else raise exception 'Not allowed';
 end case;
 return 'true';
end $$;
create function public.mori_library(op text,pid uuid default null,args jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select mori.library(op,pid,args)$$;
create function public.mori_social(op text,film text default null,args jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select mori.social(op,film,args)$$;
revoke all on function mori.library(text,uuid,jsonb),public.mori_library(text,uuid,jsonb) from public, anon;
grant execute on function mori.library(text,uuid,jsonb),public.mori_library(text,uuid,jsonb) to authenticated;
revoke all on function mori.social(text,text,jsonb),public.mori_social(text,text,jsonb) from public;
grant execute on function mori.social(text,text,jsonb),public.mori_social(text,text,jsonb) to anon,authenticated;

create function public.mori_clerk(uid text, event_ms bigint, removed boolean, label text, address text)
returns void language plpgsql security invoker set search_path='' as $$
begin
 insert into mori.users(id,event_time,disabled,display_name,email) values(uid,event_ms,removed,label,address)
 on conflict(id) do update set event_time=event_ms,disabled=removed,display_name=label,email=address
 where mori.users.event_time < event_ms and not mori.users.disabled;
 if found and removed then
  delete from mori.profiles where owner_id=uid;
  delete from mori.likes where actor=uid;
  delete from mori.reports where actor=uid;
  delete from mori.ratings where actor=uid;
  delete from mori.views where actor=uid;
  delete from public.mori_data where owner_id=uid;
 end if;
end $$;
revoke all on function public.mori_clerk(text,bigint,boolean,text,text) from public,anon,authenticated;
grant usage on schema mori to service_role;
grant select,insert,update,delete on all tables in schema mori to service_role;
grant execute on function public.mori_clerk(text,bigint,boolean,text,text) to service_role;
