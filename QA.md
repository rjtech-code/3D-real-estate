# VultusGo — verification and acceptance checklist

## Checks performed in the authoring environment

- Node.js v22.16.0: JavaScript syntax checks for the data, model and material modules.
- TypeScript JavaScript/JSX parser (`tsc --allowJs --checkJs false --jsx react-jsx --noEmit --noResolve --skipLibCheck src/*.jsx src/*.js`): no reported syntax diagnostics. This is a parser check, not a type check or dependency-resolution/build check.
- `npm test`: 11/11 dependency-free tests passed. Checks cover 72 unique units, exact mix on each floor, itemised pricing, zero/positive-rate EMI, filters and counts, persistence/reset, plan bounds and bedroom counts, wall collision, non-overlapping rows, keyboard/touch movement, budget range and open/closed door passages.
- Offline npm install: failed with ENOTCACHED, because dependencies are not cached.
- Normal npm install: failed with EAI_AGAIN for registry.npmjs.org, because the environment could not resolve the npm registry.

## Not verified here

Dependency resolution, `npm run build`, a real browser/WebGL session, rendered model appearance, responsive layout, all browser interactions and frame-rate profiling were not executed. No screenshots, successful browser runs, compiled `dist` directory or 60 FPS benchmark have been fabricated. The package is a complete source implementation prepared for static deployment, but not certified production-ready until the checks below pass on a target device. Architectural realism is procedural and conceptual rather than a photorealistic scanned or professionally surveyed model.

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

- Geometry uses code-generated, textured, multi-part meshes, not external GLTF assets, professional BIM or photorealistic assets. Three BHK templates are reused across the inventory; exact room and facade dimensions are not certified.
- Wall and closed-door collision is implemented. Furniture collision and full physics are not implemented. Room jumps are intentional transfers.
- The original inventory, prices and sample leads remain demonstration data stored in browser localStorage. New server-side buyer/admin authentication and property/inquiry APIs are present, but the public multi-property 3D catalogue and admin visual editor are not yet integrated. Payment processing, legal property verification, email verification, password reset and rate limiting are not implemented.
- Browser Print / Save PDF is used rather than a separate PDF generation backend. All commercial and legal data is fictional and illustrative.


## Full-stack foundation added

- Buyer registration and sign-in use server-side password hashing and signed HttpOnly sessions.
- Buyer role is assigned by the server; buyers cannot create, publish, edit or delete properties and have no asset-upload endpoint.
- Administrator bootstrap is protected by `ADMIN_BOOTSTRAP_TOKEN`; remove that environment variable after creating the first administrator.
- Supabase tables and row-level security are defined in `database/schema.sql`; Vercel API configuration is documented in `BACKEND_SETUP.md`.
- These APIs have not yet been exercised against a configured Supabase project or a live Vercel deployment. Do not represent them as production-verified.
