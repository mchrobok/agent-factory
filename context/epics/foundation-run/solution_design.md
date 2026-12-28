# E1 `foundation-run` — Solution Design

> Architect's analysis for the enabling epic. Covers **R-RUN**. Depends on: none.
> Builds on: `context/epics/BACKLOG.md` (D1 — no login), `factory.config.yaml` (fixed stack).
> ADRs: **ADR-0001** (Flyway), **ADR-0002** (Maven + layout), **ADR-0003** (dev proxy),
> **ADR-0004** (Spring Boot 4.x line + Java 21).

## 1. Approach

Deliver the thinnest possible vertical slice that proves all three tiers talk to each other:
Angular → Spring Boot → Postgres. No domain model, no auth (D1), no deploy. Success is a browser
page that shows a value it fetched live from the backend, where the backend has booted against a
Postgres whose schema was created by a migration. Everything starts locally in 1–2 commands.

This epic is **non-UI**: the only screen is a trivial ping page. **UX mockups are skipped**; the
frontend task carries a short "what & how" note instead (see T3).

### Technology choices (within the fixed stack)
| Area | Decision | Why (brief) |
|---|---|---|
| Backend build | **Maven**, wrapper `./mvnw` committed | Initializr default; lowest-surprise; no local install needed. ADR-0002 |
| Project layout | **Single repo**, `backend/` + `frontend/` + root infra | One `RUN.md`/compose brings up the whole stack. ADR-0002 |
| Java | **Java 21 (LTS)** | Current LTS; within the Spring Boot 4.x baseline (Java 17–27). ADR-0004 |
| Spring Boot | **Current stable 4.2.x** at scaffold (default 4.2.1 via start.spring.io) | start.spring.io no longer offers 3.5.x; 4.x is current stable. Actuator + Flyway auto-config. Exact resolved version → RUN.md. ADR-0004 |
| DB migration | **Flyway**, plain versioned SQL, runs on startup | Single-DB, low ceremony, Spring Boot auto-runs `Flyway.migrate()`. ADR-0001 |
| Node.js | **Node 22 (active LTS)** | Angular requires an active/maintenance LTS |
| Angular | **Current stable** via `ng new` (v20+) | Standalone/bootstrap default; record exact version in RUN.md |
| Dev connectivity | **Angular dev-server proxy** (`/api/**` → `:8080`) | Single-origin in dev, no CORS. ADR-0003 |
| DB migrations run | **Automatically on backend startup** (Spring Boot + Flyway) | No manual step; baseline proves the pipeline. ADR-0001 |

> Exact framework/tool versions are pinned to what the scaffolding tools (`start.spring.io`,
> `ng new`) install as current stable at implementation time, and the resolved versions are
> recorded in `RUN.md`. This avoids pinning stale patch numbers now.

## 2. Architecture & local-run topology

```mermaid
flowchart LR
  subgraph Host["Developer machine (local run)"]
    direction LR
    Browser["Browser<br/>localhost:4200"]
    subgraph FE["frontend/ — Angular dev server (ng serve :4200)"]
      Proxy["proxy.conf.json<br/>/api/** → :8080"]
      Page["Ping page<br/>GET /api/ping"]
    end
    subgraph BE["backend/ — Spring Boot (:8080)"]
      Ping["GET /api/ping"]
      Health["GET /actuator/health"]
      Flyway["Flyway migrate()<br/>on startup"]
    end
    subgraph DC["docker-compose"]
      PG[("Postgres :5432<br/>volume: pgdata")]
    end
  end

  Browser --> Page --> Proxy -->|/api/ping| Ping
  Browser -->|health check| Health
  Ping --> BE
  Flyway -->|JDBC| PG
  BE -->|JDBC datasource| PG
```

Topology notes:
- **Postgres runs in Docker** (`docker compose`), with a named volume so data survives restarts.
- **Backend and frontend run on the host** (not dockerized) for fast iteration/hot reload.
- A **run script** (`run.ps1` on Windows, `run.sh` for bash) does: start compose DB → start backend
  → start frontend, so the whole stack is a 1–2-command experience (see T4 / `RUN.md`).

## 3. Contracts & shapes (what the Developer implements)

- **Health**: `GET /actuator/health` → `200` with Actuator payload. Enable with
  `spring-boot-starter-actuator`. In **T1** the top-level `status` is `UP` (no datasource yet).
  In **T2** the body must also carry a `db` component `UP` to prove the datasource is reachable —
  **Actuator hides components by default** (`management.endpoint.health.show-details` defaults to
  `never`; `show-components` follows it). So T2 must set `management.endpoint.health.show-components: always`
  (use `show-details: always` if the `db` details are also wanted), or probe `GET /actuator/health/db`.
  Keep exposure minimal: expose only the `health` endpoint.
- **Ping (end-to-end proof)**: `GET /api/ping` → `200 application/json`
  `{ "status": "ok", "service": "split-expenses-backend", "time": "<ISO-8601>" }`.
  Keep it dependency-light (no DB read required) — its job is to prove FE↔BE wiring.
- **Frontend ping page**: on load, calls relative `GET /api/ping` via `HttpClient`, renders the
  returned `status`/`time` as a live value, and shows an error state if the call fails.
- **Datasource + Flyway (backend, Boot 4.x)**: add `spring-boot-starter-jdbc` (auto-configured
  `DataSource` + HikariCP) and `org.postgresql:postgresql` (JDBC driver). For Flyway to auto-run
  `migrate()` on startup, **`flyway-core` alone is not enough on Boot 4.x** — add
  `spring-boot-starter-flyway` **plus** the Postgres module `org.flywaydb:flyway-database-postgresql`
  (required for any non-embedded DB; see ADR-0001). In `application.yml`: Postgres URL/user/password
  from env/compose defaults; Flyway enabled (default) with migrations at `classpath:db/migration`.
  Flyway autowires the primary `DataSource` — no manual trigger.
- **Baseline migration**: `backend/src/main/resources/db/migration/V1__baseline.sql` — may contain
  only a comment; its purpose is to exercise Flyway. No domain tables (those start in E2).
- **docker-compose.yml**: one `db` service — Postgres image, env (`POSTGRES_DB/USER/PASSWORD`),
  port `127.0.0.1:5432:5432` (bound to loopback — dev creds are not exposed on other interfaces),
  named volume `pgdata`, a TCP `healthcheck` (`pg_isready -h 127.0.0.1`) so the backend can wait
  (socket-only readiness during first init can report healthy too early). *(PO-ratified hardening from T2 code review.)*

### Edge cases to handle
- Backend starts before Postgres is ready → rely on compose `healthcheck` + start order; the run
  script starts the DB first and waits for healthy before the backend boots.
- Proxy not restarted after `proxy.conf.json` change → documented in RUN.md (Angular requires a
  `ng serve` restart to pick up proxy changes).
- Port already in use (4200/8080/5432) → RUN.md troubleshooting note.

## 4. Test approach

Lightweight — this is a skeleton, so tests prove wiring, not behavior.
- **Backend (unit/slice)**: `@WebMvcTest` (or `@SpringBootTest` + `@AutoConfigureMockMvc` with
  `MockMvc`) asserting `GET /api/ping` → 200 and the expected JSON shape. **Spring Boot 4.x moved the
  MVC test slice**: `@WebMvcTest`/`@AutoConfigureMockMvc` live in package
  `org.springframework.boot.webmvc.test.autoconfigure` (module `spring-boot-webmvc-test`), not the
  3.x `...test.autoconfigure.web.servlet.*`. Add the `spring-boot-webmvc-test` test dependency (the
  web starter does not pull it in on 4.x).
- **Backend (integration, recommended)**: `@SpringBootTest` with **Testcontainers Postgres** booting
  the context so **Flyway applies `V1__baseline.sql` cleanly** and `/actuator/health` reports `db: UP`.
  **Strategy (ratified, Boot 4.x):** a shared `@TestConfiguration(proxyBeanMethods = false)` exposing
  `@Bean @ServiceConnection PostgreSQLContainer` (Spring manages the container lifecycle as a bean and
  wires `JdbcConnectionDetails` automatically), `@Import`ed by an `AbstractIntegrationTest` base
  (`@SpringBootTest` + `@AutoConfigureMockMvc`). T1 and T2 integration tests extend the base, so they
  share **one cached ApplicationContext and one container**. Test-scope deps: `spring-boot-testcontainers`,
  `org.testcontainers:testcontainers-postgresql`. Add `org.testcontainers:testcontainers-junit-jupiter`
  only if a test uses the static-field `@Container`/`@Testcontainers` style — the bean-based
  `@ServiceConnection` approach here does not require it.
  > **Correction (Testcontainers 2.x, managed by Boot 4.2.1 — verified by `./mvnw validate`):** the
  > module is `testcontainers-postgresql` (the old `org.testcontainers:postgresql` does not resolve),
  > the JUnit module is `testcontainers-junit-jupiter`, and `PostgreSQLContainer` is **non-generic**
  > (use `PostgreSQLContainer`, not `PostgreSQLContainer<?>`). PO-ratified naming fix; strategy unchanged.
- **Frontend (unit)**: service/component spec using `HttpClientTesting` to assert the ping call hits
  `/api/ping` and renders the value (and the error branch).
- **End-to-end (manual acceptance)**: follow `RUN.md`; confirm the browser page shows a live value
  from the backend and health returns OK. This is the epic's acceptance check.

Tester owns exact cases in `context/epics/foundation-run/qa/`.

## 5. Task breakdown (sequential, with dependencies)

All tasks cover **R-RUN**. Sizes ~½–1 day each; independently reviewable.

| # | Task | Depends on | Covers | Acceptance (one line) |
|---|---|---|---|---|
| **T1** | **Backend scaffold + health + ping endpoint** — Spring Boot (Maven, `mvnw`), Actuator health, `GET /api/ping` returning the JSON contract. No DB yet. | — | R-RUN | `./mvnw spring-boot:run` starts the backend; `/actuator/health` and `/api/ping` return 200 with the expected shapes. |
| **T2** | **Postgres via docker compose + Flyway wiring** — `docker-compose.yml` (Postgres + volume + healthcheck); backend datasource config; Boot 4.x deps: `spring-boot-starter-flyway` + `org.flywaydb:flyway-database-postgresql` + `org.postgresql:postgresql` + `spring-boot-starter-jdbc`; `V1__baseline.sql`. | T1 | R-RUN | `docker compose up -d` starts Postgres; backend boots against it, Flyway applies the baseline, `/actuator/health` shows `db: UP`. |
| **T3** | **Angular scaffold + ping page + dev proxy** — `ng new` app, `proxy.conf.json` (`/api/**`→`:8080`) wired in `angular.json`, a page that fetches `/api/ping` via `HttpClient` and shows the live value + error state. | T1 | R-RUN | With backend running, `ng serve` page displays the live value fetched from `/api/ping`. |
| **T4** | **RUN.md + run scripts + end-to-end wiring** — `run.ps1`/`run.sh` (DB → backend → frontend), `RUN.md` with the 1–2 commands, resolved versions, troubleshooting; verify the full chain. | T2, T3 | R-RUN | Following `RUN.md` brings up DB + backend + frontend; the browser shows a live backend value end-to-end. |

Dependency order (strict, sequential): **T1 → T2 → T3 → T4**.
(T2 and T3 both depend only on T1 and are independent of each other; execution policy is sequential,
so they still run one at a time — T2 then T3 — but either order after T1 is valid if needed.)

### T3 "what & how" note (replaces UX mockup — non-UI epic)
- **What**: a single, unstyled page: a heading, one line showing the backend's `status`/`time` once
  fetched, and a visible error message if the fetch fails. No design system, no layout work.
- **How**: standalone Angular component bootstrapped as the app root; inject `HttpClient`
  (`provideHttpClient`), call `GET /api/ping` on init, bind the result; calls go to the relative
  `/api/**` path through the dev proxy (ADR-0003). This page exists only to prove connectivity and
  will be replaced by real UI in E2.

## 6. Requirement coverage

| Req | Covered by |
|---|---|
| R-RUN (local run, 1–2 commands) | T1 + T2 + T3 + T4 (full stack runnable via `RUN.md`) |

## 7. Open questions
**None.** All choices here are technical and owned by the Architect; no domain decisions in E1.
See `OPEN-QUESTIONS.md` (empty).
