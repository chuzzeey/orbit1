alter table public.orbit_transactions
  add column if not exists reference_id text generated always as (
    'ORB-' || upper(replace(id::text, '-', ''))
  ) stored;

create unique index if not exists orbit_transactions_reference_id_idx
  on public.orbit_transactions (reference_id);

alter table public.orbit_transactions
  add column if not exists status text not null default 'pending';

alter table public.orbit_transactions
  drop constraint if exists orbit_transactions_status_check;
alter table public.orbit_transactions
  add constraint orbit_transactions_status_check
  check (status in ('completed', 'pending', 'failed', 'reversed'));

create or replace function public.record_orbit_demo_payment(
  p_payee text,
  p_amount_cents bigint,
  p_category text,
  p_memo text default ''
)
returns table (
  transaction_id uuid,
  account_balance_cents bigint,
  merchant text,
  detail text,
  category text,
  transaction_date date,
  transaction_time text,
  transaction_created_at timestamptz,
  amount_cents bigint
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_account public.orbit_accounts%rowtype;
  v_transaction public.orbit_transactions%rowtype;
  v_payee text := btrim(coalesce(p_payee, ''));
  v_memo text := btrim(coalesce(p_memo, ''));
  v_merchant text;
  v_detail text;
begin
  if v_user_id is null then
    raise exception 'Sign in is required to record account activity.' using errcode = '28000';
  end if;

  if v_payee = '' or char_length(v_payee) > 70 then
    raise exception 'Enter a recipient name of 1 to 70 characters.' using errcode = '22023';
  end if;

  if p_amount_cents is null or p_amount_cents < 1 or p_amount_cents > 9999999 then
    raise exception 'Enter an amount between $0.01 and $99,999.99.' using errcode = '22023';
  end if;

  if p_category is null or p_category not in ('Transfer', 'Bills', 'Travel') then
    raise exception 'Choose a supported payment type.' using errcode = '22023';
  end if;

  if char_length(v_memo) > 90 then
    raise exception 'The note must be 90 characters or fewer.' using errcode = '22023';
  end if;

  select *
    into v_account
    from public.orbit_accounts
    where user_id = v_user_id and account_type = 'checking'
    for update;

  if not found then
    raise exception 'Checking account data is not initialized.' using errcode = 'P0002';
  end if;

  if p_amount_cents > v_account.balance_cents then
    raise exception 'The amount is higher than the available balance.' using errcode = '22023';
  end if;

  update public.orbit_accounts
    set balance_cents = balance_cents - p_amount_cents
    where id = v_account.id
    returning * into v_account;

  v_merchant := case p_category
    when 'Travel' then 'Trip booking · ' || v_payee
    when 'Transfer' then 'Transfer to ' || v_payee
    else v_payee
  end;
  v_detail := case p_category
    when 'Travel' then 'Travel booking'
    when 'Bills' then 'Bill payment'
    else 'Transfer'
  end;
  if v_memo <> '' then
    v_detail := v_detail || ' · Note: ' || v_memo;
  end if;

  insert into public.orbit_transactions (
    user_id, account_id, merchant, detail, category,
    transaction_date, transaction_time, amount_cents, status
  )
  values (
    v_user_id, v_account.id, v_merchant, v_detail, p_category,
    current_date, to_char(current_timestamp, 'FMHH12:MI AM'), -p_amount_cents, 'completed'
  )
  returning * into v_transaction;

  return query
    select
      v_transaction.id,
      v_account.balance_cents,
      v_transaction.merchant,
      v_transaction.detail,
      v_transaction.category,
      v_transaction.transaction_date,
      v_transaction.transaction_time,
      v_transaction.created_at,
      v_transaction.amount_cents;
end;
$$;

revoke all on function public.record_orbit_demo_payment(text, bigint, text, text) from public, anon, authenticated;
grant execute on function public.record_orbit_demo_payment(text, bigint, text, text) to authenticated;
