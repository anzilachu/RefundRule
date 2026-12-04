begin;

create table public.dispute_cases (
  id uuid primary key default gen_random_uuid(),
  recovery_hash text not null check (length(recovery_hash) = 64),
  answers jsonb not null,
  assessment jsonb not null,
  paid boolean not null default false,
  progress jsonb not null default '{"checked":[],"stage":"preparing","followUp":"","submittedOn":""}',
  created_at timestamptz not null default now(),
  checkout_lock uuid,
  checkout_locked_at timestamptz
);

create table public.case_checkouts (
  session_id text primary key,
  case_id uuid not null references public.dispute_cases on delete cascade,
  product_id text not null,
  checkout_url text not null,
  created_at timestamptz not null default now()
);
create index case_checkouts_latest on public.case_checkouts(case_id, created_at desc);

create table public.case_payments (
  payment_id text primary key,
  session_id text not null references public.case_checkouts on delete cascade,
  refunded boolean not null,
  received_at timestamptz not null default now()
);
create index case_payments_session on public.case_payments(session_id);

alter table public.dispute_cases enable row level security;
alter table public.case_checkouts enable row level security;
alter table public.case_payments enable row level security;
revoke all on public.dispute_cases, public.case_checkouts, public.case_payments from public, anon, authenticated;
grant select, insert, update, delete on public.dispute_cases, public.case_checkouts, public.case_payments to service_role;

-- Same-session replays are harmless. A late success cannot undo a full refund.
create function public.apply_case_payment(p_case uuid, p_session text, p_payment text, p_product text, p_refunded boolean)
returns void language plpgsql set search_path = '' as $$
begin
  perform id from public.dispute_cases where id = p_case for update;
  if not exists (
    select 1 from public.case_checkouts
      where session_id = p_session and case_id = p_case and product_id = p_product
  ) then
    raise exception 'Unrecognized checkout';
  end if;
  insert into public.case_payments(payment_id, session_id, refunded) values(p_payment, p_session, p_refunded)
  on conflict(payment_id) do update set refunded = case_payments.refunded or excluded.refunded
    where case_payments.session_id = excluded.session_id;
  if not found then raise exception 'Conflicting payment'; end if;
  update public.dispute_cases set paid = exists (
    select 1 from public.case_payments p join public.case_checkouts c using(session_id)
    where c.case_id = p_case and not p.refunded
  ) where id = p_case;
end;
$$;

create function public.claim_case_checkout(p_case uuid, p_lock uuid)
returns boolean language sql set search_path = '' as $$
  with claimed as (
    update public.dispute_cases set checkout_lock = p_lock, checkout_locked_at = now()
    where id = p_case and not paid and (checkout_lock is null or checkout_locked_at < now() - interval '1 minute')
    returning id
  ) select exists(select 1 from claimed);
$$;

create function public.save_case_checkout(p_case uuid, p_lock uuid, p_session text, p_product text, p_url text)
returns void language plpgsql set search_path = '' as $$
begin
  update public.dispute_cases set checkout_lock = null, checkout_locked_at = null
    where id = p_case and checkout_lock = p_lock and not paid;
  if not found then raise exception 'Checkout reservation ended'; end if;
  insert into public.case_checkouts(session_id, case_id, product_id, checkout_url)
    values(p_session, p_case, p_product, p_url);
end;
$$;
revoke all on function public.apply_case_payment(uuid,text,text,text,boolean), public.claim_case_checkout(uuid,uuid),
  public.save_case_checkout(uuid,uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.apply_case_payment(uuid,text,text,text,boolean), public.claim_case_checkout(uuid,uuid),
  public.save_case_checkout(uuid,uuid,text,text,text) to service_role;
commit;
