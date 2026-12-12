# Decisions

## Decision: Royal purple palette
- Date: 2026-12-12
- Choice: readme.md palette (#3C1E6B–#5D3598, accent #7A52B3, white, #D8CCE8)
- Reason: owner chose readme over the black-and-gold variant
- Alternatives: black and gold (#101010 / #C5A46D)
- Consequences: "gold" wording in specs maps to lavender/white accents; 3D particles and borders should use lavender/white

## Decision: Tailwind v4 via Vite plugin
- Date: 2026-12-12
- Choice: @tailwindcss/vite, tokens in @theme (no tailwind.config)
- Reason: official v4 path for Nuxt 4
- Consequences: no @nuxtjs/tailwindcss module

## Decision: Defer heavy deps
- Date: 2026-12-12
- Choice: Three/TresJS, Supabase, Zod, xlsx installed only in the phase that needs them
- Reason: keep admin bundle light; xlsx on npm is outdated, pick a safe package at Phase 3
