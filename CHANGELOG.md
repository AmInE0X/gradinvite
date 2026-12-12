# Changelog

## 2026-12-12
- Phase 1: Nuxt 4 scaffold, Tailwind v4 tokens, RTL default, folder structure, env example, progress files.
- Fonts self-hosted via @fontsource-variable (Cairo, Playfair Display, Inter); i18n composable (ar/fr, dir switching, localStorage persistence); landing placeholder with language switcher.
- Phase 2: SQL migration (event_settings, guests, invitation_events, RLS deny-all + revokes), service-role server client, admin auth (Supabase Auth + ADMIN_EMAILS allow-list + HMAC HttpOnly session cookie), login rate limiting (5/15min/IP), Zod login validation, /login and /admin placeholder pages, @types/node added.
- Phase 3 (part 1): migration 0002 (guests.token_encrypted), token utils (64-char random token, SHA-256 hash, AES-256-GCM encrypted recovery), guest CRUD API (/api/admin/guests), link reveal + regenerate endpoints, admin layout, /admin/guests page (search, RSVP/invitation filters, pagination, add/edit modal, copy link, WhatsApp share, mark sent, delete with confirm), credentials moved from .env.example to .env.
- Phase 3 (part 2): ExcelJS-based Excel/CSV import (decision: exceljs over stale xlsx; legacy .xls rejected), POST /api/admin/guests/import/preview + /confirm (two-step stateless, server re-validates on confirm), GET /import/template (xlsx template), /admin/import page with preview table, per-row errors, duplicate detection (email or name+phone, in-file and vs DB), chunked bulk insert with per-guest tokens.
