create table if not exists public.orbit_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_type text not null check (account_type in ('checking', 'savings')),
  display_name text not null,
  currency text not null default 'USD' check (currency = 'USD'),
  account_suffix text not null check (account_suffix ~ '^[0-9]{4}$'),
  routing_number text not null check (routing_number ~ '^[0-9]{9}$'),
  balance_cents bigint not null check (balance_cents >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, account_type),
  unique (user_id, account_suffix),
  unique (id, user_id)
);

create table if not exists public.orbit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null,
  merchant text not null,
  detail text not null default '',
  category text not null check (category in ('Card', 'Bills', 'Travel', 'Transfer', 'Income')),
  transaction_date date not null,
  transaction_time text not null,
  amount_cents bigint not null check (amount_cents <> 0),
  created_at timestamptz not null default now(),
  foreign key (account_id, user_id)
    references public.orbit_accounts (id, user_id)
    on delete cascade
);

create index if not exists orbit_transactions_user_date_idx
  on public.orbit_transactions (user_id, transaction_date desc, created_at desc);

alter table public.orbit_accounts enable row level security;
alter table public.orbit_transactions enable row level security;

revoke all on public.orbit_accounts, public.orbit_transactions from anon, authenticated;
grant select on public.orbit_accounts, public.orbit_transactions to authenticated;
grant usage on schema public to authenticated;

drop policy if exists "Users can read their own Orbit accounts" on public.orbit_accounts;
create policy "Users can read their own Orbit accounts"
  on public.orbit_accounts
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can read their own Orbit transactions" on public.orbit_transactions;
create policy "Users can read their own Orbit transactions"
  on public.orbit_transactions
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.initialize_orbit_user_financial_data(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_checking_id uuid;
  v_savings_id uuid;
  v_checking_suffix text;
  v_savings_suffix text;
begin
  if p_user_id is null then
    return;
  end if;

  select id, account_suffix
    into v_checking_id, v_checking_suffix
    from public.orbit_accounts
    where user_id = p_user_id and account_type = 'checking';

  if v_checking_id is null then
    loop
      v_checking_suffix := lpad((1000 + floor(random() * 9000)::integer)::text, 4, '0');
      exit when not exists (
        select 1
        from public.orbit_accounts
        where user_id = p_user_id and account_suffix = v_checking_suffix
      );
    end loop;

    insert into public.orbit_accounts (
      user_id, account_type, display_name, account_suffix, routing_number, balance_cents
    )
    values (
      p_user_id, 'checking', 'Everyday checking', v_checking_suffix, '256074974',
      180000 + floor(random() * 770001)::bigint
    )
    on conflict (user_id, account_type) do nothing;
  end if;

  select id, account_suffix
    into v_savings_id, v_savings_suffix
    from public.orbit_accounts
    where user_id = p_user_id and account_type = 'savings';

  if v_savings_id is null then
    loop
      v_savings_suffix := lpad((1000 + floor(random() * 9000)::integer)::text, 4, '0');
      exit when v_savings_suffix <> v_checking_suffix
        and not exists (
          select 1
          from public.orbit_accounts
          where user_id = p_user_id and account_suffix = v_savings_suffix
        );
    end loop;

    insert into public.orbit_accounts (
      user_id, account_type, display_name, account_suffix, routing_number, balance_cents
    )
    values (
      p_user_id, 'savings', 'Orbit savings', v_savings_suffix, '256074974',
      20000000 + floor(random() * 120000001)::bigint
    )
    on conflict (user_id, account_type) do nothing;
  end if;

  select id, account_suffix
    into v_checking_id, v_checking_suffix
    from public.orbit_accounts
    where user_id = p_user_id and account_type = 'checking';

  if not exists (
    select 1 from public.orbit_transactions where account_id = v_checking_id
  ) then
    insert into public.orbit_transactions (
      user_id, account_id, merchant, detail, category,
      transaction_date, transaction_time, amount_cents
    )
    select
      p_user_id,
      v_checking_id,
      seed.merchant,
      replace(seed.detail, '{suffix}', v_checking_suffix),
      seed.category,
      current_date - seed.days_ago,
      seed.transaction_time,
      (sign(seed.amount_cents) * round(abs(seed.amount_cents) * (0.85 + random() * 0.30)))::bigint
    from (
      values
        ('Base Commissary', 'Groceries · Card ending {suffix}', 'Card', 1, '9:42 AM', -21468::bigint),
        ('DTS Travel', 'Travel · Card ending {suffix}', 'Travel', 2, '6:18 PM', -38945::bigint),
        ('Base Housing Utilities', 'Monthly utility bill', 'Bills', 3, '10:05 AM', -14872::bigint),
        ('Marine Corps savings transfer', 'Internal transfer · from savings', 'Transfer', 4, '3:24 PM', 65000::bigint),
        ('DFAS MIL PAY', 'U.S. Marine Corps · Active-duty pay', 'Income', 5, '8:16 AM', 512640::bigint),
        ('On-base housing', 'Monthly housing payment', 'Bills', 7, '7:30 AM', -172500::bigint),
        ('Base Shuttle Pass', 'Transport · Card ending {suffix}', 'Card', 9, '8:03 AM', -4200::bigint),
        ('Exchange Food Court', 'Dining · Card ending {suffix}', 'Card', 11, '1:12 PM', -2750::bigint),
        ('Semper Fit Membership', 'Monthly fitness membership', 'Card', 13, '12:00 AM', -3995::bigint),
        ('Uniform & Gear Shop', 'Marine gear · Card ending {suffix}', 'Card', 15, '4:28 PM', -21480::bigint)
    ) as seed(merchant, detail, category, days_ago, transaction_time, amount_cents);
  end if;
end;
$$;

revoke all on function public.initialize_orbit_user_financial_data(uuid) from public, anon, authenticated;

create or replace function public.handle_new_orbit_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.initialize_orbit_user_financial_data(new.id);
  return new;
end;
$$;

revoke all on function public.handle_new_orbit_auth_user() from public, anon, authenticated;

drop trigger if exists orbit_seed_financial_data_after_signup on auth.users;
create trigger orbit_seed_financial_data_after_signup
  after insert on auth.users
  for each row execute function public.handle_new_orbit_auth_user();

do $$
declare
  auth_user record;
begin
  for auth_user in select id from auth.users loop
    perform public.initialize_orbit_user_financial_data(auth_user.id);
  end loop;
end;
$$;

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
    transaction_date, transaction_time, amount_cents
  )
  values (
    v_user_id, v_account.id, v_merchant, v_detail, p_category,
    current_date, to_char(current_timestamp, 'FMHH12:MI AM'), -p_amount_cents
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
