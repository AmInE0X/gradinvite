# Project State

## Last Updated
2026-12-12 21:45 (Africa/Algiers)

## Current Milestone
Phase 4 complete (landing + invitation + settings) → Phase 6 remainder: analytics dashboard

## Status
In Progress — all core pages built; everything untested against live DB; 3D graduation cap scene deferred (CSS/GSAP visuals shipped instead)

## Completed
- [x] Phases 1–3 (see CHANGELOG): foundation, auth, guest CRUD, links, Excel import
- [x] Export API: GET `/api/admin/export/guests?filter=all|confirmed|declined|pending` (xlsx via ExcelJS)
- [x] Public invitation API: GET `/api/invitations/[token]` — token regex 64-hex, rate limit 30/min/IP, sha256 lookup, generic 404, sets invitation_status='viewed' + logs invitation_events 'viewed', returns guest (name/rsvp fields only) + event_settings + serverTime
- [x] Public RSVP API: POST `/api/invitations/[token]/rsvp` — rate limit 10/10min/IP, zod rsvpSchema, allow_rsvp_update policy (409 if locked), attendance_count clamped 1..max_attendees, logs rsvp_confirmed/rsvp_declined
- [x] `app/components/invitation/EnvelopeIntro.vue` — CSS envelope (body/flap/pocket/wax seal), idle float, GSAP open timeline (seal → flap rotationX → fade), emits 'opened'; reduced-motion = instant open, no idle float; gsap.context + matchMedia + revert cleanup
- [x] `app/components/invitation/Countdown.vue` — 1s interval (cleared on unmount), celebration state when passed, handles null/invalid dates
- [x] `app/pages/invite/[token].vue` — loading/404/envelope/card states; greeting + staggered name/message reveal (gsap.from, reduced-motion aware); event details (localized names/venue via Intl.DateTimeFormat ar / fr-FR); Google Maps + Calendar links; RSVP section: accept/decline buttons, attendee selector (1..max), optional note, success/declined thank-you panel with saved-response display, update-response when allow_rsvp_update
- [x] Invitation i18n keys (ar/fr): invite.*, countdown.*
- [x] `server/api/event.get.ts` — public event preview (settings public fields only, 60/min/IP)
- [x] `app/components/landing/HeroParticles.vue` — canvas particles (DPR-capped 2, rAF cleaned up, disabled for reduced motion)
- [x] `app/components/landing/EnvelopeTeaser.vue` — decorative envelope, hover lift, click peek animation (GSAP, reduced-motion aware)
- [x] `app/pages/index.vue` — full landing: hero (glow + particles + GSAP entrance + scroll hint), about, envelope teaser, event preview (date/venue/address + Countdown), footer; ScrollTrigger section reveals via gsap.context, all reverted on unmount
- [x] `server/utils/validators.ts` — settingsSchema (zod, optionalText helper, event_date validated+nullable)
- [x] Settings API: GET `/api/admin/settings`, PUT `/api/admin/settings` (upsert single row, requireAdmin)
- [x] `app/pages/admin/settings.vue` — full event settings form (names/descriptions ar+fr, datetime-local date, venues, address, cover image URL, allow_rsvp_update, default_max_attendees), loading skeleton, saved/error feedback
- [x] i18n keys: landing.*, settings.*, footer.rights

## In Progress
- (nothing)

## Known Issues
- Migrations 0001 + 0002 still unapplied; ALL flows (login, CRUD, import, invitation, RSVP, settings, landing) untested — no runtime server allowed in session
- Animations (landing + envelope) verified only by build + typecheck, not in a browser
- 3D graduation cap scene (README §4) deferred — landing/invitation use CSS + canvas particles + GSAP instead; install Three/TresJS only if the owner still wants real 3D
- Cover image is a URL field; Supabase Storage upload deferred
- Nuxt 4.7 typed $fetch gotcha: a static route segment (e.g. /api/admin/guests/export) collides with [id] routes — `${string}` matches both and the method union collapses to GET. Exports live under /api/admin/export/*
- event_settings row must exist (create via /admin/settings) before landing/invitation show event data; they degrade gracefully to nulls

## Technical Context
- Public token flow: /invite/{64-hex} → GET /api/invitations/[token] → zod regex → rateLimit → tokenHash lookup
- RSVP clamping: attendance_count = min(max(1, body||1), guest.max_attendees); declined forces 0
- GSAP: gsap.context(fn, rootRef) in onMounted, matchMedia for prefers-reduced-motion, ctx.revert() in onUnmounted; gsap imported directly from 'gsap'
- Route namespace note: keep static files OUT of dynamic segment dirs (see Known Issues)
- Components: components/invitation/{EnvelopeIntro,Countdown}.vue (auto-imported)
- Export endpoints: /api/admin/export/guests?filter=...

## Last Validation
- Command: npx nuxt typecheck && npx nuxt build
- Result: 0 TS errors; build complete

## Next Actions
1. Apply migrations 0001 + 0002 in Supabase SQL editor; create the admin user; then end-to-end test: login → /admin/settings (fill event) → landing shows event → guest create/import → copy link → /invite/token → RSVP
2. Analytics dashboard (/admin): stats from DB (guests count, confirmed/declined/pending, viewed, response rate) + RSVP distribution — DB-driven only
3. Decide on real 3D cap scene (Three/TresJS) vs current CSS/GSAP visuals; if 3D, dynamic import + WebGL fallback
4. Finalization: end-to-end tests, responsive/RTL pass, perf pass, deployment
