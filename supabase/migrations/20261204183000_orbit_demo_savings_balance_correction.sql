create or replace function public.correct_orbit_demo_savings_balance()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_user_match_count integer;
  v_checking public.orbit_accounts%rowtype;
  v_savings public.orbit_accounts%rowtype;
  v_checking_count integer;
  v_savings_count integer;
  v_checking_min_date date;
  v_checking_max_date date;
  v_savings_min_date date;
  v_savings_max_date date;
  v_checking_credits_cents bigint;
  v_checking_debits_cents bigint;
  v_savings_credits_cents bigint;
  v_savings_debits_cents bigint;
  v_checking_reference_count integer;
  v_savings_reference_count integer;
  v_checking_noncompleted_count integer;
  v_savings_noncompleted_count integer;
  v_savings_opening_balance_cents bigint;
begin
  perform public.require_orbit_admin();

  select count(*)
    into v_user_match_count
    from auth.users as auth_user
    where lower(coalesce(
      nullif(btrim(auth_user.raw_user_meta_data ->> 'service_id'), ''),
      split_part(auth_user.email, '@', 1)
    )) = 'bb-0436'
      and (
        auth_user.email ilike '%@service-id.orbit.invalid'
        or nullif(btrim(auth_user.raw_user_meta_data ->> 'service_id'), '') is not null
      );

  if v_user_match_count <> 1 then
    raise exception 'Expected exactly one existing account for Service ID BB-0436; found %.', v_user_match_count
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
    into v_checking
    from public.orbit_accounts
    where user_id = v_user_id and account_type = 'checking'
    for update;

  if not found or v_checking.balance_cents <> 3421387 then
    raise exception 'The checking balance changed; no savings correction was applied.'
      using errcode = '40001';
  end if;

  select *
    into v_savings
    from public.orbit_accounts
    where user_id = v_user_id and account_type = 'savings'
    for update;

  if not found or v_savings.balance_cents not in (8012513, 80212513) then
    raise exception 'The savings balance changed; no correction was applied.'
      using errcode = '40001';
  end if;

  select
    count(*),
    min(transaction_date),
    max(transaction_date),
    coalesce(sum(amount_cents) filter (where amount_cents > 0), 0),
    coalesce(sum(-amount_cents) filter (where amount_cents < 0), 0),
    count(distinct reference_id),
    count(*) filter (where status <> 'completed')
    into v_checking_count, v_checking_min_date, v_checking_max_date,
         v_checking_credits_cents, v_checking_debits_cents,
         v_checking_reference_count, v_checking_noncompleted_count
    from public.orbit_transactions
    where user_id = v_user_id and account_id = v_checking.id;

  if v_checking_count <> 343
    or v_checking_min_date <> date '2025-08-01'
    or v_checking_max_date <> date '2026-11-30'
    or v_checking_credits_cents <> 15822275
    or v_checking_debits_cents <> 12827641
    or v_checking_reference_count <> v_checking_count
    or v_checking_noncompleted_count <> 0 then
    raise exception 'The checking history no longer matches the verified demo data; no correction was applied.'
      using errcode = '23514';
  end if;

  select
    count(*),
    min(transaction_date),
    max(transaction_date),
    coalesce(sum(amount_cents) filter (where amount_cents > 0), 0),
    coalesce(sum(-amount_cents) filter (where amount_cents < 0), 0),
    count(distinct reference_id),
    count(*) filter (where status <> 'completed')
    into v_savings_count, v_savings_min_date, v_savings_max_date,
         v_savings_credits_cents, v_savings_debits_cents,
         v_savings_reference_count, v_savings_noncompleted_count
    from public.orbit_transactions
    where user_id = v_user_id and account_id = v_savings.id;

  v_savings_opening_balance_cents := 80212513
    - v_savings_credits_cents + v_savings_debits_cents;

  if v_savings_count <> 16
    or v_savings_min_date <> date '2025-08-28'
    or v_savings_max_date <> date '2026-11-28'
    or v_savings_credits_cents <> 7876537
    or v_savings_debits_cents <> 0
    or v_savings_reference_count <> v_savings_count
    or v_savings_noncompleted_count <> 0
    or v_savings_opening_balance_cents <> 72335976 then
    raise exception 'The savings history no longer matches the verified demo data; no correction was applied.'
      using errcode = '23514';
  end if;

  if v_savings.balance_cents <> 80212513 then
    update public.orbit_accounts
      set balance_cents = 80212513
      where id = v_savings.id and user_id = v_user_id
        and balance_cents = 8012513;

    if not found then
      raise exception 'The savings balance changed during correction; no update was applied.'
        using errcode = '40001';
    end if;
  end if;

  return jsonb_build_object(
    'service_id', 'BB-0436',
    'checking_balance_cents', v_checking.balance_cents,
    'savings_balance_cents', 80212513,
    'savings_opening_balance_cents', v_savings_opening_balance_cents,
    'savings_credits_cents', v_savings_credits_cents,
    'savings_debits_cents', v_savings_debits_cents,
    'checking_transaction_count', v_checking_count,
    'savings_transaction_count', v_savings_count,
    'transaction_rows_changed', false,
    'combined_closing_balance_cents', v_checking.balance_cents + 80212513
  );
end;
$$;

revoke all on function public.correct_orbit_demo_savings_balance() from public, anon, authenticated;
grant execute on function public.correct_orbit_demo_savings_balance() to authenticated;

drop function if exists public.replace_orbit_demo_aug2025_nov2026();
