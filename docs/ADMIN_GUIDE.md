# Admin Guide

Everything the salon team needs to run Velvet & Sage day to day.

---

## 1. First sign-in (initialise the admin account)

The admin account is created by the seed script from environment variables — never hard-coded:

```bash
cd backend
# in .env: ADMIN_EMAIL, ADMIN_PASSWORD (≥ 10 chars), ADMIN_NAME
npm run seed
```

Sign in at **`/admin/login`** with those credentials. Then immediately:

1. Go to **Settings → Your Account** and set a new password (10+ characters).
2. Go to **Settings → Salon Information** and confirm the name, phone, WhatsApp number, address, email and social links.
3. Check **Availability → Salon Opening Hours** and **Booking Rules** match your real week.

> If `ADMIN_EMAIL` / `ADMIN_PASSWORD` are missing or shorter than 10 characters, the seed skips account creation and prints a warning — set them and re-run `npm run seed`.

**Adding another admin (SUPER_ADMIN only):** `POST /api/admin/admins` with `{ "email", "name", "password", "role": "ADMIN" | "STAFF" | "SUPER_ADMIN" }` — e.g. from the browser console while signed in, or with curl using the Bearer token. Disable someone who leaves with `PATCH /api/admin/admins/:id/toggle` (you cannot disable yourself).

---

## 2. Daily workflow — managing bookings

**Bookings** (left nav) shows every appointment, newest first.

- **Search** by customer name, phone digits or reference (`VS-…`).
- **Filter** by status and date range; use the bell icon in the top bar to jump straight to **Pending**.
- Click any row (or **Manage**) to open the detail drawer:
  - **Customer** — name, phone, email, the customer's own note.
  - **Appointment** — date, time window, stylist, total and the priced service list.
  - **Actions** — *what you see depends on status*:
    - `PENDING` → **Confirm** or **Reject**
    - `CONFIRMED` → **Mark completed**, **No show**, **Cancel**
    - `CANCELLED` / `REJECTED` → **Reinstate & confirm** (availability is re-checked; if the slot was taken you'll be told)
  - **Reschedule** — pick a new date; the time dropdown is loaded live from the availability engine for this appointment's duration and stylist. The customer sees the new date in the confirmation page and the WhatsApp message.
  - **Resend WhatsApp** — re-queues the notification for the current status.
  - **Internal notes** — private notes on the customer (allergies, preferences). Never shown to customers.
  - **WhatsApp notifications** — every message queued for this booking with its delivery status.
  - **History** — full audit trail: who changed what, when, with any note.

Every action is recorded and (except internal notes) queues a WhatsApp alert to the salon number.

**Customers** don't need accounts. They manage a booking at **`/booking/lookup`** with their reference + the last 4 digits of the phone they booked with — they can view it and cancel it.

---

## 3. Services & prices

**Services** shows categories with their services in a table: price, duration, buffer, featured flag, times booked.

- **+ New Service** — name, category, price (₹), duration, description, optional photo (upload or URL), buffer override, featured-on-homepage flag, sort order, active.
- **Edit** any service; **Deactivate** hides it from the website but keeps all history (deactivation is the “delete” — services are never destroyed).
- **+ Category / Edit / Delete** — categories can only be deleted when empty; otherwise move or deactivate their services first.

Featured services power the *Our Services* preview cards on the homepage. The four categories map to the Services page anchors `#haircuts #colour #styling #treatments` (slug based).

**Photos:** upload JPG/PNG/WebP/GIF up to 5 MB; they are stored in `backend/uploads/` and served at `/uploads/…`. You can also paste any image path or absolute URL.

---

## 4. Team

**Team** shows each stylist with their working-week strip (Mon–Sun) and how many services they can perform.

- **Edit profile** — name, title, bio (shown on the public *Meet The Team* page), portrait, internal email/phone, sort order, active, and the **services this person can perform** (the booking wizard only offers stylists who can do *all* selected services).
- **Hours & time off** — per-day working window (must sit inside salon hours) plus full-day time off. Time off removes the day from that stylist's availability and, with *No Preference*, still allows other stylists.
- **Deactivate** — not bookable, hidden from the site, history kept.

New staff start with Mon–Sat 10:00–19:00 — adjust immediately after creating.

---

## 5. Availability — how the booking rules fit together

A time slot is bookable when **all** of these agree:

| Rule | Where to change | Default |
|---|---|---|
| Salon is open that day & time | **Availability → Salon Opening Hours** | Sun closed; Mon–Wed 10–19; Thu–Fri 10–20; Sat 09–20 |
| The stylist works that window | **Team → Hours & time off** | Mon–Sat 10–19 |
| Not a blocked salon date/window | **Availability → Blocked Dates & Slots** | — |
| Not inside an existing appointment (+ its buffer) | automatic | — |
| Starts on the slot grid | **Booking Rules → Slot interval** | 15 min |
| Fits `duration` before closing | service durations in **Services** | — |
| Leaves the after-buffer | **Booking Rules → Default buffer** or per-service override | 10 min |
| Is at least N minutes from now | **Booking Rules → Minimum notice** | 120 min |
| Is no further than N days ahead | **Booking Rules → Book up to** | 45 days |

**Blocked Dates & Slots** — tick *Block the whole day* for holidays, or set a From–To window (e.g. team training 10:00–14:00). Removing a block makes the time bookable again instantly.

---

## 6. Settings

- **Salon Information** — identity shown across the site and messages. WhatsApp number = the number that *receives* booking alerts (digits, country code first, e.g. `919825012345`).
- **Booking behaviour** — auto-confirm (new bookings start CONFIRMED instead of PENDING) and whether verified customer reviews are shown instead of the curated showcase set.
- **Policies** — cancellation / late-arrival / patch-test text.
- **WhatsApp card** — shows *Live* vs *Simulation* and the graph version. Credentials are never visible here — they live only in the backend `.env` (see `docs/WHATSAPP_SETUP.md`).
- **Your Account** — change password. **Admin Users** — list with active badges.

---

## 7. Gallery, Reviews, Notifications

- **Gallery** — upload photos with category and alt text; they appear on the public Gallery page filtered by category.
- **Reviews** — the five showcase reviews come from the seed. Customer reviews submitted through `POST /api/reviews` (completed bookings only) arrive here: **Approve & publish**, **Make showcase** (featured on the homepage carousel), or **Delete**.
- **Notifications** — the WhatsApp outbox. Filter by status (Failed / Pending / Sent / Simulated). Open *View message* to see the exact text. **Retry** a failed message or **Retry all failed**. A row stuck on `PENDING` means the dispatcher hasn't run yet (it runs every 60 s; `npm run whatsapp:retry` forces it).

---

## 8. Tips & troubleshooting

- **“No times left on this date”** for a customer: check the stylist's hours and time off, any blocked window, the minimum-notice rule (today's earlier slots disappear as the day goes on) and the book-ahead window.
- **Booking fails with “That time was just taken”** — another booking won the race; the customer is sent back to the time step automatically. Pick another slot.
- **Reinstating fails with SLOT_TAKEN** — the freed slot was re-booked; reschedule the appointment instead.
- **WhatsApp rows show SKIPPED / “Simulation mode”** — the API has no credentials or `WHATSAPP_MODE=simulate`. See the setup guide.
- **A queued WhatsApp shows FAILED with Meta error 131047** — the 24-hour session window closed; have the salon number message the business number once or configure templates.
- **Images uploaded but not visible on another server** — the API host has an ephemeral disk; re-upload after redeploy or set `imageUrl` to an external URL.
