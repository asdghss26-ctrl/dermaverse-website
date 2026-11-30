<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, or code comments work, load the antislop skill for the task:
- Core filter, always on: `antislop`
- Authenticity: `antislop-authenticity`
- Code comments: `antislop-code`
- Copy & text: `antislop-copywriting`
- Dashboard / data: `antislop-dashboard`
- Design system: `antislop-designsystem`
- Forms / states: `antislop-forms`
- People: `antislop-human`
- Imagery: `antislop-imagery`
- Layout / composition: `antislop-layout`
- Mobile / responsive: `antislop-layoutmobile`
- Master taxonomy (P0-P6): `antislop-master`
- Mobile / native: `antislop-mobile`
- Motion: `antislop-motion`
- Navigation: `antislop-nav`
- UI / visual: `antislop-ui`
Before starting, ask the user when antislop applies: during the work, or after it is done.
<!-- antislop:end -->

---

## Codex Project Handover & Operational Rules (`DERMVERSE`)

Read `DERMVERSE_MASTER_HANDOVER.md` before making major changes.

### 1. Project Overview & Stack
- **Client:** Dr. Jansi’s DERMVERSE – Skin, Hair & Laser Clinic (Adyar, Chennai).
- **Stack:** Next.js `16.4.6` (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`), React `19.3.0`, TypeScript (`strict: true`), Tailwind CSS v4 (`@tailwindcss/turbopack`), Framer Motion `14.3.0`, Lucide React `1.59.0`, Firebase JS SDK `13.1.0` (Auth, Cloud Firestore, optional Analytics).

### 2. Critical Files & Architecture
- `src/app/layout.tsx` & `src/components/layout/PublicShell.tsx`: Root shell. `PublicShell` MUST isolate `/admin` routes (`pathname.startsWith("/admin")`) from public `Header`, `Footer`, and `MobileBottomBar`.
- `src/app/globals.css` & `DESIGN.md`: Authoritative palette (`#F7F3EA` cream, `#EAE4D9` taupe-soft, `#E8D8B8` taupe, `#C5A46D` champagne gold, `#244B3C` deep green, `#183D32` forest green, `#30291F` brown) and typography (`Bodoni Moda` display, `Jost` body). Preserve `[data-admin-shell]` typography overrides for `/admin`.
- `src/data/` & `src/lib/serviceCategories.ts`: Static content modules (`clinic.ts`, `services.js` + `services.d.ts` with 63 services routed via `src/app/services/[category]/page.tsx`, `heroSlides.ts`, `gallery.ts` with 11 items, `faqs.ts`, `reviews.ts`, `process.ts`, `navigation.ts`). Never invent medical claims, doctor memberships, or fake patient reviews.
- `src/lib/firebase.ts` & `src/lib/appointments.ts`: Firebase initialization and Cloud Firestore `appointments` CRUD + `onSnapshot` subscription. `normalizeTimeSlot()` maps `Slot 1`/`Slot 2`/`Slot 3` to `"Morning" | "Evening" | "Night"` for `/admin` Kanban columns.
- `src/app/admin/page.tsx`: Doctor Dashboard with Firebase Email/Password auth, Kanban & Table views, and Web Audio API notification chime (`public/sounds/notification.wav`). **No emojis** are allowed in `/admin` UI or notifications (use Lucide icons).

### 3. Security, Privacy & Environment Rules
- **NEVER** commit `.env.local`, raw credentials, or patient PII. Only `.env.example` may be tracked.
- **NEVER** expose Firebase Admin SDK secrets or weaken `firestore.rules`. Any change to `firestore.rules` must be reviewed carefully for patient privacy.
- **NEVER** modify or delete production Firestore `appointments` records without explicit user authorization.
- **NEVER** deploy automatically (`vercel`, `firebase deploy`, `git push`) without explicit permission.

### 4. Development & Verification Commands
- Dev server: `npm run dev` (`http://localhost:3000`)
- Type check: `npx tsc --noEmit`
- Lint: `npm run lint`
- Production build: `npm run build` (automatically runs `node scripts/check-hero-licenses.mjs` via `prebuild`)
- Preserve existing design, responsive mobile behaviour (`MobileBottomBar` keyboard-hide logic), and SEO routes (`robots.ts`, `sitemap.ts`, `JsonLd.tsx`) when making updates.
