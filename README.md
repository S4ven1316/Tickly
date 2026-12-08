# Tickly
Website

## Supabase setup

1. Run [`schema.sql`](./schema.sql) in the Supabase SQL Editor.
2. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` plus `VITE_SUPABASE_PUBLISHABLE_KEY` from **Project Settings → API** (legacy anon keys are also accepted). Never put a `service_role` key in the frontend.
3. Install dependencies with `pnpm install`, then start the app with `pnpm dev`.
4. In **Authentication → Providers**, enable Email. Configure the site URL and allowed redirect URLs for the local Vite origin and deployed app. If email confirmation is enabled, verify the address before logging in.
5. Supabase's built-in email sender has strict rate limits. If registration shows `email rate limit exceeded`, wait for the limit to reset or configure a custom SMTP provider under **Authentication → SMTP Settings**. Never place SMTP credentials in frontend code or `.env` variables prefixed with `VITE_`.

Guests continue to use browser storage. When an authenticated account has no saved tasks and Guest Mode contains user-created tasks, Tickly asks whether to migrate them.
