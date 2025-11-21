Development notes
=================

To run the backend locally:

1. Install dependencies in `sas-rebuilt/backend`:

   npm ci

2. Start the server in development mode:

   npm run dev

Environment options:
- USE_SUPABASE_AUTH=true to enable Supabase token verification in auth middleware.
- USE_REFRESH_COOKIE=true to set tokens in httpOnly cookies.
- TRUST_PROXY=true to trust reverse proxy headers for secure cookies.

CI: `.github/workflows/ci.yml` runs tests and basic setup commands using the `sas-rebuilt/backend` working directory to avoid hardcoding repository root path.
Admin audit endpoint:
- `GET /api/admin/users/:id/details?reason=...` - Requires admin role and `admin_audit_enabled` setting to be true; returns decrypted license and creates an `audit_logs` entry. This endpoint is opt-in and requires a `reason` for compliance.

Repository maintenance:
- Protect `main` and `stage` branches by requiring CI check to pass and approvals in GitHub Branch Protection Settings.

Supabase migration:
- To enable Supabase and Supabase Auth in production, set the following env vars: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `USE_SUPABASE_AUTH=true`, and `USE_REFRESH_COOKIE=true`.
- Migrate SQLite data to Supabase with `npm run migrate:sqlite->supabase`. For creating corresponding Supabase Auth records, the migration will attempt to create users via `supabase.auth.admin.createUser` if local users contain a password.
- After migration, switch `DB_PROVIDER` to `supabase` (or ensure `SUPABASE_URL` present) and run the application pointing to Supabase.

Frontend & Exchange flow:
- When `USE_SUPABASE_AUTH=true`, frontends can call `POST /api/auth/supabase-exchange` with a Supabase `accessToken` to set a secure `sas_refresh` cookie on the server for API calls. This is used as a convenience when the client obtains a token via Supabase SDK.
- Make sure to expose `SUPABASE_ANON_KEY` through a `GET /api/config` endpoint for clients to initialize the Supabase JS client safely.
