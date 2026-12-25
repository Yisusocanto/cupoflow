# Contributing to CupoFlow

Thanks for your interest in contributing to **CupoFlow**. Everything in the public repository—code comments, commit messages, pull requests, and documentation—is written in English.

## Prerequisites

- Node.js `>= 22`
- pnpm `>= 10` (`pnpm@12.26.0` is pinned via `packageManager`)
- Docker and Docker Compose (for local PostgreSQL 16, Redis 7, and Mailpit)

## Local Setup

1. **Copy environment variables and start local infrastructure** (PostgreSQL `5434`, Redis `6380`, Mailpit `1025`/`8025`):

   ```bash
   cp .env.example .env
   pnpm infra:up
   ```

2. **Install dependencies, generate Prisma client, run migrations, and seed demo workspaces:**

   ```bash
   pnpm install
   pnpm prisma:generate
   pnpm prisma:migrate
   pnpm prisma:seed
   ```

   This seeds both demo tenants:
   - **English (`en`):** `aura-dental-clinic` (`owner@aura-dental-clinic.test` / `AuraDemo2026!`)
   - **Spanish (`es`):** `clinica-aura` (`owner@clinica-aura.test` / `AuraDemo2026!`)

3. **Start the API and Web apps:**

   ```bash
   pnpm dev
   ```

## Branch & Pull Request Workflow

- Never edit, commit, or push directly to `main`.
- Create a branch from an up-to-date `main` using conventional prefixes:
  - `feat/<short-name>` for new features
  - `fix/<short-name>` for bug fixes
  - `chore/<short-name>` for maintenance, tooling, or documentation
- Keep pull requests focused, explain what changed and how it was verified, and wait for CI checks to pass before merging.

## Internationalization (i18n) Guidelines

CupoFlow supports **English (`en`, default at `/`)** and **Spanish (`es`, prefixed at `/es`)** via `next-intl` v4 in `apps/web` and `Tenant.locale` in `apps/api`.

- **Message dictionaries:** Place all UI strings in paired JSON files under `apps/web/messages/en/` and `apps/web/messages/es/`.
- **Exact parity:** Both locales must share identical file names, nested keys, non-empty values, and ICU `{placeholder}` variables. Run `pnpm i18n:check` after any translation change.
- **Typed navigation:** Import `Link`, `useRouter`, `usePathname`, and `redirect` from `@/i18n/navigation` (not `next/link` or `next/navigation`) so localized pathnames stay accurate.
- **Backend notifications:** Outbound emails, reminders, waitlist offers, password resets, and Telegram messages must use `tenant.locale` via `apps/api/src/infrastructure/notifications/i18n/notification-messages.ts`.
- **Database migrations:** Any new column or schema change must include a Prisma migration and keep safe defaults for existing tenants.

## Code Quality Standards

- **Strict TypeScript:** `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`. Do not use `any`; prefer `unknown` with narrowing or Zod validation.
- **Shared contracts:** Define domain enums, state transitions, and Zod schemas once in `@cupoflow/shared`.
- **React 19 / Next.js 16 lint compliance:** `eslint-config-next` enforces React Compiler rules (`react-hooks/set-state-in-effect`, `react-hooks/purity`, `react-hooks/preserve-manual-memoization`). Fix root causes instead of disabling rules.
- **Clean code & logs:** Keep functions small and self-explanatory, avoid decorative comments or section dividers, and never use emojis in logs or error messages.
- **Security & privacy:** This repository is public—never commit secrets, credentials, or internal business/marketing notes.

## Pre-PR Verification

Run these checks before opening a pull request:

```bash
pnpm i18n:check
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

When changing backend persistence, queues, concurrency, or auth flows, also run the integration suite against local PostgreSQL and Redis:

```bash
pnpm test:integration
```

## License

By contributing to CupoFlow, you agree that your contributions will be licensed under the **GNU Affero General Public License v3.0** ([LICENSE](./LICENSE)).
