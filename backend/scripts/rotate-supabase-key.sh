#!/usr/bin/env bash
set -euo pipefail

echo "Rotate SUPABASE_SERVICE_ROLE_KEY with the following steps:"
echo "1) Go to Supabase project > Settings > API and generate a new Service Role key."
echo "2) Update your platform secrets (e.g., GitHub Secrets SUPABASE_SERVICE_ROLE_KEY) with the new key."
echo "3) Update the running app's env vars and restart the service."
echo "4) Optionally, revoke the old key in Supabase."

exit 0
