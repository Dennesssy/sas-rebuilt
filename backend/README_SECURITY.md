## Security & Secrets

Important environment variables and operational notes.

- LICENSE_ENC_KEY: 32-byte random secret used to encrypt license numbers with AES-256-GCM. This must be set in production; the server will not start without this env var.
- SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY: Required if you enable Supabase as DB provider and Supabase Auth.
- TRUST_PROXY: If your app is behind a proxy (e.g., Cloudflare), set TRUST_PROXY=true to allow correct secure cookie handling.
- USE_REFRESH_COOKIE: When true (recommended in production), the server will set a secure httpOnly cookie for refresh/token usage.
- USE_SUPABASE_AUTH: When true the middleware attempts to verify tokens with Supabase rather than the local JWT logic.

Rotate sensitive keys (SUPABASE_SERVICE_ROLE_KEY) using the `backend/scripts/rotate-supabase-key.sh` script which contains manual instructions.
