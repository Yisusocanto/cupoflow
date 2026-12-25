# CupoFlow Engineering Guidelines

## Product Scope

CupoFlow is a multi-tenant appointment scheduling and revenue recovery platform.
The core domain is industry-agnostic (`Tenants`, `Specialists`, `Services`, `WorkingHours`, `TimeOffBlocks`, `Customers`, `Appointments`, `WaitlistEntries`, `WaitlistOffers`), while the reference demo targets dental and aesthetic clinics.

## Monorepo Structure

```text
cupoflow/
├── apps/
│   ├── api/            NestJS modular monolith (REST API + workers)
│   └── web/            Next.js 16 App Router (next-intl EN/ES + dashboard)
├── packages/
│   └── shared/         Zod schemas, domain enums, locale contracts, state transitions, shared helpers
├── scripts/
│   └── check-i18n.mjs  EN/ES translation key and placeholder parity validator
└── docs/
    └── ARCHITECTURE.md Technical architecture and design decisions
```

## Architecture Principles

### Backend (`apps/api`)
- **Modular Monolith:** Organize features under `src/modules/<domain>/`. Keep modules cohesive and avoid circular imports across domains.
- **Layered Separation Inside Complex Domains:** For core domains (`availability`, `appointments`, `waitlist`), separate pure domain logic (`domain/`), orchestration/use cases (`application/`), persistence/queue adapters (`infrastructure/`), and HTTP/DTO boundaries (`presentation/`).
- **Ports & Adapters for External Systems:** External integrations (`NotificationProvider`, queues, email/Telegram transport) must sit behind explicit interfaces/tokens so providers can be swapped without touching domain logic. Avoid unnecessary abstractions or repository wrappers around simple CRUD queries.
- **Global Cross-Cutting Infrastructure:** `DatabaseModule` (Prisma) and `RedisModule` live under `src/infrastructure/` and inject cleanly into feature modules.
- **Localized Notifications:** Outbound emails, reminders, waitlist offers, password resets, and Telegram bot replies must respect `tenants.locale` via `src/infrastructure/notifications/i18n/notification-messages.ts`.
- **API Conventions:** Global prefix `/api/v1`, explicit HTTP status codes, validated configuration via Zod at startup, and database constraint errors mapped cleanly to domain HTTP responses (`23P01` exclusion violation -> `409 Conflict`).

### Shared Contracts (`packages/shared`)
- Define domain enums, state transition rules, and request/response Zod schemas once in `@cupoflow/shared` and consume them from both `apps/api` and `apps/web`.

### Frontend (`apps/web`)
- Use Next.js 16 App Router with Server Components by default, Client Components only where interactivity is required, and `src/proxy.ts` for `next-intl` routing (`en` default at `/`, `es` at `/es`).
- Keep all UI strings in paired JSON files under `apps/web/messages/{en,es}/`, import navigation primitives (`Link`, `useRouter`, `usePathname`, `redirect`) from `@/i18n/navigation`, and verify parity with `pnpm i18n:check`.
- Keep API access centralized in `src/lib/` and validate responses against `@cupoflow/shared` schemas.

## Database, Time & Concurrency Rules

1. **Strict Multi-Tenancy:** Every tenant-scoped table must have a non-nullable `tenant_id` column. All queries, mutations, and unique constraints (except global identifiers like `tenants.slug` or public tokens) must be scoped by `tenant_id`.
2. **Time Representation:**
   - Persist all concrete instants (`starts_at`, `ends_at`, `blocked_ends_at`, `expires_at`, `created_at`) in UTC (`TIMESTAMPTZ`).
   - Store recurring weekly schedules (`working_hours`) as local wall-clock times paired with the tenant's IANA timezone (`tenants.timezone`).
3. **Physical Overlap Prevention (PostgreSQL):**
   - Never rely solely on application-level `if` checks to prevent double bookings.
   - Appointments store `starts_at`, `ends_at` (client-facing duration), and `blocked_ends_at` (including preparation/cleanup buffer).
   - Enforce non-overlapping intervals in PostgreSQL with `btree_gist`, a generated `tstzrange(starts_at, blocked_ends_at, '[)')` column (`blocked_range`), and `EXCLUDE USING gist` covering `HOLD`, `PENDING`, `CONFIRMED`, and `IN_PROGRESS`.
4. **Unified Waitlist Lock:** Temporary waitlist offers must create a `HOLD` appointment inside the same GiST-protected table so public bookings and concurrent claims cannot steal an offered slot.
5. **State Machines & Idempotency:**
   - Validate all appointment and waitlist status transitions explicitly via domain transition maps.
   - Background jobs and outbound notifications must be idempotent (deterministic BullMQ `jobId`s and unique `idempotency_key` in notification logs).

## Code Quality & Conventions

- **Strict TypeScript:** `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`. Do not use `any`; prefer `unknown` with narrowing or Zod parsing.
- **Minimal Comments:** Do not add inline comments that restate what the code does or visual section dividers (`// === ... ===`). Write self-explanatory code with small functions and precise names; use concise JSDoc only for non-obvious public contracts or invariants.
- **Clean Logging:** Never use decorative symbols or emojis in logs, error messages, or comments.
- **Testing per Phase:**
  - Unit tests for pure domain rules (availability calculation, state transitions, reliability scoring).
  - Integration tests against PostgreSQL and Redis for concurrency (`23P01`), multi-tenant isolation, and waitlist expiration cascades.

## Git Workflow & Repository Privacy

- **Branch & Pull Request Only (Never Work on `main`):** Never make edits, commits, or direct pushes on `main`. Always create a dedicated branch from an up-to-date `main` using conventional prefixes (`feat/<name>`, `fix/<name>`, `chore/<name>`), commit changes on that branch, and integrate into `main` exclusively through a Pull Request.
- **Public Repository Privacy:** This repository is public. Never create or commit private business or marketing strategy documents, growth plans, outreach scripts, prospect lists, or internal-only notes inside the repository (including under `docs/` or `.agents/`). Keep all private strategy and campaign files strictly outside the repository.
