# Backend setup — MongoDB Atlas + Render

The production API is a Node.js HTTP server on Render and MongoDB Atlas is the primary database. No Supabase credentials or SQL schema are required.

## Render environment variables
- `MONGODB_URI`: MongoDB Atlas connection string. Keep it server-side and never commit it.
- `MONGODB_DB`: database name (default: `vultusgo_residences`).
- `SESSION_SECRET`: random secret of at least 32 characters.
- `ADMIN_BOOTSTRAP_TOKEN`: one-time secret used to create the first administrator.

The server creates the required collections and indexes automatically. Collections: users, properties, inquiries, favorites, asset_library, layout_templates, and GridFS model storage.

## First administrator
After the service is live, send a POST to `/api/auth/bootstrap-admin` with JSON `{"email":"...","password":"..." }` and header `x-admin-bootstrap-token: <ADMIN_BOOTSTRAP_TOKEN>`. Remove `ADMIN_BOOTSTRAP_TOKEN` from Render after creating the administrator.

## 3D model storage
GLB models (up to 50 MB in the UI) are stored in MongoDB GridFS. The API issues short-lived signed upload URLs to administrators and streams public model reads through `/api/assets/files/:id`.

## Deployment
Build command: `npm install && npm run build`
Start command: `npm start`
Health check: `/healthz`
Bind to `0.0.0.0` and the Render-provided `PORT`.

## Migration note
The old Supabase database is not automatically copied. Export/import existing Supabase records separately if there is production data to preserve. The former Supabase storage bucket must also be migrated separately; newly uploaded models use MongoDB GridFS.
