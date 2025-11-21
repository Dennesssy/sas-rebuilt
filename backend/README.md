# SAS Rebuilt Backend

This backend supports both SQLite (local dev) and Supabase (Postgres) providers.

Environment variables (see `.env.example`):
- `DB_PROVIDER`: `sqlite` or `supabase`
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (if using `supabase`)
- `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (optional for dev)

Quick start:

```bash
# install deps
cd sas-rebuilt/backend
npm install

# local dev (sqlite - default)
npm run seed:admin
npm run dev

# To use Supabase, set DB_PROVIDER=supabase and add SUPABASE_* env vars
# then migrate sqlite data and seed admin
npm run migrate:sqlite->supabase
npm run seed:admin
npm start
```

Directory cap & agents
----------------------
Migration to Supabase
---------------------
1. Create a Supabase project and obtain `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
2. Run the SQL in `migrations/001_schema.sql` in Supabase SQL editor or via the Supabase CLI.
3. Set local env vars `DB_PROVIDER=supabase` and `SUPABASE_*` values in your `.env`.
4. Migrate existing SQLite content into Supabase with:

```bash
cd sas-rebuilt/backend
npm run migrate:sqlite->supabase
```

5. Seed admin and run `npm run dev` or `npm start`.

The platform allows configuring a cap on the number of agents listed in the public directory. By default this cap is 2000, but you can override it with the environment variable `DIRECTORY_CAP`. When the cap is reached, attempts to create new users with role `agent` will return an HTTP 403 error.


Note on Git: This project already contains a top-level `.git/` repo. Avoid creating a nested git repository inside `sas-rebuilt/`; instead keep a single repo at the workspace root to simplify CI and deployments. If you want to split into multiple repos, consider moving `sas-rebuilt` into a new repository and keeping cross-repo references minimal.
