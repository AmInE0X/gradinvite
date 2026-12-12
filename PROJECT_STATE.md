# Project State

## Last Updated
2026-12-12 23:10 (Africa/Algiers)

## Current Milestone
All feature phases complete → Finalization (Phase 7): tests, responsive/RTL pass, perf, deployment

## Status
In Progress — every feature page/API built (landing, invite+RSVP, guests, import, links, settings, analytics, preview); everything untested against live DB

## Completed
- [x] Phases 1–5 (see CHANGELOG): foundation, auth, guest CRUD, links, Excel import, landing, invitation + RSVP, settings
- [x] Phase 6: analytics dashboard (GET /api/admin/stats + /admin: stat cards, RSVP donut, 14-day activity bars, refresh/skeleton/error/empty states)
- [x] `app/components/invitation/InviteContent.vue` — invitation card presentation extracted from /invite/[token] (greeting, name, event details, countdown, Maps/Calendar links); optional `lang` prop overrides the UI locale (Countdown gained the same prop); `.reveal` classes kept for the parent's GSAP stagger
- [x] `/invite/[token]` refactored to use InviteContent — RSVP logic and envelope flow untouched
- [x] `/admin/preview` — admin invitation preview (README §15): real settings from /api/admin/settings, editable sample guest name, العربية/Français toggle, mobile (max-w-430) / desktop (max-w-2xl) frames over the purple gradient, note that RSVP section only appears in real invitations, settings-missing state with link to /admin/settings
- [x] Sidebar: nav.preview link; i18n keys preview.* (ar + fr)

## In Progress
- (nothing)

## Known Issues
- Migrations 0001 + 0002 still unapplied; ALL flows untested at runtime — no runtime server allowed in session
- Animations verified only by build + typecheck, not in a browser
- 3D graduation cap scene (README §4) deferred — CSS + canvas particles + GSAP shipped instead
- Cover image is a URL field; Supabase Storage upload deferred
- Nuxt 4.7 typed $fetch gotcha: static route segments collide with [id] routes — exports live under /api/admin/export/*
- event_settings row must exist (via /admin/settings) before landing/invitation/preview show event data

## Technical Context
- InviteContent props: { firstName, lastName, event: <8 event fields> | null, lang?: 'ar'|'fr' }; derived (eventName/venue/date/maps/calendar) computed inside it
- GSAP in [token].vue still targets `.reveal` — works because gsap.context(fn, cardRoot) scans the child component's DOM too
- Preview frame: inline linear-gradient(160deg, #3c1e6b, #5d3598) mimics the page background
- Stats endpoint: /api/admin/stats (see previous notes); Charts: conic-gradient donut + CSS bars

## Last Validation
- Command: npx nuxt typecheck && npx nuxt build
- Result: 0 TS errors; build complete

## Next Actions
1. Apply migrations 0001 + 0002; create admin user; end-to-end test the full flow (login → settings → import → link → invite → RSVP → dashboard → preview)
2. Finalization (Phase 7): automated tests (token valid/invalid/unknown, RSVP repeat, admin authz, excel dupes, RLS), responsive/RTL pass, perf pass (bundle check: no 3D libs), deployment setup
3. Decide on real 3D cap scene (Three/TresJS) vs current visuals
