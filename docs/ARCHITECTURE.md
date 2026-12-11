# Arquitectura de CupoFlow

## 1. Propósito y Diseño Multi-Tenant

CupoFlow está diseñado como un motor genérico de gestión de tiempo para negocios basados en citas (`Tenants`, `Specialists`, `Services`, `WorkingHours`, `TimeOffBlocks`, `Customers`, `Appointments` y `Waitlist`). Todas las entidades de negocio operan aisladas por `tenant_id`, permitiendo reutilizar el mismo núcleo para clínicas, estudios o consultorios, mientras la configuración de demostración se presenta sobre **Clínica Aura Dental & Estética**.

## 2. Decisiones Técnicas Principales

### Prevención física de solapamientos (`EXCLUDE USING gist`)

En lugar de confiar en validaciones previas en memoria, PostgreSQL garantiza la exclusión mutua por especialista y rango horario mediante la extensión `btree_gist`, una columna generada `blocked_range = tstzrange(starts_at, blocked_ends_at, '[)')` y la restricción:

- `starts_at < ends_at <= blocked_ends_at` (incluye el buffer de limpieza o esterilización).
- `EXCLUDE USING gist (tenant_id WITH =, specialist_id WITH =, blocked_range WITH &&) WHERE (status IN ('HOLD', 'PENDING', 'CONFIRMED', 'IN_PROGRESS'))`.

Al incluir `HOLD` en la restricción, una oferta temporal de lista de espera (TTL de 15 minutos) bloquea físicamente el horario contra reservas públicas simultáneas y reclamos concurrentes. Las colisiones (`23P01`) se traducen en `409 Conflict`.

### Cálculo dinámico de disponibilidad

No se pre-generan slots en base de datos. Los horarios disponibles se calculan bajo demanda proyectando los bloques locales (`working_hours`) a UTC mediante la zona horaria IANA del tenant, restando bloqueos (`time_off_blocks`) y restando citas activas en rango `[starts_at, blocked_ends_at)`.

### Colas y temporizadores con Redis + BullMQ

BullMQ gestiona colas dedicadas (`waitlist`, `reminders`, `notifications`) con delays arbitrarios y cancelación por `jobId` determinista, evitando el bloqueo de cabecera (*head-of-line blocking*) que ocurre en colas FIFO con TTL heterogéneos.

### Trazabilidad de recuperación y Reliability Score

Cada cita confirmada desde lista de espera conserva la referencia a la cita cancelada (`recovered_from_appointment_id`) y el precio vigente (`price_cents_snapshot`), permitiendo calcular con exactitud el ingreso recuperado. El historial de asistencias, cancelaciones tardías y ausencias actualiza el `reliability_score` del cliente por tenant.

## 3. Flujo de Estados y Cascada

```mermaid
stateDiagram-v2
    [*] --> HOLD: Oferta de lista de espera
    [*] --> PENDING: Reserva pública o manual
    HOLD --> CONFIRMED: Candidato reclama a tiempo
    HOLD --> EXPIRED: TTL expira o rechaza
    PENDING --> CONFIRMED: Confirmación de cliente o recepción
    PENDING --> CANCELLED: Cancelación
    CONFIRMED --> IN_PROGRESS: Atención iniciada
    CONFIRMED --> CANCELLED: Cancelación (dispara cascada)
    CONFIRMED --> NO_SHOW: Inasistencia
    IN_PROGRESS --> COMPLETED: Atención finalizada
```

```mermaid
sequenceDiagram
    participant C1 as Cliente A
    participant API as NestJS API
    participant PG as PostgreSQL (GiST)
    participant Q as Redis / BullMQ
    participant TG as Canal (Telegram / Web)
    participant C2 as Candidato #1

    C1->>API: Cancela cita
    API->>PG: UPDATE status = CANCELLED
    API->>Q: Encola evaluate-gap
    Q->>API: Selecciona candidato #1
    API->>PG: INSERT appointment (HOLD) + waitlist_offer
    API->>Q: Programa expire-offer (delay 15m)
    API->>TG: Envía oferta con claim_token
    alt Reclama a tiempo
        C2->>API: Reclama oferta
        API->>PG: HOLD -> CONFIRMED
        API->>Q: Cancela expire-offer
    else Expira o rechaza
        Q->>API: Ejecuta expire-offer
        API->>PG: HOLD -> EXPIRED
        API->>Q: Lanza siguiente candidato
    end
```

```mermaid
erDiagram
    TENANTS ||--o{ SPECIALISTS : owns
    TENANTS ||--o{ SERVICES : offers
    TENANTS ||--o{ CUSTOMERS : serves
    TENANTS ||--o{ APPOINTMENTS : schedules
    SPECIALISTS ||--o{ WORKING_HOURS : defines
    SPECIALISTS ||--o{ TIME_OFF_BLOCKS : blocks
    SPECIALISTS ||--o{ APPOINTMENTS : attends
    SERVICES ||--o{ APPOINTMENTS : booked_for
    CUSTOMERS ||--o{ APPOINTMENTS : books
    CUSTOMERS ||--o{ WAITLIST_ENTRIES : joins
    WAITLIST_ENTRIES ||--o{ WAITLIST_OFFERS : receives
    APPOINTMENTS ||--o| WAITLIST_OFFERS : locks
```
