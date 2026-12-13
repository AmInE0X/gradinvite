# Project State

## Last Updated
2026-12-13 04:20 (Africa/Algiers)

## Current Milestone
Invite page rebuilt as the static TecHouse اختتام invitation (hardcoded Arabic content, light/dark, 3D gate intro, RSVP kept below the closing text); admin/settings + admin/preview + their APIs deleted. → remaining: owner browser verification, perf audit, deployment

## Status
In Progress — 33 tests + typecheck + build green; SSR verified over HTTP (invite 200 with guest name, /admin/settings 404, landing 200, static images served); 3D flow needs a real browser

## Completed
- [x] All previous entries (see CHANGELOG)
- [x] Invite page rebuilt to mirror examples/دعوة حفل اختتام TecHouse.html: static Arabic content (hero logos + seal, guest block, title, stats, chips, info tiles, countdown to 2026-12-26T14:00:00+01:00 with 'حان موعد الحفل' fallback, calendar/maps pill buttons, closing text + signature, footer) with the file's light/dark token system in scoped CSS; images extracted to public/images/{techoouse-logo,dz-young-leaders,invitation-seal}.jpg; guest name (fallback 'ضيفنا الكريم') is the only DB-driven content; RSVP section kept below the closing text per owner decision; invalid/expired token behavior unchanged
- [x] 3D envelope gate (InvitationGate3D) kept as the intro overlay per owner decision
- [x] Deleted: app/pages/admin/settings.vue, app/pages/admin/preview.vue, server/api/admin/settings.{get,put}.ts, app/components/invitation/InviteContent.vue; admin layout nav trimmed; i18n keys nav.preview/nav.settings/settings.*/preview.* removed (ar+fr); settingsSchema + its tests removed — owner approved all deletions
- [x] event_settings table KEPT: /api/event (landing) and the RSVP/invitation APIs still read it; no migration, no data dropped
- [x] Blank invite page root cause fixed (Invitation* component naming) + hydration fixes (useLocale/Countdown) — verified
- [x] GitHub OAuth admin login (owner must still configure the Supabase GitHub provider + ADMIN_EMAILS)
- [x] 3D gate: app/components/invitation/Gate3D.vue — procedural TecHouse envelope (back/front panels, folding ShapeGeometry flap, wax seal with the house+"TH" logo drawn on a CanvasTexture — owner's logo file unreadable, letter plane slides out on open), 320 drifting Points particles, Ambient+Directional+lavender PointLight, PerspectiveCamera(42), pointer parallax (hover devices only), THREE.Timer + setAnimationLoop, open = GSAP timeline (flap folds, letter rises, envelope spin/rise/scale + particle burst + stage fade) then emits 'opened'
- [x] three.js lazy chunk: `await import('three')` inside onMounted; build output check confirms a 742 KB chunk referenced ONLY by the Gate3D component chunk (not in the entry bundle); @types/three installed
- [x] Fallbacks: prefers-reduced-motion, missing WebGL (probe canvas), or any init error → renders InvitationEnvelopeIntro (existing CSS envelope). Guest name shown above the canvas (invite.dear + first/last name)
- [x] i18n: 'invite.gateHint' added to ar + fr (parity test passes); page wired in app/pages/invite/[token].vue
- [x] SSR verified over HTTP (production build, .env loaded): GET /invite/<real-token> → 200 with "Yacine" + gate hint rendered server-side
- [x] Event details in InviteContent match the TecHouse اختتام example: 3-column grid of outlined tiles (date/time/venue, 2px lavender border, radius 20px, small lavender label + bold value, centered), pill maps/calendar buttons below; date/time split (invite.time key ar+fr, invite.date shortened, landing split too); regression test asserts tile rows render

## In Progress
- (nothing)

## Known Issues
- BLOCKER: `useLocale is not defined` (500 on every SSR page). Root cause: the project directory path `gradinvite (copy)` contains a space and parentheses; globby treats `(copy)` as glob metacharacters, so Nuxt's auto-import dir scan (unimport scanDirExports over app/composables + app/utils) silently matches zero files and `useLocale` is never registered. Diagnosed and verified 2026-12-13: identical build+serve from /tmp/gradclean → GET / 200 with rendered landing, 33/33 tests pass. FIX: rename the project directory to a path without spaces/parentheses (e.g. `gradinvite-copy`), delete .nuxt/.output/node_modules/.cache, rebuild. Note: Nuxt realpaths cwd, so building via a symlink does NOT work
- 3D intro + new static page NOT yet verified in a real browser — owner must restart the dev server and check: gate → open → card (hero, guest block, stats, chips, info, countdown, buttons, RSVP)
- Guests have no photo column — the guest block shows a dashed-circle placeholder with the guest's initial (add a photo_url column + upload if a real photo is wanted)
- The invite page is Arabic-only by design (static content); the language switcher still affects admin pages and the RSVP strings
- Sandbox blocks dev-server/background commands intermittently; use the production build for HTTP checks (node .output/server/index.mjs with .env sourced)
- GitHub OAuth: owner must add the email shown on /auth/callback to ADMIN_EMAILS
- Nuxt 4.7 typed $fetch gotcha: static route segments collide with [id] routes — exports live under /api/admin/export/*
- Excel note: format the phone column as Text in Excel or leading zeros are lost

## Technical Context
- Nuxt 4 component naming: app/components/<dir>/<Name>.vue → <Dir><Name> (pathPrefix). New component lives in app/components/invitation/ → use InvitationGate3D in templates; registered in tests the same way
- Gate3D contract: props { firstName?, lastName? }, emits 'opened'; mode ref 'pending' | '3d' | 'fallback' — 'pending' during SSR (deterministic output); teardown on unmount = setAnimationLoop(null) + ResizeObserver.disconnect + traverse dispose (geometry/materials) + renderer.dispose + forceContextLoss
- three.js: dynamic import in onMounted → separate Vite chunk (~742 KB) only fetched on the invite page
- Admin session: HMAC-SHA256 signed {email,exp} cookie gradinvite_admin; requireAdmin() = signature + expiry + ADMIN_EMAILS
- useLocale: locale restored after hydration via onNuxtReady; Countdown clock null until onMounted
- Test harness: tests/unit/page-open.repro.test.ts (Suspense + stubbed Nuxt auto-imports + real GSAP), tests/unit/i18n-parity.test.ts

## Last Validation
- Command: npm test && npx nuxt typecheck && npx nuxt build; production server + curl (invite URL, /admin/settings, /, /images/*)
- Result: 33/33 tests; 0 TS errors; build complete; invite SSR 200 with guest name; /admin/settings 404; landing 200; static images 200

## Next Actions
1. OWNER — restart npm run dev, hard-refresh /invite/<token>: 3D cap should render; click open → card + RSVP. Console should be free of hydration warnings
2. OWNER — GitHub login: read the rejected email on /auth/callback, add it to ADMIN_EMAILS, restart, log in
3. Phase 7 part 2: browser/e2e pass (responsive, RTL/LTR), perf audit, deployment setup
