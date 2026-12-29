\set ON_ERROR_STOP on
do $$
declare u uuid:='11111111-1111-1111-1111-111111111111';v uuid:='22222222-2222-2222-2222-222222222222';expiry timestamptz;i int;
begin
 if has_table_privilege('authenticated','public.spanda_orders','select') or has_function_privilege('anon','public.spanda_grant(uuid,text,text)','execute') then raise exception 'client access';end if;
 perform public.spanda_reserve(u,'r1');perform public.spanda_attach_order(u,'r1','order_a');
 if public.spanda_owns_order(v,'order_a') then raise exception 'ownership';end if;
 perform public.spanda_grant(u,'order_a','pay_a');select expires_at into expiry from public.spanda_memberships where user_id=u;
 perform public.spanda_grant(u,'order_a','pay_a');
 if (select expires_at from public.spanda_memberships where user_id=u)<>expiry then raise exception 'replay';end if;
 perform public.spanda_reserve(u,'r2');perform public.spanda_attach_order(u,'r2','order_b');perform public.spanda_grant(u,'order_b','pay_b');
 perform public.spanda_revoke_refund(u,'order_b','pay_b');perform public.spanda_revoke_refund(u,'order_b','pay_b');
 if (select expires_at from public.spanda_memberships where user_id=u)<>expiry then raise exception 'refund replay';end if;
 perform public.spanda_revoke_refund(u,'order_a','pay_a');
 if exists(select 1 from public.spanda_memberships where user_id=u) then raise exception 'refunded entitlement';end if;
 perform public.spanda_reserve(u,'r3');perform public.spanda_attach_order(u,'r3','order_c');perform public.spanda_revoke_refund(u,'order_c','pay_c');
 begin perform public.spanda_grant(u,'order_c','pay_c');raise exception 'grant should fail';exception when others then if sqlerrm='grant should fail' then raise;end if;end;
 perform public.spanda_consent(u,true,null);perform public.spanda_visit(u,null);perform public.spanda_visit(u,null);
 if (select visits from public.spanda_analytics where user_id=u)<>1 then raise exception 'visit dedup';end if;
 perform public.spanda_consent(u,false,null);if exists(select 1 from public.spanda_analytics where user_id=u) then raise exception 'withdraw';end if;
 for i in 1..100 loop if not public.spanda_take_ai_quota() then raise exception 'early quota';end if;end loop;
 if public.spanda_take_ai_quota() then raise exception 'quota bypass';end if;
 perform public.spanda_inquiry(u,'test','studio');delete from auth.users where id=u;
 if exists(select 1 from public.spanda_orders where user_id=u) or exists(select 1 from public.spanda_inquiries where user_id=u) then raise exception 'delete cascade';end if;
end $$;
