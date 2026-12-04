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
