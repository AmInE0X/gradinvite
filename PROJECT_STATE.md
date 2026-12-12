# Project State

## Last Updated
2026-12-12 20:15 (Africa/Algiers)

## Current Milestone
Phase 2 — Supabase + auth (complete, untested against a live Supabase project) → Phase 3 next

## Status
Phase 2 code complete; needs a real Supabase project to apply the migration and test login

## Completed
- [x] Phase 1: scaffold, Tailwind tokens, self-hosted fonts (@fontsource-variable), i18n composable, language switcher
- [x] `@supabase/supabase-js` + `zod` installed; `@types/node` added as devDependency
- [x] `supabase/migrations/0001_initial_schema.sql`: event_settings, guests, invitation_events; constraints, indexes, updated_at triggers; RLS enabled with NO public policies (deny-all for anon/authenticated) + REVOKE as defense in depth
- [x] `server/utils/supabase.ts` — service-role client (server-only)
- [x] `server/utils/auth.ts` — HMAC-signed session token, requireAdmin (cookie + allow-list), ADMIN_COOKIE_NAME
- [x] `server/utils/rate-limit.ts` — in-memory fixed-window limiter + getClientIp
- [x] `server/utils/validators.ts` — zod login schema
- [x] API: `/api/auth/login` (POST), `/api/auth/logout` (POST), `/api/auth/session` (GET)
- [x] Pages: `/login` (ar/fr, loading/error states), `/admin` placeholder (session check, logout)
- [x] Auth i18n keys added to `app/utils/i18n.ts`

## In Progress
- (nothing)

## Known Issues
- Migration NOT yet applied — no Supabase project credentials available in this session
- Login flow untested end-to-end (no live Supabase); rate limiter is per-process (see DECISIONS)
- Runtime smoke tests blocked by permission policy (no preview server); validated only via build + typecheck

## Technical Context
- Auth flow: client → POST /api/auth/login {email,password} → zod → rate limit → ADMIN_EMAILS check → supabase.auth.signInWithPassword → HMAC cookie `gradinvite_admin` (7d, HttpOnly, SameSite=Lax)
- Admin endpoints call `requireAdmin(event)` — never trust frontend guards
- Env: NUXT_PUBLIC_SUPABASE_URL, NUXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SESSION_SECRET (falls back to service key in dev), ADMIN_EMAILS (comma-separated), TOKEN_ENCRYPTION_KEY
- DB access only via getServiceSupabase() in server routes (RLS deny-all; service role bypasses)
- i18n: add new keys to BOTH locales in `app/utils/i18n.ts`
- Deps added: @supabase/supabase-js, zod, @types/node (dev)

## Last Validation
- Command: npx nuxt build && npx nuxt typecheck
- Result: both clean (exit 0)

## Next Actions
1. Apply `supabase/migrations/0001_initial_schema.sql` on a Supabase project; fill `.env`; create the admin user in Supabase Auth; test login end-to-end
2. Phase 3: guest management API (CRUD, server-validated), token generation (randomBytes 32 → SHA-256 hash, raw token encrypted for recovery per README §11)
3. Phase 3: Excel import + preview (pick a maintained xlsx package, e.g. exceljs or xlsx via SheetJS CDN build), invitation links, WhatsApp sharing
