# MASTER DEVELOPMENT PROMPT — GRADINVITE
## Premium 3D Personalized Graduation Invitation Platform

Act as a Senior Full-Stack Engineer, Creative Frontend Developer, UI/UX Designer, 3D Web Developer, and Software Architect.

Your mission is to design and implement a complete, production-oriented personalized graduation invitation platform called **GradInvite**.

Do not create a generic CRUD application or a basic template. Build a premium, cinematic, interactive experience with elegant 3D visuals, advanced motion design, exceptional typography, and a secure invitation management system.

You must implement the actual application inside the existing project directory, not just describe the solution.

---

# 1. PROJECT OVERVIEW

Application name: GradInvite

Tagline: A Celebration of Excellence.

Purpose:
Create personalized digital graduation invitations for hundreds of guests.

Each guest receives a unique private invitation URL.

Example:
- /invite/{unique-token}

When a guest opens their invitation:
- Automatically retrieve their first and last name.
- Display their personalized invitation.
- Show graduation event details.
- Allow them to confirm or decline attendance.
- Allow them to specify the number of attendees within their authorized limit.
- Display a confirmation animation after submitting their RSVP.

Guests must not need to register or log in.

The administrator can:
- Log in securely.
- Manage event details.
- Import guests using Excel or CSV.
- Add, edit, and delete guests.
- Generate unique invitation links.
- Share personalized invitations using WhatsApp.
- Track invitation views.
- Monitor RSVP responses.
- Export guest and attendance reports.

---

# 2. TECHNOLOGY STACK

Use the following technologies:

Frontend:
- Latest stable Nuxt 4
- Vue 3 Composition API
- TypeScript
- Tailwind CSS v4
- VueUse where useful

Backend:
- Nuxt Server API / Nitro
- Supabase PostgreSQL
- Supabase Auth
- Supabase Storage if required

3D and animations:
- Three.js
- TresJS for Vue integration, if compatible with the chosen Nuxt version
- GSAP for advanced timeline animations
- CSS animations and transitions
- Motion for Vue where useful and compatible

Other libraries:
- @supabase/supabase-js
- xlsx for Excel imports and exports
- Zod for request validation
- Lucide icons
- Day.js or native Intl APIs for date formatting

Important:
Use stable compatible package versions.
Do not introduce unnecessary dependencies.
Avoid mixing multiple animation systems for the same interaction.

---

# 3. ART DIRECTION AND DESIGN SYSTEM

Design direction:
Luxury graduation ceremony.
Cinematic, elegant, premium, minimal, immersive.

Visual identity:
* **Background:** Royal purple gradient (`#3C1E6B` to `#5D3598`, centered around `#4E2A84`).
* **Secondary background:** Deep plum purple (`#36195E`).
* **Primary accent:** Soft lavender (`#7A52B3`).
* **Highlight accent:** Crisp white (`#FFFFFF`).
* **Soft foreground:** Crisp white (`#FFFFFF`).
* **Muted text:** Pale lavender-white (`#D8CCE8`).

Typography:
- Arabic: Cairo or IBM Plex Sans Arabic.
- French: Playfair Display for editorial headings and Inter for body text.
- Elegant serif headings.
- Clear readable Arabic body text.

Design principles:
- Large editorial typography.
- Generous spacing.
- Soft golden gradients.
- Subtle glassmorphism.
- Thin gold borders.
- Carefully controlled shadows.
- Smooth motion.
- High contrast and excellent accessibility.

Avoid:
- Generic dashboard templates.
- Excessive gold everywhere.
- Too many glowing effects.
- Excessive animations.
- Cheap-looking gradients.
- Random decorative icons.
- Overloaded layouts.

The result should look like a premium digital invitation created by a professional design studio.

---

# 4. THREE-DIMENSIONAL EXPERIENCE

Create an immersive 3D graduation scene.

Hero scene:
- A realistic 3D graduation cap floating in space.
- Elegant golden particles.
- Soft cinematic lighting.
- Subtle depth of field where performance permits.
- Slow rotation and floating animation.
- Gold light reflections.
- A dark luxury environment.

Add subtle mouse-responsive parallax on desktop.

On mobile:
- Disable expensive effects where necessary.
- Preserve the visual quality.
- Avoid high GPU usage.

3D assets:
Prefer optimized GLB/GLTF assets or create lightweight procedural 3D geometry with Three.js.

Do not depend on external assets that may disappear.
Provide a fallback illustration or CSS-based scene if WebGL is unavailable.

Performance requirements:
- Lazy-load 3D scenes.
- Dispose of geometries, materials, and renderers properly.
- Limit device pixel ratio.
- Avoid unnecessary continuous rendering.
- Respect prefers-reduced-motion.
- Maintain responsive rendering.

---

# 5. PUBLIC LANDING PAGE

Route: /

Create a cinematic landing page for GradInvite.

Sections:

A. Cinematic Hero
- Full-screen dark luxury scene.
- Animated graduation cap.
- Floating golden particles.
- Main title: GRADINVITE.
- Subtitle: A Celebration of Excellence.
- Animated entrance.
- Elegant scroll indicator.

B. About the Celebration
- Short graduation message.
- Elegant typography.
- Soft reveal animation.

C. Invitation Experience
- Interactive 3D envelope.
- Gold wax seal.
- Hover and click interaction.
- Open-envelope animation.

D. Event Preview
- Graduation date.
- Location.
- Event description.
- Elegant countdown if the event date is in the future.

E. Footer
- GradInvite identity.
- Elegant minimal design.

The landing page must be a public presentation page, not an admin page.

---

# 6. PERSONALIZED INVITATION PAGE

Route:
/invite/[token]

This is the most important page.

Build a complete personalized experience.

STEP 1 — INTRODUCTION

When a guest opens their unique link:
- Display a cinematic loading transition.
- Show an elegant closed invitation envelope.
- Animate a soft golden glow.
- Display a button: Open Your Invitation / افتح دعوتك.

STEP 2 — OPENING ANIMATION

When the user clicks:
- The envelope flap opens in 3D.
- The gold seal fades or separates.
- A beautiful invitation card emerges.
- Background particles animate.
- Smooth camera or scene transition.
- Avoid excessive animation duration.

STEP 3 — PERSONALIZED MESSAGE

Display the guest's name dynamically.

Arabic:
"إلى السيد/السيدة [FIRST_NAME] [LAST_NAME]"

French:
"À l'attention de [FIRST_NAME] [LAST_NAME]"

Main message:

"بكل فخر واعتزاز، يشرفنا دعوتكم لمشاركتنا فرحة التخرج والاحتفال بهذا الإنجاز المميز."

French:
"C'est avec une immense joie que nous vous invitons à célébrer cette étape exceptionnelle et ce moment inoubliable."

Use elegant staggered text reveal.

STEP 4 — EVENT DETAILS

Display:
- Event title in Arabic and French.
- Date and time.
- Venue in both languages.
- Address.
- Optional event image.
- Google Maps link.

Use an elegant information layout with small animated icons.

STEP 5 — COUNTDOWN

Show:
- Days.
- Hours.
- Minutes.
- Seconds.

Countdown must:
- Use the event's actual configured date.
- Update correctly.
- Disappear or show a celebration state after the event begins.
- Handle invalid or missing dates gracefully.

STEP 6 — RSVP INTERACTION

Provide two primary actions:
- سأحضر — Je serai présent(e).
- أعتذر — Je ne pourrai pas assister.

If confirmed:
- Show attendee count selector within the authorized maximum.
- Allow an optional message.
- Submit RSVP securely.
- Show a beautiful success animation.

If declined:
- Allow optional message.
- Save the response.
- Show a polite confirmation animation.

If the guest has already responded:
- Show their saved RSVP status.
- Provide an option to update the response if enabled by event settings.

Prevent duplicate submissions and enforce all validation on the server.

STEP 7 — FINAL EXPERIENCE

After successful RSVP:
- Display a personalized thank-you message.
- Add subtle golden particles.
- Offer Add to Calendar.
- Offer Open Location in Google Maps.

---

# 7. LANGUAGE SUPPORT

Support:
- Arabic.
- French.

Default language: Arabic.

Add a visible language switcher:
العربية | Français

Requirements:
- Proper Arabic RTL.
- Proper French LTR.
- Correct text alignment.
- Appropriate typography for each language.
- No mixed-direction layout bugs.
- Localize all buttons, forms, labels, errors, and notifications.

Persist the selected language locally.

---

# 8. ADMIN AUTHENTICATION

Route:
/login

Use Supabase Auth.

Requirements:
- Email/password login.
- Server-side user verification.
- Server-side administrator email allow-list.
- Secure session handling.
- Protected admin endpoints.
- Logout.
- Clear unauthorized access errors.

Never trust frontend-only route guards.

Never expose SUPABASE_SERVICE_ROLE_KEY to the browser.

For a production implementation, use a secure server-managed session strategy with HttpOnly cookies or an appropriately configured Supabase SSR integration.

---

# 9. ADMIN DASHBOARD

Route:
/admin

Create a premium dashboard.

Visual direction:
Dark sidebar.
Light or charcoal content area.
Gold accents.
Elegant cards.
Clean charts.
Responsive layout.

Statistics:
- Total guests.
- Confirmed attendance.
- Declined invitations.
- Pending responses.
- Invitations viewed.
- RSVP response rate.

Charts:
- RSVP distribution.
- Guest response overview.
- Invitation activity over time, if reliable activity data exists.

Use realistic database-driven statistics.
Never hardcode dashboard statistics.

Add:
- Search.
- Filters.
- Pagination.
- Refresh.
- Empty states.
- Loading skeletons.
- Error states.

---

# 10. GUEST MANAGEMENT

Route:
/admin/guests

Features:

- Display guest list.
- Add guest manually.
- Edit guest.
- Delete guest.
- Search by name.
- Filter by RSVP status.
- Filter by invitation status.
- Filter by attendance count.
- View guest details.

Guest fields:
- First name.
- Last name.
- Phone.
- Email.
- Maximum allowed attendees.
- Invitation status.
- RSVP status.
- Attendance count.
- Creation date.
- Response date.

Use proper validation and confirmation dialogs.

---

# 11. EXCEL IMPORT

Allow CSV, XLSX, and XLS files.

Expected columns:
- first_name
- last_name
- phone
- email
- max_attendees

Import workflow:
1. Select file.
2. Validate file type and size.
3. Parse Excel data.
4. Preview rows before importing.
5. Show invalid rows.
6. Detect duplicates.
7. Allow correction or skipping.
8. Generate unique cryptographically secure tokens.
9. Store token hashes in the database.
10. Insert guests.
11. Display import summary.

The raw invitation token must never be stored in plaintext in the database.

For reliable sharing, securely preserve the generated raw token in a recoverable encrypted form or provide a deliberate token regeneration workflow.

Do not return invitation tokens in general guest-list APIs.

---

# 12. INVITATION LINK MANAGEMENT

Each guest must have one unique invitation token.

Example:
/invite/64-character-random-token

Requirements:
- Cryptographically secure random token.
- SHA-256 hash for database lookup.
- Never expose other guests.
- Never reveal email or phone on public invitation pages.
- Regeneration must invalidate previous links.
- Admin can copy a link.
- Admin can share using WhatsApp.
- Admin can mark an invitation as sent.

WhatsApp message must be personalized in Arabic and French.

Example:

Bonjour [FIRST_NAME],

Nous avons le plaisir de vous inviter à notre cérémonie de graduation.

يسرّنا دعوتكم لمشاركتنا فرحة التخرج.

Votre invitation personnelle:
[INVITATION_URL]

---

# 13. DATABASE DESIGN

Use PostgreSQL with migrations or SQL scripts.

Tables:

event_settings:
- id
- event_name
- event_name_ar
- event_name_fr
- description_ar
- description_fr
- event_date
- venue_ar
- venue_fr
- venue_address
- cover_image
- primary_color
- allow_rsvp_update
- created_at
- updated_at

guests:
- id
- first_name
- last_name
- phone
- email
- token_hash
- invitation_status
- rsvp_status
- attendance_count
- max_attendees
- rsvp_note
- responded_at
- created_at
- updated_at

invitation_events:
- id
- guest_id
- event_type
- created_at

Possible event types:
- viewed
- rsvp_confirmed
- rsvp_declined
- link_regenerated

Security:
- Enable RLS.
- No direct public guest-table access.
- No public anonymous read policies.
- Use controlled server APIs.
- Validate administrator authorization on every admin endpoint.
- Rate-limit public token lookups and RSVP submissions.
- Prevent token enumeration.
- Use database constraints.
- Avoid leaking sensitive guest information.

---

# 14. EVENT SETTINGS

Route:
/admin/settings

Allow administrators to configure:

- Graduation event title.
- Arabic title.
- French title.
- Arabic description.
- French description.
- Event date.
- Event time.
- Venue in Arabic.
- Venue in French.
- Full address.
- Cover image.
- RSVP update policy.
- Maximum attendance defaults.

Provide image upload using Supabase Storage where appropriate.

The public invitation page must load these values dynamically.

---

# 15. ADMIN INVITATION PREVIEW

Add:
- Preview invitation.
- Preview as Arabic.
- Preview as French.
- Mobile preview.
- Desktop preview.

The administrator should be able to preview the invitation before sharing it.

---

# 16. EXPORT AND REPORTS

Allow:
- Export guests to Excel.
- Export RSVP responses.
- Export confirmed attendees.
- Export declined invitations.
- Export pending invitations.

Include:
- Name.
- Phone.
- Email.
- RSVP status.
- Attendance count.
- Response date.

Do not expose export functionality to public users.

---

# 17. PERFORMANCE AND ACCESSIBILITY

Requirements:
- Mobile-first design.
- Responsive from small phones to large desktops.
- Lazy-loaded 3D.
- Optimized images.
- Reduced motion support.
- Keyboard navigation.
- Accessible form labels.
- Proper contrast.
- Loading states.
- Error boundaries.
- No unnecessary API calls.

Aim for strong Lighthouse scores without sacrificing the intended visual quality.

---

# 18. PROJECT STRUCTURE

Organize the code professionally:

app/
  assets/
  components/
    3d/
    invitation/
    admin/
    shared/
  composables/
  layouts/
  middleware/
  pages/
    index.vue
    login.vue
    invite/
      [token].vue
    admin/
      index.vue
      guests.vue
      settings.vue
      analytics.vue
  plugins/
  types/
  utils/

server/
  api/
    auth/
    admin/
    invitations/
  middleware/
  utils/
  services/

supabase/
  migrations/

public/
  images/
  models/
  fonts/

Use reusable components and typed interfaces.

Avoid giant Vue components.
Keep business logic out of presentation components.
Use server services for database operations.
Use clear naming conventions.

---

# 19. IMPLEMENTATION WORKFLOW

Do not try to generate everything in one giant file.

Implement in phases.

Phase 1:
- Inspect existing project.
- Configure Nuxt 4.
- Install compatible dependencies.
- Configure Tailwind.
- Establish design tokens.
- Create application structure.

Phase 2:
- Create SQL schema.
- Configure Supabase.
- Configure secure authentication.
- Configure server utilities.
- Implement validation and security.

Phase 3:
- Implement guest management.
- Implement Excel import and preview.
- Implement token generation.
- Implement invitation sharing.

Phase 4:
- Build public landing page.
- Build personalized invitation.
- Build 3D envelope.
- Build graduation scene.
- Implement cinematic animations.

Phase 5:
- Implement RSVP.
- Implement countdown.
- Implement event details.
- Implement Arabic/French localization.

Phase 6:
- Build complete admin dashboard.
- Implement settings.
- Implement analytics.
- Implement exports.

Phase 7:
- Run tests.
- Fix all TypeScript errors.
- Fix Nuxt build errors.
- Test mobile responsiveness.
- Verify authorization.
- Test invitation tokens.
- Test RSVP.
- Test Excel import.
- Optimize animations and loading.

---

# 20. CRITICAL CODING RULES

1. Actually create and modify files in the project.
2. Never provide pseudocode when runnable code is required.
3. Do not leave TODO placeholders for core features.
4. Do not fake API responses.
5. Do not hardcode guest names.
6. Do not hardcode dashboard statistics.
7. Do not expose service-role credentials.
8. Do not bypass authentication.
9. Do not rely on frontend-only security.
10. Do not use random external image URLs without verification.
11. Handle loading, errors, and empty states.
12. Use TypeScript correctly.
13. Follow Nuxt 4 directory conventions.
14. Test all critical workflows.
15. Keep the code maintainable and modular.

If something fails:
- Inspect the error.
- Identify the root cause.
- Fix the actual issue.
- Retest.

Do not silently ignore errors.

---

# 21. FINAL DELIVERY

At the end, provide:

1. Complete project file structure.
2. SQL migrations.
3. Environment variables example.
4. Installation instructions.
5. Development run instructions.
6. Supabase setup instructions.
7. Admin account creation instructions.
8. Excel template.
9. Deployment instructions.
10. Security checklist.
11. Tests and their results.

Start by inspecting the existing project directory and its current dependencies.

Then implement Phase 1 and continue systematically until the complete application works.

The final product must feel like a premium, cinematic graduation invitation experience — not a generic admin CRUD website.

**Design quality and user experience are as important as backend functionality.**