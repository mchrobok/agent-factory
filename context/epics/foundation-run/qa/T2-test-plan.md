# T2 Test Plan: Postgres via docker compose + Flyway wiring

Epic E1 `foundation-run`, Issue #2, covers R-RUN. Refs: `../solution_design.md` §2-5, ADR-0001,
ADR-0004, `T1-test-plan.md`.

Goal: the backend boots against Postgres, Flyway applies the baseline, health reports `db: UP`.

## 0. Developer notes (dependencies)

On Spring Boot 4.x, `flyway-core` alone (as listed in ADR-0001 and the T2 row) is not enough:
auto-configuration comes from the Flyway module. Without it the app can start and run no migration.

| Scope | Artifact (versions managed by the Boot 4.2.1 parent) |
|---|---|
| compile | `org.springframework.boot:spring-boot-starter-flyway` |
| compile | `org.flywaydb:flyway-database-postgresql` |
| runtime | `org.postgresql:postgresql` |
| test | `org.springframework.boot:spring-boot-testcontainers` |
| test | `org.testcontainers:testcontainers-postgresql` (Testcontainers 2.x name) |

The `db` health indicator needs the Boot JDBC module and a `DataSource`. Check with
`mvnw dependency:tree` that `spring-boot-starter-jdbc` (HikariCP) comes in; if not, add it.

## 1. Test strategy: all tests use an ephemeral Postgres

`./mvnw test` needs a running Docker engine, but no `docker compose up` and no free port 5432.

One shared container declared as a Spring bean, and one base class:

```java
// src/test/java/com/splitexpenses/backend/TestcontainersConfiguration.java
@TestConfiguration(proxyBeanMethods = false)
class TestcontainersConfiguration {
    @Bean
    @ServiceConnection
    PostgreSQLContainer postgres() {   // org.testcontainers.postgresql.PostgreSQLContainer
        return new PostgreSQLContainer("postgres:<tag used in docker-compose.yml>");
    }
}

// src/test/java/com/splitexpenses/backend/AbstractIntegrationTest.java
@SpringBootTest
@AutoConfigureMockMvc   // org.springframework.boot.webmvc.test.autoconfigure
@Import(TestcontainersConfiguration.class)
abstract class AbstractIntegrationTest { }
```

- `@ServiceConnection` (`org.springframework.boot.testcontainers.service.connection`) overrides the
  datasource URL, user and password from `application.yml`; Flyway uses the same datasource.
- `BackendApplicationTests` and the new T2 class extend the base and add no own context
  annotations, so they share one cached context and one container.
- Prefer this over static `@Container` + `@Testcontainers`: the JUnit extension stops the container
  after each test class while Spring may still reuse the cached context.
- No H2, no `@DynamicPropertySource`, no excluding datasource/Flyway auto-configuration, and no
  `disabledWithoutDocker`: without Docker the tests must fail, not be skipped.

## 2. Integration tests (new, extend the base)

| ID | Check | Expected |
|---|---|---|
| I1 | Context load | Starts against the container |
| I2 | `JdbcTemplate`: row of `flyway_schema_history` with `version = '1'` | Exactly one; `description = 'baseline'`, `type = 'SQL'` (the script ran; not a Flyway `BASELINE` marker), `success = true` |
| I3 | `Flyway.info()` | `pending()` is empty; `current()` is not null |
| I4 | `flyway_schema_history` | No row with `success = false` |
| I5 | `GET /actuator/health` | 200; `$.status` = `UP`; `$.components.db.status` = `UP` |
| I6 | same | `$.components.db.details` absent (minimal exposure) |

A comment-only `V1__baseline.sql` is valid and must still produce the I2 row.

## 3. Config checks

| ID | Check | Expected |
|---|---|---|
| C1 | `application.yml` | `management.endpoint.health.show-components: always` (not `show-details`, see I6). I5 fails without it |
| C2 | Test reading `Environment` `spring.datasource.url` / `username` / `password`, with no DB env variables set | The yml defaults: `jdbc:postgresql://localhost:5432/<db>` and non-empty credentials (`@ServiceConnection` does not change these properties) |
| C3 | Review: `application.yml` defaults vs `docker-compose.yml` | Same database, user, password, port; each overridable by env variable |
| C4 | Override one datasource env variable with a wrong value, start the app | Startup fails, proving env is read |
| C5 | Image tag in compose and in `TestcontainersConfiguration` | Identical, explicit major version (not `latest`) |

C2 and C3 matter because `@ServiceConnection` hides wrong defaults from every other test.

## 4. Regression (T1)

| T1 case | Under T2 |
|---|---|
| A2-A7 (ping contract, health `UP`) | Pass, assertions unchanged |
| N1-N3 (404, 405, `/actuator/env` 404) | Pass, assertions unchanged |
| A1 (starts with no database) | Superseded: context now requires the container |
| N4 (no JDBC/Flyway in `pom.xml`) | Superseded. `PingController` itself must still not read the DB (see M7) |

Also update the stale T1 comment in `healthIsUp` ("T1 has no datasource").

## 5. Manual acceptance (Issue #2)

From the repo root; backend commands from `backend/`.

| ID | Step | Expected |
|---|---|---|
| M1 | `docker compose up -d --wait`, then `docker compose ps` | Postgres `healthy` (`pg_isready`), 5432 published |
| M2 | `.\mvnw.cmd spring-boot:run` on a fresh volume | Starts; log shows migration to version 1; no Flyway "unsupported/untested database version" warning |
| M3 | `curl -i http://localhost:8080/actuator/health` | 200, `status: UP`, `components.db.status: UP` |
| M4 | `docker compose exec db psql -U <user> -d <db> -c "select version,type,success from flyway_schema_history"` | One row: `1`, `SQL`, `t` |
| M5 | Restart the backend | Starts; no re-apply; still one row |
| M6 | `docker compose down`, `up -d --wait`, repeat M4 | Containers and network removed by `down`; volume `pgdata` kept, row still there |
| M7 | With the backend running, `docker compose stop db`; call health and ping; `start db` | Health 503 `DOWN` with `db` `DOWN`; ping still 200; health returns to `UP` |
| M8 | `docker compose down`, then `mvnw.cmd test` | All tests pass with no compose DB |

## 6. Edge cases

| ID | Case | Expected / note |
|---|---|---|
| E1 | Backend started before Postgres is ready or running | Fails fast with a clear connection error. Ordering in run scripts is T4; T2 only provides the healthcheck (`up -d --wait`) |
| E2 | Port 5432 already in use | `compose up` fails with a port error. A native Windows Postgres may instead answer on `localhost:5432` and cause an auth failure. Note both in `RUN.md` (T4) |
| E3 | Existing `pgdata` volume, credentials or db name changed | Auth/database error: `POSTGRES_*` apply only on first init. Fix is `docker compose down -v` (deletes data) |
| E4 | Image is Postgres 18+ | Mount the volume at `/var/lib/postgresql`, not `.../data`; verify with M6 |
| E5 | `V1__baseline.sql` edited after being applied | Startup fails on checksum validation (expected; never edit applied migrations) |
| E6 | Docker not running during `mvnw test` | Tests fail with a Testcontainers Docker error; document the requirement in `RUN.md` |

## 7. Definition of done

- [ ] `docker-compose.yml` at root: one `db` service, pinned image, `127.0.0.1:5432:5432` (loopback), volume `pgdata`, TCP `pg_isready -h 127.0.0.1` healthcheck
- [ ] Dependencies as in §0
- [ ] `V1__baseline.sql` present in `db/migration`; no domain tables
- [ ] `./mvnw test` green with compose down; no skipped tests
- [ ] I1-I6, C2 and the T1 regression cases automated
- [ ] C1, C3-C5 checked; M1-M8 pass
- [ ] Only `health` exposed; only local development credentials in the repo
- [ ] `RUN.md` updated: start the DB before the backend, Docker required for run and tests
