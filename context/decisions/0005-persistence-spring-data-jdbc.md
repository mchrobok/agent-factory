# ADR-0005: Persistence — Spring Data JDBC (not JPA)

- **Date:** 2026-12-29
- **Status:** accepted
- **Role:** Architect
- **Task/Epic:** E2 `groups-people`

## Context
E1 shipped `spring-boot-starter-jdbc` only (no ORM) — enough for a baseline migration. E2 introduces
the first real domain schema (`groups`, `people`) and needs a repository/mapping approach for all
feature epics. The domain is simple and relational: a group with a collection of people, and (from E3)
expenses that reference a person by id. We must pick a persistence style now because it shapes entity
modelling, testing, and every later epic.

## Decision
**Use Spring Data JDBC (`spring-boot-starter-data-jdbc`) with `CrudRepository`-based aggregates.**
- `Group` and `Person` are **two aggregate roots**, one repository each. `Person` references its group
  by a plain `Long groupId` (cross-aggregate reference by id — the Spring Data JDBC DDD guidance:
  reference other aggregates by id, not by object), not by an embedded `Group` object.
- Entities are plain records/classes with `@Id Long id` (DB-generated identity); derived queries
  (`findByPublicId`, `findByGroupIdOrderById`, and a future `existsBy…` for E3) cover lookups.
- Replaces E1's bare `spring-boot-starter-jdbc` (the data-jdbc starter includes the JDBC datasource).
  Flyway/Postgres deps from ADR-0001 are unchanged.

## Alternatives
- **Spring Data JPA / Hibernate** — rejected for this MVP: brings lazy-loading, persistence-context /
  dirty-checking and open-session-in-view subtleties that add risk and surprise for a trivially simple
  model, and invites `ddl-auto` drift against Flyway (already rejected in ADR-0001). Reconsider only if
  a future epic needs rich object graphs or JPA-specific features.
- **Raw `JdbcTemplate` / `JdbcClient`** — rejected as the default: no repository abstraction, more
  boilerplate for ordinary CRUD. Still available for any bespoke query if ever needed.

## Consequences
- Explicit, SQL-first mapping over a Flyway-owned schema; no hidden ORM behaviour.
- Each change is a targeted statement; `Person` stays a first-class root that E3 expenses reference by
  `person.id`.
- Cross-aggregate composition (e.g. a group response embedding its people) is done in the **service
  layer** with two repositories, not via an aggregate collection.
- Team must follow the reference-by-id rule across aggregates to keep boundaries clean as E3/E4 grow.
