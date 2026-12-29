begin;
alter table public.spanda_orders add column refunded_at timestamptz;
create table public.spanda_ai_quota(day date primary key, used integer not null check(used between 0 and 100));
alter table public.spanda_ai_quota enable row level security;
revoke all on public.spanda_ai_quota from public,anon,authenticated;
grant select,insert,update,delete on public.spanda_ai_quota to service_role;
create function public.spanda_take_ai_quota() returns boolean language plpgsql set search_path='' as $$
declare n integer;
begin
 delete from public.spanda_ai_quota where day < (now() at time zone 'UTC')::date-7;
 insert into public.spanda_ai_quota(day,used) values((now() at time zone 'UTC')::date,1)
 on conflict(day) do update set used=public.spanda_ai_quota.used+1 where public.spanda_ai_quota.used<100 returning used into n;
 return n is not null;
end;$$;
create function public.spanda_order_owner(p_order text) returns uuid language sql set search_path='' as $$select user_id from public.spanda_orders where order_id=p_order;$$;
-- Recompute the entitlement timeline from unrefunded grants in chronological order.
create function public.spanda_rebuild_membership(p_uid uuid) returns void language plpgsql set search_path='' as $$
declare r record; expiry timestamptz;
begin
 for r in select granted_at from public.spanda_orders where user_id=p_uid and granted_at is not null and refunded_at is null order by granted_at,receipt loop
 expiry=greatest(coalesce(expiry,r.granted_at),r.granted_at)+interval '30 days';
 end loop;
 if expiry is null then delete from public.spanda_memberships where user_id=p_uid;
 else insert into public.spanda_memberships(user_id,expires_at) values(p_uid,expiry) on conflict(user_id) do update set expires_at=excluded.expires_at;end if;
end;$$;
create or replace function public.spanda_grant(p_uid uuid,p_order text,p_payment text) returns void language plpgsql set search_path='' as $$
declare r public.spanda_orders%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_uid::text,0));
 select * into r from public.spanda_orders where user_id=p_uid and order_id=p_order for update;
 if not found then raise exception 'not owned';end if;
 if r.refunded_at is not null then raise exception 'refunded';end if;
 if r.granted_at is not null then if r.payment_id<>p_payment then raise exception 'payment conflict';end if;return;end if;
 update public.spanda_orders set granted_at=now(),payment_id=p_payment where receipt=r.receipt;
 perform public.spanda_rebuild_membership(p_uid);
end;$$;
create function public.spanda_revoke_refund(p_uid uuid,p_order text,p_payment text) returns void language plpgsql set search_path='' as $$
declare r public.spanda_orders%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_uid::text,0));
 select * into r from public.spanda_orders where user_id=p_uid and order_id=p_order for update;
 if not found then raise exception 'not owned';end if;
 if r.payment_id is not null and r.payment_id<>p_payment then raise exception 'payment conflict';end if;
 if r.refunded_at is not null then return;end if;
 update public.spanda_orders set refunded_at=now(),payment_id=p_payment where receipt=r.receipt;
 perform public.spanda_rebuild_membership(p_uid);
end;$$;
create or replace function public.spanda_pending(p_uid uuid) returns jsonb language sql set search_path='' as $$
select coalesce(jsonb_agg(order_id),'[]'::jsonb) from (select order_id from public.spanda_orders where user_id=p_uid and order_id is not null and granted_at is null and refunded_at is null order by created_at desc limit 5) a;
$$;
do $$ declare r record;begin
 for r in select p.oid::regprocedure as fn from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'spanda_%' loop
 execute format('revoke all on function %s from public, anon, authenticated',r.fn);execute format('grant execute on function %s to service_role',r.fn);
 end loop;
end $$;
commit;
