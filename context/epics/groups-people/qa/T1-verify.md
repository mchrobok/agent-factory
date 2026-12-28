# E2 T1: Verification (live HTTP smoke)

Branch `task/6`, 2026-12-29. Backend started with `mvnw spring-boot:run` against real Postgres
(`docker compose`), checked with `curl`. Unit/Testcontainers suite (70 tests) was reported green
before this run and was not re-run here.

**Verdict: PASS.** All smoke checks match the T1 contract; no defects found.

## Results

| # | Check | Expected | Actual | Result |
|---|---|---|---|---|
| 0 | `GET /actuator/health`; Flyway | `UP`; V2 applied | `UP` (db `UP`); versions 1, 2 successful | PASS |
| 1 | `POST /api/groups` `Spain trip` | 201, `id`, `shareUrl` `/g/{id}` | 201, `Location: /api/groups/{id}`; fields `id,name,shareUrl,createdAt` | PASS |
| 2 | `GET /api/groups/{id}` | 200, `people: []` | 200, `people: []` | PASS |
| 3 | `POST .../people` `Ann`, twice | 201, 201 | 201, 201, distinct person ids | PASS |
| 4 | `GET .../people` | 200, 2 people | 200, 2 people, ascending id | PASS |
| 5 | `PATCH .../people/{pid}` `Anna` | 200, renamed | 200, `Anna`, same `id` and `createdAt` | PASS |
| 6 | `DELETE .../people/{pid}`, then list | 204; 1 left | 204; 1 left | PASS |
| 7a | `POST /api/groups` name `""` | 400 problem+json | 400, `application/problem+json` | PASS |
| 7b | `POST /api/groups` name `A\u0000B` | 400 | 400, `application/problem+json` | PASS |
| 8a | `GET /api/groups/doesnotexist` | 404 problem+json | 404, `Group not found` | PASS |
| 8b | `PATCH` a person through another group | 404 | 404, `Person not found` | PASS |
| 8c | `DELETE` a person through another group | 404 | 404, `Person not found`; person unchanged | PASS |
| 9 | `GET /api/groups/1` (internal id) | 404 | 404 | PASS |

## Internal id exposure
The internal numeric group id (`groups.id` = 1, 2 in the DB) appeared in no response body or header;
group `id`, `shareUrl` and `Location` carry only `public_id`. Person `id` is the numeric person key,
as the contract specifies.

## Tool versions
Temurin JDK 25.0.4, Docker 24.0.7, Docker Compose 2.23.3, image `postgres:17`.

## Environment notes
- The Postgres container was already running (V1 only) before this run.
- Torn down: backend JVM stopped, `docker compose down`; ports 8080 and 5432 free. The `pgdata`
  volume is kept, so V2 and the smoke data (2 groups, 1 person) remain in it.
