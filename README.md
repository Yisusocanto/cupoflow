<!-- prettier-ignore -->
<div align="center">

<img src="./docs/logo.svg" alt="CupoFlow logo" align="center" height="64" />

# CupoFlow

**Multi-tenant appointment scheduling, operations management, and automated revenue recovery SaaS built to turn last-minute cancellations into confirmed bookings.**

![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![next-intl](https://img.shields.io/badge/next--intl-4-2563EB?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20(btree__gist)-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis%207-BullMQ-DC382D?style=flat-square&logo=redis&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22-3C873A?style=flat-square&logo=nodedotjs&logoColor=white)

[Overview](#overview) | [Product Tour](#product-tour) | [Features](#features) | [Architecture](#architecture) | [Getting Started](#getting-started) | [Deployment](#deployment) | [Scripts & Testing](#scripts--testing)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/screenshots/hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/screenshots/hero-light.png" />
  <img src="./docs/screenshots/hero-dark.png" alt="CupoFlow landing page hero" width="100%" />
</picture>

</div>

CupoFlow is a full-stack multi-tenant scheduling platform designed as an active **gap-filling engine** rather than a passive calendar. When an appointment is cancelled, CupoFlow locks the freed interval in PostgreSQL, notifies prioritized waitlist candidates via BullMQ, and converts idle slots into confirmed revenue automatically.

> [!TIP]
> The repository ships with two seeded 30-day demo tenants: **Aura Dental & Aesthetics** (`aura-dental-clinic`, English default at `/demo` and `/book/aura-dental-clinic`, login `owner@aura-dental-clinic.test` / `AuraDemo2026!`) and **Clínica Aura Dental & Estética** (`clinica-aura`, Spanish at `/es/demo` and `/es/book/clinica-aura`, login `owner@clinica-aura.test` / `AuraDemo2026!`). Read [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for system diagrams and database invariants.

## Overview

Traditional booking calendars wait passively for someone to notice an opening. CupoFlow closes that loop with database-enforced mutual exclusion and asynchronous waitlist cascades:

- **Industry-agnostic domain core:** Models generic `Specialists`, `Services` (client-facing duration + preparation buffer), `WorkingHours`, `ScheduleTemplates`, `TimeOffBlocks`, `Customers`, `Appointments`, `WaitlistEntries`, and `WaitlistOffers`—adaptable to dental and aesthetic clinics, barbershops, physiotherapy studios, wellness centers, or workshops.
- **Physical overlap prevention:** PostgreSQL `EXCLUDE USING gist` (`btree_gist`) enforces non-overlapping `[starts_at, blocked_ends_at)` intervals across `HOLD`, `PENDING`, `CONFIRMED`, and `IN_PROGRESS` appointments, ensuring waitlist holds compete under the exact same constraint as public bookings.
- **Automated recovery cascades:** Cancellations enqueue delayed BullMQ jobs that issue exclusive time-boxed `HOLD` offers (15 minutes by default), dispatch one-click claim links by email or Telegram, and advance to the next candidate on expiration or decline.
- **Bilingual i18n (`en` default + `es`):** Powered by `next-intl` v4 with English at `/`, Spanish at `/es`, localized SEO slugs with permanent `308` redirects from legacy Spanish paths, per-tenant `locale` outbound notifications, and automated CI key-parity validation (`pnpm i18n:check`).
- **Dual reference demo datasets:** Seeded with 30 days of operational history for both **Aura Dental & Aesthetics** (`aura-dental-clinic`, `en`, `America/New_York`, `USD`) and **Clínica Aura Dental & Estética** (`clinica-aura`, `es`, `America/Caracas`, `USD`).

## Product Tour

All screenshots below are captured from the running application using the seeded **Aura Dental & Aesthetics** (`aura-dental-clinic`) demo dataset.

### Daily Operations Timeline (`/dashboard`)

<img src="./docs/screenshots/dashboard-timeline.png" alt="CupoFlow daily multi-specialist operations timeline" width="100%" />

Multi-specialist daily timeline with live KPI cards, overdue unclosed-appointment alerts, preparation buffer blocks, filtering, and one-click resolution (`CONFIRMED -> COMPLETED` or `NO_SHOW`).

### Financial Recovery Analytics (`/dashboard/analytics`)

<img src="./docs/screenshots/dashboard-analytics.png" alt="CupoFlow financial recovery analytics dashboard" width="100%" />

30-day financial impact tracking comparing completed regular revenue, **recovered waitlist revenue**, net lost hours, waitlist conversion rate, and real specialist occupancy against net working capacity.

### Public Booking & Recovery Simulator

| Public Booking (`/book/[slug]`) | ROI Recovery Calculator (`/`) |
| :--- | :--- |
| [![Frictionless public booking flow](./docs/screenshots/public-booking.png)](./docs/screenshots/public-booking.png) | [![Interactive ROI recovery calculator](./docs/screenshots/roi-calculator.png)](./docs/screenshots/roi-calculator.png) |
| Registration-free slot calculation, live appointment pass summary, international phone hints, and waitlist opt-in. | Interactive monthly and annual `USD` simulator quantifying revenue recovered by automated waitlist cascades. |

### Waitlist Automation & Specialist Capacity

| Waitlist & Offers Console (`/dashboard/waitlist`) | Specialists & Schedule Templates (`/dashboard/specialists`) |
| :--- | :--- |
| [![Waitlist and recovery offers console](./docs/screenshots/dashboard-waitlist.png)](./docs/screenshots/dashboard-waitlist.png) | [![Unified specialists and weekly schedules workspace](./docs/screenshots/dashboard-specialists.png)](./docs/screenshots/dashboard-specialists.png) |
| Priority-ranked waitlist requests, live `HOLD` offer tracking, conversion history, and notification audit logs. | Unified onboarding, per-specialist duration/buffer/price overrides, reusable schedule templates, and weekly time blocks. |

### Adaptive Light & Dark Themes

| Dark Theme | Light Theme |
| :--- | :--- |
| [![CupoFlow dark theme](./docs/screenshots/hero-dark.png)](./docs/screenshots/hero-dark.png) | [![CupoFlow light theme](./docs/screenshots/hero-light.png)](./docs/screenshots/hero-light.png) |
| High-contrast surfaces tuned for all-day operation. | Warm neutral palette synchronized across landing, booking, and dashboard routes. |

## Features

### Scheduling & Revenue Recovery Core
- **Dynamic availability engine:** Projects local `working_hours` onto UTC via Luxon, subtracts `time_off_blocks` and active appointments, applies `specialist_services` overrides, and blocks elapsed times (`minStartUtcMs: Date.now()`).
- **Buffer-inclusive GiST locking:** Persists `starts_at`, `ends_at`, and `blocked_ends_at` with generated `tstzrange` overlap rejection (`23P01` mapped to `409 Conflict`).
- **Unified waitlist cascade:** Inserts a temporary `HOLD` row inside `appointments`, schedules deterministic BullMQ expiration jobs, and advances automatically to the next eligible candidate when declined or expired.
- **Anti-no-show controls:** Dispatches 24h and 3h reminders and tracks a per-customer `reliability_score` (`+5` completed, `-15` late cancel, `-35` no-show) paired with canonical phone normalization in `@cupoflow/shared`.

### Public Booking & Self-Service
- **Tenant onboarding & workspace-aware login (`/register`, `/login`):** Self-serve tenant creation (`OWNER` account, unique `slug`, IANA timezone) plus password-verified multi-workspace selection (`WORKSPACE_SELECTION_REQUIRED`) when one email belongs to multiple businesses.
- **Registration-free booking (`/book/[slug]`):** Service and specialist (or "any available") selection, live slot grids, international phone hints (`+58 412...`), and direct waitlist enrollment on full days.
- **Self-management & atomic claim (`/manage/[token]`, `/claim/[token]`):** One-click confirm, cancel (triggering gap recovery), claim, or decline flows—with optional stateless HMAC-SHA256 Telegram `/start <token>` auto-linking.

### Operations Dashboard & Role Isolation
- **Daily timeline (`/dashboard`):** Overdue unclosed-appointment alerts, past-time-guarded manual booking, inline notes editing, live-availability rescheduling, and one-click completion (`CONFIRMED -> COMPLETED`).
- **Isolated Specialist Portal (`/dashboard`, `/dashboard/my-schedule`):** `SPECIALIST` accounts access only their own appointments, schedules, time-off blocks, and financial analytics (`403 Forbidden` on peer or admin routes).
- **Team, catalog & CRM (`/dashboard/team`, `/dashboard/specialists`, `/dashboard/services`, `/dashboard/customers`, `/dashboard/settings`):** Manage `ADMIN`/`RECEPTIONIST` staff with refresh-token revocation, create specialists with optional accounts and reusable `schedule_templates`, customize service overrides, deduplicate customers by normalized phone, and configure tenant rules.

## Architecture

CupoFlow is a `pnpm` + `Turborepo` monorepo combining a modular monolith backend, a Next.js App Router frontend, and shared Zod/domain contracts:

```text
cupoflow/
├── apps/
│   ├── api/            # NestJS 11, Prisma 6, PostgreSQL 16 (btree_gist), Redis 7, BullMQ
│   └── web/            # Next.js 16 (App Router), React 19, next-intl v4, Tailwind CSS v4
│       ├── messages/   # Paired EN/ES JSON translation namespaces (8 files per locale)
│       └── src/        # [locale] route tree, proxy.ts, components, lib
├── packages/
│   └── shared/         # Zod schemas, domain enums, locale contracts, state transitions, phone & scoring helpers
├── scripts/
│   └── check-i18n.mjs  # Automated EN/ES message & placeholder parity validator
├── docs/
│   ├── ARCHITECTURE.md # Architecture decisions, i18n, SQL constraints, queues & Mermaid diagrams
│   ├── logo.svg        # Vector brand mark
│   └── screenshots/    # 1440x900 product tour captures
├── CONTRIBUTING.md     # Local setup, PR workflow, i18n rules & verification guide
├── docker-compose.yml       # Local development infrastructure (PostgreSQL, Redis, Mailpit)
└── docker-compose.prod.yml  # Production container stack (PostgreSQL, Redis, API, Web)
```

Key architectural guarantees:
- **Strict multi-tenancy:** Non-nullable `tenant_id` scoping across all 14 tenant-owned tables and composite unique indexes.
- **Time correctness:** Concrete instants stored in UTC (`TIMESTAMPTZ`); recurring schedules stored as local wall-clock times paired with `tenants.timezone`.
- **Stateless session security:** Short-lived access tokens held in React memory (`useRef`), rotated `HttpOnly` `SameSite=Lax` refresh cookies hashed with SHA-256 in PostgreSQL.
- **Idempotent workers:** Deterministic BullMQ `jobId`s and `notification_logs` keyed by unique `idempotency_key` prevent duplicate sends across retries.

For Mermaid diagrams (state machine, waitlist cascade sequence, 14-table ERD, container topology) and the full `/api/v1` endpoint table, see [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

## Getting Started

### Prerequisites
- Node.js `>= 22`
- pnpm `>= 10` (`pnpm@12.26.0` configured via `packageManager`)
- Docker and Docker Compose

### Setup

1. **Configure environment variables and start local infrastructure** (PostgreSQL `5434`, Redis `6380`, Mailpit `1025`/`8025`):

   ```bash
   cp .env.example .env
   pnpm infra:up
   ```

2. **Install dependencies, apply migrations, and seed demo data:**

   ```bash
   pnpm install
   pnpm prisma:generate
   pnpm prisma:migrate
   pnpm prisma:seed
   ```

3. **Run the API and Web apps in watch mode:**

   ```bash
   pnpm dev
   ```

### Local Endpoints & Demo Credentials

| Resource | URL / Value |
| :--- | :--- |
| Landing page & ROI calculator | `http://localhost:3000` (EN) · `http://localhost:3000/es` (ES) |
| Interactive demo chooser | `http://localhost:3000/demo` (EN) · `http://localhost:3000/es/demo` (ES) |
| Business onboarding | `http://localhost:3000/register` |
| Staff login | `http://localhost:3000/login` |
| Public booking (EN demo) | `http://localhost:3000/book/aura-dental-clinic` |
| Public booking (ES demo) | `http://localhost:3000/es/book/clinica-aura` |
| API healthcheck | `http://localhost:3001/api/v1/health` |
| Mailpit webmail (dev only) | `http://localhost:8025` |
| EN demo `OWNER` login | `owner@aura-dental-clinic.test` / `AuraDemo2026!` |
| ES demo `OWNER` login | `owner@clinica-aura.test` / `AuraDemo2026!` |

> [!NOTE]
> Email delivery works out of the box locally via Mailpit. To enable interactive Telegram notifications and one-tap `/start <token>` customer pairing, set `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, and `TELEGRAM_WEBHOOK_SECRET` in `.env`.

## Deployment

The repository provides multi-stage production Dockerfiles for both apps: `apps/api/Dockerfile` runs `prisma migrate deploy` on startup, and `apps/web/Dockerfile` builds Next.js `standalone` output routing SSR requests over `API_INTERNAL_URL`.

```bash
JWT_ACCESS_SECRET="replace-with-a-32-plus-character-production-secret" \
  docker compose -f docker-compose.prod.yml up -d --build
```

| Variable | Purpose |
| :--- | :--- |
| `JWT_ACCESS_SECRET` | Required signing secret (minimum 32 characters) |
| `WEB_URL` | Public frontend origin allowed for CORS and generated links |
| `NEXT_PUBLIC_API_URL` | Public API base URL consumed by browser clients |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM` | Outbound production email transport settings |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET` | Optional Telegram Bot API offers, confirmations, and webhook verification |
| `DEMO_RESET_ENABLED`, `DEMO_TENANT_SLUG`, `DEMO_TENANT_SLUG_EN`, `DEMO_RESET_CRON`, `DEMO_RESET_TIMEZONE` | Automatic 24-hour BullMQ reset for both demo tenants (defaults: `true`, `clinica-aura`, `aura-dental-clinic`, `0 4 * * *`, `America/Caracas`) |

> [!IMPORTANT]
> When deploying frontend and backend separately (for example, Vercel + a PaaS host), serve `/api/v1` under the same site origin (via a reverse proxy / Next.js rewrite) or share a parent domain with `Secure` cookies so browsers send the `HttpOnly` `SameSite=Lax` refresh cookie cleanly.

## Scripts & Testing

| Command | Description |
| :--- | :--- |
| `pnpm infra:up` | Starts PostgreSQL 16, Redis 7, and Mailpit containers for local development |
| `pnpm infra:down` | Stops local development infrastructure containers |
| `pnpm dev` | Runs API and Web concurrently in watch mode via Turborepo |
| `pnpm build` | Builds `@cupoflow/shared`, `@cupoflow/api`, and `@cupoflow/web` |
| `pnpm i18n:check` | Validates EN/ES message file parity, non-empty strings, and ICU placeholders |
| `pnpm typecheck` | Runs strict TypeScript checks across all workspace packages |
| `pnpm lint` | Runs ESLint across the monorepo (`eslint .` on Next.js 16) |
| `pnpm test` | Runs unit tests in `shared` (Vitest) and `api` (Jest) |
| `pnpm test:integration` | Runs all 8 integration suites against real PostgreSQL and Redis |
| `pnpm prisma:generate` | Generates the Prisma client |
| `pnpm prisma:migrate` | Applies development database migrations |
| `pnpm prisma:seed` | Seeds 30-day data for `aura-dental-clinic` (`en`) and `clinica-aura` (`es`) |
| `pnpm demo:reset` | Atomically resets and re-seeds both demo tenants (`--reset`) |
| `pnpm format` | Formats source files with Prettier |

Unit tests cover availability rules, appointment state transitions, phone normalization, email template localization, demo policy isolation, and reliability scoring. Integration tests verify physical GiST overlap enforcement (`23P01`), strict `tenant_id` isolation, multi-workspace login, past-slot rejection, unified specialist onboarding and isolation, public booking flows, refresh token rotation, financial analytics, demo reset isolation, and BullMQ waitlist expiration cascades.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](./CONTRIBUTING.md) for local setup, branch/PR workflow, i18n parity rules, and pre-PR verification commands.

## License

CupoFlow is licensed under the **GNU Affero General Public License v3.0** ([LICENSE](./LICENSE)).
