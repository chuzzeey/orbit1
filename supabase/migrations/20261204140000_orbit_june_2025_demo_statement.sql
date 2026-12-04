alter table public.orbit_transactions
  add column if not exists spending_category text not null default 'Other';

alter table public.orbit_transactions
  drop constraint if exists orbit_transactions_spending_category_check;
alter table public.orbit_transactions
  add constraint orbit_transactions_spending_category_check
  check (spending_category in (
    'Family support',
    'Food & feeding',
    'Personal expenses',
    'Communication',
    'Transportation',
    'Healthcare',
    'Savings',
    'Other'
  ));

create or replace function public.replace_orbit_demo_june_2025()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_match_count integer;
  v_account public.orbit_accounts%rowtype;
  v_old_count integer;
  v_new_count integer;
  v_credits_cents bigint;
  v_debits_cents bigint;
  v_verified_credits_cents bigint;
  v_verified_debits_cents bigint;
  v_opening_balance_cents bigint := 245000;
  v_closing_balance_cents bigint;
  v_updated_balance_cents bigint;
  v_reference_count integer;
  v_min_date date;
  v_max_date date;
begin
  perform public.require_orbit_admin();

  select count(*)
    into v_match_count
    from auth.users as auth_user
    where lower(coalesce(
      nullif(btrim(auth_user.raw_user_meta_data ->> 'service_id'), ''),
      split_part(auth_user.email, '@', 1)
    )) = 'bb-0436'
      and (
        auth_user.email ilike '%@service-id.orbit.invalid'
        or nullif(btrim(auth_user.raw_user_meta_data ->> 'service_id'), '') is not null
      );

  if v_match_count <> 1 then
    raise exception 'Expected exactly one existing account for Service ID BB-0436; found %.', v_match_count
      using errcode = 'P0002';
  end if;

  select auth_user.id
    into v_user_id
    from auth.users as auth_user
    where lower(coalesce(
      nullif(btrim(auth_user.raw_user_meta_data ->> 'service_id'), ''),
      split_part(auth_user.email, '@', 1)
    )) = 'bb-0436'
      and (
        auth_user.email ilike '%@service-id.orbit.invalid'
        or nullif(btrim(auth_user.raw_user_meta_data ->> 'service_id'), '') is not null
      );

  select *
    into v_account
    from public.orbit_accounts
    where user_id = v_user_id and account_type = 'checking'
    for update;

  if not found then
    raise exception 'The checking account for Service ID BB-0436 was not found.'
      using errcode = 'P0002';
  end if;

  drop table if exists pg_temp.orbit_june_2025_seed;
  create temporary table orbit_june_2025_seed (
    sequence_number integer primary key,
    transaction_date date not null,
    transaction_time text not null,
    merchant text not null,
    detail text not null,
    category text not null,
    spending_category text not null,
    amount_cents bigint not null
  ) on commit drop;

  insert into pg_temp.orbit_june_2025_seed (
    sequence_number, transaction_date, transaction_time, merchant, detail,
    category, spending_category, amount_cents
  )
  values
    (1, '2025-06-01', '08:16 AM', 'MILITARY PAYROLL DEPOSIT', 'Monthly active-duty service compensation · simulated', 'Income', 'Other', 512640),
    (2, '2025-06-01', '11:42 AM', 'BASE COMMISSARY', 'Weekly groceries · debit card', 'Card', 'Food & feeding', -8642),
    (3, '2025-06-02', '07:35 AM', 'MONTHLY MEAL ALLOWANCE', 'Monthly meal allowance · simulated', 'Income', 'Other', 18000),
    (4, '2025-06-02', '12:18 PM', 'BASE DINING FACILITY', 'Lunch meal · dining facility', 'Card', 'Food & feeding', -1450),
    (5, '2025-06-03', '09:24 AM', 'FAMILY SUPPORT TRANSFER', 'Monthly household support · Family Support', 'Transfer', 'Family support', -85000),
    (6, '2025-06-03', '05:41 PM', 'COMMUNITY SUPERMARKET', 'Fresh groceries and pantry supplies', 'Card', 'Food & feeding', -7423),
    (7, '2025-06-04', '08:11 AM', 'MOBILE SERVICE PAYMENT', 'Monthly phone subscription', 'Bills', 'Communication', -7800),
    (8, '2025-06-04', '06:33 PM', 'CAMP CAFE', 'Coffee and evening snack', 'Card', 'Food & feeding', -1195),
    (9, '2025-06-05', '08:02 AM', 'OVERSEAS SERVICE ALLOWANCE', 'Deployment-related service allowance · simulated', 'Income', 'Other', 72500),
    (10, '2025-06-05', '10:47 AM', 'HOUSEHOLD ACCOUNT', 'Personal allowance · household account', 'Transfer', 'Family support', -35000),
    (11, '2025-06-05', '04:26 PM', 'EXCHANGE PERSONAL CARE', 'Toiletries and personal care supplies', 'Card', 'Personal expenses', -2895),
    (12, '2025-06-06', '11:51 AM', 'LOCAL TAXI SERVICE', 'Approved local transportation', 'Travel', 'Transportation', -1820),
    (13, '2025-06-06', '01:05 PM', 'CAMP CAFETERIA', 'Lunch and bottled water', 'Card', 'Food & feeding', -1680),
    (14, '2025-06-07', '10:13 AM', 'BASE LAUNDRY SERVICE', 'Wash and fold laundry', 'Card', 'Personal expenses', -2150),
    (15, '2025-06-07', '02:49 PM', 'MOBILE DATA RENEWAL', 'Overseas data package renewal', 'Bills', 'Communication', -2500),
    (16, '2025-06-08', '08:37 AM', 'PERSONAL BENEFICIARY', 'Children''s school expenses · Family Support', 'Transfer', 'Family support', -24500),
    (17, '2025-06-08', '03:12 PM', 'WATER & REFRESHMENTS', 'Drinking water and refreshments', 'Card', 'Food & feeding', -580),
    (18, '2025-06-09', '09:28 PM', 'DUTY-FREE CONVENIENCE', 'Late-shift snack and essentials', 'Card', 'Food & feeding', -1240),
    (19, '2025-06-10', '08:19 AM', 'HOUSEHOLD MAINTENANCE', 'Grocery contribution · Household Account', 'Transfer', 'Family support', -18000),
    (20, '2025-06-10', '09:54 AM', 'INSTALLATION SHUTTLE', 'Local shuttle fare', 'Travel', 'Transportation', -460),
    (21, '2025-06-11', '05:16 PM', 'COMMUNITY GROCERY MARKET', 'Groceries and household staples', 'Card', 'Food & feeding', -6900),
    (22, '2025-06-11', '06:03 PM', 'BASE PHARMACY', 'Over-the-counter pharmacy items', 'Card', 'Healthcare', -1850),
    (23, '2025-06-12', '09:06 AM', 'INTERNATIONAL CALLING', 'Prepaid international calling credit', 'Bills', 'Communication', -2350),
    (24, '2025-06-12', '04:58 PM', 'BARBER & GROOMING', 'Haircut and grooming service', 'Card', 'Personal expenses', -1800),
    (25, '2025-06-13', '07:44 AM', 'PARENTS MONTHLY SUPPORT', 'Monthly support · Family Support', 'Transfer', 'Family support', -22500),
    (26, '2025-06-13', '12:21 PM', 'BASE MESS HALL', 'Lunch meal', 'Card', 'Food & feeding', -1325),
    (27, '2025-06-14', '03:37 PM', 'EXCHANGE CLOTHING STORE', 'Uniform socks and personal clothing', 'Card', 'Personal expenses', -5690),
    (28, '2025-06-14', '07:08 PM', 'WATER & REFRESHMENTS', 'Bottled water after evening duty', 'Card', 'Food & feeding', -740),
    (29, '2025-06-15', '09:32 AM', 'PERSONAL SAVINGS TRANSFER', 'Monthly savings contribution', 'Transfer', 'Savings', -30000),
    (30, '2025-06-16', '08:48 AM', 'TRAVEL EXPENSE REIMBURSEMENT', 'Approved local travel reimbursement · simulated', 'Income', 'Other', 18635),
    (31, '2025-06-16', '12:06 PM', 'BASE DINING FACILITY', 'Lunch meal', 'Card', 'Food & feeding', -1550),
    (32, '2025-06-16', '05:27 PM', 'BASE COMMISSARY', 'Mid-month grocery run', 'Card', 'Food & feeding', -5200),
    (33, '2025-06-17', '10:39 AM', 'COMMUNITY CLINIC', 'Prescription co-payment', 'Bills', 'Healthcare', -1450),
    (34, '2025-06-17', '11:39 AM', 'HOUSEHOLD ACCOUNT', 'Household utility contribution · Family Support', 'Transfer', 'Family support', -12000),
    (35, '2025-06-18', '12:12 PM', 'MOBILE WALLET PAYMENT', 'Secure mobile wallet top-up', 'Card', 'Communication', -2700),
    (36, '2025-06-18', '01:17 PM', 'CAMP CAFETERIA', 'Dinner meal', 'Card', 'Food & feeding', -1480),
    (37, '2025-06-19', '11:26 AM', 'MERCHANT REFUND', 'Returned personal item · card refund', 'Card', 'Personal expenses', 2468),
    (38, '2025-06-19', '07:23 PM', 'LOCAL TAXI SERVICE', 'Ride to approved off-site appointment', 'Travel', 'Transportation', -2250),
    (39, '2025-06-20', '09:12 AM', 'FAMILY EMERGENCY FUND', 'Emergency family assistance · Family Support', 'Transfer', 'Family support', -27500),
    (40, '2025-06-20', '05:02 PM', 'COMMUNITY SUPERMARKET', 'Groceries and fresh produce', 'Card', 'Food & feeding', -8100),
    (41, '2025-06-21', '02:15 PM', 'ORBIT ATM WITHDRAWAL', 'Cash for approved local expenses', 'Card', 'Other', -10000),
    (42, '2025-06-21', '03:34 PM', 'BASE FOOD COURT', 'Meal and refreshments', 'Card', 'Food & feeding', -1790),
    (43, '2025-06-22', '08:06 AM', 'DEPLOYED INTERNET SERVICE', 'Monthly internet subscription', 'Bills', 'Communication', -5600),
    (44, '2025-06-22', '10:52 AM', 'BASE LAUNDRY SERVICE', 'Laundry service', 'Card', 'Personal expenses', -1950),
    (45, '2025-06-23', '01:31 PM', 'BASE PHARMACY', 'Prescription refill', 'Card', 'Healthcare', -980),
    (46, '2025-06-24', '08:42 AM', 'FAMILY MEDICAL ASSISTANCE', 'Family medical assistance · Family Support', 'Transfer', 'Family support', -6800),
    (47, '2025-06-24', '07:16 PM', 'CAMP MEAL DELIVERY', 'Dinner delivery during extended duty', 'Card', 'Food & feeding', -2240),
    (48, '2025-06-25', '03:08 PM', 'EXCHANGE PERSONAL SUPPLIES', 'Personal supplies and toiletries', 'Card', 'Personal expenses', -2135),
    (49, '2025-06-25', '06:48 PM', 'INSTALLATION SHUTTLE', 'Evening shuttle fare', 'Travel', 'Transportation', -560),
    (50, '2025-06-26', '09:19 AM', 'FAMILY SUPPORT TRANSFER', 'Additional household contribution · Family Support', 'Transfer', 'Family support', -9000),
    (51, '2025-06-26', '05:33 PM', 'BASE COMMISSARY', 'Groceries and snacks', 'Card', 'Food & feeding', -4850),
    (52, '2025-06-27', '12:00 AM', 'ORBIT ACCOUNT SERVICE CHARGE', 'Monthly account service charge', 'Bills', 'Other', -350),
    (53, '2025-06-27', '08:57 PM', 'INTERNATIONAL DATA ADD-ON', 'One-time mobile data renewal', 'Bills', 'Communication', -1800),
    (54, '2025-06-28', '12:41 PM', 'BASE DINING FACILITY', 'Lunch meal and drink', 'Card', 'Food & feeding', -1680),
    (55, '2025-06-28', '04:23 PM', 'COMMUNITY GROCERY MARKET', 'Weekend groceries', 'Card', 'Food & feeding', -6110),
    (56, '2025-06-29', '10:38 AM', 'BARBER & GROOMING', 'End-of-month haircut', 'Card', 'Personal expenses', -1600),
    (57, '2025-06-29', '12:26 PM', 'HOUSEHOLD ACCOUNT', 'End-of-month family support · Family Support', 'Transfer', 'Family support', -15000),
    (58, '2025-06-30', '09:49 AM', 'BASE COMMISSARY', 'Final grocery and household essentials', 'Card', 'Food & feeding', -4350),
    (59, '2025-06-30', '01:02 PM', 'PERSONAL SAVINGS TRANSFER', 'End-of-month savings contribution', 'Transfer', 'Savings', -25000),
    (60, '2025-06-30', '05:16 PM', 'EXCHANGE PERSONAL STORE', 'End-of-month personal purchase', 'Card', 'Personal expenses', -2975);

  select
    coalesce(sum(amount_cents) filter (where amount_cents > 0), 0),
    coalesce(sum(-amount_cents) filter (where amount_cents < 0), 0),
    count(*)
    into v_credits_cents, v_debits_cents, v_new_count
    from pg_temp.orbit_june_2025_seed;

  v_closing_balance_cents := v_opening_balance_cents + v_credits_cents - v_debits_cents;
  if v_closing_balance_cents < 0 then
    raise exception 'The generated June statement would produce a negative closing balance.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
      from (
        select v_opening_balance_cents
          + sum(amount_cents) over (order by sequence_number) as running_balance_cents
          from pg_temp.orbit_june_2025_seed
      ) as running_balances
      where running_balance_cents < 0
  ) then
    raise exception 'The generated June statement would produce a negative running balance.'
      using errcode = '22023';
  end if;

  select count(*)
    into v_old_count
    from public.orbit_transactions
    where account_id = v_account.id and user_id = v_user_id;

  delete from public.orbit_transactions
    where account_id = v_account.id and user_id = v_user_id;

  insert into public.orbit_transactions (
    user_id, account_id, merchant, detail, category, spending_category,
    transaction_date, transaction_time, amount_cents, status
  )
  select
    v_user_id, v_account.id, seed.merchant, seed.detail, seed.category,
    seed.spending_category, seed.transaction_date, seed.transaction_time,
    seed.amount_cents, 'completed'
    from pg_temp.orbit_june_2025_seed as seed
    order by seed.sequence_number;

  update public.orbit_accounts
    set balance_cents = v_closing_balance_cents
    where id = v_account.id and user_id = v_user_id
    returning balance_cents into v_updated_balance_cents;

  select count(*),
         min(transaction_date),
         max(transaction_date),
         coalesce(sum(amount_cents) filter (where amount_cents > 0), 0),
         coalesce(sum(-amount_cents) filter (where amount_cents < 0), 0),
         count(distinct reference_id)
    into v_new_count, v_min_date, v_max_date,
         v_verified_credits_cents, v_verified_debits_cents, v_reference_count
    from public.orbit_transactions
    where account_id = v_account.id and user_id = v_user_id;

  if v_new_count <> 60
    or v_min_date <> date '2025-06-01'
    or v_max_date <> date '2025-06-30'
    or v_verified_credits_cents <> v_credits_cents
    or v_verified_debits_cents <> v_debits_cents
    or v_reference_count <> v_new_count
    or exists (
      select 1
        from public.orbit_transactions
        where account_id = v_account.id
          and user_id = v_user_id
          and (
            transaction_date < date '2025-06-01'
            or transaction_date > date '2025-06-30'
            or status <> 'completed'
          )
    )
    or v_updated_balance_cents <> v_closing_balance_cents then
    raise exception 'The June transaction replacement failed post-insert verification.'
      using errcode = '23514';
  end if;

  return jsonb_build_object(
    'service_id', 'BB-0436',
    'replaced_count', v_old_count,
    'inserted_count', v_new_count,
    'credits_cents', v_credits_cents,
    'debits_cents', v_debits_cents,
    'opening_balance_cents', v_opening_balance_cents,
    'closing_balance_cents', v_updated_balance_cents,
    'first_transaction_date', v_min_date,
    'last_transaction_date', v_max_date
  );
end;
$$;

revoke all on function public.replace_orbit_demo_june_2025() from public, anon, authenticated;
grant execute on function public.replace_orbit_demo_june_2025() to authenticated;
