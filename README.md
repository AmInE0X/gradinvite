# 🎓 GradInvite

> **A Celebration of Excellence.**
> A premium, cinematic platform for personalized 3D graduation invitations, built for hundreds of guests, each with a private link.

![Nuxt](https://img.shields.io/badge/Nuxt-4-00DC82?logo=nuxt.js&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3-4FC08D?logo=vuedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-3D-000000?logo=threedotjs&logoColor=white)

<!-- Add a hero screenshot or GIF here: docs/screenshots/hero.png -->

---

## ✨ Overview

GradInvite turns a guest list into a personal, immersive invitation experience. Every guest receives a unique, unguessable URL:

```
/invite/{unique-token}
```

Opening it reveals a 3D envelope sealed with gold wax. It opens to a card addressed to the guest by name, with the event details, a live countdown and a one-tap RSVP. No registration or login is needed.

Administrators manage the whole event from a secure dashboard: import guests from Excel, share links over WhatsApp, track views and RSVPs, and export reports.

## 🎯 Features

### For guests
- **Personalized 3D invitation**: animated envelope, wax seal, and a card with the guest's name
- **Event details**: date, venue, address, Google Maps link, cover image
- **Live countdown** to the ceremony, with a celebration state once it starts
- **RSVP**: confirm or decline, choose the number of attendees (within the allowed limit), add an optional message
- **Update a response** if the organizer allows it
- **Add to Calendar** and **Open in Google Maps** after confirming
- **Bilingual**: Arabic (RTL, default) and French (LTR), with a persistent language switcher
- **Accessible and light on devices**: reduced-motion support, lazy-loaded 3D, WebGL fallback

### For administrators
- Secure login with Supabase Auth and a server-side email allow-list
- Dashboard with real statistics: total guests, confirmed, declined, pending, views, response rate
- Charts for RSVP distribution and invitation activity
- Full guest CRUD with search, filters and pagination
- **CSV / XLSX / XLS import** with preview, validation, duplicate detection and a summary
- Unique link generation, regeneration (which invalidates the old link) and a "mark as sent" status
- Personalized **WhatsApp** sharing in Arabic and French
- Event settings editor (titles, descriptions, date, venue, cover image, RSVP policy)
- Invitation preview in Arabic/French and mobile/desktop
- Excel exports: all guests, responses, confirmed, declined, pending

## 🧱 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Nuxt 4 (Vue 3 Composition API, Nitro server) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| 3D | Three.js, TresJS |
| Animation | GSAP, CSS transitions, Motion for Vue |
| Database & Auth | Supabase (PostgreSQL, Auth, Storage) |
| Validation | Zod |
| Spreadsheets | SheetJS (`xlsx`) |
| Utilities | VueUse, Lucide icons, Day.js / `Intl` |

## 🎨 Design System

| Role | Color |
|---|---|
| Background gradient | `#3C1E6B` → `#5D3598` (center `#4E2A84`) |
| Secondary background | `#36195E` |
| Primary accent | `#7A52B3` |
| Highlight / foreground | `#FFFFFF` |
| Muted text | `#D8CCE8` |

**Typography:** Cairo / IBM Plex Sans Arabic for Arabic; Playfair Display (headings) and Inter (body) for French.

## 📁 Project Structure

```
app/
├── assets/
├── components/
│   ├── 3d/            # Graduation cap, envelope, particles
│   ├── invitation/    # Invitation flow, RSVP, countdown
│   ├── admin/         # Dashboard, tables, charts, import wizard
│   └── shared/
├── composables/
├── layouts/
├── middleware/
├── pages/
│   ├── index.vue          # Public landing page
│   ├── login.vue          # Admin login
│   ├── invite/[token].vue # Personalized invitation
│   └── admin/             # index, guests, settings, analytics
├── plugins/
├── types/
└── utils/
server/
├── api/               # auth, admin, invitations
├── middleware/
├── services/          # Database logic
└── utils/
supabase/
└── migrations/        # SQL schema
public/
├── images/
├── models/
└── fonts/
```

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- A [Supabase](https://supabase.com) project
- npm, pnpm or yarn

### 1. Clone and install

```bash
git clone <your-repo-url> gradinvite
cd gradinvite
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

```env
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # server only, never expose

# Admin access (comma-separated allow-list)
ADMIN_EMAILS=admin@example.com

# Security
TOKEN_ENCRYPTION_KEY=generate-a-long-random-secret
NUXT_PUBLIC_SITE_URL=http://localhost:3000
```

> ⚠️ `SUPABASE_SERVICE_ROLE_KEY` and `TOKEN_ENCRYPTION_KEY` must only ever be used on the server.

### 3. Set up the database

Run the SQL files in `supabase/migrations/` in order, using the Supabase SQL editor or the CLI:

```bash
supabase db push
```

This creates `event_settings`, `guests` and `invitation_events`, with RLS enabled and no public read policies.

### 4. Create the admin account

1. In the Supabase dashboard, go to **Authentication → Users → Add user**.
2. Use an email and password.
3. Add the same email to `ADMIN_EMAILS` in `.env`.

### 5. Run the app

```bash
npm run dev       # http://localhost:3000
npm run build     # production build
npm run preview   # preview the production build
```

## 📥 Importing Guests

Prepare a CSV or Excel file with these columns:

| first_name | last_name | phone | email | max_attendees |
|---|---|---|---|---|
| Ahmed | Benali | +213555000000 | ahmed@example.com | 2 |

The import wizard validates the file, previews every row, flags invalid rows and duplicates, and shows a summary before and after saving.

## 🔐 Security

- Invitation tokens are cryptographically random (64 characters).
- Only **SHA-256 hashes** are used for lookup in the database. Raw tokens are never stored in plaintext.
- Token regeneration invalidates the previous link immediately.
- Public invitation pages never expose email, phone, or other guests.
- Row Level Security is enabled, and there is no direct public access to guest tables.
- Every admin endpoint verifies the user and the email allow-list **on the server**, with no frontend-only guards.
- Public token lookups and RSVP submissions are rate-limited to prevent enumeration.
- All requests are validated server-side with Zod, with database constraints as a second layer.

### Pre-deployment checklist
- [ ] Service-role key is set only in server environment variables
- [ ] `ADMIN_EMAILS` contains only authorized administrators
- [ ] RLS is enabled on all tables
- [ ] HTTPS is enforced
- [ ] Rate limiting is active in production
- [ ] Default/test accounts removed

## ♿ Performance & Accessibility

- Mobile-first, responsive layouts
- 3D scenes are lazy-loaded, with a pixel-ratio cap and proper disposal of geometries and renderers
- Respects `prefers-reduced-motion`
- Keyboard navigation, labeled form fields, high-contrast text
- Fallback illustration when WebGL is unavailable

## 🌐 Deployment

GradInvite runs on any Node-compatible host that supports Nuxt/Nitro (Vercel, Netlify, Cloudflare, a VPS, etc.):

1. Set all environment variables on the host.
2. Run `npm run build`.
3. Deploy the `.output` directory, or use your platform's Nuxt preset.
4. Set `NUXT_PUBLIC_SITE_URL` to your production domain so shared links are correct.

## 🤝 Credits

Created by **Abdou**, Computer Science Engineering student at ENS Béchar.

<!-- Add organization credits here, for example the supporting youth program, center or club. -->

## 📄 License

Released under the [MIT License](LICENSE). Replace with your preferred license.