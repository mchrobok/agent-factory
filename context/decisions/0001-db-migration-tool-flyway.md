# ADR-0001: Database migration tool — Flyway

- **Date:** 2026-12-28 (dependency set corrected for Spring Boot 4.x)
- **Status:** accepted
- **Role:** Architect
- **Task/Epic:** E1 `foundation-run`

> **Correction (Boot 4.x):** Boot 4.x reorganized the starters — declaring only `flyway-core`
> no longer triggers Flyway auto-configuration on startup. The Dependencies below are the verified
> Boot 4.x set (confirmed against the Spring Boot 4.0 reference). The Flyway decision is unchanged.

## Context
The fixed stack (Spring Boot + Postgres) requires a schema-migration tool from day one so that
every environment reaches the same schema deterministically and migrations run automatically on
app startup. E1 ships only a baseline (empty) migration; the real schema begins in E2. We need a
tool that is low-ceremony, auto-wired by Spring Boot, and unambiguous for the Developer.

## Decision
**Use Flyway with plain versioned SQL migrations.**
- Dependencies (Spring Boot 4.x, verified):
  - `spring-boot-starter-flyway` — the Boot 4.x Flyway starter that drives auto-config and the
    on-startup `migrate()` (plain `flyway-core` alone does **not** on 4.x).
  - `org.flywaydb:flyway-database-postgresql` — Postgres-specific Flyway module (required for any
    non-embedded database).
  - `org.postgresql:postgresql` — JDBC driver (runtime).
  - `spring-boot-starter-jdbc` — provides the auto-configured `DataSource` (+ HikariCP) that Flyway
    autowires. (No JPA in E1; switch to `spring-boot-starter-data-jpa` only when the ORM is needed, E2+.)
- Migrations live in `backend/src/main/resources/db/migration` as `V<version>__<name>.sql`.
- Spring Boot auto-configures Flyway against the primary `DataSource` and calls `Flyway.migrate()`
  on startup — no manual trigger, no extra wiring.
- E1 baseline: `V1__baseline.sql` (may contain only a comment); it proves the migration pipeline
  runs end to end.

## Alternatives
- **Liquibase** — more powerful (DB-agnostic changelogs in XML/YAML/JSON, rollbacks, preconditions).
  Rejected for MVP: we target a single database (Postgres, see D5 single-currency / single-DB scope),
  so DB-agnosticism is unused, and XML/YAML changelogs add ceremony over readable SQL.
- **Hibernate `ddl-auto`** — rejected: not a migration tool; non-deterministic, unsafe for evolving
  a real schema, no version history.

## Consequences
- Developers write migrations as ordinary SQL — lowest learning curve, reviewable in PRs.
- Single-DB lock-in to Postgres dialect in SQL files; acceptable (stack is fixed).
- Flyway history table (`flyway_schema_history`) is created in the app database automatically.
- From E2 onward, each schema change is a new `V<n>__*.sql`; never edit an applied migration.
