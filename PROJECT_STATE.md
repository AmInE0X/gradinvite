# Project State

## Last Updated
2026-12-13 03:50 (Africa/Algiers)

## Current Milestone
Event details rebuilt as a TecHouse-style ticket (date/time/venue icon rows, dashed separators, notched edges) inside the invitation card; 3D gate from earlier this session stands. → remaining: owner browser verification, perf audit, deployment

## Status
In Progress — 35 tests + typecheck + build green; SSR of the 3D gate verified over HTTP against the production build (guest name + hint present, no hydration risk: mode stays 'pending' during SSR); 3D itself needs a real browser (no browser in this session)

## Completed
- [x] All previous entries (see CHANGELOG)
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
- 3D flow NOT yet verified in a real browser — owner must restart the dev server and check: gate shows cap + name → button opens → GSAP animation → card + RSVP
- Sandbox blocks dev-server/background commands intermittently; use the production build for HTTP checks (node .output/server/index.mjs with .env sourced)
- The pre-existing "Failed to resolve component: Countdown" warning inside InviteContent shows in vitest only (test registers InvitationCountdown; InviteContent references bare <Countdown> internally) — harmless in the real app, could be renamed for consistency later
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
- Command: npm test && npx nuxt typecheck && npx nuxt build; production server + curl on /invite/<real-token>
- Result: 35/35 tests; 0 TS errors; build complete; three in a lazy chunk; SSR gate verified (200, name + hint present)

## Next Actions
1. OWNER — restart npm run dev, hard-refresh /invite/<token>: 3D cap should render; click open → card + RSVP. Console should be free of hydration warnings
2. OWNER — GitHub login: read the rejected email on /auth/callback, add it to ADMIN_EMAILS, restart, log in
3. Phase 7 part 2: browser/e2e pass (responsive, RTL/LTR), perf audit, deployment setup
