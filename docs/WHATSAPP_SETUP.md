# WhatsApp Business Cloud API — Setup Guide

Velvet & Sage notifies the **salon's WhatsApp number** using Meta's official **WhatsApp Business Cloud API** (Graph `v21.0`). All requests are made **server-side** — credentials never reach the browser. Without credentials the system runs in **simulation mode**: every message is rendered, stored in the outbox (`NotificationLog`) and marked `SKIPPED`, so the full booking flow is testable with zero Meta setup.

---

## 1. What you need from Meta

You said you already have Cloud API credentials. You will need three things:

| Value | Where to find it | Env var |
|---|---|---|
| **Phone number ID** | Meta for Developers → your app → WhatsApp → API Setup → “Phone number ID” (a numeric id — *not* the phone number itself) | `WHATSAPP_PHONE_NUMBER_ID` |
| **Access token** | Same page → “Temporary access token” (24 h, fine for testing) or a **System User permanent token** (recommended for production: Business Settings → Users → System Users → Add → Generate token with `whatsapp_business_messaging` + `whatsapp_business_management`) | `WHATSAPP_ACCESS_TOKEN` |
| **Salon recipient number** | The number that should *receive* booking alerts, digits with country code, e.g. `919825012345` | Stored in the DB — set in **Admin → Settings → WhatsApp number for notifications** (default from seed) |

Also note the **default country code** (`WHATSAPP_DEFAULT_COUNTRY_CODE=91`) used to normalise the salon number when it is stored without a prefix.

> **Sandbox tip:** while your Meta app is in *Development* mode you can only message phone numbers added to the app's **recipient list** (API Setup → “To” field → Manage phone number list). Add the salon's number there for testing.

---

## 2. Configure the backend

`backend/.env`:

```ini
WHATSAPP_MODE=live                      # or 'auto' (live when both creds below exist) or 'simulate'
WHATSAPP_PHONE_NUMBER_ID=123456789012345
WHATSAPP_ACCESS_TOKEN=EAAG…             # permanent token recommended
WHATSAPP_GRAPH_VERSION=v21.0
WHATSAPP_DEFAULT_COUNTRY_CODE=91
```

Restart the API. **Admin → Settings** shows the live status: green **Live** badge when active, amber **Simulation** otherwise. The top bar of every admin page also shows `WhatsApp: live` / `WhatsApp: simulation mode`, and the dashboard response includes `whatsappLive`.

Test without waiting for a booking: Admin → Bookings → open any booking → **Resend WhatsApp**, then watch **Admin → Notifications** (status should turn `SENT`; an error message from Meta is preserved on the row if something is wrong).

---

## 3. Message format

Every notification is rendered from one fixed template function (`services/notification.service.js → renderAppointmentMessage`). The new-booking message is exactly:

```
NEW SALON APPOINTMENT

Booking ID: #VS-982JHR

Customer: Priya Mehta
Phone: 919825012345
Email: priya@example.com

Service: Ladies Haircut
Stylist: Anaya Desai
Date: Fri, 25 Dec 2026
Time: 10:00am – 10:45am
Duration: 45 min
Total: ₹650

Notes: First visit

Status: Pending Confirmation
```

(The `#` prefix on the booking id, the blank lines and `45 min` duration are literal — this is the string stored in `NotificationLog.renderedText`; see it verbatim in Admin → Notifications → “View message”.)

Other events use their own header and layout:

| Event type | Trigger | Header |
|---|---|---|
| `NEW_BOOKING` | Customer submits the booking form | `NEW SALON APPOINTMENT` … `Status: Pending Confirmation` (or `Confirmed` when auto-confirm is on) |
| `BOOKING_CONFIRMED` | Admin confirms (or reinstates) | `SALON APPOINTMENT CONFIRMED` … `Status: Confirmed ✓` |
| `BOOKING_CANCELLED` | Admin cancels, or customer cancels via Manage Booking | `SALON APPOINTMENT CANCELLED` … “This appointment has been cancelled.” |
| `BOOKING_REJECTED` | Admin rejects a pending request | `SALON APPOINTMENT REJECTED` … “This booking request was rejected by the salon.” |
| `BOOKING_RESCHEDULED` | Admin reschedules | `SALON APPOINTMENT RESCHEDULED` with `NEW Date:` / `NEW Time:` |
| `BOOKING_COMPLETED` | Admin marks completed | `SALON APPOINTMENT COMPLETED` … `Status: Completed ✓` |
| `BOOKING_NO_SHOW` | Admin marks no-show | `SALON APPOINTMENT — NO SHOW` … “Customer did not arrive for this appointment.” |

Rendered text for each event is stored verbatim on the `NotificationLog.renderedText` row (viewable in Admin → Notifications → “View message”).

---

## 4. Templates vs plain text (important for production)

WhatsApp enforces a **24-hour customer-service window**: free-form text is only allowed to a number that messaged your business number in the last 24 h. Since the salon's own number is the recipient, the simplest reliable option is:

**Option A — salon number messages the business number once.** The salon owner sends any message (e.g. “Hi”) from their WhatsApp to the Cloud API display number. That opens a 24 h window; every plain-text alert from Velvet & Sage is then delivered without templates. If >24 h pass without activity, the send fails and the outbox retries; a fresh inbound message re-opens the window.

**Option B — approved templates (recommended for unattended operation).** Create templates in **WhatsApp Manager → Message Templates**, category *Utility*, and map them in `backend/.env`:

```ini
WHATSAPP_TEMPLATE_NEW_BOOKING=salon_new_booking
WHATSAPP_TEMPLATE_CONFIRMED=salon_booking_update
WHATSAPP_TEMPLATE_CANCELLED=salon_booking_update
WHATSAPP_TEMPLATE_RESCHEDULED=salon_booking_update
```

When a template name is set for an event, the sender posts a `type: "template"` payload with **7 positional body parameters**, in this exact order:

| # | Value (example) |
|---|---|
| `{{1}}` | Booking reference — `VS-982JHR` |
| `{{2}}` | Customer name — `Priya Mehta` |
| `{{3}}` | Customer phone — `919825012345` |
| `{{4}}` | Services — `Ladies Haircut, Blow-Dry & Style` |
| `{{5}}` | Stylist — `Anaya Desai` (or `—`) |
| `{{6}}` | Date & time — `Fri, 25 Dec 2026, 10:00am` |
| `{{7}}` | Total — `₹650` |

```jsonc
{
  "messaging_product": "whatsapp",
  "to": "919825012345",
  "type": "template",
  "template": {
    "name": "salon_new_booking",
    "language": { "code": "en" },
    "components": [{ "type": "body", "parameters": [
      { "type": "text", "text": "VS-982JHR" },
      { "type": "text", "text": "Priya Mehta" },
      { "type": "text", "text": "919825012345" },
      { "type": "text", "text": "Ladies Haircut" },
      { "type": "text", "text": "Anaya Desai" },
      { "type": "text", "text": "Fri, 25 Dec 2026, 10:00am" },
      { "type": "text", "text": "₹650" }
    ]}]
  }
}
```

Create one Utility template per event (or reuse one “booking update” template for all non-new-booking events) whose body uses `{{1}}`…`{{7}}` in that order, for example:

> `Salon appointment {{1}}: {{2}} ({{3}}) — {{4}} with {{5}} on {{6}}. Total {{7}}.`

If a template body has fewer placeholders than 7, trim the parameter array in `services/notification.service.js → templateParamsFor` to match.

When no template name is configured for an event, the sender falls back to plain text (Option A).

---

## 5. Reliability built in

- **Outbox pattern** — a `NotificationLog` row is created in the *same database transaction* as the booking/status change, so a message can never be lost, and a failed send can never roll back a booking.
- **Dedupe** — each row has a unique `dedupeKey` (event + appointment + state), so the same notification is never queued or sent twice.
- **Retries** — up to 8 attempts with exponential backoff (30 s × 4ⁿ, capped), driven by an in-process loop every 60 s (`src/server.js`); on hosts that sleep, run `npm run whatsapp:retry` from cron. Manual retry: **Admin → Notifications → Retry** (single) or **Retry all failed**.
- **Errors** — Meta's error message is stored on `NotificationLog.lastError` and shown in the admin UI.
- **Audit** — every send attempt updates `attempts`, `status`, `sentAt`.

---

## 6. Go-live checklist

- [ ] `WHATSAPP_PHONE_NUMBER_ID` + `WHATSAPP_ACCESS_TOKEN` set on the API host (never in the frontend).
- [ ] `WHATSAPP_MODE=live` (or `auto`).
- [ ] Salon recipient number saved in **Admin → Settings** (digits, country code first).
- [ ] Top bar shows `WhatsApp: live`.
- [ ] Test: submit a booking on the live site → Admin → Notifications → row is `SENT`.
- [ ] If sending fails with error 131047 (re-engagement window): either send a message from the salon number to the business number (Option A) or configure templates (Option B).
- [ ] Confirm the token is a **permanent System User token** — temporary tokens expire in 24 h.
