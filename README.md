# Velvet & Sage Hair Studio

A complete, production-ready salon website and booking system — original branding for a hair studio in **Vadodara, Gujarat (India)**.

The storefront replicates the layout language of a modern salon template (sage hero bands, arch-masked photography, Nixie One + Raleway typography, charcoal/peach/blush palette) while every word, price, photo and identity is original to Velvet & Sage.

| Layer | Stack |
|---|---|
| Frontend | Vue 3 (JavaScript only), Vite, Tailwind CSS, PrimeVue, Vue Router, Pinia, Axios |
| Backend | Node.js, Express, Prisma ORM, PostgreSQL, Zod, JWT + bcrypt, Helmet, express-rate-limit |
| Messaging | WhatsApp Business **Cloud API** (Meta Graph) — server-side only, simulation mode without credentials |
| Hosting | Frontend, API gateway and API → Vercel Services · DB → managed PostgreSQL |

---

## 1. Repository layout

```
velvet-sage/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # 17 models — appointments, staff, hours, notifications, reviews…
│   │   ├── migrations/            # 20261215062308_init, 20261215062518_gallery_reviews
│   │   └── seed.js                # categories, 19 services, 4 staff, hours, 5 showcase reviews, gallery
│   ├── src/
│   │   ├── config/                # env.js, prisma.js
│   │   ├── controllers/           # booking, availability, catalog, auth, admin, contact
│   │   ├── middleware/            # auth (JWT cookie), csrf, validate, upload, error
│   │   ├── routes/                # public.routes.js, auth.routes.js, admin.routes.js
│   │   ├── services/              # availability, booking, notification, whatsapp, settings
│   │   ├── utils/                 # AppError, time, retryNotifications.js (CLI)
│   │   ├── validators/schemas.js  # every request schema (Zod)
│   │   ├── app.js  server.js
│   ├── uploads/                   # admin-uploaded images (served at /uploads)
│   ├── .env.example
│   └── package.json
├── api-gateway/       # Express proxy; uses a Vercel service binding to reach the private API
├── frontend/
│   ├── public/                    # images/, robots.txt, sitemap.xml
│   ├── scripts/prerender-seo.js   # post-build per-route SEO shells
│   ├── src/
│   │   ├── assets/css/main.css + fonts/   # Tailwind layers, self-hosted fonts
│   │   ├── components/
│   │   │   ├── site/    SiteHeader, SiteFooter, PageHero, ExtensionsBand,
│   │   │   │            TestimonialsCarousel, InstaStrip
│   │   │   ├── booking/ BookingStepService, BookingStepStaff, BookingStepDateTime,
│   │   │   │            BookingStepDetails, BookingSummary
│   │   │   ├── admin/   ImageUploadField
│   │   │   └── ui/      BaseModal, ToastHost
│   │   ├── composables/  useSeo, useReveal (v-reveal), useToast, useAdminBadges
│   │   ├── layouts/      SiteLayout, AdminLayout
│   │   ├── pages/        10 public pages
│   │   │   └── admin/    10 admin pages
│   │   ├── router/index.js  (lazy routes + admin guard)
│   │   ├── services/     api.js (axios + CSRF), catalog.service.js, admin.service.js
│   │   ├── stores/       site.store, booking.store, auth.store
│   │   └── utils/format.js
│   ├── .env.example
│   └── vite.config.js
├── docs/
│   ├── API.md                     # full REST reference
│   ├── DEPLOYMENT.md              # Vercel Services + managed Postgres
│   ├── WHATSAPP_SETUP.md          # Meta Cloud API, templates, go-live checklist
│   ├── ADMIN_GUIDE.md             # admin init, daily use, booking rules explained
│   └── VERIFICATION.md            # the 18-item verification checklist with real results
└── README.md
```

---

## 2. Quick start (local development)

**Prerequisites:** Node 18+, PostgreSQL 14+ (any local or hosted instance).

```bash
# ── Backend ─────────────────────────────────────────────
cd backend
cp .env.example .env               # set DATABASE_URL, JWT_SECRET, ADMIN_EMAIL/PASSWORD
npm install
npx prisma migrate dev             # creates the schema
npm run seed                       # menu, staff, hours, reviews, gallery + admin account
npm run dev                        # http://localhost:4000  (health: /api/health)

# ── Frontend (new terminal) ─────────────────────────────
cd frontend
cp .env.example .env               # leave VITE_API_URL empty for local (Vite proxy)
npm install
npm run dev                        # http://localhost:5173
```

Open <http://localhost:5173> for the site and <http://localhost:5173/admin/login> for the dashboard.

> **Seeded admin credentials** come from `backend/.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`). The local
> development account used while building this project was `admin@velvetsage.in` — change the password
> immediately from **Admin → Settings → Your Account** before any real deployment.

**Production build (frontend):**

```bash
cd frontend && npm run build
# → dist/  (+ postbuild prerender-seo writes static title/description shells per route)
```

---

## 3. What's included

### Public website
- **Home** — hero (sage band, arch photo, script welcome), intro, four service previews, extensions feature band, 5-review carousel (autoplay, pause-on-hover, dots), Instagram strip, contact info + map, footer with quick links — all built to the reference geometry (1300px band, 45/55 split, 35px uppercase display headings).
- **Services** — page hero, *Price Guide* tables per category (peach tint, pink dividers), full menu cards with name, description, price, duration, image and a **Book** button that pre-selects the service in the wizard. Anchors `#haircuts`, `#colour`, `#styling`, `#treatments`.
- **Gallery** — responsive 4/2-column grid, category filters, lazy-loaded images, load-more, accessible lightbox (keyboard ←/→/Esc).
- **About** — story, product values, ethos (4 values), quote band, Instagram strip.
- **Team** — staff cards with photo, name bar, bio, working days and *Book with …* deep link.
- **Contact** — form (validated, honeypot, rate-limited), info band (address / phone / email / WhatsApp), opening hours from the DB, embedded Google Map.
- **Booking** — the 5-step wizard (below).
- **Manage Booking** — lookup with reference + last 4 phone digits; view and cancel.
- **404** page, `robots.txt`, `sitemap.xml`, per-route SEO titles/descriptions/OG tags, JSON-LD `HairSalon` schema.

### Booking wizard (internal, 5 steps, no external redirect)
1. **Services** — one or more (limit `maxServicesPerBooking`, default 3), live total price & duration.
2. **Stylist** — eligible staff only, or **No Preference**.
3. **Date & Time** — month calendar with per-day availability dots, time slots grouped Morning/Afternoon/Evening. Availability is computed server-side from: salon hours, staff working hours, staff time-off, blocked salon dates/slots, existing appointments (PENDING/CONFIRMED/COMPLETED), per-service buffers + default buffer, slot grid interval, minimum lead time, advance-booking window.
4. **Customer info** — name, mobile with country code picker (default 🇮🇳 +91), email, notes — validated client- and server-side.
5. **Confirmation** — the booking exists only after a **Serializable transaction** with an advisory lock; the customer sees a unique reference (`VS-XXXXXX`), full summary, status and next steps.

### WhatsApp notifications (official Cloud API)
- Every lifecycle event is queued as a `NotificationLog` outbox row with a dedupe key: `NEW_BOOKING`, `BOOKING_CONFIRMED`, `BOOKING_CANCELLED`, `BOOKING_REJECTED`, `BOOKING_COMPLETED`, `BOOKING_NO_SHOW`, `BOOKING_RESCHEDULED`.
- Messages are rendered server-side in the fixed format (`NEW SALON APPOINTMENT / Booking ID / Customer / Phone / Email / Service / Stylist / Date / Time / Duration / Total / Notes / Status: …`) and sent to the **salon's WhatsApp number** via `POST https://graph.facebook.com/v21.0/{phoneNumberId}/messages`.
- Retries: up to 8 attempts with exponential backoff (30s × 4ⁿ), drained by an in-process loop every 60 s; manual retry from **Admin → Notifications** or `npm run whatsapp:retry`.
- **Simulation mode** (default without credentials): the message is rendered and logged (`SKIPPED`) so the whole flow is testable without a Meta account.
- Credentials live only in backend environment variables. The salon's notification number is editable in Admin → Settings.

### Admin dashboard (`/admin`, protected)
| Page | Capabilities |
|---|---|
| Login | Email + password (bcrypt cost 12), HTTP-only cookie, rate-limited (10/15 min/IP) |
| Dashboard | Today's schedule, pending/confirmed/revenue stats, 6-month revenue bars, recent activity |
| Bookings | Search by name/phone/reference, filter by status + date range, pagination, detail drawer: confirm / reject / cancel / complete / no-show / reinstate, **reschedule** with live slot picker, internal notes, resend WhatsApp, per-booking notification log + status history |
| Services | Category & service CRUD, image upload, featured flag, buffer override, sort order, activate/deactivate (soft delete) |
| Team | Staff CRUD, service capability checklist, weekly hours editor, full-day time-off list, activate/deactivate |
| Availability | Salon opening hours, slot interval, default buffer, minimum notice, book-ahead window, block whole days or partial windows |
| Gallery | Upload photos, category, alt text, sort order, delete |
| Reviews | Approve/unpublish, mark as showcase, delete |
| Notifications | Outbox log with filters, rendered message preview, retry single / retry all failed |
| Settings | Salon identity, phone, WhatsApp number, address, socials, currency, timezone, policies, booking behaviour, WhatsApp live/simulation status, change password, admin user list |
| Contact messages | Stored via `/api/contact`, marked read from the API (`GET /api/admin/contact-messages`) |

### Security
- Admin JWT in **HTTP-only** cookie (`SameSite=Lax`, or `None; Secure` when `COOKIE_CROSS_SITE=true`); optional Bearer for tooling.
- **CSRF** double-submit token (`vs_csrf` cookie echoed in `X-CSRF-Token`) on all admin/auth mutations — self-healing in the SPA.
- bcrypt password hashing; constant-time login comparison; session re-validated against the DB on every request (disabled accounts are cut off immediately).
- Server-side re-validation of every booking (slot taken → `409 SLOT_TAKEN`); honeypot field on public forms; Zod validation; rate limits on bookings, contact, reviews, login and global API.
- Helmet headers, strict CORS allowlist, 200 kb JSON limit, upload type/size checks, no public admin endpoints, customers have no accounts.

### Database
PostgreSQL via Prisma — 17 models: `AdminUser`, `Customer`, `ServiceCategory`, `Service`, `Staff`, `StaffService`, `StaffWorkingHour`, `StaffTimeOff`, `SalonHour`, `BlockedTime`, `Appointment`, `AppointmentService`, `AppointmentStatusHistory`, `NotificationLog`, `Setting`, `GalleryImage`, `Review`, `ContactMessage`.
Times are integer minutes-from-midnight; dates are UTC-midnight calendar days; all display formatting uses the salon timezone from settings (`Asia/Kolkata`). Appointments are never hard-deleted (statuses only).

---

## 4. Documentation index

| Doc | What it covers |
|---|---|
| [docs/API.md](docs/API.md) | Every endpoint, payload, response shape, error codes |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Vercel Services, managed Postgres, environment variables, cookies, migrations |
| [docs/WHATSAPP_SETUP.md](docs/WHATSAPP_SETUP.md) | Meta app, phone number id, permanent token, template approval and mapping, testing, go-live |
| [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md) | First login, creating staff/services, booking rules explained, daily workflow |
| [docs/VERIFICATION.md](docs/VERIFICATION.md) | 18-item verification checklist with the tests that were actually run |

---

## 5. Placeholders you should personalise

All editable from **Admin → Settings** (no code changes): salon name, tagline, phone, WhatsApp number, email, address, map query, Instagram/Facebook URLs, currency, timezone, policies, booking behaviour. Seed content (services, prices, staff, reviews, gallery photos) is sample data to replace with your real menu and photography — stock placeholder photos live in `frontend/public/images/` and are safe to swap file-for-file.
