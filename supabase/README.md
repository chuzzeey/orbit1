# Supabase Service ID sign-in

The login form accepts a Service ID and access code. The server maps the ID to an internal Supabase Auth email in the form:

`<lowercase-service-id>@service-id.orbit.invalid`

For example, `BB-0436` maps to `bb-0436@service-id.orbit.invalid`. This address is only an internal Auth identifier; it is never shown in the app or sent to the user.

This project uses provisioned accounts only. To add an account:

1. In Supabase Authentication, create a user with the mapped internal email and a six-digit access code.
2. Confirm the user in Supabase; the app does not send email.
3. Optionally add user metadata such as `{"display_name":"Anthony","service_id":"BB-0436"}` for the dashboard profile.

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` using `.env.example` as a template. The publishable key is intended for app use. Do not put a service-role key in the browser or commit it.

Set `ORBIT_CARD_CONTROL_PIN` only as a private server environment variable to enable the illustrative card-lock PIN prompt. Do not prefix it with `NEXT_PUBLIC_` or commit its value. This PIN only gates the card illustration; it does not secure or control a real payment card.

The `/signup` page is an access-request page; new users cannot self-register.

## Set up dashboard records

If the first financial-data migration has not been run yet, open [`migrations/20261204115200_user_financial_data.sql`](./migrations/20261204115200_user_financial_data.sql), copy the full SQL into the Supabase SQL Editor, and run it first. Then run [`migrations/20261204120500_private_admin_dashboard.sql`](./migrations/20261204120500_private_admin_dashboard.sql), [`migrations/20261204125500_orbit_financial_realtime.sql`](./migrations/20261204125500_orbit_financial_realtime.sql), and [`migrations/20261204133000_orbit_transaction_receipts.sql`](./migrations/20261204133000_orbit_transaction_receipts.sql). If the earlier migrations are already applied, run any remaining migrations in timestamp order.

To persist profile information and profile photos, run [`migrations/20261204192500_orbit_personal_profiles.sql`](./migrations/20261204192500_orbit_personal_profiles.sql) in the same project's Supabase SQL Editor after the financial-data setup migration. It creates `orbit_personal_profiles` with row-level security so authenticated users can only read or change their own details, backfills a display name for existing Auth users, and creates a private `orbit-profile-photos` Storage bucket with per-user access policies. Photos are resized to JPEG and uploaded to a user-specific object path; they are served using expiring signed URLs. The migration is safe to run again.

The customer dashboard loads balances and activity from these tables. Existing Auth users retain their seeded sample records; users created after the admin migration start with zero balances. Customer payment actions and admin adjustments update the account and transaction history through database functions. Transaction receipt references are generated from each persisted transaction UUID and remain stable; statuses are stored in the transaction row. Receipt details only use data present in those records and the linked account. Every receipt is marked as simulated activity and does not confirm a real payment or settlement. Full illustrative account numbers are stored in a separate table that has no customer read permissions; only the allowlisted admin RPC returns them. Simulated account records are not connected to real accounts, deposits, or payments. Profile information is user-provided data stored in the user's Supabase project; this demo is not designed for real identity data, so use fictional information only.

The private operations page is at `/private-dashboard`. Sign in with the authorized email/password Supabase Auth account; the SQL migration restricts all admin data functions to `brandonb@mili.io`. The email is an allowlist identity, not a password. Do not put an admin password in source code or share it in chat.

## Simulated Aug 2025–Nov 2026 activity

After the four setup migrations above and the June statement migration have been applied, run [`migrations/20261204150000_orbit_aug2025_nov2026_demo_history.sql`](./migrations/20261204150000_orbit_aug2025_nov2026_demo_history.sql) in the same Supabase project's SQL Editor. Then, as the authorized administrator, open `/private-dashboard`, select Service ID `BB-0436`, expand Transaction history, and choose **Replace with Aug 2025–Nov 2026 history**.

The admin-only database function atomically replaces only that Service ID's checking and savings transactions, maintains the existing account and card records, and updates the two account balances. It can be safely retried, uses integer cents and database-generated unique references, and verifies transaction dates, statuses, monthly simulated payroll, row counts, credits, debits, running balances, and closing balances before commit. Any failure rolls the entire replacement back. It removes the previous June-only replacement function so it cannot be accidentally run again.

The generated history contains 343 checking transactions and 16 paired savings credits, from Aug 1, 2025 through Nov 30, 2026. Checking opens at $4,267.53 and closes at $34,213.87; savings opens at $1,359.76 and closes at $80,125.13. The dashboard statement defaults to the latest available month, while the checking transaction history shows the full replacement period. All balances, summaries, and receipts use persisted Supabase records. These are simulated records, not official military or government-issued documents.

## Correct the BB-0436 savings balance

To set the existing BB-0436 savings balance to $802,125.13 without adding or changing any transactions, run [`migrations/20261204183000_orbit_demo_savings_balance_correction.sql`](./migrations/20261204183000_orbit_demo_savings_balance_correction.sql) in the same Supabase SQL Editor. Then open `/private-dashboard`, select Service ID `BB-0436`, expand Transaction history, and choose **Set savings to $802,125.13**. The admin-only function validates the existing history and updates only the savings account balance; checking and transaction rows remain unchanged. The new savings opening balance is $723,359.76, which reconciles with the existing $78,765.37 in credits and no debits.
