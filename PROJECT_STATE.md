# Project State

## Last Updated
2026-12-13 03:00 (Africa/Algiers)

## Current Milestone
ROOT CAUSE of the blank invite page FOUND AND FIXED: Nuxt 4 path-prefixed component names — page templates used bare <EnvelopeIntro>/<InviteContent>/<Countdown> but the scanner registers Invitation* (subdirectory prefix). SSR rendered an empty <main> (component resolution failed at runtime), which also caused the hydration mismatch. → remaining: owner browser verification, perf audit, deployment

## Status
In Progress — invite page now SSRs the envelope (verified over HTTP); 35 tests + typecheck + build green; owner must restart their dev server and re-test in the browser

## Completed
- [x] All previous entries (see CHANGELOG)
- [x] ROOT CAUSE (blank invite page + hydration mismatch): .nuxt/components.d.ts registers app/components/invitation/* as InvitationEnvelopeIntro / InvitationInviteContent / InvitationCountdown (Nuxt 4 directory path-prefixing). Templates in [token].vue, admin/preview.vue and index.vue used the bare names → runtime "Failed to resolve component" → SSR <main> empty → client/server divergence. Landing page was correct (it already used LandingHeroParticles/LandingEnvelopeTeaser prefixed names)
- [x] FIX: renamed usages to the registered names in app/pages/invite/[token].vue (InvitationEnvelopeIntro, InvitationInviteContent), app/pages/admin/preview.vue (InvitationInviteContent), app/pages/index.vue (InvitationCountdown); page-open regression test registrations updated to match
- [x] Verified with a fresh dev server over HTTP: GET /invite/<real-token> SSR now contains the envelope open button (افتح دعوتك); zero "Failed to resolve component" warnings in the server log; guest Yacine Merabet data + event settings load correctly from the live DB
- [x] Hydration fixes from earlier stand: useLocale restore moved after hydration (onNuxtReady); Countdown clock starts null until onMounted

## In Progress
- (nothing)

## Known Issues
- The sandbox reaps background dev servers between commands — a dev server must be run by the owner (npm run dev) for browser testing
- NOT YET VERIFIED IN A REAL BROWSER: hydration warnings gone; envelope → open → card flow; GitHub OAuth success path (owner: add the email shown on /auth/callback to ADMIN_EMAILS)
- 3D graduation cap scene (README §4) deferred; Supabase Storage upload deferred (cover image is a URL field)
- Nuxt 4.7 typed $fetch gotcha: static route segments collide with [id] routes — exports live under /api/admin/export/*
- Excel note: format the phone column as Text in Excel or leading zeros are lost

## Technical Context
- Nuxt 4 component naming: app/components/<dir>/<Name>.vue → <Dir><Name> by default (pathPrefix); bare names only resolve when unambiguous per the scanner — do NOT rely on that; landing page convention (Landing*) is the correct pattern
- Admin session: HMAC-SHA256 signed {email,exp} payload, cookie gradinvite_admin (HttpOnly, SameSite=Lax, secure in prod); requireAdmin() = signature + expiry + ADMIN_EMAILS
- useLocale: restores persisted locale once per app AFTER hydration via onNuxtReady; Countdown: null clock until onMounted (deterministic SSR output)
- Test harness: tests/unit/page-open.repro.test.ts (Suspense + stubbed Nuxt auto-imports + real GSAP), tests/unit/i18n-parity.test.ts

## Last Validation
- Command: npm test && npx nuxt typecheck && npx nuxt build; fresh dev server + curl on /invite/<real-token>
- Result: 35/35 tests; 0 TS errors; build complete; SSR envelope verified, no resolution warnings

## Next Actions
1. OWNER — restart npm run dev, hard-refresh /invite/<token>: envelope should appear; click open → card + RSVP. Console should be free of hydration warnings and "Failed to resolve component"
2. OWNER — GitHub login: read the rejected email on /auth/callback, add it to ADMIN_EMAILS, restart, log in
3. Phase 7 part 2: browser/e2e pass (responsive, RTL/LTR), perf audit, deployment setup
4. Decide on real 3D cap scene (Three/TresJS) vs current visuals
