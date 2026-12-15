# Deployment Guide

The root `vercel.json` deploys three services together:

```
Browser ── / ───────────────────▶ Vue 3 + Vite frontend
        ├─ /api/* ──────────────▶ Express API gateway
        │                           └─ internal BACKEND_URL binding ─▶ Express + Prisma API
        └─ /uploads/* ──────────▶ Express + Prisma API
                                                                         ├─ Managed PostgreSQL
                                                                         └─ Vercel Blob uploads
```

The SPA uses same-origin `/api` requests. Vercel's binding is runtime-only, so the browser cannot call it directly; the server-side gateway uses it to reach the API. `/uploads` remains a public asset route. The root rewrites preserve the API's existing `/api/...` paths.

## 1. Database — managed PostgreSQL

Create a managed PostgreSQL database (Neon, Supabase, Render, Railway, or another provider) and copy its connection string. Append `?sslmode=require` if the provider requires SSL.

The backend service runs `prisma generate` and `prisma migrate deploy` during its build. `DATABASE_URL` must therefore be configured in Vercel for both the build and runtime environments before deploying.

Run the seed once against the production database from a trusted local shell:

```bash
cd backend
npm run seed
```

Provide `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 10 characters), and optionally `ADMIN_NAME` in that shell. Do not commit credentials.

## 2. Vercel Services — frontend, gateway, and API

Import the repository as a Vercel project and keep its **Root Directory at the repository root**. Do not set it to `frontend` or `backend`; the root `vercel.json` owns the services configuration. Vercel Services are currently in Beta.

| Service | Root / framework | Entrypoint and build |
|---|---|---|
| `frontend` | `frontend/` · Vite | `npm ci`; `npm run build`; output `dist/` (includes the SEO `postbuild`) |
| `api_gateway` | `api-gateway/` · Express | `src/app.js`; `npm ci`; `npm run build` |
| `backend` | `backend/` · Express | `src/app.js`; `npm ci`; `npm run prisma:generate && npm run prisma:deploy` |

`backend/src/server.js` is for conventional local/hosted servers. Vercel serves the exported Express app in `backend/src/app.js`; it does not run the persistent `server.js` timer. A Vercel Cron Job invokes the authenticated retry endpoint once per minute instead.

Vercel evaluates the root rewrites in order: `/api` and `/api/*` go through the gateway, `/uploads` and `/uploads/*` go to the API service, and all other routes go to the Vite SPA. The frontend keeps the same `/api` and `/uploads` URL paths it uses locally. Leave `VITE_API_URL` unset for this deployment.

### Vercel environment variables

Set these in **Project Settings → Environment Variables** for Production and Preview as appropriate:

```ini
DATABASE_URL=postgresql://…          # Managed PostgreSQL URL; needed during backend build and runtime
JWT_SECRET=<random secret, 32+ chars>
NODE_ENV=production
COOKIE_CROSS_SITE=false              # Frontend and API use the same public origin
CRON_SECRET=<random value, 16+ chars>
ADMIN_EMAIL=admin@yourdomain.in       # Used when running the seed command
ADMIN_PASSWORD=<strong password>     # Used when running the seed command
ADMIN_NAME=Salon Admin               # Optional
```

Leave `VITE_API_URL` unset. `CLIENT_ORIGIN` is only needed if clients call the backend outside the gateway. Configure WhatsApp variables only when enabling live messaging.

### Durable admin image uploads

Vercel function filesystems are ephemeral/read-only. Create a **public Vercel Blob store** and connect it to this project (recommended: enable its Vercel OIDC connection). The backend uses the connected Blob store for admin uploads and returns the resulting public URL. If using a read-write token instead, configure `BLOB_READ_WRITE_TOKEN`. Without Blob credentials, uploads return an explicit `503` on Vercel; local development continues to use `backend/uploads/`.

### Scheduled notifications

The root configuration schedules `/api/internal/notifications/retry` every minute. Set `CRON_SECRET` in Vercel; Vercel sends it as a Bearer authorization header. The route rejects requests without the matching secret. Check **Observability → Schedules → Cron Jobs** after production deployment to verify invocations.

## 3. Post-deploy checklist

1. `GET https://<your-domain>/api/health` returns `{"success":true,…}` through the gateway.
2. Open the Vercel domain; the homepage loads catalog data and deep links such as `/services`, `/book`, and `/admin/login` load the SPA.
3. Sign in with the seeded `ADMIN_EMAIL` / `ADMIN_PASSWORD`, then change the password.
4. Make a test booking and confirm it appears in **Admin → Bookings → Pending**.
5. Check **Admin → Notifications** and the scheduled-job logs. WhatsApp rows are `SKIPPED` in simulation mode until valid Meta credentials are configured.
6. Verify admin login/logout, CSRF-protected updates, and cookies. `COOKIE_CROSS_SITE` should remain `false` for same-origin routing.
7. Test an admin image upload and confirm the returned public Blob URL loads.
8. For a custom domain, set `SITE_URL` in the frontend build environment and update `frontend/public/robots.txt` and `frontend/public/sitemap.xml`.

## 4. Local multi-service check

Run the services under Vercel's local router to test the root configuration and injected binding:

```bash
npx vercel dev --local
```

Normal local development remains unchanged: run the Express API on port `4000` and the Vite server on port `5173`; Vite proxies `/api` and `/uploads` directly to the API.

## 5. Separate hosting (optional)

The frontend still supports a separately hosted API by setting `VITE_API_URL` to that API's origin at frontend build time. For that setup, configure the API's `CLIENT_ORIGIN` to the frontend domain and set `COOKIE_CROSS_SITE=true`; the same-origin Vercel Services configuration above does not need those cross-site settings.

---

## 6. Backups & maintenance

- Managed Postgres providers include automated daily backups; keep them on.
- No destructive operations exist: services/staff/categories are deactivated, appointments are status-changed — history is never deleted.
- To rotate the JWT secret: change `JWT_SECRET` and redeploy; all admin sessions expire and must sign in again.
- To add an admin user: sign in as SUPER_ADMIN → `POST /api/admin/admins` with `{ email, name, password, role }` (see API.md §7.8). Disable leavers with `PATCH /api/admin/admins/:id/toggle`.
