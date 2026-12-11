# CupoFlow

Sistema multi-tenant de gestión de turnos con lista de espera dinámica y relleno automático de huecos tras cancelaciones.

## Stack

- **Monorepo:** pnpm workspaces + Turborepo
- **Backend:** NestJS, TypeScript, Prisma, PostgreSQL 16 (`btree_gist`), Redis 7, BullMQ
- **Frontend:** Next.js (App Router), Tailwind CSS
- **Contratos compartidos:** `@cupoflow/shared` (Zod, enums y máquinas de estado)
- **Infraestructura local:** Docker Compose (PostgreSQL 16, Redis 7, Mailpit)

## Requisitos

- Node.js >= 22
- pnpm >= 10
- Docker y Docker Compose

## Inicio rápido

1. Copia las variables de entorno si aún no existen:

```bash
cp .env.example .env
```

2. Levanta los servicios de infraestructura local:

```bash
pnpm infra:up
```

3. Instala dependencias y genera el cliente de Prisma:

```bash
pnpm install
pnpm prisma:generate
```

4. Inicia API y Web en desarrollo:

```bash
pnpm dev
```

## Comandos principales

| Comando | Descripción |
| :--- | :--- |
| `pnpm infra:up` | Levanta PostgreSQL, Redis y Mailpit en Docker |
| `pnpm infra:down` | Detiene los contenedores locales |
| `pnpm build` | Compila todos los paquetes y aplicaciones |
| `pnpm typecheck` | Verifica tipos TypeScript en todo el monorepo |
| `pnpm lint` | Ejecuta ESLint en todo el monorepo |
| `pnpm test` | Ejecuta la suite de pruebas |
| `pnpm format` | Formatea el código con Prettier |

## Endpoints y servicios locales

- **Web:** `http://localhost:3000`
- **API Healthcheck:** `http://localhost:3001/api/v1/health`
- **Mailpit UI:** `http://localhost:8025`

## Documentación técnica

Consulta [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) para ver los diagramas y decisiones de arquitectura.
