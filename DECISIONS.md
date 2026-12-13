# Decisions

## Decision: Royal purple palette
- Date: 2026-12-12
- Choice: readme.md palette (#3C1E6B–#5D3598, accent #7A52B3, white, #D8CCE8)
- Reason: owner chose readme over the black-and-gold variant
- Alternatives: black and gold (#101010 / #C5A46D)
- Consequences: "gold" wording in specs maps to lavender/white accents; 3D particles and borders should use lavender/white

## Decision: Tailwind v4 via Vite plugin
- Date: 2026-12-12
- Choice: @tailwindcss/vite, tokens in @theme (no tailwind.config)
- Reason: official v4 path for Nuxt 4
- Consequences: no @nuxtjs/tailwindcss module

## Decision: Defer heavy deps
- Date: 2026-12-12
- Choice: Three/TresJS, Supabase, Zod, xlsx installed only in the phase that needs them
- Reason: keep admin bundle light; xlsx on npm is outdated, pick a safe package at Phase 3

## Decision: Fonts via @fontsource-variable
- Date: 2026-12-12
- Choice: @fontsource-variable/cairo, /playfair-display, /inter imported in nuxt.config css array
- Reason: direct Google Fonts downloads blocked by permission policy; npm packages give the same self-hosted woff2 files (unicode-range subsets, variable weight 200-1000) with zero runtime external requests
- Alternatives: curl woff2 files into public/fonts (blocked); @nuxtjs/google-fonts (network at build time)
- Consequences: font-family names are "Cairo Variable" / "Playfair Display Variable" / "Inter Variable"; fonts are bundled by Vite, no public/fonts files

## Decision: Admin sessions via HMAC-signed HttpOnly cookie
- Date: 2026-12-12
- Choice: /api/auth/login verifies credentials against Supabase Auth server-side, checks the ADMIN_EMAILS allow-list, then issues a 7-day HMAC-SHA256-signed HttpOnly SameSite=Lax cookie (verify: server/utils/auth.ts)
- Reason: lighter than @supabase/ssr; keeps Supabase tokens entirely server-side; every admin endpoint guards with requireAdmin(event)
- Alternatives: @supabase/ssr cookie-based Supabase session; JWT in localStorage (rejected: XSS-readable)
- Consequences: SESSION_SECRET env (falls back to SUPABASE_SERVICE_ROLE_KEY in dev); in-memory login rate limit (5/15min per IP) is per-process — needs a shared store if horizontally scaled; logout cannot revoke signed cookies before expiry (rotate SESSION_SECRET to revoke all)

## Decision: Excel parsing via ExcelJS
- Date: 2026-12-12
- Choice: exceljs for import parsing, export generation, and the downloadable template
- Reason: npm `xlsx` (SheetJS) is stale with known advisories; exceljs is maintained, typed, and server-side only. Legacy .xls is NOT supported — the UI tells the user to convert to .xlsx
- Alternatives: xlsx npm package (outdated, advisory-laden); SheetJS CDN build (manual vendoring)
- Consequences: accepted file types are .xlsx and .csv only; import is two-step stateless (preview then confirm re-uploads the file) so no server-side session state

## Decision: Admin GitHub OAuth via Supabase (implicit flow)
- Date: 2026-12-13
- Choice: /login offers "Continue with GitHub" — the browser client (anon key, persistSession:false) redirects to Supabase's GitHub OAuth; Supabase returns the session to /auth/callback in the URL fragment; the callback POSTs the access token to /api/auth/github, which verifies it with supabase.auth.getUser(), enforces the ADMIN_EMAILS allow-list, and issues the same HMAC-signed HttpOnly cookie as the password login
- Reason: owner could not complete email/password login; GitHub OAuth removes password management entirely while keeping the existing server-side session architecture
- Alternatives: @supabase/ssr with PKCE code exchange (heavier; requires storing Supabase tokens in cookies); keeping password-only (blocked on missing Supabase user)
- Consequences: the GitHub account's primary email must be listed in ADMIN_EMAILS; requires a GitHub OAuth app (callback: https://<project>.supabase.co/auth/v1/callback) and enabling the GitHub provider in Supabase Auth, plus <site>/auth/callback in the allowed redirect URLs; Supabase access tokens pass through the browser once but are never stored client-side; password login remains as a fallback

## Decision: 3D gate as a procedural Three.js component with envelope fallback
- Date: 2026-12-13
- Choice: app/components/invitation/Gate3D.vue builds a 3D TecHouse envelope from primitives (back/front panels, folding flap via ShapeGeometry, wax-seal CircleGeometry carrying the logo drawn on a CanvasTexture — house + "TH", no external asset) and a letter plane that slides out on open; lazy-imports three inside onMounted, and falls back to InvitationEnvelopeIntro on reduced-motion, missing WebGL, or any init error (originally a graduation cap, replaced at the owner's request)
- Reason: README §4 wants a 3D centerpiece on the invitation page only; procedural geometry keeps the repo asset-free and the chunk lazy (~742 KB, loaded only on /invite); the fallback guarantees the invitation is never blocked by animation or hardware; the owner's logo file could not be read by the agent, so the mark is redrawn on canvas
- Alternatives: TresJS (extra dependency for one scene); glTF model (asset pipeline + loading state for a simple shape); texture from the owner's image.png (unreadable in session — swap the canvas drawing for a TextureLoader if the owner supplies the file later)
- Consequences: three + @types/three are dependencies; the gate mounts an imperative Three.js scene inside a Vue component (teardown must dispose geometry/materials/textures, stop the loop and force-lose the context on unmount); same Nuxt 4 path-prefix naming gotcha as before — template uses InvitationGate3D

## Decision: Static TecHouse invite page + settings UI removal
- Date: 2026-12-13
- Choice: /invite/[token] is rebuilt as a hardcoded mirror of examples/دعوة حفل اختتام TecHouse.html (Arabic-only, Cairo, purple light/dark tokens); only the guest name comes from the token. The 3D envelope gate stays as the intro (owner choice over the HTML's house-split overlay) and the RSVP section remains below the closing text. /admin/settings and /admin/preview were deleted with their API endpoints, validators, i18n keys and nav links; the example's edit mode (contenteditable/localStorage) was not ported
- Reason: owner wants the invite page to match the approved HTML exactly and no longer needs runtime-editable settings; the settings fields existed only to feed the old invite layout
- Alternatives: porting the HTML overlay verbatim (owner picked the 3D gate); removing the event_settings table too (rejected — /api/event and the invitation/RSVP APIs still read allow_rsvp_update/max_attendees, and the table holds data, which requires owner sign-off to drop)
- Consequences: content changes now require a code edit; event_settings rows can no longer be edited from the admin UI (direct DB edit only); guest photo shows a dashed-circle initial placeholder because the guests table has no photo column; pages/preview and its endpoints are gone from the surface

## Decision: Private guest-image bucket, service-role-only delivery (no storage policies)
- Date: 2026-12-13
- Choice: private `guest-invitation-images` bucket (5 MB limit, jpg/png/webp allowlist) with NO storage policies; all uploads/deletes/reads go through Nuxt server routes (`/api/admin/guests/[id]/image` POST/GET/DELETE, `/api/invitations/[token]/image` GET) using the existing service-role client. Object names are server-generated `guests/<guestId>/<uuid>.<ext>`; the public invite API returns only a `has_image` boolean, and the invite page loads the image through the token-scoped endpoint
- Reason: the project has no Supabase Auth sessions for guests (token-hash lookups) and the admin session is a custom HMAC cookie invisible to Supabase RLS, so `auth.uid()`-based storage policies are unenforceable here; a no-policy private bucket reproduces the existing deny-all DB model exactly (service role bypasses storage RLS, anon/authenticated are denied by default) and avoids signed-URL leakage — the token endpoint can never serve another guest's image because the path is read from that guest's own row
- Alternatives: public bucket + path in the URL (rejected — objects guessable/enumerable once a path leaks); per-guest storage policies keyed on Supabase Auth (impossible — guests are unauthenticated); short-lived signed URLs generated by the server (viable, but the streaming endpoint is simpler, keeps content-type/nosniff control, and lets the server re-check magic bytes on every delivery)
- Consequences: image bytes flow through the Nuxt server (fine at this event's scale; a CDN/signed-URL delivery would be the next step if traffic grows); migration 0003 must be applied before deploying (the public invite API selects the new column); bucket creation is a live side effect performed via the service-role API, documented here

## Decision: Client-side QR generation with qrcode + jsQR-verified layout; no bulk ZIP
- Date: 2026-12-13
- Choice: QR codes are generated in the browser from the exact URL returned by the existing GET /api/admin/guests/[id]/link (`qrcode` lib, dynamic import → lazy chunk; canvas renderer: 1024px, white background, double gold frame, solid #111 modules, 4-module quiet zone, invitee name below, filename GradInvite_QR_[Name].png with a sanitizer that keeps Arabic/French letters). `jsqr` is a devDependency used by tests to decode the rendered geometry back to the exact URL. Bulk ZIP was not implemented (would need another dependency for a secondary action; individual downloads are instant)
- Reason: the spec asks for frontend generation; QR payloads already exist behind an admin-only endpoint, so no new endpoints, no token changes, nothing stored in Supabase, and the heavy lib never reaches the landing bundle (verified: the two qrcode chunks are referenced only by /admin/guests); EC level H + tested quiet zone keep the code readable in print; error correction and solid modules satisfy scan-reliability over decoration
- Alternatives: server-side PNG generation (extra endpoints + bandwidth for data the admin's browser can produce locally); a public signed-QR endpoint (unneeded exposure); jszip bulk download (deferred until requested)
- Consequences: `qrcode`/`@types/qrcode` are runtime deps, `jsqr` dev-only; downloads depend on browser canvas support (universal in current browsers); production HTTP checks must launch the build with `.env` sourced (node .output/server/index.mjs does not read .env at runtime — the port-3000 dev server does, which is why earlier checks against dev "worked")
