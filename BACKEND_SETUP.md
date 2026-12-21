# VultusGo backend setup

The existing Vite/Three.js showroom remains the public experience. The backend foundation adds server-side buyer accounts, admin-only property publishing, buyer favourites and property inquiries. Visitors can browse published properties without an account. Buyers cannot create properties or upload models/assets.

## 1. Create the database

Create a Supabase project, open SQL Editor and run `database/schema.sql`.

## 2. Configure Vercel environment variables

The Vercel project currently has no backend environment variables configured. The frontend deploys, but database-backed registration, login, property publishing, favourites, inquiries and GLB uploads will return a configuration error until these values are added and the SQL schema is applied.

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
- `GET/POST /api/admin/assets` — administrator-only shared goods library for named procedural items and imported GLB models.
- `POST /api/admin/assets/sign` — administrator-only signed upload URL for GLB models.
- `GET/POST /api/admin/templates` — administrator-only reusable flat, villa and room templates.
- `GET/PATCH /api/properties/:id` — public published detail; admin edit/archive (records are not hard-deleted).
- `GET/POST/DELETE /api/favorites` — signed-in buyer favourites.
- `GET/PATCH /api/admin/inquiries` — administrator-only inquiry review and status updates.
- `GET /api/inquiries` — signed-in buyer's own enquiry history.\n- `POST /api/inquiries` — guest or signed-in buyer inquiry.

The administrator 3D editor stores building dimensions, floors, flats, room layouts, room and flat rotations, furniture placement, environment radius, roads, footpaths, trees, water features and street lights in `scene_config`. Flats can be duplicated, copied to another floor and saved as reusable templates across properties. Room layouts can also be saved and reused across properties. The reusable goods library includes built-in furniture, administrator-created named items (for example, custom sofas, pooja units or decor), plus admin-imported GLB models. Saved goods are shared across property scenes. Uploaded models are stored in the public-read `property-assets` bucket; only signed upload URLs issued to admins can write. Buyers have no upload route.

## Important deployment notes

- This repository is still a Vite SPA. Deploy on Vercel with the existing build settings; the `api/` directory is deployed as Node serverless functions.
- For local API testing use `vercel dev`, not only `npm run dev` (Vite alone does not execute Vercel functions).
- The public React UI now includes a published-property carousel, individual 3D scene viewer, buyer favourites and live site-visit inquiries. The original 72-flat showroom remains a separate conceptual demo with localStorage-based sample inventory.
- Use Supabase server-side service role only. The API intentionally never accepts a role from buyer registration.
- The `property-assets` bucket is public-read so published models can render for buyers; writes are only issued through the administrator-only signed-upload API. Never expose the Supabase service-role key in browser code.
- Before production launch, add rate limiting / CAPTCHA to registration and inquiries, email verification and password reset, audit logs, database backups, model moderation and a recovery process for orphaned uploads.
