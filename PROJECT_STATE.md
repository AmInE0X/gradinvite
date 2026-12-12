# Project State

## Last Updated
2026-12-12 20:55 (Africa/Algiers)

## Current Milestone
Phase 3 — Guest management & links (code complete) → Excel import next

## Status
In Progress — guest CRUD + links built; Excel import pending; live DB unverified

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

## In Progress
- (nothing)

## Known Issues
- Migrations 0001 + 0002 NOT yet applied to the live project (Supabase dashboard SQL editor) — connectivity could not be tested from this session (permission policy blocks credential-using network calls)
- WhatsApp message uses wa.me without phone number (share sheet); per-guest phone deep-link possible later
- List search uses PostgREST `or=ilike` — searches first/last name only, not phone/email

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
1. Apply migrations 0001 + 0002 in Supabase SQL editor; create admin user (abdouberkani33@gmail.com) in Supabase Auth; run dev server and test login + guest CRUD end-to-end
2. Excel import: pick maintained package (exceljs), file validation (ext/MIME/size), parse → preview table with invalid-row highlighting and duplicate detection, bulk insert with per-guest tokens, import summary
3. Export guests to Excel (admin, server-side)
