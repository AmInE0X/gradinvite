# Project State

## Last Updated
2026-12-12 19:32 (Africa/Algiers)

## Current Milestone
Phase 1 — Foundation

## Status
In Progress (setup done, validated; Phase 2 not started)

## Completed
- [x] Nuxt 4.7 minimal scaffold (`nuxt.config.ts`, `app/app.vue`, `app/pages/index.vue` placeholder)
- [x] Tailwind v4 via `@tailwindcss/vite`; royal purple tokens in `app/assets/css/main.css`
- [x] RTL default (`<html lang=ar dir=rtl>`), reduced-motion CSS, focus ring
- [x] Folder structure per README section 18
- [x] `.env.example`, `.gitignore` (env files ignored)

## In Progress
- [ ] Fonts (Cairo, Playfair Display, Inter) — need self-hosting in public/fonts (Google Fonts unreachable from sandbox)

## Known Issues
- `npm audit` reports advisories on install (not yet reviewed)

## Technical Context
- Routes: / (placeholder only)
- Palette: #3C1E6B → #5D3598 (center #4E2A84), #36195E, accent #7A52B3, white, muted #D8CCE8
- Deps: nuxt, vue, vue-router, tailwindcss, @tailwindcss/vite, @vueuse/nuxt, gsap, lucide-vue-next
- Env names: NUXT_PUBLIC_SITE_URL, NUXT_PUBLIC_SUPABASE_URL, NUXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAILS, TOKEN_ENCRYPTION_KEY

## Last Validation
- Command: npx nuxt build
- Result: Build complete (client 205 kB / 76 kB gzip)

## Next Actions
1. Self-host fonts + i18n composable (ar/fr, dir switching, persisted)
2. Phase 2: SQL migration (event_settings, guests, invitation_events, RLS), Supabase server utils
3. Admin auth (login, email allow-list, HttpOnly session)
