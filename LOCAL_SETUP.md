# Run Velvet & Sage on your machine

Everything is pre-configured — the only prerequisites are **Node.js 18+** and **PostgreSQL** (local install or Docker).

```
velvet-sage/
├── backend/          Express + Prisma API  (folder already has a ready .env)
├── frontend/         Vue 3 + Vite site    (folder already has a ready .env)
├── docker-compose.yml  optional: one-command Postgres
├── docs/             API, deployment, WhatsApp, admin guide, verification
└── LOCAL_SETUP.md    this file
```

---

## 1. Database

Pick whichever you have:

**Option A — Docker (easiest, no local Postgres needed):**

```bash
docker compose up -d db
```

That starts PostgreSQL 16 on `127.0.0.1:5432` with user `postgres`, password `postgres`, database `velvet_sage` — exactly what `backend/.env` expects.

**Option B — your own PostgreSQL** (local service, Postgres.app, pgAdmin, etc.):

```sql
CREATE DATABASE velvet_sage;
```

Then make sure `backend/.env → DATABASE_URL` matches your username/password/port:
`postgresql://USER:PASSWORD@127.0.0.1:5432/velvet_sage?schema=public`

> Using a cloud database (Neon/Supabase) instead? Paste its URL into `DATABASE_URL` and add `?sslmode=require`.

---

## 2. Backend — install, migrate, seed, run

```bash
cd backend
npm install
npx prisma migrate deploy     # creates all tables (17 models)
npm run seed                  # menu (19 services), 4 staff, hours, 5 reviews, 18 gallery photos, admin user
npm run dev                   # → API on http://localhost:4000  (health: http://localhost:4000/api/health)
```

> `npm run seed` is idempotent — safe to re-run. It creates the admin account from `backend/.env`
> (`admin@velvetsage.in` / `Velvet@2026!`) — change the password after first login.

---

## 3. Frontend — install and run (new terminal)

```bash
cd frontend
npm install
npm run dev                   # → http://localhost:5173
```

Vite proxies `/api` and `/uploads` to `http://127.0.0.1:4000`, so no CORS setup is needed locally.

| URL | What |
|---|---|
| http://localhost:5173 | Public website |
| http://localhost:5173/book | 5-step booking wizard |
| http://localhost:5173/booking/lookup | Manage / cancel a booking |
| http://localhost:5173/admin/login | Admin dashboard — `admin@velvetsage.in` / `Velvet@2026!` |

---

## 4. Try the main flows

1. **Book** as a customer (Home → Book, or a service’s Book button). Pick services → stylist → date/time → details → confirm. You get a reference like `VS-7K2M9Q`.
2. Open **Admin → Bookings** — the new booking is under *Pending*. Click it → **Confirm**. The status history updates.
3. **Admin → Notifications** — every event queued a WhatsApp message. Locally `WHATSAPP_MODE=simulate`, so rows show `SKIPPED` with the rendered message (click *View message* to read exactly what would be sent).
4. **Booking lookup** — enter your reference + the last 4 digits of the phone to view or cancel.

---

## 5. Going live on WhatsApp (optional, when your Meta credentials are ready)

Edit `backend/.env`:

```ini
WHATSAPP_MODE=live            # or 'auto'
WHATSAPP_PHONE_NUMBER_ID=…    # Meta → WhatsApp → API Setup → Phone number ID
WHATSAPP_ACCESS_TOKEN=…       # permanent System User token
```

Restart the backend. Admin → Settings should show **Live**, and new rows go to `SENT`. Full walkthrough (templates, 24-hour window, troubleshooting): `docs/WHATSAPP_SETUP.md`.

---

## 6. Troubleshooting

| Symptom | Fix |
|---|---|
| `Can't reach database server at 127.0.0.1:5432` | Postgres isn’t running, or `DATABASE_URL` doesn’t match. `docker compose up -d db`, or fix the URL. |
| `P1000 authentication failed` | Wrong user/password in `DATABASE_URL`. |
| `EADDRINUSE :4000` / `:5173` | Another process is on the port. Stop it or change `PORT` in `backend/.env` (then also update `frontend/vite.config.js` proxy target). |
| Frontend loads but services/staff never appear | Backend isn’t running on :4000 — start it and refresh. |
| `npm run seed` warns “ADMIN_EMAIL / ADMIN_PASSWORD missing or too short” | Set them in `backend/.env` (password ≥ 10 chars) and re-run `npm run seed`. |
| Login says the password is wrong | The seed only creates the admin once. Re-run `npm run seed` (it won’t overwrite an existing user) or reset the password hash by deleting the row and re-seeding. |
| Admin “Security check failed” on save | Hard-refresh the page once (the CSRF cookie is re-issued on login). |
| WhatsApp rows stay `SKIPPED` | Expected in `simulate` mode. Set credentials + `WHATSAPP_MODE=live` for real sends. |
| Uploaded image “goes missing” after redeploy | Local `uploads/` is fine; on Render/Railway the disk is ephemeral — see `docs/DEPLOYMENT.md`. |

---

## 7. Useful commands

```bash
# backend
npm run prisma:studio        # browse the database in a GUI
npm run whatsapp:retry       # force-drain queued notifications
npm run whatsapp:retry -- --dry   # list what would be sent

# frontend
npm run build                # production build → dist/ (+ SEO shells)
npm run preview              # serve the production build locally
```

More reading: `README.md` (overview) · `docs/API.md` · `docs/ADMIN_GUIDE.md` · `docs/DEPLOYMENT.md` · `docs/WHATSAPP_SETUP.md` · `docs/VERIFICATION.md`.
