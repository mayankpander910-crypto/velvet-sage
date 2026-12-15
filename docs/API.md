# REST API Reference

Base URL (local): `http://localhost:4000/api` · Vercel Services: same-origin `/api` · Separate API host: `https://<your-api-host>/api`

All responses are JSON in one envelope:

```jsonc
// success
{ "success": true, "data": { ... } }
// error
{ "success": false, "error": { "code": "SLOT_TAKEN", "message": "…", "details": [ … ] } }
```

| HTTP | `error.code` examples | Meaning |
|---|---|---|
| 400 | `WRONG_PASSWORD` | Bad request |
| 401 | `UNAUTHENTICATED`, `TOKEN_INVALID`, `INVALID_CREDENTIALS` | Not signed in / bad credentials |
| 403 | `FORBIDDEN`, `ACCOUNT_DISABLED`, `CSRF_MISSING`, `CSRF_INVALID` | Not allowed |
| 404 | `NOT_FOUND` | Missing resource |
| 409 | `SLOT_TAKEN`, `DUPLICATE`, `INVALID_STATE`, `CATEGORY_NOT_EMPTY` | Conflict with current state |
| 413 | `FILE_TOO_LARGE` | Upload too big |
| 422 | `VALIDATION` | Body/query failed validation — `details` lists field paths |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL` | Server error (details logged server-side only) |

**Auth model**
- Public customer endpoints: no auth, no cookies, rate-limited.
- Admin endpoints (`/api/admin/*`, `/api/auth/me`, `/api/auth/change-password`): require the admin JWT in the HTTP-only cookie `vs_admin_token` (set by `POST /api/auth/login`). Tooling may instead send `Authorization: Bearer <jwt>`.
- **CSRF:** every unsafe method (`POST/PUT/PATCH/DELETE`) on `/api/admin/*` and `POST /api/auth/change-password` must echo the readable `vs_csrf` cookie in the `X-CSRF-Token` header. The cookie is issued on login (`csrfToken` in the response body) and via `GET /api/auth/csrf`.

**Rate limits** — global 300 req/min/IP on `/api`; `POST /api/bookings` and `POST /api/bookings/:ref/cancel` 12 per 10 min/IP; `POST /api/contact` 6 per 15 min/IP; `POST /api/reviews` 12 per 10 min/IP; `POST /api/auth/login` 10 per 15 min/IP.

---

## 1. Health

`GET /api/health` → `{ status: "ok", time }`

---

## 2. Public catalog (read-only)

| Endpoint | Returns |
|---|---|
| `GET /api/catalog/services` | Active categories (sorted) each with `services[]`: `id, name, slug, description, price, durationMinutes, imageUrl, isFeatured, sortOrder` |
| `GET /api/catalog/staff` | Active staff: `id, name, title, bio, photoUrl, sortOrder, serviceIds[], workingDays[]` |
| `GET /api/catalog/settings` | Public settings subset: salonName, tagline, phone, whatsappNumber, email, addressLine1/2, mapQuery, instagramUrl, facebookUrl, currency, currencySymbol, timezone, locale, bookingIntervalMinutes, defaultBufferMinutes, minLeadTimeMinutes, maxAdvanceDays, maxServicesPerBooking, autoConfirmBookings, policies |
| `GET /api/catalog/hours` | 7 rows `{ dayOfWeek, isClosed, openMinute, closeMinute }` (0 = Sunday) |
| `GET /api/catalog/gallery` | Active gallery images `{ id, url, alt, category, sortOrder }` |
| `GET /api/catalog/reviews` | Showcase reviews (or verified when `showVerifiedReviews`) `{ id, authorName, rating, comment, createdAt }` |

---

## 3. Availability

### `GET /api/availability`
Query: `date=YYYY-MM-DD` (required) · `duration=<minutes>` (required, total of selected services) · `staffId=<id>` (optional — omit for *No Preference*) · `serviceIds=a,b,c` (optional, comma separated)

Response `data`:
```jsonc
{
  "date": "2026-12-25",
  "duration": 45,
  "slots": [{ "time": 600, "label": "10:00am", "staffIds": ["…"] }],
  "reason": null // or PAST_DATE | TOO_FAR | SALON_CLOSED | SALON_BLOCKED | NO_SLOTS
}
```
Slot times are minutes from midnight. With **No Preference**, a slot is offered if *any* staff member can do it; `staffIds` lists who.

### `GET /api/availability/month`
Query: `month=YYYY-MM` (required) · `duration` (required) · `staffId?` · `serviceIds?`

Response: `[{ "date": "2026-12-01", "available": false, "slotCount": 0 }, …]` — one row per day of the month.

**How availability is computed** (`services/availability.service.js`): the day window is the intersection of salon hours and the staff member's working hours, minus salon blocked times, minus staff time-off, minus existing appointments (statuses PENDING/CONFIRMED/COMPLETED expanded by their buffer). Candidate start times step on `bookingIntervalMinutes`; each candidate must fit `duration` inside the window, not overlap any blocked interval, and start at least `minLeadTimeMinutes` from now. With no `staffId`, the union across all active staff eligible for `serviceIds` is returned.

---

## 4. Bookings (public)

### `POST /api/bookings`
```jsonc
{
  "serviceIds": ["cuid1", "cuid2"],   // 1–5 ids; must total ≤ maxServicesPerBooking
  "staffId": "any",                   // "any" or a staff id
  "date": "2026-12-25",
  "startMinute": 600,                 // must be a currently offered slot
  "customer": { "name": "Priya Mehta", "phone": "919825012345", "email": "priya@example.com" },
  "notes": "First visit",             // optional ≤ 500
  "website": ""                       // honeypot — must be empty
}
```
**201** → the public appointment shape:
```jsonc
{
  "id": "…", "reference": "VS-982JHR", "status": "PENDING",
  "date": "2026-12-25", "dateLabel": "Fri, 25 Dec, 2026",
  "startMinute": 600, "endMinute": 645, "timeLabel": "10:00am – 10:45am",
  "durationMinutes": 45, "totalPrice": 650, "totalLabel": "₹650",
  "customerName": "Priya Mehta", "customerPhone": "919825012345", "customerEmail": "priya@example.com",
  "customerNotes": "First visit",
  "staff": { "id": "…", "name": "Anaya Desai", "title": "Founder & Creative Director", "photoUrl": "/images/staff-anaya.jpg" },
  "services": [{ "id": "…", "name": "Ladies Haircut", "price": 650, "durationMinutes": 45 }],
  "createdAt": "2026-12-15T10:22:41.000Z"
}
```
Errors: `409 SLOT_TAKEN` (taken between load and submit), `422 VALIDATION`, `429 RATE_LIMITED`.

**Concurrency:** inside a Prisma interactive transaction (Serializable) the API takes `pg_advisory_xact_lock(hashtext(staffId || '|' || date))`, re-checks availability, then inserts appointment + services + status history + notification outbox row. Two customers racing for the same slot can never both succeed.

If `autoConfirmBookings` is true the appointment starts `CONFIRMED`, otherwise `PENDING`. A `NEW_BOOKING` notification is queued either way.

### `GET /api/bookings/:reference?phone=2345`
Lookup. If `phone` is given, its last 4 digits must match. → same shape as above. `404` otherwise.

### `POST /api/bookings/:reference/cancel`
Body `{ "phone": "2345" }` (last 4+ digits). Allowed for PENDING/CONFIRMED before start. Status → `CANCELLED`, `BOOKING_CANCELLED` queued. `409 INVALID_STATE` if already cancelled/rejected/completed.

### `POST /api/reviews`
Body `{ "reference": "VS-…", "rating": 1-5, "comment": "…" }`. Allowed only for COMPLETED appointments and once each. `409 DUPLICATE` otherwise.

---

## 5. Contact

`POST /api/contact` — body `{ name, email, phone?, message, website }` (honeypot `website` must be empty). Stored as `ContactMessage`, visible in admin. **201** `{ id }`.

---

## 6. Auth

| Endpoint | Body | Notes |
|---|---|---|
| `GET /api/auth/csrf` | — | Issues/returns `{ csrfToken }` and sets the `vs_csrf` cookie |
| `POST /api/auth/login` | `{ email, password }` | Sets `vs_admin_token` + `vs_csrf` cookies; body includes `csrfToken` and the admin profile |
| `POST /api/auth/logout` | — | Clears both cookies |
| `GET /api/auth/me` | — | Requires session → `{ id, email, name, role }` |
| `POST /api/auth/change-password` | `{ currentPassword, newPassword ≥ 10 }` | Requires session + CSRF header |

---

## 7. Admin — `/api/admin/*`

All require the admin cookie **and** (for unsafe methods) `X-CSRF-Token`.

### 7.1 Dashboard
`GET /api/admin/dashboard` →
```jsonc
{
  "stats": { "total": 12, "today": 2, "pending": 3, "confirmed": 5, "cancelled": 1, "completed": 3, "upcoming": 6, "revenue": 18400, "revenueLabel": "₹18,400" },
  "todayAppointments": [ /* admin appointment shape */ ],
  "recent": [ /* last 6, admin shape */ ],
  "revenueByMonth": [{ "month": "2026-12", "amount": 18400 }],
  "nowMinute": 1045, "today": "2026-12-15",
  "whatsappLive": false,
  "failedNotifications": 0, "pendingReviews": 1, "unreadMessages": 0, "gallery": 18
}
```

**Admin appointment shape** = public shape + `internalNotes`, `bufferMinutes`, `statusHistory[] { id, from, to, note, at, by }`, `notifications[] { id, type, status, attempts, lastError, createdAt, sentAt }`.

### 7.2 Bookings
| Method & path | Body | Effect |
|---|---|---|
| `GET /api/admin/bookings` | query: `status?`, `from?`, `to?`, `q?` (name/phone/reference), `page`, `limit≤100` | `{ items[], total, page, pages }`, newest first |
| `GET /api/admin/bookings/:id` | — | Admin shape |
| `PATCH /api/admin/bookings/:id/status` | `{ status: PENDING\|CONFIRMED\|REJECTED\|CANCELLED\|COMPLETED\|NO_SHOW, note? }` | Validated transition; writes status history; queues the matching WhatsApp notification (reschedule/cancel/confirm etc.). Reinstating a cancelled booking re-checks availability (`409 SLOT_TAKEN` if the slot was taken). |
| `PATCH /api/admin/bookings/:id/reschedule` | `{ date, startMinute, staffId?, note? }` | Advisory-locked re-booking; queues `BOOKING_RESCHEDULED` |
| `PATCH /api/admin/bookings/:id/notes` | `{ internalNotes }` (≤1500) | Internal only |
| `POST /api/admin/bookings/:id/notify` | — | Re-queues the current-status notification (`resend-<ts>` dedupe) |

### 7.3 Services & categories
| Method & path | Body |
|---|---|
| `GET /api/admin/services` | Categories with `services[]` (incl. `staff[]`, `_count.appointments`) |
| `POST /api/admin/services` | `{ name, categoryId, description, price, durationMinutes, bufferMinutes?, imageUrl?, isActive?, isFeatured?, sortOrder? }` |
| `PATCH /api/admin/services/:id` | any subset of the above |
| `DELETE /api/admin/services/:id` | soft — sets `isActive=false` |
| `POST /api/admin/categories` | `{ name, description?, imageUrl?, sortOrder?, isActive? }` |
| `PATCH /api/admin/categories/:id` | subset |
| `DELETE /api/admin/categories/:id` | 409 `CATEGORY_NOT_EMPTY` if active services remain |

### 7.4 Staff
| Method & path | Body |
|---|---|
| `GET /api/admin/staff` | staff with `serviceIds[]`, `workingHours[]`, upcoming `timeOff[]`, `appointmentCount` |
| `POST /api/admin/staff` | `{ name, title, bio?, photoUrl?, email?, phone?, serviceIds[], isActive?, sortOrder? }` — seeds Mon–Sat 10:00–19:00 hours |
| `PATCH /api/admin/staff/:id` | subset; `serviceIds` replaces capabilities |
| `DELETE /api/admin/staff/:id` | soft — `isActive=false` |
| `PUT /api/admin/staff/:id/hours` | `{ hours: [{ dayOfWeek, isWorking, startMinute, endMinute }×≤7], timeOff?: [{ date, startMinute?, endMinute?, reason? }] }` — `timeOff` replaces the list |

### 7.5 Availability admin
| Method & path | Body |
|---|---|
| `GET /api/admin/salon-hours` | 7 rows |
| `PUT /api/admin/salon-hours` | `{ hours: [{ dayOfWeek, isClosed, openMinute, closeMinute }×7] }` |
| `GET /api/admin/blocked-times` | `[{ id, date, startMinute, endMinute, reason, allDay }]` |
| `POST /api/admin/blocked-times` | `{ date, allDay?, startMinute?, endMinute?, reason? }` |
| `DELETE /api/admin/blocked-times/:id` | — |

### 7.6 Settings
`GET /api/admin/settings` → `{ settings: {…all keys}, whatsapp: { mode, configured, live, graphVersion, templates, hasAccessToken, hasPhoneNumberId } }` (the token itself is never returned).

`PUT /api/admin/settings` — any subset of: `salonName, tagline, phone, whatsappNumber, email, addressLine1, addressLine2, mapQuery, instagramUrl, facebookUrl, currency, currencySymbol, timezone, locale, bookingIntervalMinutes, defaultBufferMinutes, minLeadTimeMinutes, maxAdvanceDays, maxServicesPerBooking, autoConfirmBookings, showVerifiedReviews, cancellationPolicy, latePolicy, allergyPolicy`.

### 7.7 Notifications
| Method & path | Effect |
|---|---|
| `GET /api/admin/notifications` | query `status?` (`ALL\|PENDING\|SENT\|FAILED\|SKIPPED`), `page`, `limit` → items include `renderedText`, `appointmentRef` |
| `POST /api/admin/notifications/:id/retry` | Resets FAILED → PENDING and dispatches immediately |
| `POST /api/admin/notifications/retry-all` | Resets all FAILED and dispatches the queue |

### 7.8 Gallery, reviews, messages, admins, upload
| Method & path | Body |
|---|---|
| `GET /api/admin/gallery` / `POST` / `DELETE /:id` | `{ url, alt?, category?, sortOrder?, isActive? }` |
| `GET /api/admin/reviews` | all reviews with appointment ref/customer |
| `PATCH /api/admin/reviews/:id` | `{ isApproved?, isShowcase?, sortOrder? }` |
| `DELETE /api/admin/reviews/:id` | hard delete |
| `GET /api/admin/contact-messages` | list |
| `PATCH /api/admin/contact-messages/:id/read` | mark read |
| `GET /api/admin/admins` (SUPER_ADMIN) | list admin users |
| `POST /api/admin/admins` (SUPER_ADMIN) | `{ email, name, password ≥ 10, role? }` |
| `PATCH /api/admin/admins/:id/toggle` (SUPER_ADMIN) | enable/disable (cannot disable yourself) |
| `POST /api/admin/upload` | multipart field `image` (JPG/PNG/WebP/GIF ≤ 5 MB) → `{ url: "/uploads/<file>" }` |
