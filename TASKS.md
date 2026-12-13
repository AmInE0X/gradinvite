# Development Tasks

## Foundation
- [x] Nuxt 4 + Tailwind v4 + structure
- [x] Design tokens (purple palette)
- [x] Self-hosted fonts (@fontsource-variable: Cairo, Playfair Display, Inter)
- [x] i18n composable (ar/fr)
- [x] Supabase connection

## Invitation Experience
- [x] Personalized invitation (static TecHouse layout per approved HTML; only guest name from token)
- [x] Envelope animation
- [x] 3D TecHouse envelope gate (Three.js, lazy-loaded, reduced-motion/WebGL fallback) — browser verification pending
- [x] Guest name reveal
- [ ] Responsive design (built mobile-first, needs device testing)

## RSVP
- [x] Accept invitation
- [x] Decline invitation
- [x] Confirmation feedback

## Admin Dashboard
- [x] Guest management
- [x] Excel import
- [x] Invitation links
- [x] Analytics
- [x] Settings/preview removed 2026-12-13 (pages + APIs deleted; event_settings table kept for landing/RSVP APIs)

## Security
- [x] Server-side authorization (implemented + unit-tested; runtime verification pending migrations)
- [x] RLS policies (in migration 0001 — untested against live DB)
- [x] Rate limiting (implemented + unit-tested; runtime verification pending)
- [x] Input validation (zod schemas implemented + unit-tested)

## Finalization
- [x] Testing (33 Vitest unit tests pass for server utils; end-to-end browser testing still pending)
- [ ] Performance optimization (bundle unmeasured, needs browser audit)
- [ ] Deployment
