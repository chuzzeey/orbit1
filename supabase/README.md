# Supabase Service ID sign-in

The login form accepts a Service ID and access code. The server maps the ID to an internal Supabase Auth email in the form:

`<lowercase-service-id>@service-id.orbit.invalid`

For example, `BB-0436` maps to `bb-0436@service-id.orbit.invalid`. This address is only an internal Auth identifier; it is never shown in the app or sent to the user.

This project uses provisioned accounts only. To add an account:

1. In Supabase Authentication, create a user with the mapped internal email and a six-digit access code.
2. Confirm the user in Supabase; the app does not send email.
3. Optionally add user metadata such as `{"display_name":"Anthony","service_id":"BB-0436"}` for the dashboard profile.

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` using `.env.example` as a template. The publishable key is intended for app use. Do not put a service-role key in the browser or commit it.

The `/signup` page is an access-request page; new users cannot self-register.

## Set up dashboard records

If the first financial-data migration has not been run yet, open [`migrations/20261204115200_user_financial_data.sql`](./migrations/20261204115200_user_financial_data.sql), copy the full SQL into the Supabase SQL Editor, and run it first. Then run [`migrations/20261204120500_private_admin_dashboard.sql`](./migrations/20261204120500_private_admin_dashboard.sql) and [`migrations/20261204125500_orbit_financial_realtime.sql`](./migrations/20261204125500_orbit_financial_realtime.sql) in the same editor. If both earlier migrations were already applied, run only the Realtime migration. It enables live customer balance and transaction updates after admin adjustments.

The customer dashboard loads balances and activity from these tables. Existing Auth users retain their seeded sample records; users created after the admin migration start with zero balances. Customer payment actions and admin adjustments update the account and transaction history through database functions. Full illustrative account numbers are stored in a separate table that has no customer read permissions; only the allowlisted admin RPC returns them. All records are illustrative and are not connected to real accounts, deposits, or payments.

The private operations page is at `/private-dashboard`. Sign in with the authorized email/password Supabase Auth account; the SQL migration restricts all admin data functions to `brandonb@mili.io`. The email is an allowlist identity, not a password. Do not put an admin password in source code or share it in chat.
