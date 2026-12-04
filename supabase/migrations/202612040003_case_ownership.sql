begin;

alter table public.case_payments add column checkout_email text;
create index case_payments_email on public.case_payments(checkout_email) where not refunded;

-- Keep settlement and email attribution in the same transaction. Older webhook
-- deployments can still use the original function during rollout.
create function public.settle_case_purchase(p_case uuid, p_session text, p_payment text,
  p_product text, p_refunded boolean, p_email text)
returns void language plpgsql set search_path = '' as $$
declare
  normalized text := lower(btrim(p_email));
begin
  if normalized is null or normalized !~ '^[^[:space:]@]+@[^[:space:]@]+$' then
    raise exception 'Missing checkout email';
  end if;
  perform public.apply_case_payment(p_case,p_session,p_payment,p_product,p_refunded);
  update public.case_payments set checkout_email=normalized
  where payment_id=p_payment and (checkout_email is null or checkout_email=normalized);
  if not found then raise exception 'Checkout email conflict'; end if;
end;
$$;

create view public.purchased_case_owners with (security_invoker=true) as
select distinct p.checkout_email, c.case_id
from public.case_payments p join public.case_checkouts c using(session_id)
where p.checkout_email is not null and not p.refunded;

revoke all on public.purchased_case_owners from public, anon, authenticated;
grant select on public.purchased_case_owners to service_role;
create function public.list_purchased_cases(p_email text)
returns table(id uuid, merchant text, stage text, purchase_date text)
language sql stable set search_path='' as $$
  select d.id, d.answers->>'merchant', d.progress->>'stage', d.answers->>'purchaseDate'
  from public.dispute_cases d join public.purchased_case_owners o on d.id=o.case_id
  where o.checkout_email=p_email and d.paid order by d.created_at desc;
$$;
revoke all on function public.list_purchased_cases(text) from public, anon, authenticated;
grant execute on function public.list_purchased_cases(text) to service_role;
revoke all on function public.settle_case_purchase(uuid,text,text,text,boolean,text) from public, anon, authenticated;
grant execute on function public.settle_case_purchase(uuid,text,text,text,boolean,text) to service_role;
commit;
