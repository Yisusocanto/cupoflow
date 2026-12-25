# CupoFlow Technical Architecture

This document covers the architectural decisions, domain invariants, database concurrency guarantees, asynchronous orchestration, and deployment topology of **CupoFlow**.

---

## 1. Design Principles & Multi-Tenancy

CupoFlow is structured as a **multi-tenant modular monolith** with strict tenant isolation and shared runtime contracts across a `pnpm` + `Turborepo` monorepo.

1. **Industry-agnostic core:** Domain entities (`tenants`, `specialists`, `services`, `specialist_services`, `working_hours`, `schedule_templates`, `time_off_blocks`, `customers`, `appointments`, `waitlist_entries`, `waitlist_offers`, `notification_logs`, `users`, `refresh_tokens`) model time, capacity, buffers, and recovery rules without embedding business-specific logic.
2. **Strict `tenant_id` scoping:** Every tenant-owned table carries a non-nullable `tenant_id` (`UUID`). Queries, mutations, and composite unique indexes are scoped by `tenant_id` (excluding globally unique public lookup tokens such as `tenants.slug`, `appointments.public_token`, and `waitlist_offers.claim_token`).
3. **Single source of truth in `@cupoflow/shared`:** Domain enums, locale contracts (`AppLocale`, `DEFAULT_LOCALE = 'en'`, `appLocaleSchema`), valid appointment state transitions, reliability scoring formulas, canonical phone normalization (`normalizePhoneNumber` / `isValidNormalizedPhone` for tenant-scoped customer deduplication), and Zod request/response schemas live in `packages/shared` and are enforced by both `apps/api` and `apps/web`.

---

## 2. Backend Modular Monolith (`apps/api`)

Feature modules live under `src/modules/` and cross-cutting infrastructure lives under `src/infrastructure/`:

```text
apps/api/src/
├── infrastructure/
│   ├── database/        # Global PrismaService lifecycle, DemoPolicyService (dual demo protection)
│   ├── redis/           # Shared ioredis connection provider
│   ├── queues/          # BullMQ queues (waitlist, reminders, notifications, demo-reset)
│   └── notifications/   # NotificationProvider interface, Email/Telegram adapters, i18n templates & HMAC /start helper
└── modules/
    ├── auth/            # Tenant registration, workspace-aware login, password reset, refresh rotation, JWT + RBAC guards
    ├── users/           # Staff account lifecycle (OWNER/ADMIN management of ADMIN and RECEPTIONIST accounts)
    ├── tenant-settings/ # Tenant identity, communication locale, and operational rules management
    ├── catalog/         # Specialists (unified onboarding + account linking), Services, ScheduleTemplates, WorkingHours, TimeOffBlocks
    ├── customers/       # Customer CRUD, reliability score tracking, appointment & waitlist history
    ├── availability/    # Real-time slot engine (domain/ + application/ + presentation/)
    ├── appointments/    # Creation, notes updates, rescheduling, and validated state transitions
    ├── public-booking/  # Registration-free booking and self-service manage endpoints
    ├── waitlist/        # Cascade engine, HOLD offer lifecycle, atomic claim/decline, Telegram webhook
    ├── reminders/       # Delayed 24h and 3h reminder scheduling and execution
    ├── analytics/       # Revenue, recovered revenue, lost revenue, and real-capacity occupancy
    ├── demo-reset/      # Scheduled 24h reset & startup seeding for EN and ES demo tenants
    └── health/          # PostgreSQL + Redis readiness and liveness probes
```

Core domains (`availability`, `appointments`, `waitlist`, `analytics`) separate pure business rules in `domain/` (unit-tested without IO), transactional orchestration in `application/`, persistence/queue adapters in `infrastructure/`, and HTTP boundaries in `presentation/`.

---

## 3. Concurrency & Physical Overlap Prevention

Application-level `SELECT`-then-`INSERT` checks alone are vulnerable to race conditions when two users book or claim a slot simultaneously. CupoFlow enforces mutual exclusion across three layers:

1. **Buffer-inclusive blocking bounds (`blocked_ends_at`):** Every appointment persists `starts_at` (client-facing start), `ends_at` (client-facing end), and `blocked_ends_at` (`ends_at + buffer_minutes`). Preparation and sterilization time is reserved in the schedule without being exposed as service duration to customers.
2. **PostgreSQL `EXCLUDE USING gist` constraint (`btree_gist`):** The `appointments` table maintains a generated `tstzrange(starts_at, blocked_ends_at, '[)')` column (`blocked_range`) and a partial GiST exclusion constraint:

   ```sql
   ALTER TABLE "appointments"
     ADD CONSTRAINT "appointments_valid_bounds"
     CHECK ("starts_at" < "ends_at" AND "ends_at" <= "blocked_ends_at");

   ALTER TABLE "appointments"
     ADD CONSTRAINT "appointments_no_overlap"
     EXCLUDE USING gist (
       "tenant_id" WITH =,
       "specialist_id" WITH =,
       "blocked_range" WITH &&
     )
     WHERE ("status" IN ('HOLD', 'PENDING', 'CONFIRMED', 'IN_PROGRESS'));
   ```

   Exclusion violations (`SQLSTATE 23P01`) are intercepted and mapped cleanly to `409 Conflict`.
3. **Unified waitlist `HOLD` lock + `pg_advisory_xact_lock`:** When the waitlist engine selects a candidate, it inserts a `HOLD` appointment inside `appointments`. That single table design ensures temporary offers participate in the exact same GiST index as public bookings and manual reschedules. Critical transitions and offer claims also acquire transaction-scoped `pg_advisory_xact_lock` locks to serialize competing updates.

---

## 4. Time Representation & Dynamic Availability Engine

- **UTC instants vs. local recurring schedules:** Concrete timestamps (`starts_at`, `ends_at`, `blocked_ends_at`, `expires_at`, `created_at`) are stored in UTC (`TIMESTAMPTZ`). Weekly recurring schedules (`working_hours`) are stored as day-of-week (`0..6`) plus local wall-clock strings (`HH:mm`), projected to UTC at query time via Luxon using `tenants.timezone` (selected during registration or detected from the browser).
- **Zero pre-generated slot tables:** Available slots are computed on demand for `(tenantId, serviceId, date, optional specialistId)`:
  1. Resolve effective duration, buffer, and price (applying `specialist_services` overrides when present).
  2. Project each eligible specialist's `working_hours` for that local calendar date into UTC intervals.
  3. Subtract `time_off_blocks` (tenant-wide or specialist-specific) and active appointments (`HOLD`, `PENDING`, `CONFIRMED`, `IN_PROGRESS`) over `[starts_at, blocked_ends_at)`.
  4. Emit candidate start times stepped by `slot_granularity_minutes` where the full `[start, start + duration + buffer)` interval fits cleanly inside remaining free intervals.
- **Past-time slot guard:** Both public and staff availability queries enforce `minStartUtcMs: Date.now()` so elapsed times on the current day are never offered, and `AppointmentsService.create` / `update` explicitly reject (`400 Bad Request`) any non-terminal appointment start time in the past.

---

## 5. Asynchronous Queues, Workers & Idempotency

BullMQ backed by Redis orchestrates delayed workflows across three queues without polling crons:

| Queue | Responsibility | Mechanism |
| :--- | :--- | :--- |
| `cupoflow-waitlist` | Evaluate cancelled slots and expire unclaimed `HOLD` offers after TTL | Delayed jobs with deterministic `jobId`s so jobs are safely cancellable if claimed or declined early |
| `cupoflow-reminders` | Dispatch 24h and 3h pre-appointment confirmations | Exact delay scheduling; cancelled and recreated if an appointment is rescheduled or cancelled |
| `cupoflow-notifications` | Decoupled outbound delivery over Email (Resend / SMTP) and Telegram Bot | Retryable dispatch workers writing auditable `notification_logs` keyed by a unique `idempotency_key` |
| `cupoflow-demo-reset` | Daily 24h atomic reset of demo tenants (`aura-dental-clinic` and `clinica-aura`) | BullMQ job schedulers registered on startup; initial seed runs automatically when a demo tenant is missing |

External messaging providers sit behind explicit NestJS injection tokens (`EmailNotificationAdapter` via Nodemailer and `TelegramNotificationAdapter` with webhook secret verification via `X-Telegram-Bot-Api-Secret-Token`). When `TELEGRAM_BOT_USERNAME` is configured, customer bookings and waitlist responses generate a stateless 38-character URL-safe HMAC-SHA256 `/start <token>` deep link (`buildTelegramConnectUrl`), verified via `timingSafeEqual` in `TelegramWebhookController` to automatically persist `customers.telegram_chat_id` without manual ID entry.

---

## 6. Authentication, Sessions & RBAC

- **In-memory access token + rotated `HttpOnly` refresh cookie:** `apps/web` (`AuthProvider`) never writes JWTs to `localStorage` or `sessionStorage`. Short-lived access tokens remain in React memory (`useRef`), while `HttpOnly`, `SameSite=Lax` refresh cookies are backed by SHA-256 hashed tokens in `refresh_tokens`, rotated on refresh and revoked on logout.
- **Password-verified multi-workspace login:** When an email belongs to active accounts across multiple tenants, `AuthService.login` verifies the submitted password against each matching account before returning `409 Conflict` (`code: 'WORKSPACE_SELECTION_REQUIRED'`) with only the workspaces whose passwords matched (`{ slug, name, role }`), allowing the UI to prompt for workspace selection without leaking unrelated tenant memberships.
- **Role-based access control & strict `SPECIALIST` isolation:** Protected routes enforce `JwtAuthGuard` and `RolesGuard` across four tenant-scoped roles: `OWNER`, `ADMIN`, `RECEPTIONIST`, and `SPECIALIST`. When a `SPECIALIST` authenticates, `specialistId` is embedded in the JWT and `AuthUser` context; endpoints scope appointments, status updates, working hours, time-off blocks, and financial analytics strictly to that `specialistId`, returning `403 Forbidden` on peer data and administrative endpoints (`/customers`, `/tenant/settings`, `/waitlist/summary`, `/availability`, `/services`, `/schedule-templates`).

---

## 7. Reliability Scoring & Financial Recovery Analytics

- **Customer reliability score (`0..100`, starts at `100`):** Computed centrally in `@cupoflow/shared`:
  - `COMPLETED`: `+5`
  - Late cancellation (within `tenant.late_cancel_hours` of start): `-15`
  - `NO_SHOW`: `-35`
  - Surfaces low-reliability segments (`score < tenant.min_reliability_score`) inside the CRM and timeline workflows.
- **Revenue attribution & real-capacity occupancy:** Appointments created from claimed offers link `recovered_from_appointment_id` and snapshot `price_cents_snapshot`. `GET /api/v1/analytics/overview` reports completed revenue, lost revenue (unrecovered cancellations and no-shows), recovered revenue, recovery rate, and specialist occupancy computed against net working hours (`working_hours` minus `time_off_blocks`).

---

## 8. System Diagrams

### Appointment State Machine

```mermaid
stateDiagram-v2
    [*] --> HOLD: Waitlist offer created
    [*] --> PENDING: Public or manual booking
    HOLD --> CONFIRMED: Candidate claims before TTL
    HOLD --> EXPIRED: Offer expires or is declined
    PENDING --> CONFIRMED: Confirmed by customer or staff
    PENDING --> CANCELLED: Cancelled
    CONFIRMED --> COMPLETED: Completed directly in one click (+5 reliability)
    CONFIRMED --> IN_PROGRESS: Service started (optional step)
    CONFIRMED --> CANCELLED: Cancelled (triggers cascade)
    CONFIRMED --> NO_SHOW: Marked as no-show
    IN_PROGRESS --> COMPLETED: Completed (+5 reliability)
```

### Waitlist Recovery Cascade

```mermaid
sequenceDiagram
    participant C1 as Original Customer
    participant API as NestJS API
    participant PG as PostgreSQL (GiST)
    participant Q as Redis / BullMQ
    participant NOTIF as Email / Telegram
    participant C2 as Waitlist Candidate #1

    C1->>API: Cancels appointment
    API->>PG: UPDATE status = CANCELLED
    API->>Q: Enqueue evaluate-gap in cupoflow-waitlist
    Q->>API: Select top eligible waitlist entry
    API->>PG: Tx + advisory lock -> INSERT Appointment(HOLD) + WaitlistOffer
    API->>Q: Schedule expire-offer (delay = waitlist_offer_ttl_minutes)
    API->>Q: Enqueue cupoflow-notifications (idempotencyKey)
    Q->>NOTIF: Send /claim/:token link
    alt Claimed within TTL
        C2->>API: POST /public/offers/:token/claim
        API->>PG: Appointment HOLD -> CONFIRMED (with recovered_from_appointment_id)
        API->>Q: Cancel expire-offer and schedule 24h/3h reminders
    else TTL expires or candidate declines
        Q->>API: Execute expire-offer / decline
        API->>PG: Appointment HOLD -> EXPIRED, Offer -> EXPIRED/DECLINED
        API->>Q: Re-enqueue evaluate-gap for next candidate
    end
```

### Multi-Tenant Data Model (14 Tables)

```mermaid
erDiagram
    TENANTS ||--o{ USERS : employs
    TENANTS ||--o{ REFRESH_TOKENS : scopes
    TENANTS ||--o{ SPECIALISTS : owns
    TENANTS ||--o{ SERVICES : offers
    TENANTS ||--o{ SPECIALIST_SERVICES : configures
    TENANTS ||--o{ WORKING_HOURS : defines
    TENANTS ||--o{ SCHEDULE_TEMPLATES : saves
    TENANTS ||--o{ TIME_OFF_BLOCKS : schedules
    TENANTS ||--o{ CUSTOMERS : serves
    TENANTS ||--o{ APPOINTMENTS : stores
    TENANTS ||--o{ WAITLIST_ENTRIES : queues
    TENANTS ||--o{ WAITLIST_OFFERS : issues
    TENANTS ||--o{ NOTIFICATION_LOGS : audits

    USERS ||--o{ REFRESH_TOKENS : holds
    USERS |o--o| SPECIALISTS : links
    SPECIALISTS ||--o{ SPECIALIST_SERVICES : customizes
    SERVICES ||--o{ SPECIALIST_SERVICES : assigned_to
    SPECIALISTS ||--o{ WORKING_HOURS : works
    SPECIALISTS |o--o{ TIME_OFF_BLOCKS : blocks
    SPECIALISTS ||--o{ APPOINTMENTS : attends
    SERVICES ||--o{ APPOINTMENTS : booked_as
    CUSTOMERS ||--o{ APPOINTMENTS : books
    CUSTOMERS ||--o{ WAITLIST_ENTRIES : joins
    SERVICES ||--o{ WAITLIST_ENTRIES : requests
    SPECIALISTS |o--o{ WAITLIST_ENTRIES : prefers
    WAITLIST_ENTRIES ||--o{ WAITLIST_OFFERS : generates
    APPOINTMENTS ||--o| WAITLIST_OFFERS : holds_slot
    APPOINTMENTS ||--o{ WAITLIST_OFFERS : source_cancellation
```

### Production Container Topology (`docker-compose.prod.yml`)

```mermaid
flowchart LR
    Browser["Browser Client / Staff"] -->|HTTP/HTTPS :3000| Web["Next.js Standalone (web)"]
    Browser -->|Public API & Auth Cookie :3001| API["NestJS API + Workers (api)"]
    Web -->|Internal SSR API_INTERNAL_URL http://api:3001/api/v1| API
    API -->|Prisma + btree_gist| PG[("PostgreSQL 16")]
    API -->|BullMQ + ioredis| Redis[("Redis 7")]
    API -->|Nodemailer / Bot API| Ext["SMTP / Telegram Webhook"]
```

---

## 9. REST API Surface (`/api/v1`)

| Domain | Endpoints |
| :--- | :--- |
| **Auth** | `POST /auth/register-tenant`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me` |
| **Team Users** | `GET/POST /users`, `PATCH /users/:id` |
| **Tenant Settings** | `GET /tenant/settings`, `PATCH /tenant/settings` |
| **Public Booking** | `GET /public/tenants/:slug`, `GET /public/tenants/:slug/availability`, `POST /public/tenants/:slug/bookings`, `POST /public/tenants/:slug/waitlist`, `GET /public/appointments/:token`, `POST /public/appointments/:token/confirm`, `POST /public/appointments/:token/cancel` |
| **Offers & Webhook** | `GET /public/offers/:token`, `POST /public/offers/:token/claim`, `POST /public/offers/:token/decline`, `POST /webhooks/telegram` |
| **Catalog & Schedules** | `GET/POST/PATCH /services`, `GET/POST/PATCH /specialists`, `PUT /specialists/:id/account`, `PUT /specialists/:id/services`, `DELETE /specialists/:id/services/:serviceId`, `GET/PUT /specialists/:id/working-hours`, `POST /specialists/:id/apply-schedule-template`, `GET/POST/PATCH/DELETE /schedule-templates`, `GET/POST/DELETE /time-off-blocks` |
| **Customers & Slots** | `GET/POST /customers`, `GET/PATCH /customers/:id`, `GET /availability` |
| **Appointments** | `GET/POST /appointments`, `PATCH /appointments/:id`, `PATCH /appointments/:id/status` |
| **Waitlist & Analytics** | `GET /waitlist/summary`, `POST /waitlist`, `PATCH /waitlist/:id/cancel`, `GET /analytics/overview`, `GET /health`, `GET /health/live` |

---

## 10. Internationalization (i18n)

CupoFlow supports **English (`en`, default)** and **Spanish (`es`)** end-to-end without duplicating pages or components:

- **Shared locale contracts (`packages/shared/src/i18n/locales.ts`):** Defines `SUPPORTED_LOCALES`, `AppLocale`, `DEFAULT_LOCALE = 'en'`, `appLocaleSchema`, and `resolveAppLocale`.
- **Frontend routing & translations (`apps/web`):**
  - Uses `next-intl` v4 with `localePrefix: 'as-needed'` and `apps/web/src/proxy.ts` (Next.js 16 proxy convention): English serves at `/`, Spanish serves at `/es`.
  - Localized SEO pathnames map `/cancellation-calculator` ↔ `/es/calculadora-cancelaciones`, `/for/[slug]` ↔ `/es/para/[slug]`, `/compare/[slug]` ↔ `/es/comparar/[slug]`, `/privacy` ↔ `/es/privacidad`, and `/terms` ↔ `/es/terminos`, with permanent `308` redirects configured in `apps/web/next.config.ts` from legacy unprefixed Spanish URLs.
  - Eight paired JSON namespaces live under `apps/web/messages/{en,es}/` (`common`, `landing`, `auth`, `demo`, `booking`, `dashboard`, `legal`, `seo`), validated in CI by `scripts/check-i18n.mjs` (`pnpm i18n:check`).
  - `sitemap.ts` emits reciprocal `xhtml:link` `hreflang` entries and `LanguageSwitcher` translates dynamic vertical and comparison slugs cleanly.
- **Backend & outbound messaging (`apps/api`):**
  - `tenants.locale` stores the business communication language (`@default("es")` at the database level to preserve existing Spanish tenants; registration submits the active UI locale).
  - `apps/api/src/infrastructure/notifications/i18n/notification-messages.ts` localizes booking confirmations, 24h/3h reminders, waitlist offers, password resets, email shells, generated web links (`/es/...` when `locale === 'es'`), and Telegram webhook replies.
  - Dual isolated demo tenants are seeded and protected by `DemoPolicyService`: `aura-dental-clinic` (`en`, `America/New_York`) and `clinica-aura` (`es`, `America/Caracas`).
