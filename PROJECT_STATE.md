# Project State

## Last Updated
2026-12-12 20:55 (Africa/Algiers)

## Current Milestone
Phase 3 — Guest management, links, Excel import (code complete) → exports + Phase 4 next

## Status
In Progress — import code done but untested against a real file/DB; migrations still unapplied

## Completed
- [x] Phases 1–2 (see CHANGELOG): scaffold, fonts, i18n, migration 0001, server utils, admin auth
- [x] Credentials moved out of `.env.example` (was leaking real keys) into git-ignored `.env`; SESSION_SECRET set; `.env.example` restored to placeholders
- [x] `supabase/migrations/0002_guests_token_encrypted.sql` — adds `guests.token_encrypted` (AES-256-GCM, recoverable raw token per README §11)
- [x] `server/utils/tokens.ts` — 64-char hex token, SHA-256 lookup hash, AES-256-GCM encrypt/decrypt
- [x] `server/utils/guests.ts` — GuestRow/PublicGuest types, toPublicGuest (strips token fields), buildInviteUrl (NUXT_PUBLIC_SITE_URL via runtimeConfig)
- [x] Guest API (all behind requireAdmin): GET/POST `/api/admin/guests`, GET/PATCH/DELETE `/api/admin/guests/:id`, GET `/:id/link` (decrypt → URL), POST `/:id/regenerate-token` (invalidates old link, logs invitation_events)
- [x] Zod: guestCreateSchema / guestUpdateSchema / uuidParamSchema in `server/utils/validators.ts`
- [x] Admin UI: `app/layouts/admin.vue` (sidebar, lang switcher, logout), `app/components/admin/GuestFormModal.vue`, `app/pages/admin/guests.vue` (debounced search, RSVP/invitation filters, pagination, add/edit, copy link, WhatsApp share, mark sent, regenerate with confirm, delete with confirm, loading skeleton + empty + error states)
- [x] `t()` now supports {param} interpolation; admin i18n keys (ar/fr)
- [x] ExcelJS installed (DECISIONS entry); `server/utils/excel.ts` — parseGuestWorkbook (xlsx via exceljs, csv via stream, header map case-insensitive, cell-value coercion, max 1000 rows / 5 MB), validateRow, markDuplicates (email OR first+last+phone; in-file + vs DB), readGuestUpload, fetchExistingGuests
- [x] Import API: POST `/api/admin/guests/import/preview`, POST `/api/admin/guests/import/confirm` (file re-uploaded + re-validated server-side, chunked insert 500, tokens per row), GET `/api/admin/guests/import/template`
- [x] `/admin/import` page (file picker, preview table with status/errors, import button, summary panel) + nav.import link + i18n keys

## In Progress
- (nothing)

## Known Issues
- Migrations 0001 + 0002 NOT yet applied to the live project (Supabase dashboard SQL editor) — connectivity could not be tested from this session (permission policy blocks credential-using network calls)
- Excel import/preview/template endpoints untested with real files (no runtime server allowed in session) — test with the downloaded template after applying migrations
- WhatsApp message uses wa.me without phone number (share sheet); per-guest phone deep-link possible later
- List search uses PostgREST `or=ilike` — searches first/last name only, not phone/email
- Legacy .xls files rejected by design (see DECISIONS)

## Technical Context
- Token: raw = 64-char hex (32 random bytes); DB stores token_hash (sha256 hex, unique) + token_encrypted (base64 iv|tag|ciphertext, key = TOKEN_ENCRYPTION_KEY 32-byte hex)
- Invite URL: {NUXT_PUBLIC_SITE_URL}/invite/{raw} — runtimeConfig.public.siteUrl
- Admin API routes must call requireAdmin(event) first; responses never include token_hash/token_encrypted
- API file depth: files in server/api/admin/guests/[id]/ import via ../../../../utils/*
- Admin UI shares STATUS_KEYS map for rsvp/invitation labels (typed MessageKey)
- Env: see .env.example; SESSION_SECRET now set explicitly in .env

## Last Validation
- Command: npx nuxt build && npx nuxt typecheck
- Result: build complete; 0 TS errors

## Next Actions
1. Apply migrations 0001 + 0002 in Supabase SQL editor; create the admin user in Supabase Auth; run dev server and test: login, guest CRUD, Excel import (template download → fill → preview → confirm)
2. Exports: GET /api/admin/guests/export (xlsx via exceljs: all/confirmed/declined/pending; admin-only)
3. Phase 4: public landing page + invitation page + 3D envelope (install Three/TresJS only when reaching it per DECISIONS)
