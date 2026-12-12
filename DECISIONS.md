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
