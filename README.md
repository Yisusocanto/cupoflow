# CupoFlow

Multi-tenant appointment scheduling, operations management, and automated revenue recovery SaaS platform built to turn last-minute cancellations and no-shows into recovered bookings.

Instead of functioning as a passive calendar, CupoFlow acts as an active **gap-filling engine**: the moment a client cancels, the system physically locks the freed slot at the database level, notifies matching waitlist candidates by priority, and automatically converts idle gaps into confirmed revenue.

---

## Value Proposition

- **Industry-agnostic scheduling engine:** The core domain models generic resources (`Specialists`), duration + preparation-buffer services (`Services`), recurring weekly availability (`WorkingHours`, `TimeOffBlocks`), customer records (`Customers`), and bookings (`Appointments`). It adapts directly to dental and aesthetic clinics, barbershops, physiotherapy studios, wellness centers, or specialty workshops.
- **Realistic reference demo:** Ships with a 30-day operational dataset for **Clínica Aura Dental & Estética** (`clinica-aura`, timezone `America/Caracas`, billing in `USD`).
- **Database-level double-booking prevention:** Overlapping appointments for the same specialist are physically impossible via PostgreSQL `EXCLUDE USING gist` over `[starts_at, blocked_ends_at)` — temporary waitlist holds (`HOLD`) compete under the exact same constraint as public or manual bookings.
- **Automated waitlist recovery cascade:** Cancelling an appointment triggers an asynchronous BullMQ evaluation job, creates an exclusive time-boxed `HOLD` (15 minutes by default), dispatches a one-click claim link via email or Telegram, and cascades to the next eligible candidate if the offer expires or is declined.
- **Anti-no-show safeguards:** Automated 24h and 3h reminders paired with an incremental per-customer `reliability_score`.

---

## Key Capabilities

### Public Booking Flow & Business Onboarding
- **Commercial landing page & ROI calculator (`/`):** Interactive monthly/annual `USD` recovery simulator, sticky 4-step cascade walkthrough, and multi-industry showcase in Light and Dark themes.
- **Self-serve business onboarding (`/register`) & workspace-aware login (`/login`):** Creates a new tenant (`OWNER` account, unique `slug`, industry preset, and IANA timezone), redirects already-authenticated staff straight to `/dashboard`, and supports multi-tenant team login with password-verified workspace selection (`WORKSPACE_SELECTION_REQUIRED`) when the same email belongs to multiple businesses.
- **Frictionless public booking (`/book/[slug]`):** Clean customer-facing booking without internal infrastructure details, featuring service and specialist (or "any available") selection, real-time slot computation (automatically filtering out past times), canonical phone normalization with international format hints (`+58 412...`), direct waitlist enrollment when a day is full, and optional one-tap Telegram bot auto-linking (`/start <token>`).
- **One-click self-management & offer claim (`/manage/[token]`, `/claim/[token]`):** Allows customers to confirm, cancel (triggering gap recovery), or atomically claim released slots.

### Operations Dashboard (`/dashboard`)
- **Daily multi-specialist timeline (`/dashboard`):** Daily operational KPIs, overdue unclosed-appointment alert banner with quick resolution actions, specialist/status/search filters, past-time-guarded manual booking modal, inline notes editing, live-availability rescheduling, and one-click direct completion (`CONFIRMED -> COMPLETED`) alongside `NO_SHOW` and cancellation controls.
- **Role-scoped Specialist Portal (`/dashboard` & `/dashboard/my-schedule`):** Specialist accounts (`SPECIALIST`) see an isolated view restricted strictly to their own appointments, own client-free/global schedule & time-off blocks, and own financial analytics—with zero access to peers' schedules, global business settings, CRM lists, or team administration.
- **Unified Specialists & Schedule Templates (`/dashboard/specialists`):** Single-flow specialist creation with optional portal account credentials and role-scoped access, timeline color editing, per-specialist duration/buffer/price overrides (`specialist_services`), reusable weekly schedule templates (`schedule_templates`) applied in one click, and time-off block management.
- **Team & Role Management (`/dashboard/team`):** Owner and Admin workspace to invite and manage `ADMIN` and `RECEPTIONIST` accounts, reset passwords, or suspend/reactivate access with automatic refresh-token revocation.
- **Services (`/dashboard/services`):** Service catalog with client-facing duration, preparation/cleanup buffer, `USD` pricing, and specialist coverage count.
- **Customer CRM (`/dashboard/customers`):** Reliability segmentation (`>= 80` reliable, `60-79` watch, `< 60` at risk), canonical phone deduplication across walk-ins and public bookings, searchable table, and slide-over detail drawer with inline profile editing and full appointment/waitlist history.
- **Waitlist & offers console (`/dashboard/waitlist`):** Staff waitlist enrollment, live offer countdown timers, notification delivery logs, and manual entry cancellation.
- **Financial analytics (`/dashboard/analytics`):** Completed revenue, revenue lost to cancellations/no-shows, **recovered revenue**, recovery rate, interactive Light/Dark daily revenue chart, and real specialist occupancy based on actual working capacity.
- **Business settings (`/dashboard/settings`):** Configurable business name, industry, IANA timezone, currency, slot granularity, offer TTL, late-cancellation window, minimum reliability score, and copyable public booking link.

---

## Tech Stack & Monorepo Layout

```text
cupoflow/
├── apps/
│   ├── api/            # NestJS 11, Prisma 6, PostgreSQL 16 (btree_gist), Redis 7, BullMQ
│   └── web/            # Next.js 15 (App Router), React 19, Tailwind CSS v4
├── packages/
│   └── shared/         # Shared Zod schemas, domain enums, state transitions, and helpers
├── docs/
│   └── ARCHITECTURE.md # System architecture, concurrency guarantees, queues, and Mermaid diagrams
├── docker-compose.yml       # Local development infrastructure (PostgreSQL, Redis, Mailpit)
└── docker-compose.prod.yml  # Production container stack (PostgreSQL, Redis, API, Web)
```

---

## Local Development Quick Start

### Prerequisites
- Node.js >= 22
- pnpm >= 10 (`pnpm@12.26.0` configured via `packageManager`)
- Docker and Docker Compose

### 1. Configure environment variables and local infrastructure

```bash
cp .env.example .env
pnpm infra:up
```

Local services started by `docker-compose.yml`:
- **PostgreSQL 16:** `localhost:5434`
- **Redis 7:** `localhost:6380`
- **Mailpit (SMTP + dev webmail):** port `1025` (SMTP) / `8025` (UI)

### 2. Install dependencies, migrate, and seed demo data

```bash
pnpm install
pnpm prisma:generate
pnpm prisma:migrate
pnpm prisma:seed
```

### 3. Start API and Web apps

```bash
pnpm dev
```

### Local URLs & Demo Credentials

- **Landing page:** `http://localhost:3000`
- **Business onboarding:** `http://localhost:3000/register`
- **Staff login:** `http://localhost:3000/login`
- **Public booking page (demo):** `http://localhost:3000/book/clinica-aura`
- **API healthcheck:** `http://localhost:3001/api/v1/health`
- **Mailpit inbox (dev only):** `http://localhost:8025`
- **Demo owner credentials:** `owner@clinica-aura.test` / `AuraDemo2026!`

---

## Production Deployment with Docker

The repository includes multi-stage production Dockerfiles for the API (`apps/api/Dockerfile`, which runs `prisma migrate deploy` on startup) and the Web app (`apps/web/Dockerfile` using Next.js `standalone` output and `API_INTERNAL_URL` for internal SSR traffic across the Docker network).

```bash
JWT_ACCESS_SECRET="replace-with-a-32-plus-character-production-secret" \
  docker compose -f docker-compose.prod.yml up -d --build
```

Recommended production environment variables:
- `JWT_ACCESS_SECRET` (required, minimum 32 characters)
- `WEB_URL` and `NEXT_PUBLIC_API_URL` matching your public frontend and API origins
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM` configured for a production email provider
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, and `TELEGRAM_WEBHOOK_SECRET` (optional, enables interactive Telegram bot offers, confirmations, and `/start <token>` deep-link customer pairing)

---

## Commands & Test Suite

| Command | Description |
| :--- | :--- |
| `pnpm infra:up` | Starts PostgreSQL, Redis, and Mailpit containers for local development |
| `pnpm infra:down` | Stops local development infrastructure containers |
| `pnpm dev` | Runs API and Web concurrently in watch mode via Turborepo |
| `pnpm build` | Builds `@cupoflow/shared`, `@cupoflow/api`, and `@cupoflow/web` |
| `pnpm typecheck` | Runs strict TypeScript checks across all workspace packages |
| `pnpm lint` | Runs ESLint across the monorepo |
| `pnpm test` | Runs unit tests in `shared` (Vitest) and `api` (Jest) |
| `pnpm test:integration` | Runs all 7 integration suites (13 tests) against real PostgreSQL and Redis |
| `pnpm prisma:generate` | Generates the Prisma client |
| `pnpm prisma:migrate` | Applies development database migrations |
| `pnpm prisma:seed` | Seeds realistic 30-day data for `Clínica Aura Dental & Estética` |
| `pnpm format` | Formats source files with Prettier |

Integration tests validate physical overlap enforcement (`23P01` on `EXCLUDE USING gist`), strict `tenant_id` isolation, multi-workspace login and team access controls, past-slot rejection, unified specialist onboarding and isolation, public booking flows, refresh token rotation, financial analytics, and BullMQ waitlist expiration cascades.

---

## Technical Architecture

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for a deep dive into the multi-tenant data model, modular monolith boundaries, real-time availability calculation, concurrency protection, asynchronous queues, and Mermaid system diagrams.
