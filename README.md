# VultusGo — 3D Interactive Residences

A Vite, React and Three.js real-estate showroom with a full-stack property-management foundation. The existing 72-flat tower remains a conceptual demo; administrators can create additional apartment, tower and villa projects, edit reusable 3D scenes, import shared GLB goods and publish buyer-facing 3D experiences. Buyer accounts can save published properties and send site-visit inquiries. This is a fictional development and not a registered or surveyed property.

## Quick start

Use Node.js 20.19+ or 22 LTS and npm. Open the `vultusgo` directory in your terminal.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). Run `npm run build` to produce `dist/`, and `npm run preview` to preview that static build. `npm test` runs the dependency-free logic tests using Node's built-in runner. This does not require downloading the npm dependencies.

## Deployment

- Vercel: use `npm run build`; Vercel serves the Vite SPA and the `api/` Node serverless functions. `vercel.json` includes `/admin` and `/account` SPA rewrites.
- Static-only hosts can serve the demo showroom, but they do not run the backend API routes.

The npm registry must be reachable for the first dependency installation. See `QA.md` for checks that remain outstanding and `BACKEND_SETUP.md` to configure the database and secure API. The public property carousel, buyer account route, admin route, 3D scene editor, shared goods library and live inquiry inbox are connected to the API. The original 72-flat sample inventory and its demo leads remain localStorage demonstration data.

## Architecture and controls

| Stage | Experience | Controls |
|---|---|---|
| Building | Ground podium, covered parking, lobby, eight residential floors, landscaped grounds, pool, rooftop solar panels, water tank and terrace seating | Orbit, pan, zoom; floor hover and click; floor rail; day/sunset/night |
| Floor | Nine separately furnished flats, three lift representations, central corridor, availability badges and perimeter highlight | Click a flat; filter by floor, facing, BHK, status and budget |
| Residence | Isolated dollhouse of a selected 1, 2 or 3 BHK flat | Rotate, zoom, furnished/bare-shell toggle, material presets, dimension labels, cost sheet, walkthrough |
| Walkthrough | Eye-level interior with procedural furnishings and clickable doors | Drag to look, WASD/arrows, touch directional pad, room jump buttons, lights, ceiling fans, return to dollhouse |

Stage transitions use smooth interpolation. Upper exterior floors are lifted, scaled and faded out to expose the selected floor; the other flat layouts fade as the selected unit is extracted. Indoor movement checks wall segments and closed doorway boundaries. Room jumps are deliberate camera transfers, not collision-constrained walking routes. Furniture itself does not participate in collision detection.

### Model design

The 72 units comprise 24 each of 1, 2 and 3 BHK, with three of each type on every residential floor. All units use independently generated plans derived from their configuration, with approximate proportions. Model units are metres. The commercial area figures are nominal demonstration data, not surveyed measurements. Building plans, balconies, corridors and fixtures are conceptual and have not been reviewed for planning, structural, fire or building code compliance.

The procedural model includes instanced concrete, glass, timber louvers, window bands, landscaped podium, vehicles, furniture, rounded upholstery, kitchen cabinet fronts, countertops, sink and tap, stove and hood, refrigerator, microwave, beds and bedding, wardrobes, mirrors, desks and chairs, curtains, bathroom fittings, balcony furniture, fans, lights and television screen. Canvas textures include marble, oak, granite, textiles, tile, plaster, glass, brushed metal, grass and an emissive television interface. PBR materials use roughness, metalness and selected bump maps. Environmental reflection lighting is generated in Three.js. Performance measures include instancing, shared geometry/materials, bounded pixel ratio and mostly static shadow updates. Actual frame rate depends on the user's GPU, browser and display resolution; no 60 FPS guarantee is made.

## Business functionality

- Live unit filters with minimum/maximum budgets and colour-coded status overlays.
- Itemised cost sheets in INR and browser Print / Save PDF.
- Reducing-balance EMI calculator, down payment/rate/tenure controls and Recharts donut chart.
- Shortlist up to three units and compare specifications, costs and indicative EMI.
- Site visit and hold requests with local confirmation reference, printable pass and instant lead visibility in Builder Admin.
- Admin inventory status and base price changes update the storefront, badges and analytics immediately. Price edits commit on Enter or blur. Lead status changes are independent of unit status: review and update inventory explicitly when accepting a booking.
- Recharts inventory and revenue pipeline charts.
- Reset Demo Data restores the seed inventory, lead examples, preferences and shortlist. Persistent browser state includes inventory, leads, shortlist, login simulation, filters, current drill-down stage, atmosphere, finish, furnishing and light/fan preferences. Modal visibility, animation state and exact camera orbit coordinates are transient. Open tabs receive browser storage events for updates; this is not multi-user or multi-device synchronisation.

## Backend and account access

- `/` — public 3D showroom and property collection.
- `/account` — buyer registration/sign-in, saved properties and sign-out.
- `/admin` — private administrator sign-in, property projects, 3D editor, shared GLB library and live inquiries.
- Buyers can browse without signing in, save favourites after sign-in and submit inquiries. Buyer accounts cannot create properties or upload models.
- Only administrators can create, edit, publish and archive properties. The editor supports floors, flats, room templates, flat duplication/copy-to-floor, rotation, reusable furniture, imported GLB goods, and configurable surrounding roads, paths, grass, trees, water and lights.

See `BACKEND_SETUP.md` and `.env.example`. The current Vercel project has no Supabase environment variables configured yet, so backend APIs are not live until the database is provisioned, `database/schema.sql` is applied and the four server-only environment variables are added.

## Commercial assumptions

All prices, example customer names, availability, location, and RERA identifier are fictional. The cost sheet uses illustrative 5% GST on base plus floor premium and parking, and illustrative 6% stamp duty on that same amount. Actual taxes, registration fees and taxable bases depend on property type, location, transaction details and applicable law. No registration or tax status is represented. No payment or legally binding reservation is created; a hold submission is only a request. EMI calculations are illustrative, fixed-rate reducing-balance estimates, excluding lender fees.

## Project files

```text
vultusgo/
  public/mark.svg
  src/
    main.jsx       Public showroom, account/admin routes and buyer experience
    SceneStudio.jsx Admin 3D editor and reusable asset placement
    sceneSchema.js Building, room and goods starter templates
    PropertyShowcase.jsx Public property carousel and 3D viewer
    PropertyManager.jsx Admin project manager
    AccountPortal.jsx Buyer saved-property account
    AdminInquiryManager.jsx Live admin inquiry inbox
    Scene.jsx      WebGL lifecycle, scene, lighting, picking, camera, movement
    models.js      Tower, grounds, cutaway, rooms, furnishings, instancing
    materials.js   Procedural Canvas maps and PBR materials
    data.js        Inventory, price/EMI, layouts, persistence, collision
    styles.css     Tailwind directives, responsive HUD and print styles
  tests/data.test.js
  index.html
  package.json
  vite.config.js
  tailwind.config.js
  postcss.config.js
  vercel.json
  netlify.toml
  .gitignore
  README.md
  QA.md
```
