# Deployment Guide

Target architecture:

```
Vercel (frontend, static SPA)  ──HTTPS──▶  Render / Railway (Express API)  ──▶  Managed PostgreSQL (Neon / Supabase / Render PG)
                                                   │
                                                   └─▶ WhatsApp Business Cloud API (Meta Graph)
```

---

## 1. Database — managed PostgreSQL

Any managed Postgres works (Neon free tier, Supabase, Render Postgres, Railway).

1. Create the database and copy the connection string.
2. If the provider requires SSL, append `?sslmode=require`.
3. Locally, run migrations + seed once against the cloud DB:
   ```bash
   cd backend
   DATABASE_URL="postgresql://...?sslmode=require" npx prisma migrate deploy
   DATABASE_URL="postgresql://...?sslmode=require" npm run seed
   ```
   (Or let the API run `prisma migrate deploy` on every deploy — see step 2.)

---

## 2. API — Render (or Railway)

**Render → New → Web Service** from your repo:

| Setting | Value |
|---|---|
| Root directory | `backend` |
| Build command | `npm install && npx prisma generate && npx prisma migrate deploy` |
| Start command | `npm start` |
| Health check path | `/api/health` |

**Environment variables** (Render → Environment):

```ini
DATABASE_URL=postgresql://…           # from step 1
NODE_ENV=production
PORT=10000                            # Render injects PORT automatically — do not set manually if it does
CLIENT_ORIGIN=https://your-site.vercel.app
JWT_SECRET=<openssl rand -hex 48>
JWT_EXPIRES_IN=12h
COOKIE_NAME=vs_admin_token
COOKIE_CROSS_SITE=true                # Vercel + Render are different sites → SameSite=None; Secure
WHATSAPP_MODE=live                    # or leave 'auto' — goes live when creds exist
WHATSAPP_PHONE_NUMBER_ID=…
WHATSAPP_ACCESS_TOKEN=…
WHATSAPP_GRAPH_VERSION=v21.0
WHATSAPP_TEMPLATE_NEW_BOOKING=…
WHATSAPP_TEMPLATE_CONFIRMED=…
WHATSAPP_TEMPLATE_CANCELLED=…
WHATSAPP_TEMPLATE_RESCHEDULED=…
ADMIN_EMAIL=admin@yourdomain.in
ADMIN_PASSWORD=<strong ≥ 10 chars>
ADMIN_NAME="Salon Admin"
```

> **Uploads on ephemeral disks.** Render/Railway instances have ephemeral filesystems — admin-uploaded
> images under `uploads/` survive restarts but not redeploys. For durable uploads, swap the storage in
> `middleware/upload.middleware.js` for S3/R2/Cloudinary, or simply keep using image URLs/paths in the
> admin forms (the URL field accepts any absolute URL).
>
> **Free-tier sleep.** If the service sleeps when idle, run `npm run whatsapp:retry` from a scheduled
> job (Render Cron Job / GitHub Action every 10 min) so queued WhatsApp messages still drain.

**Railway:** same idea — root `backend`, start `npm start`, build `npm install && npx prisma generate && npx prisma migrate deploy`, add the same variables.

---

## 3. Frontend — Vercel

**Vercel → New Project** → import the repo:

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Framework preset | Vite |
| Build command | `npm run build` (runs `postbuild` → SEO shells) |
| Output directory | `dist` |

**Environment variable** (Production):

```ini
VITE_API_URL=https://your-api-service.onrender.com
```

`vercel.json` is included with an SPA rewrite so every route (`/services`, `/book`, `/admin/…`) serves `index.html`:

```json
{ "rewrites": [{ "source": "/((?!api/).*)", "destination": "/index.html" }] }
```

**After the first deploy:** update `CLIENT_ORIGIN` on the API to the exact Vercel URL(s). Comma-separate previews if needed: `https://your-site.vercel.app,https://your-site-git-main.vercel.app`.

---

## 4. Post-deploy checklist

1. `GET https://<api>/api/health` → `{"success":true,…}`.
2. Open `https://your-site.vercel.app` — home page loads catalog data (API + CORS OK).
3. Sign in at `/admin/login` with `ADMIN_EMAIL` / `ADMIN_PASSWORD` — then **change the password**.
4. Make a test booking as a customer; confirm it appears in **Admin → Bookings → Pending**.
5. Confirm it in admin; check **Admin → Notifications** for the outbox row (SENT when live, SKIPPED/“simulated” without credentials).
6. Check the browser console — no CORS or cookie errors. If `/auth/me` fails silently after login, verify `COOKIE_CROSS_SITE=true` and that the API is HTTPS.
7. Verify `https://your-site.vercel.app/robots.txt` and `/sitemap.xml` (edit the domain inside `public/robots.txt` + `public/sitemap.xml` + `prerender-seo.js` `SITE_URL` if your domain differs from `velvetsage.in`).

---

## 5. Local production dry-run

```bash
cd backend && NODE_ENV=production node src/server.js          # API on :4000

cd frontend && VITE_API_URL= npm run build && npm run preview # serves dist/ on :4173
# Vite preview does NOT proxy /api — set VITE_API_URL=http://localhost:4000 before building to test
# against a local API, and add http://localhost:4173 to CLIENT_ORIGIN.
```

---

## 6. Backups & maintenance

- Managed Postgres providers include automated daily backups; keep them on.
- No destructive operations exist: services/staff/categories are deactivated, appointments are status-changed — history is never deleted.
- To rotate the JWT secret: change `JWT_SECRET` and redeploy; all admin sessions expire and must sign in again.
- To add an admin user: sign in as SUPER_ADMIN → `POST /api/admin/admins` with `{ email, name, password, role }` (see API.md §7.8). Disable leavers with `PATCH /api/admin/admins/:id/toggle`.
