# Changelog

## 2026-12-12
- Phase 1: Nuxt 4 scaffold, Tailwind v4 tokens, RTL default, folder structure, env example, progress files.
- Fonts self-hosted via @fontsource-variable (Cairo, Playfair Display, Inter); i18n composable (ar/fr, dir switching, localStorage persistence); landing placeholder with language switcher.
- Phase 2: SQL migration (event_settings, guests, invitation_events, RLS deny-all + revokes), service-role server client, admin auth (Supabase Auth + ADMIN_EMAILS allow-list + HMAC HttpOnly session cookie), login rate limiting (5/15min/IP), Zod login validation, /login and /admin placeholder pages, @types/node added.
