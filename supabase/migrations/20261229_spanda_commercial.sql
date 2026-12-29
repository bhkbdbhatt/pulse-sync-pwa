-- Dedicated TEST project only. No client grants; all writes via trusted server.
begin;
create table public.spanda_orders(receipt text primary key, user_id uuid not null references auth.users(id) on delete cascade, order_id text unique, payment_id text unique, created_at timestamptz not null default now(), granted_at timestamptz);
create table public.spanda_memberships(user_id uuid primary key references auth.users(id) on delete cascade, expires_at timestamptz not null);
create table public.spanda_analytics(user_id uuid primary key references auth.users(id) on delete cascade, org_id uuid, enabled boolean not null default false, visits integer not null default 0, last_visit date);
create table public.spanda_inquiries(user_id uuid not null references auth.users(id) on delete cascade, kind text not null check(kind in ('studio','corporate')), name text not null check(length(name) between 1 and 100), created_at timestamptz not null default now(), primary key(user_id,kind));
alter table public.spanda_orders enable row level security;
alter table public.spanda_memberships enable row level security;
alter table public.spanda_analytics enable row level security;
alter table public.spanda_inquiries enable row level security;
revoke all on public.spanda_orders,public.spanda_memberships,public.spanda_analytics,public.spanda_inquiries from public,anon,authenticated;
grant select,insert,update,delete on public.spanda_orders,public.spanda_memberships,public.spanda_analytics,public.spanda_inquiries to service_role;
create function public.spanda_account(p_uid uuid) returns jsonb language sql set search_path='' as $$
 select jsonb_build_object('active',coalesce((select expires_at>now() from public.spanda_memberships where user_id=p_uid),false),'expires_at',(select expires_at from public.spanda_memberships where user_id=p_uid),'analytics',coalesce((select enabled from public.spanda_analytics where user_id=p_uid),false));
$$;
create function public.spanda_reserve(p_uid uuid,p_receipt text) returns void language plpgsql set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(p_uid::text,0));
 if (select count(*) from public.spanda_orders where user_id=p_uid and created_at>now()-interval '24 hours')>=5 then raise exception 'order quota'; end if;
 insert into public.spanda_orders(receipt,user_id) values(p_receipt,p_uid);
end;$$;
create function public.spanda_attach_order(p_uid uuid,p_receipt text,p_order text) returns void language plpgsql set search_path='' as $$
begin update public.spanda_orders set order_id=p_order where receipt=p_receipt and user_id=p_uid and order_id is null; if not found then raise exception 'not found';end if;end;$$;
create function public.spanda_owns_order(p_uid uuid,p_order text) returns boolean language sql set search_path='' as $$select exists(select 1 from public.spanda_orders where user_id=p_uid and order_id=p_order);$$;
create function public.spanda_pending(p_uid uuid) returns jsonb language sql set search_path='' as $$
select coalesce(jsonb_agg(order_id),'[]'::jsonb) from (select order_id from public.spanda_orders where user_id=p_uid and order_id is not null and granted_at is null order by created_at desc limit 5) a;
$$;
create function public.spanda_grant(p_uid uuid,p_order text,p_payment text) returns void language plpgsql set search_path='' as $$
declare row_order public.spanda_orders%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_uid::text,0));
 select * into row_order from public.spanda_orders where order_id=p_order and user_id=p_uid for update;
 if not found then raise exception 'not owned';end if;
 if row_order.granted_at is not null then if row_order.payment_id<>p_payment then raise exception 'payment conflict';end if;return;end if;
 update public.spanda_orders set granted_at=now(),payment_id=p_payment where receipt=row_order.receipt;
 insert into public.spanda_memberships(user_id,expires_at) values(p_uid,now()+interval '30 days')
 on conflict(user_id) do update set expires_at=greatest(public.spanda_memberships.expires_at,now())+interval '30 days';
end;$$;
create function public.spanda_consent(p_uid uuid,p_enabled boolean,p_org uuid) returns void language plpgsql set search_path='' as $$
begin
 if not p_enabled then delete from public.spanda_analytics where user_id=p_uid;return;end if;
 insert into public.spanda_analytics(user_id,org_id,enabled) values(p_uid,p_org,true)
 on conflict(user_id) do update set org_id=excluded.org_id,enabled=true,visits=case when public.spanda_analytics.org_id is distinct from excluded.org_id then 0 else public.spanda_analytics.visits end,last_visit=case when public.spanda_analytics.org_id is distinct from excluded.org_id then null else public.spanda_analytics.last_visit end;
end;$$;
create function public.spanda_visit(p_uid uuid,p_org uuid) returns void language sql set search_path='' as $$
update public.spanda_analytics set visits=visits+1,last_visit=current_date where user_id=p_uid and enabled and org_id is not distinct from p_org and last_visit is distinct from current_date;
$$;
create function public.spanda_aggregate(p_org uuid) returns jsonb language sql set search_path='' as $$
select case when count(*)>=5 then jsonb_build_object('accounts',count(*),'visits',coalesce(sum(visits),0)) else null end from public.spanda_analytics where org_id=p_org and enabled;
$$;
create function public.spanda_inquiry(p_uid uuid,p_name text,p_kind text) returns void language sql set search_path='' as $$
insert into public.spanda_inquiries(user_id,name,kind) values(p_uid,p_name,p_kind) on conflict(user_id,kind) do update set name=excluded.name,created_at=now();
$$;
do $$ declare r record;begin
 for r in select p.oid::regprocedure as fn from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'spanda_%' loop
 execute format('revoke all on function %s from public, anon, authenticated',r.fn);execute format('grant execute on function %s to service_role',r.fn);
 end loop;
end $$;
commit;
