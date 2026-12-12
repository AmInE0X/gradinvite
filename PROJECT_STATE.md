# Project State

## Last Updated
2026-12-12 21:45 (Africa/Algiers)

## Current Milestone
Phase 4 — Invitation experience (part 1 done: full /invite flow) → public landing page next

## Status
In Progress — invitation page + RSVP code complete; untested against live DB; landing page not started

## Completed
- [x] Phases 1–3 (see CHANGELOG): foundation, auth, guest CRUD, links, Excel import
- [x] Export API: GET `/api/admin/export/guests?filter=all|confirmed|declined|pending` (xlsx via ExcelJS)
- [x] Public invitation API: GET `/api/invitations/[token]` — token regex 64-hex, rate limit 30/min/IP, sha256 lookup, generic 404, sets invitation_status='viewed' + logs invitation_events 'viewed', returns guest (name/rsvp fields only) + event_settings + serverTime
- [x] Public RSVP API: POST `/api/invitations/[token]/rsvp` — rate limit 10/10min/IP, zod rsvpSchema, allow_rsvp_update policy (409 if locked), attendance_count clamped 1..max_attendees, logs rsvp_confirmed/rsvp_declined
- [x] `app/components/invitation/EnvelopeIntro.vue` — CSS envelope (body/flap/pocket/wax seal), idle float, GSAP open timeline (seal → flap rotationX → fade), emits 'opened'; reduced-motion = instant open, no idle float; gsap.context + matchMedia + revert cleanup
- [x] `app/components/invitation/Countdown.vue` — 1s interval (cleared on unmount), celebration state when passed, handles null/invalid dates
- [x] `app/pages/invite/[token].vue` — loading/404/envelope/card states; greeting + staggered name/message reveal (gsap.from, reduced-motion aware); event details (localized names/venue via Intl.DateTimeFormat ar / fr-FR); Google Maps + Calendar links; RSVP section: accept/decline buttons, attendee selector (1..max), optional note, success/declined thank-you panel with saved-response display, update-response when allow_rsvp_update
- [x] Invitation i18n keys (ar/fr): invite.*, countdown.*

## In Progress
- (nothing)

## Known Issues
- Migrations 0001 + 0002 still unapplied; live flows (login, CRUD, import, invitation, RSVP) untested — no runtime server allowed in session
- Envelope/card animations verified only by build + typecheck, not in a browser
- Nuxt 4.7 typed $fetch gotcha: a static route segment (e.g. /api/admin/guests/export) collides with [id] routes — `${string}` matches both and the method union collapses to GET. Exports live under /api/admin/export/* (DECISIONS-worthy pattern note)
- Landing page / is still the placeholder from Phase 1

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
1. Phase 4 (part 2): rebuild / landing page — cinematic hero (GSAP + CSS particles, no 3D libs yet), about section, invitation-experience teaser, event preview + countdown from event_settings (public GET /api/event endpoint), footer
2. Test everything once migrations are applied (login → import → copy link → open /invite/token → RSVP)
3. Phase 5 leftovers: event settings admin page (/admin/settings), analytics dashboard
