# VultusGo — verification and acceptance checklist

## Checks performed

- GitHub Actions run #12 on commit `0c5859c4301202efc98aea62c0965f4161f9d3a0` completed successfully: `npm ci`, `npm test` and `npm run build` all passed.\n- The Vercel production deployment still points to the earlier commit `c0941aed7ba04f3b5883d2ab98fe33735fd21802`; a new Vercel deployment could not be created because its daily deployment API quota was exhausted.
- Vite transformed 1,957 modules and emitted separate chunks for the original 3D scene, property showcase, scene editor, buyer account and admin inquiry inbox.
- The build reports a remaining chunk-size warning: the Three.js/OrbitControls chunk is about 539 kB minified (about 135 kB gzip) and the app entry chunk is about 605 kB minified (about 168 kB gzip).
- The original dependency-free data tests were previously reported as 11/11 passing. They do not cover the new database APIs or visual editor.
- The repository now includes dedicated `/admin` and `/account` routes, public property carousel/viewer with floor/flat/room selection, administrator scene editor, shared custom and GLB goods library, reusable flat/villa templates, buyer favourites and buyer enquiry history.

## Not yet verified

- The Vercel project currently has no environment variables configured. Supabase database/storage operations, registration, login, publishing, favourites, inquiries and model uploads are therefore not live yet.
- `database/schema.sql` has not been applied to a Supabase project, and the one-time administrator has not been bootstrapped.
- No authenticated browser session, real Supabase request, storage upload, buyer inquiry, or administrator publish flow has been exercised.
- No full browser/WebGL interaction, mobile device test, accessibility audit or frame-rate profiling has been performed. A successful Vercel build verifies compilation and deployment, not the visual correctness of every 3D interaction.
- The current production deployment was built from the latest code at the time of the check. Later documentation-only commits may trigger a fresh deployment.

## Browser acceptance checklist (run after npm install)

1. Run `npm run build`, then `npm run preview`. Verify the console has no uncaught errors and the renderer shows the building. Confirm no model, image, API or texture network errors.
2. Check the tower has 8 residential floors plus ground and roof. Verify ground amenities and rooftop features. Drag, pan, scroll and use day/sunset/night. Hover each floor and confirm counts sum to nine.
3. Select floors 1, 4 and 8; check the upper floors lift/fade and nine flats are revealed. Verify exactly three of each BHK and central corridor. Change all five filters and check list and highlights.
4. Select one flat of each configuration. Inspect bedrooms, kitchen, bathroom, balcony and living furniture. Test bare-shell and furnished, three finish presets, dimension labels and back/reset buttons.
5. Enter the walkthrough for all three configurations. Test 1.6m camera height, drag look, WASD, arrows, touch pad, room jump pills, closed-door collision and clicking doors. Toggle lamps and fan. Room jumps intentionally transfer through space; furniture collision is not implemented.
6. Select a residence, inspect the INR breakdown and Print / Save PDF. Check the RERA and tax assumptions are visibly illustrative. Use EMI sliders and verify totals update. Shortlist three units, confirm a fourth is rejected, compare and remove units.
7. Submit a site visit with a valid date and a hold request for an available unit. Print the confirmation pass. Verify both leads in Builder Admin, change statuses and check that the lead status persists.
8. In Admin change a unit's status and base price, then leave Admin. Check filters, counts, floor badges, detail drawer and cost sheet. Verify charts update. Refresh and confirm changes, selected residence, shortlist and settings persist.
9. Open the same origin in a second tab and update inventory. Confirm storage-event synchronization. Reset demo data and verify initial counts, prices and demo leads are restored.
10. Test Chrome/Edge, Firefox and Safari where available, and a touch device around 390px width. Check bottom sheets, keyboard focus, dialog closing, fullscreen, print margins and touch movement. Test a WebGL-disabled device to ensure unit browsing and sales UI remain usable.
11. Measure real frame rate and frame times on target hardware with browser performance tools. If needed, reduce pixel ratio and shadow resolution in Scene.jsx. Do not advertise 60 FPS until measured.

## Known scope choices

- The original 72-flat tower, its sample prices and demo leads remain conceptual/localStorage demonstration data. They are separate from the new database-backed property catalogue.
- The new 3D editor stores procedural building/floor/flat/room layouts, reusable goods, rotations, placements and site environment settings. Admins can save flat/villa and room templates for reuse across properties. Imported GLB goods are stored in the shared admin asset library and can be reused in property scenes.
- The property viewer is procedural Three.js geometry and GLB goods, not a full BIM/CAD authoring suite. Structural engineering, surveyed measurements, building-code validation, automatic floor-plan drafting and professional photorealistic rendering are not implemented.
- Room and flat movement is currently controlled through position fields and directional controls; freehand drag-and-drop transform handles are not yet implemented.
- Roads, pathways, ground, trees, water and street lights are generated procedurally from editor settings. Detailed road spline drawing, terrain sculpting and editable landscape meshes remain future enhancements.
- Payment processing, legal property verification, email verification, password reset, rate limiting/CAPTCHA, audit logging and automated backup/restore are not implemented.
- Browser Print / Save PDF is used rather than a separate PDF generation backend. All original demo commercial/legal data remains fictional and illustrative.

## Full-stack foundation added

- Buyer registration and sign-in use server-side password hashing and signed HttpOnly sessions.
- Buyer role is assigned by the server; buyers cannot create, publish, edit or delete properties and have no asset-upload endpoint.
- Administrator bootstrap is protected by `ADMIN_BOOTSTRAP_TOKEN`; remove that environment variable after creating the first administrator.
- Supabase tables and row-level security are defined in `database/schema.sql`; Vercel API configuration is documented in `BACKEND_SETUP.md`.
- These APIs have not yet been exercised against a configured Supabase project. The Vercel project has zero environment variables configured and still serves the earlier deployment; the current code has passed GitHub Actions build/tests but has not yet been verified on a new Vercel deployment. Do not represent the backend as production-verified.
