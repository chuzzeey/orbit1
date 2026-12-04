create table if not exists public.orbit_admin_allowlist (
  email text primary key check (email = lower(btrim(email)))
);

alter table public.orbit_admin_allowlist enable row level security;
revoke all on public.orbit_admin_allowlist from public, anon, authenticated;

insert into public.orbit_admin_allowlist (email)
values ('brandonb@mili.io')
on conflict (email) do nothing;

alter table public.orbit_transactions
  drop constraint if exists orbit_transactions_category_check;
alter table public.orbit_transactions
  add constraint orbit_transactions_category_check
  check (category in ('Card', 'Bills', 'Travel', 'Transfer', 'Income', 'Adjustment'));

create table if not exists public.orbit_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null,
  card_name text not null,
  cardholder_name text not null,
  card_suffix text not null check (card_suffix ~ '^[0-9]{4}$'),
  network text not null check (network in ('ORBIT', 'VISA', 'MASTERCARD', 'DISCOVER')),
  status text not null default 'active' check (status in ('active', 'locked')),
  created_at timestamptz not null default now(),
  foreign key (account_id, user_id)
    references public.orbit_accounts (id, user_id)
    on delete cascade
);

create index if not exists orbit_cards_user_idx
  on public.orbit_cards (user_id, created_at);

alter table public.orbit_cards enable row level security;
revoke all on public.orbit_cards from anon, authenticated;
grant select on public.orbit_cards to authenticated;

drop policy if exists "Users can read their own Orbit cards" on public.orbit_cards;
create policy "Users can read their own Orbit cards"
  on public.orbit_cards
  for select
  to authenticated
  using (user_id = (select auth.uid()));

insert into public.orbit_cards (
  user_id, account_id, card_name, cardholder_name, card_suffix, network
)
select
  account.user_id,
  account.id,
  'Everyday debit',
  coalesce(
    nullif(btrim(auth_user.raw_user_meta_data ->> 'display_name'), ''),
    nullif(btrim(auth_user.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(auth_user.raw_user_meta_data ->> 'name'), ''),
    'Service member'
  ),
  account.account_suffix,
  'ORBIT'
from public.orbit_accounts as account
join auth.users as auth_user on auth_user.id = account.user_id
where account.account_type = 'checking'
  and not exists (
    select 1 from public.orbit_cards as card
    where card.account_id = account.id
  );

create table if not exists public.orbit_account_private_details (
  account_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  account_number text not null unique check (account_number ~ '^[0-9]{8,17}$'),
  created_at timestamptz not null default now(),
  foreign key (account_id, user_id)
    references public.orbit_accounts (id, user_id)
    on delete cascade
);

alter table public.orbit_account_private_details enable row level security;
revoke all on public.orbit_account_private_details from public, anon, authenticated;

insert into public.orbit_account_private_details (account_id, user_id, account_number)
select
  account.id,
  account.user_id,
  (100000000 + row_number() over (order by account.id))::text || account.account_suffix
from public.orbit_accounts as account
where not exists (
  select 1
  from public.orbit_account_private_details as private_details
  where private_details.account_id = account.id
);

create or replace function public.seed_orbit_private_account_number()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account_number text;
begin
  loop
    v_account_number := lpad(floor(random() * 1000000000)::bigint::text, 9, '0') || new.account_suffix;
    exit when not exists (
      select 1
      from public.orbit_account_private_details
      where account_number = v_account_number
    );
  end loop;

  insert into public.orbit_account_private_details (account_id, user_id, account_number)
  values (new.id, new.user_id, v_account_number);
  return new;
end;
$$;

revoke all on function public.seed_orbit_private_account_number() from public, anon, authenticated;

drop trigger if exists orbit_seed_private_account_number on public.orbit_accounts;
create trigger orbit_seed_private_account_number
  after insert on public.orbit_accounts
  for each row execute function public.seed_orbit_private_account_number();

create or replace function public.initialize_orbit_user_financial_data(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_checking_suffix text;
  v_savings_suffix text;
begin
  if p_user_id is null then
    return;
  end if;

  if not exists (
    select 1 from public.orbit_accounts
    where user_id = p_user_id and account_type = 'checking'
  ) then
    loop
      v_checking_suffix := lpad((1000 + floor(random() * 9000)::integer)::text, 4, '0');
      exit when not exists (
        select 1 from public.orbit_accounts
        where user_id = p_user_id and account_suffix = v_checking_suffix
      );
    end loop;

    insert into public.orbit_accounts (
      user_id, account_type, display_name, account_suffix, routing_number, balance_cents
    )
    values (p_user_id, 'checking', 'Everyday checking', v_checking_suffix, '256074974', 0)
    on conflict (user_id, account_type) do nothing;
  end if;

  if not exists (
    select 1 from public.orbit_accounts
    where user_id = p_user_id and account_type = 'savings'
  ) then
    select account_suffix into v_checking_suffix
      from public.orbit_accounts
      where user_id = p_user_id and account_type = 'checking';

    loop
      v_savings_suffix := lpad((1000 + floor(random() * 9000)::integer)::text, 4, '0');
      exit when v_savings_suffix <> v_checking_suffix
        and not exists (
          select 1 from public.orbit_accounts
          where user_id = p_user_id and account_suffix = v_savings_suffix
        );
    end loop;

    insert into public.orbit_accounts (
      user_id, account_type, display_name, account_suffix, routing_number, balance_cents
    )
    values (p_user_id, 'savings', 'Orbit savings', v_savings_suffix, '256074974', 0)
    on conflict (user_id, account_type) do nothing;
  end if;
end;
$$;

revoke all on function public.initialize_orbit_user_financial_data(uuid) from public, anon, authenticated;

create or replace function public.seed_orbit_card_for_checking_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cardholder_name text;
begin
  if new.account_type <> 'checking' then
    return new;
  end if;

  select coalesce(
    nullif(btrim(raw_user_meta_data ->> 'display_name'), ''),
    nullif(btrim(raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(raw_user_meta_data ->> 'name'), ''),
    'Service member'
  )
    into v_cardholder_name
    from auth.users
    where id = new.user_id;

  insert into public.orbit_cards (
    user_id, account_id, card_name, cardholder_name, card_suffix, network
  )
  values (
    new.user_id, new.id, 'Everyday debit', coalesce(v_cardholder_name, 'Service member'),
    new.account_suffix, 'ORBIT'
  );
  return new;
end;
$$;

revoke all on function public.seed_orbit_card_for_checking_account() from public, anon, authenticated;

drop trigger if exists orbit_seed_card_for_checking_account on public.orbit_accounts;
create trigger orbit_seed_card_for_checking_account
  after insert on public.orbit_accounts
  for each row execute function public.seed_orbit_card_for_checking_account();

create or replace function public.require_orbit_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1
    from public.orbit_admin_allowlist as admin
    where admin.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  ) then
    raise exception 'Administrator access is required.' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.require_orbit_admin() from public, anon, authenticated;

create or replace function public.get_orbit_admin_users()
returns table (
  user_id uuid,
  service_id text,
  display_name text,
  email text,
  created_at timestamptz,
  checking_balance_cents bigint,
  savings_balance_cents bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_orbit_admin();

  return query
    select
      auth_user.id,
      coalesce(
        nullif(btrim(auth_user.raw_user_meta_data ->> 'service_id'), ''),
        split_part(auth_user.email, '@', 1)
      ),
      coalesce(
        nullif(btrim(auth_user.raw_user_meta_data ->> 'display_name'), ''),
        nullif(btrim(auth_user.raw_user_meta_data ->> 'full_name'), ''),
        nullif(btrim(auth_user.raw_user_meta_data ->> 'name'), ''),
        'Service member'
      ),
      auth_user.email::text,
      auth_user.created_at,
      checking.balance_cents,
      savings.balance_cents
    from auth.users as auth_user
    left join public.orbit_accounts as checking
      on checking.user_id = auth_user.id and checking.account_type = 'checking'
    left join public.orbit_accounts as savings
      on savings.user_id = auth_user.id and savings.account_type = 'savings'
    where auth_user.email ilike '%@service-id.orbit.invalid'
      or nullif(btrim(auth_user.raw_user_meta_data ->> 'service_id'), '') is not null
    order by auth_user.created_at desc;
end;
$$;

create or replace function public.get_orbit_admin_user_data(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_orbit_admin();

  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'The selected Service ID was not found.' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'accounts',
    coalesce((
      select jsonb_agg(
        to_jsonb(account) || jsonb_build_object('account_number', private_details.account_number)
        order by account.account_type
      )
      from public.orbit_accounts as account
      join public.orbit_account_private_details as private_details
        on private_details.account_id = account.id
      where account.user_id = p_user_id
    ), '[]'::jsonb),
    'transactions',
    coalesce((
      select jsonb_agg(to_jsonb(transaction_row) order by transaction_row.transaction_date desc, transaction_row.created_at desc)
      from public.orbit_transactions as transaction_row
      where transaction_row.user_id = p_user_id
    ), '[]'::jsonb),
    'cards',
    coalesce((
      select jsonb_agg(to_jsonb(card) order by card.created_at desc)
      from public.orbit_cards as card
      where card.user_id = p_user_id
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.update_orbit_admin_account(
  p_account_id uuid,
  p_display_name text,
  p_account_number text,
  p_routing_number text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_orbit_admin();

  if nullif(btrim(p_display_name), '') is null
    or char_length(btrim(p_display_name)) > 60
    or p_account_number is null
    or p_account_number !~ '^[0-9]{8,17}$'
    or p_routing_number is null
    or p_routing_number !~ '^[0-9]{9}$' then
    raise exception 'Enter an account name, four-digit ending, and nine-digit routing number.' using errcode = '22023';
  end if;

  update public.orbit_account_private_details
    set account_number = p_account_number
    where account_id = p_account_id;

  if not found then
    raise exception 'The selected account number was not found.' using errcode = 'P0002';
  end if;

  update public.orbit_accounts
    set display_name = btrim(p_display_name),
        account_suffix = right(p_account_number, 4),
        routing_number = p_routing_number
    where id = p_account_id;

  if not found then
    raise exception 'The selected account was not found.' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.adjust_orbit_admin_balance(
  p_account_id uuid,
  p_operation text,
  p_amount_cents bigint,
  p_note text default ''
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account public.orbit_accounts%rowtype;
  v_change bigint;
begin
  perform public.require_orbit_admin();

  if p_operation is null
    or p_operation not in ('add', 'subtract')
    or p_amount_cents is null
    or p_amount_cents < 1
    or p_amount_cents > 999999999999
    or nullif(btrim(coalesce(p_note, '')), '') is null
    or char_length(btrim(coalesce(p_note, ''))) > 120 then
    raise exception 'Enter a valid adjustment amount and reason.' using errcode = '22023';
  end if;

  select * into v_account
    from public.orbit_accounts
    where id = p_account_id
    for update;
  if not found then
    raise exception 'The selected account was not found.' using errcode = 'P0002';
  end if;

  v_change := case when p_operation = 'add' then p_amount_cents else -p_amount_cents end;
  if v_account.balance_cents + v_change < 0 then
    raise exception 'The adjustment cannot make the account balance negative.' using errcode = '22023';
  end if;

  update public.orbit_accounts
    set balance_cents = balance_cents + v_change
    where id = v_account.id
    returning * into v_account;

  insert into public.orbit_transactions (
    user_id, account_id, merchant, detail, category,
    transaction_date, transaction_time, amount_cents
  )
  values (
    v_account.user_id,
    v_account.id,
    case when p_operation = 'add' then 'Balance added' else 'Balance withdrawn' end,
    case
      when p_operation = 'add' then 'Added from: ' || btrim(p_note)
      else 'Withdrawn for: ' || btrim(p_note)
    end,
    'Adjustment',
    current_date,
    to_char(current_timestamp, 'FMHH12:MI AM'),
    v_change
  );

  return v_account.balance_cents;
end;
$$;

create or replace function public.create_orbit_admin_transaction(
  p_account_id uuid,
  p_merchant text,
  p_detail text,
  p_category text,
  p_transaction_date date,
  p_transaction_time text,
  p_amount_cents bigint
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account public.orbit_accounts%rowtype;
  v_transaction_id uuid;
begin
  perform public.require_orbit_admin();

  if nullif(btrim(p_merchant), '') is null
    or char_length(btrim(p_merchant)) > 100
    or char_length(coalesce(p_detail, '')) > 240
    or p_category is null
    or p_category not in ('Card', 'Bills', 'Travel', 'Transfer', 'Income', 'Adjustment')
    or p_transaction_date is null
    or nullif(btrim(p_transaction_time), '') is null
    or char_length(btrim(p_transaction_time)) > 30
    or p_amount_cents is null
    or p_amount_cents = 0
    or p_amount_cents < -999999999999
    or p_amount_cents > 999999999999 then
    raise exception 'Review the transaction details and enter a non-zero amount.' using errcode = '22023';
  end if;

  select * into v_account
    from public.orbit_accounts
    where id = p_account_id
    for update;
  if not found then
    raise exception 'The selected account was not found.' using errcode = 'P0002';
  end if;
  if v_account.balance_cents + p_amount_cents < 0 then
    raise exception 'This transaction would make the account balance negative.' using errcode = '22023';
  end if;

  update public.orbit_accounts
    set balance_cents = balance_cents + p_amount_cents
    where id = v_account.id;

  insert into public.orbit_transactions (
    user_id, account_id, merchant, detail, category,
    transaction_date, transaction_time, amount_cents
  )
  values (
    v_account.user_id, v_account.id, btrim(p_merchant), coalesce(btrim(p_detail), ''),
    p_category, p_transaction_date, btrim(p_transaction_time), p_amount_cents
  )
  returning id into v_transaction_id;

  return v_transaction_id;
end;
$$;

create or replace function public.update_orbit_admin_transaction(
  p_transaction_id uuid,
  p_merchant text,
  p_detail text,
  p_category text,
  p_transaction_date date,
  p_transaction_time text,
  p_amount_cents bigint
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_transaction public.orbit_transactions%rowtype;
  v_balance bigint;
  v_balance_change bigint;
begin
  perform public.require_orbit_admin();

  if nullif(btrim(p_merchant), '') is null
    or char_length(btrim(p_merchant)) > 100
    or char_length(coalesce(p_detail, '')) > 240
    or p_category is null
    or p_category not in ('Card', 'Bills', 'Travel', 'Transfer', 'Income', 'Adjustment')
    or p_transaction_date is null
    or nullif(btrim(p_transaction_time), '') is null
    or char_length(btrim(p_transaction_time)) > 30
    or p_amount_cents is null
    or p_amount_cents = 0
    or p_amount_cents < -999999999999
    or p_amount_cents > 999999999999 then
    raise exception 'Review the transaction details and enter a non-zero amount.' using errcode = '22023';
  end if;

  select * into v_transaction
    from public.orbit_transactions
    where id = p_transaction_id
    for update;
  if not found then
    raise exception 'The selected transaction was not found.' using errcode = 'P0002';
  end if;

  select balance_cents into v_balance
    from public.orbit_accounts
    where id = v_transaction.account_id
    for update;
  v_balance_change := p_amount_cents - v_transaction.amount_cents;
  if v_balance + v_balance_change < 0 then
    raise exception 'This edit would make the account balance negative.' using errcode = '22023';
  end if;

  update public.orbit_accounts
    set balance_cents = balance_cents + v_balance_change
    where id = v_transaction.account_id;
  update public.orbit_transactions
    set merchant = btrim(p_merchant),
        detail = coalesce(btrim(p_detail), ''),
        category = p_category,
        transaction_date = p_transaction_date,
        transaction_time = btrim(p_transaction_time),
        amount_cents = p_amount_cents
    where id = p_transaction_id;
end;
$$;

create or replace function public.delete_orbit_admin_transaction(p_transaction_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_transaction public.orbit_transactions%rowtype;
  v_balance bigint;
begin
  perform public.require_orbit_admin();

  select * into v_transaction
    from public.orbit_transactions
    where id = p_transaction_id
    for update;
  if not found then
    raise exception 'The selected transaction was not found.' using errcode = 'P0002';
  end if;

  select balance_cents into v_balance
    from public.orbit_accounts
    where id = v_transaction.account_id
    for update;
  if v_balance - v_transaction.amount_cents < 0 then
    raise exception 'Deleting this transaction would make the account balance negative.' using errcode = '22023';
  end if;

  update public.orbit_accounts
    set balance_cents = balance_cents - v_transaction.amount_cents
    where id = v_transaction.account_id;
  delete from public.orbit_transactions where id = p_transaction_id;
end;
$$;

create or replace function public.save_orbit_admin_card(
  p_card_id uuid,
  p_account_id uuid,
  p_card_name text,
  p_cardholder_name text,
  p_card_suffix text,
  p_network text,
  p_status text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account public.orbit_accounts%rowtype;
  v_card_id uuid;
begin
  perform public.require_orbit_admin();

  if nullif(btrim(p_card_name), '') is null
    or char_length(btrim(p_card_name)) > 60
    or nullif(btrim(p_cardholder_name), '') is null
    or char_length(btrim(p_cardholder_name)) > 80
    or p_card_suffix is null
    or p_card_suffix !~ '^[0-9]{4}$'
    or p_network is null
    or p_network not in ('ORBIT', 'VISA', 'MASTERCARD', 'DISCOVER')
    or p_status is null
    or p_status not in ('active', 'locked') then
    raise exception 'Review the card name, cardholder, four-digit ending, network, and status.' using errcode = '22023';
  end if;

  select * into v_account from public.orbit_accounts where id = p_account_id;
  if not found then
    raise exception 'The linked account was not found.' using errcode = 'P0002';
  end if;

  if p_card_id is null then
    insert into public.orbit_cards (
      user_id, account_id, card_name, cardholder_name, card_suffix, network, status
    )
    values (
      v_account.user_id, v_account.id, btrim(p_card_name), btrim(p_cardholder_name),
      p_card_suffix, p_network, p_status
    )
    returning id into v_card_id;
  else
    update public.orbit_cards
      set account_id = v_account.id,
          card_name = btrim(p_card_name),
          cardholder_name = btrim(p_cardholder_name),
          card_suffix = p_card_suffix,
          network = p_network,
          status = p_status
      where id = p_card_id and user_id = v_account.user_id
      returning id into v_card_id;
    if not found then
      raise exception 'The selected card was not found for this Service ID.' using errcode = 'P0002';
    end if;
  end if;

  return v_card_id;
end;
$$;

create or replace function public.delete_orbit_admin_card(p_card_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_orbit_admin();
  delete from public.orbit_cards where id = p_card_id;
  if not found then
    raise exception 'The selected card was not found.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.get_orbit_admin_users() from public, anon, authenticated;
revoke all on function public.get_orbit_admin_user_data(uuid) from public, anon, authenticated;
revoke all on function public.update_orbit_admin_account(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.adjust_orbit_admin_balance(uuid, text, bigint, text) from public, anon, authenticated;
revoke all on function public.create_orbit_admin_transaction(uuid, text, text, text, date, text, bigint) from public, anon, authenticated;
revoke all on function public.update_orbit_admin_transaction(uuid, text, text, text, date, text, bigint) from public, anon, authenticated;
revoke all on function public.delete_orbit_admin_transaction(uuid) from public, anon, authenticated;
revoke all on function public.save_orbit_admin_card(uuid, uuid, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.delete_orbit_admin_card(uuid) from public, anon, authenticated;

grant execute on function public.get_orbit_admin_users() to authenticated;
grant execute on function public.get_orbit_admin_user_data(uuid) to authenticated;
grant execute on function public.update_orbit_admin_account(uuid, text, text, text) to authenticated;
grant execute on function public.adjust_orbit_admin_balance(uuid, text, bigint, text) to authenticated;
grant execute on function public.create_orbit_admin_transaction(uuid, text, text, text, date, text, bigint) to authenticated;
grant execute on function public.update_orbit_admin_transaction(uuid, text, text, text, date, text, bigint) to authenticated;
grant execute on function public.delete_orbit_admin_transaction(uuid) to authenticated;
grant execute on function public.save_orbit_admin_card(uuid, uuid, text, text, text, text, text) to authenticated;
grant execute on function public.delete_orbit_admin_card(uuid) to authenticated;

notify pgrst, 'reload schema';
