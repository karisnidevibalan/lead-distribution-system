# Prowider — Lead Generation & Automatic Distribution System

**Live Demo URL:** https://lead-distribution-system-seven.vercel.app/

Full-stack Next.js (App Router, JavaScript), Tailwind CSS, and MongoDB Atlas application for customer service enquiry intake, atomic lead distribution across service providers, live dispatch dashboard updates, and HMAC-verified payment webhooks.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, JavaScript, Route Handlers)
- **UI & Styling:** React 19, Tailwind CSS (`Schibsted Grotesk` + `Public Sans` via `next/font/google`)
- **Database:** MongoDB Atlas (Free M0 replica set) via Mongoose
- **Validation & Security:** Zod, Node `crypto` (HMAC-SHA256 + `timingSafeEqual`, signed `httpOnly` admin cookie)
- **Hosting:** Vercel Hobby

---

## Local Setup & Seeding

### 1. Prerequisites
- Node.js 20+ and npm
- A MongoDB Atlas Free M0 cluster (replica set required for multi-document transactions) with Network Access allowing your local IP and `0.0.0.0/0` (for Vercel serverless functions).

### 2. Install & Configure Environment
```bash
git clone https://github.com/karisnidevibalan/lead-distribution-system.git
cd lead-distribution-system
npm install
cp .env.example .env.local
```

Fill in `.env.local`:
```env
MONGODB_URI="mongodb+srv://<username>:<password>@<cluster-url>/prowider?retryWrites=true&w=majority"
ADMIN_PASSWORD="your-admin-password"
SESSION_SECRET="at-least-32-random-characters-for-cookie-signing"
WEBHOOK_SECRET="at-least-32-random-characters-for-hmac-webhooks"
```

> **Windows / Restricted DNS Note:** If `npm run seed` fails with `querySrv ECONNREFUSED`, switch `MONGODB_URI` to Atlas's standard `mongodb://` multi-host replica-set URI (available in Atlas Connect → Drivers → Node.js `2.2.12 or later`).

### 3. Seed Indexes & Initial Data
Run the idempotent seed script before starting the app so all unique/compound indexes, 3 services, 8 providers, 16 eligibility rules, lock document, and settings document exist:
```bash
npm run seed
```

### 4. Run Locally & Verify Concurrency
```bash
npm run dev
```
- Public enquiry form: `http://localhost:3000/request-service`
- Public live dashboard: `http://localhost:3000/dashboard`
- Protected admin panel: `http://localhost:3000/test-tools`
- Concurrency proof script (20 unique parallel + 5 identical parallel requests):
  ```bash
  npm run test:concurrency
  ```

---

## Deployment Details (Vercel Hobby + MongoDB Atlas)

1. Push the repository to GitHub (`main` branch).
2. Import the repository into **Vercel** (Framework Preset: Next.js).
3. Add the four environment variables (`MONGODB_URI`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `WEBHOOK_SECRET`) under **Project Settings → Environment Variables**.
4. Ensure MongoDB Atlas Network Access includes `0.0.0.0/0`.
5. Run `npm run seed` once against the production `MONGODB_URI` (or deploy and verify `/api/health` returns `services: 3, providers: 8`).
6. Vercel uses `src/lib/db.js`, which caches the Mongoose connection on `globalThis.__mongooseCache` so warm serverless functions reuse sockets instead of exhausting Atlas connection limits.

---

## Database Design

All state lives in MongoDB Atlas (no in-memory stores, JSON files, or SQLite):

| Collection | Purpose | Key Indexes & Constraints |
| :--- | :--- | :--- |
| `services` | 3 services (`S1`, `S2`, `S3`) and persistent `rotationCursor` (`-1` initial) | Unique index on `code` |
| `providers` | 8 providers (`P1`–`P8`), `isActive`, `subscriptionStatus`, `monthlyQuota` (`10`), `usedQuota`, `quotaPeriod` (`YYYY-MM` IST), lifetime `totalLeadsReceived` | Unique index on `code`; schema validator `0 <= usedQuota <= monthlyQuota` |
| `serviceeligibilities` | Maps each service to `MANDATORY` or `POOL` (`poolOrder`) providers | Unique compound index `(serviceId, providerId)` |
| `leads` | Customer enquiries, normalized 10-digit `mobile`, `status` (`PENDING` \| `ALLOCATED`), `pendingReason` | **Unique compound index `(mobile, serviceId)`** |
| `assignments` | Links allocated leads to their 3 assigned providers | **Unique compound index `(leadId, providerId)`** |
| `notifications` | Simulated email delivery records (`PENDING` \| `SENT` \| `FAILED`), `attempts`, `lastError` | Unique compound index `(leadId, providerId)` |
| `payments` | Provider subscription requests (`PENDING` \| `SUCCEEDED` \| `FAILED`) | Index `(providerId, status)` |
| `webhookevents` | Processed gateway event IDs for replay protection | **Unique index on `eventId`** |
| `webhooklogs` | Audit trail (`ACCEPTED`, `DUPLICATE`, `REJECTED`) with truncated untrusted payload snippets | Index `(createdAt: -1)` |
| `systemlocks` | Single-document mutex (`_id: "global_allocation_lock"`) | Primary key `_id` |
| `appsettings` | Database-persisted demo flags (`forceNotificationFailure`) | Primary key `_id` |

---

## Lead Distribution & Concurrency Architecture

1. **Step 1 — Durable Lead Intake (Outside Transaction):** `POST /api/leads` validates input with Zod, normalizes the mobile number to 10 digits, and inserts the lead with `status: "PENDING"`. The unique compound index `(mobile, serviceId)` rejects duplicate enquiries for the same service with HTTP `409`, while allowing the same mobile for different services—even when fired in parallel.
2. **Step 2 — Serialized Transaction (`session.withTransaction()`):** `allocateLeadById()` runs all queries sequentially with `{ session }` (never `Promise.all`) after incrementing `SystemLock` (`global_allocation_lock`). Touching that single shared document forces concurrent transactions to hit a MongoDB write conflict and automatically retry one after another.
3. **Lazy IST Quota Reset:** Inside the lock, if a provider's `quotaPeriod` differs from the current `Asia/Kolkata` `YYYY-MM` period, `usedQuota` resets to `0`.
4. **All-or-Nothing 3-Provider Rules:**
   - **Service 1:** Mandatory `P1` + 2 from `{P2, P3, P4}`
   - **Service 2:** Mandatory `P5` + 2 from `{P6, P7, P8}`
   - **Service 3:** Mandatory `P1` & `P4` + 1 from `{P2, P3, P5, P6, P7, P8}`
   - Mandatory providers are excluded from the pool set. Pool providers are picked strictly after `service.rotationCursor` (skipping inactive or quota-exhausted providers), and `rotationCursor` advances in the same transaction.
   - If any mandatory provider is inactive/full or the pool cannot fill 3 slots, zero assignments are created and the lead remains `PENDING` with `pendingReason` recorded.
   - Every provider increment uses conditional filtering (`isActive: true, subscriptionStatus: "ACTIVE", usedQuota: { $lt: monthlyQuota }`).
5. **Step 3 — Post-Commit Notifications & Idempotent Retries:** `PENDING` notification records are created inside the transaction, and simulated emails run strictly *after* commit. Retrying a failed notification reuses existing `Notification` records without creating duplicate assignments; retrying a `PENDING` lead reuses `allocateLeadById()`.

---

## Webhook Security & Duplicate Prevention

1. **Admin Protection:** `/test-tools`, `/api/test-tools/*`, and `/api/subscribe` require a valid HMAC-signed `httpOnly` cookie (`prowider_admin_session`) issued by `POST /api/admin/session` after constant-time password verification against `ADMIN_PASSWORD`.
2. **Server-Side Test Signing:** `WEBHOOK_SECRET` never leaves the server. `/api/test-tools/webhook-dispatch` signs test payloads on the server before invoking `POST /api/webhook/payment-success`.
3. **Raw-Body HMAC Verification:** `POST /api/webhook/payment-success` reads the raw body (`await request.text()`) and verifies `x-webhook-signature` (HMAC-SHA256 hex) using `crypto.timingSafeEqual` *before* parsing JSON. Invalid signatures are logged as `REJECTED` and return `401`.
4. **Idempotent Processing:** Inside `session.withTransaction()` (guarded by `SystemLock`), the handler inserts `WebhookEvent` (unique `eventId`), conditionally transitions `Payment` out of `PENDING` at most once, and resets the provider's `usedQuota` to `0` only on `payment.succeeded` (never deleting lead history or decrementing `totalLeadsReceived`). MongoDB `E11000` duplicate `eventId` errors are caught outside the transaction, logged as `DUPLICATE` in `webhooklogs`, and return `409`.

---

## API Documentation

| Method & Path | Auth | Description | Key Status Codes |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | Public | Verifies MongoDB connection and seeded `services`/`providers` counts | `200`, `503` |
| `POST /api/leads` | Public | Validates & normalizes mobile, saves lead, atomically allocates 3 or 0 providers, sends post-commit notifications | `201`, `400`, `409`, `500` |
| `GET /api/dashboard` | Public | Returns all 8 providers, quotas, and paginated/filtered leads (`?search=&service=&limit=&pages=P1:2`) | `200`, `500` |
| `GET / POST / DELETE /api/admin/session` | Public / Password | Checks, creates, or clears the signed `httpOnly` admin cookie | `200`, `401` |
| `POST /api/subscribe` | Admin Cookie | Creates a `PENDING` `Payment` record (`{ providerCode, amount }`); never resets quota directly | `201`, `400`, `401`, `404` |
| `POST /api/webhook/payment-success` | HMAC Header | Verifies raw-body `x-webhook-signature`, prevents duplicate `eventId`, updates payment & resets quota on success | `200`, `400`, `401`, `404`, `409` |
| `GET /api/test-tools/state` | Admin Cookie | Returns provider quotas, cursors, pending leads, failed notifications, recent payments, webhook logs, and failure switch | `200`, `401` |
| `POST /api/test-tools/actions` | Admin Cookie | Executes `toggleNotificationFailure`, `toggleProviderActive`, `retryLead`, `retryNotifications`, `retryAll`, `resetDemoData` | `200`, `400`, `401`, `404` |
| `POST /api/test-tools/webhook-dispatch` | Admin Cookie | Signs test webhook payloads server-side and invokes `/api/webhook/payment-success` (`succeed`, `fail`, `duplicate`, `invalid_signature`) | `200` (proxies webhook status) |

---

## Assumptions
- All seeded provider names/emails (`provider1@prowider.demo`–`provider8@prowider.demo`) and test leads are synthetic demo data since `/dashboard` is public for evaluation.
- Mobile normalization strips non-digits and leading `0` (11 digits) or `91` (12 digits), requiring a 10-digit number.
- Customer confirmation on `/request-service` intentionally hides internal `pendingReason` and provider codes, showing only whether the enquiry was sent to three providers or is waiting.
- Quota periods reset lazily in `Asia/Kolkata` (`YYYY-MM`) inside the allocation/webhook lock.
