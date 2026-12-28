# T1 Test Plan — Backend scaffold + health + ping

Epic E1 `foundation-run` · Issue #1 · Covers R-RUN · Refs: `../solution_design.md` §3-5, ADR-0002.

Goal: prove the wiring (app boots, two endpoints answer). No domain behavior, no database.

## 1. Automated tests (JUnit 5, run with `./mvnw test`)

One class, `@SpringBootTest` + `@AutoConfigureMockMvc`, with `MockMvc`. A full context is preferred
over `@WebMvcTest` because one class can then cover ping, health and 404; the web slice does not
load the Actuator health endpoint.

| ID | Request | Expected |
|---|---|---|
| A1 | (context load) | Context starts with no database, datasource properties or Docker |
| A2 | `GET /api/ping` | 200; content type compatible with `application/json` |
| A3 | same | `$.status` = `ok`; `$.service` = `split-expenses-backend` |
| A4 | same | `$.time` is a JSON **string** (not an epoch number) that `Instant.parse` or `OffsetDateTime.parse` accepts |
| A5 | same | `$.time` is within a few seconds of the request (not hardcoded or cached at startup): between a timestamp taken before and one taken after the call |
| A6 | same | Body has exactly the fields `status`, `service`, `time` |
| A7 | `GET /actuator/health` | 200; `$.status` = `UP` |

**No `db` component is expected in T1** (no datasource). `db: UP` is a T2 acceptance item; do not
require it here. Do not assert the whole health body: other fields may vary.

`@AutoConfigureMockMvc` import depends on the Spring Boot line (see §5):
- 3.5.x: `org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc`
- 4.x: `org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc` (module `spring-boot-webmvc-test`)

## 2. Edge / negative

| ID | Case | Expected |
|---|---|---|
| N1 | `GET /api/does-not-exist` | 404 |
| N2 | `POST /api/ping` | 405 (mapping is GET only) |
| N3 | `GET /actuator/env` | 404 (only `health` is exposed; do not widen exposure) |
| N4 | `/api/ping` without a DB | Works; no JDBC/JPA/Flyway dependency in `pom.xml` |

## 3. Manual acceptance (Issue #1)

From `backend/`, on Windows (`mvnw.cmd`) and, if available, bash (`./mvnw`):

1. Given a clean checkout, Java 21 and no Postgres running, when `./mvnw spring-boot:run` is
   executed, then the app starts on port 8080 without errors.
2. When `curl -i http://localhost:8080/api/ping`, then 200 JSON as in A2-A4; a second call returns a
   later `time`.
3. When `curl -i http://localhost:8080/actuator/health`, then 200 with `"status":"UP"`.

## 4. Definition of done (checked at `verify`)

- [ ] `backend/` layout per ADR-0002; Maven wrapper committed (`mvnw`, `mvnw.cmd`, `.mvn/`)
- [ ] `mvnw` is executable in git (`git ls-files -s backend/mvnw` shows `100755`)
- [ ] `pom.xml` targets Java 21; has web and actuator starters; no DB dependencies
- [ ] `./mvnw test` passes; A1-A7 and N1-N3 present
- [ ] Manual steps 1-3 pass
- [ ] No secrets or `target/` committed
- [ ] Resolved Java / Spring Boot versions reported for `RUN.md` (T4)

## 5. Risk for the Architect before implementation

The solution design says Spring Boot **3.5.x via start.spring.io**. On 2026-12-28 start.spring.io
offers only 4.0.11, 4.1.x and 4.2.x (default 4.2.1). The Architect should confirm the version line.
The HTTP cases above do not change; only starter/module names and test imports do.

Note for T2: the design expects a `db` component in the health body, but Actuator hides components
by default. T2 needs `show-components` or `show-details` (or `/actuator/health/db` with that setting).
