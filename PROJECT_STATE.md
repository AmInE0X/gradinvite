# Project State

## Last Updated
2026-12-13 13:45 (Africa/Algiers)

## Current Milestone
Per-invitee QR codes COMPLETE (client-side generation via qrcode lib, premium gold-frame 1024px PNG downloads, live-verified). Earlier: per-guest invitation image feature COMPLETE. Invite page remains the static TecHouse اختتام invitation with 3D gate intro. → remaining: owner browser verification of the image + QR UI, perf audit, deployment

## Status
In Progress — 45 tests + typecheck green (only pre-existing login.vue getSupabaseBrowserClient error); QR + image features live-verified

## Completed
- [x] All previous entries (see CHANGELOG)
- [x] 2026-12-13: Per-invitee QR codes. `qrcode` lib (dynamic import, lazy chunk verified — never in the entry bundle; jsqr dev-only for tests). app/utils/qr.ts (filename sanitizer keeping Arabic/French, GradInvite_QR_[Name].png, EC-level-H matrix, shared computeQrLayout geometry, 1024px canvas renderer: white bg, double gold frame, solid modules, 4-module quiet zone, name below; download via blob + object-URL cleanup). AdminGuestQrModal.vue on /admin/guests (preview + per-guest download + copy + view, loading/error states), row QrCode button, 8 guests.qr.* i18n keys ar+fr. Encodes the exact URL from the existing GET /api/admin/guests/[id]/link — no new endpoints, no token changes, nothing stored in Supabase. 7 new tests incl. jsQR decode of the rendered layout back to the exact URL + per-guest isolation + quiet-zone bounds. 45/45 tests, build clean, production-page check done with .env sourced (see Known Issues launch note).
- [x] 2026-12-13: Per-guest invitation image feature end to end. Migration 0003 (guests.invitation_image_path TEXT NULL) applied by owner via SQL Editor; private bucket guest-invitation-images created via service-role API (5 MB limit, jpg/png/webp allowlist, no policies — deny-all model, service-role-only access); server/utils/images.ts (magic-byte sniffing, 5 MB cap, server-generated guests/<id>/<uuid>.<ext> names, streaming helper with nosniff + re-checked magic bytes); endpoints POST/GET/DELETE /api/admin/guests/[id]/image (requireAdmin; replace deletes the old object, failed DB update rolls back the upload, delete keeps the pointer on storage failure) + GET /api/invitations/[token]/image (rate-limited, generic 404, token-scoped, private max-age=300); /api/invitations/[token] now returns guest.has_image (boolean only); AdminGuestImageUploader.vue modal in /admin/guests (preview/empty/progress/success/error states, XHR progress, client validation, delete confirm) + row button; 16 guests.image.* i18n keys ar+fr; invite page framed .guest-photo under the guest name with lazy load, error fallback and subtle GSAP reveal (reduced-motion safe). Live E2E: 401s without cookie, byte-exact token-scoped delivery, 415/413/400/404 validation, replace+delete leave zero orphan objects, RSVP untouched. 38/38 tests, typecheck clean for touched files.
- [x] 2026-12-13: RSVP section removed from /invite/[token] (script + template + styles; Check import dropped); APIs, admin and guests.rsvp.* i18n keys untouched; regression test now asserts the card instead of the RSVP article. Graduates avatar section added (GRADUATES array in the page + public/images/avatars/, initials fallback, empty by default); page-open test stubs `reactive` globally. 33/33 tests, typecheck clean, SSR smoke OK.
- [x] 2026-12-13: invite card copy replaced with the owner's new Arabic script (same design); chips/info tiles/calendar URL updated; countdown still 14:00; test asserts 'إكرام دليل'.
- [x] 2026-12-13: graduates avatar section live on /invite/[token] — photos app/assets/images/{amani,douib}.jpeg imported in the page (names from filenames, owner to confirm); hero site images restored to public/images after owner moved them out (broke /images/*.jpg). 33/33 tests, typecheck clean.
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
- Pre-existing: app/pages/login.vue:36 calls getSupabaseBrowserClient() which is defined nowhere in the repo — the only `nuxt typecheck` error at HEAD (unrelated to the image feature; fix or remove next session)
- 3D intro, new static page and the NEW image UI NOT yet verified in a real browser — owner must check: gate → open → card; /admin/guests image upload/replace/delete (progress bar, ar/fr messages, mobile); framed photo on the invite
- The invite page is Arabic-only by design (static content); the language switcher still affects admin pages and the RSVP strings
- Nuxt 4.7 typed $fetch gotcha: static route segments collide with [id] routes — exports live under /api/admin/export/*
- Excel note: format the phone column as Text in Excel or leading zeros are lost

RESOLVED 2026-12-13: `useLocale is not defined` SSR blocker (directory name with spaces/parentheses) — fixed by the rename to `gradinvite-copy`; guests photo placeholder — superseded by the per-guest invitation image feature (migration 0003 + bucket live)

## Technical Context
- Nuxt 4 component naming: app/components/<dir>/<Name>.vue → <Dir><Name> (pathPrefix). New component lives in app/components/invitation/ → use InvitationGate3D in templates; registered in tests the same way
- Gate3D contract: props { firstName?, lastName? }, emits 'opened'; mode ref 'pending' | '3d' | 'fallback' — 'pending' during SSR (deterministic output); teardown on unmount = setAnimationLoop(null) + ResizeObserver.disconnect + traverse dispose (geometry/materials) + renderer.dispose + forceContextLoss
- three.js: dynamic import in onMounted → separate Vite chunk (~742 KB) only fetched on the invite page
- Admin session: HMAC-SHA256 signed {email,exp} cookie gradinvite_admin; requireAdmin() = signature + expiry + ADMIN_EMAILS
- useLocale: locale restored after hydration via onNuxtReady; Countdown clock null until onMounted
- Test harness: tests/unit/page-open.repro.test.ts (Suspense + stubbed Nuxt auto-imports + real GSAP), tests/unit/i18n-parity.test.ts

## Last Validation
- Command: npx vitest run && npx nuxt typecheck && npx nuxt build; production server with `.env` sourced (set -a; source .env; set +a) on a free port + curl
- Result: 45/45 tests; only pre-existing login.vue TS error; build clean; qrcode chunks lazy-loaded (guests page only); link endpoint 200 with the real token URL resolving to a 200 /api/invitations/[token]; unauthorized → 401

## Next Actions
1. OWNER — hard-refresh /admin/guests in the browser: QR button per row → preview, Download QR (check the PNG scans with a phone), Copy Link, View Invitation; also verify the image uploader (progress bar, ar + fr messages, mobile layout)
2. OWNER — open an invite link with an uploaded photo: framed photo under the guest name, subtle reveal animation, no photo → default design unchanged
3. Pre-existing: login.vue calls getSupabaseBrowserClient() which does not exist anywhere in the repo (typecheck error at HEAD, unrelated to recent features) — fix or remove during the next session
4. Phase 7: browser/e2e pass (responsive, RTL/LTR), perf audit, deployment setup
