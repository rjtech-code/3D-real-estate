# VultusGo backend setup

The existing Vite/Three.js showroom remains the public experience. The backend foundation adds server-side buyer accounts, admin-only property publishing, buyer favourites and property inquiries. Visitors can browse published properties without an account. Buyers cannot create properties or upload models/assets.

## 1. Create the database

Create a Supabase project, open SQL Editor and run `database/schema.sql`.

## 2. Configure Vercel environment variables

Set these for Production and Preview:

- `SUPABASE_URL`: project URL, e.g. `https://PROJECT.supabase.co`
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service-role key (server only; never use a `VITE_` prefix)
- `SESSION_SECRET`: random secret with at least 32 characters
- `ADMIN_BOOTSTRAP_TOKEN`: one-time secret used to create the first administrator

Do not commit real secrets. Rotate the bootstrap token after creating the first admin.

## 3. Create the first administrator

After deployment, send one POST request to `/api/auth/bootstrap-admin` with JSON `{ "email": "your-admin-email", "password": "a-long-unique-password" }` and header `x-admin-bootstrap-token: YOUR_ADMIN_BOOTSTRAP_TOKEN`.

The endpoint creates or promotes that email to the admin role and signs in the browser. Remove `ADMIN_BOOTSTRAP_TOKEN` from Vercel after bootstrap. Do not use the old demo credentials from the frontend.

## API routes

- `POST /api/auth/register` — buyer registration; buyer role is assigned server-side.
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
- `POST /api/auth/bootstrap-admin` — one-time protected first-admin bootstrap.
- `GET /api/properties` — published catalogue for guests; admins receive drafts too.
- `POST /api/properties` — admin-only create.
- `GET/PATCH /api/properties/:id` — public published detail; admin edit/archive (records are not hard-deleted).
- `GET/POST/DELETE /api/favorites` — signed-in buyer favourites.
- `GET/PATCH /api/admin/inquiries` — administrator-only inquiry review and status updates.
- `POST /api/inquiries` — guest or signed-in buyer inquiry.

Property records reserve `specs`, `scene_config` and `media` as structured fields so the next editor integration can store building/floor/flat scene definitions and admin-managed model references. No buyer upload route exists. Admin-only model and media storage plus the visual building/room/environment editor are the next implementation phase.

## Important deployment notes

- This repository is still a Vite SPA. Deploy on Vercel with the existing build settings; the `api/` directory is deployed as Node serverless functions.
- For local API testing use `vercel dev`, not only `npm run dev` (Vite alone does not execute Vercel functions).
- The public React UI has not yet been wired to these endpoints. Until that integration is completed, the current showroom's demo localStorage flows remain demo-only and must not be treated as live customer records.
- Use Supabase server-side service role only. The API intentionally never accepts a role from buyer registration.
- Before production launch, add rate limiting / CAPTCHA to registration and inquiries, email verification and password reset, audit logs, backups, and a storage bucket with admin-only upload policies.
