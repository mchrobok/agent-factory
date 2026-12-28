# E2 T1: Test Plan (backend: groups & people, schema, API)

Stage: test-design. Sources: `../solution_design.md` (sections 4, 5, 7, 8), `../requirements.md`,
ADR-0005/0006/0007, D1/D4. Result: **not yet verified**.

## 1. Setup and conventions

| Level | Tooling |
|---|---|
| Web slice (W) | `@WebMvcTest(<Controller>)` from `org.springframework.boot.webmvc.test.autoconfigure`, `MockMvc`, services as `@MockitoBean`. The slice loads `@ControllerAdvice`, not services or repositories. |
| Integration (I) | Extend `AbstractIntegrationTest` (`@SpringBootTest` + `@AutoConfigureMockMvc` + shared `@ServiceConnection` `postgres:17`), MockMvc + `JdbcTemplate` + `Flyway`. |
| Unit (U) | JUnit only, no Spring context. |

- `AbstractIntegrationTest` and `TestcontainersConfiguration` are **package-private** in
  `com.splitexpenses.backend`: keep the ITs in that package, or make both public.
- ITs share one DB without rollback: create own data, assert by own ids, no global row counts.
- `@DataJdbcTest` is optional and not planned (I covers the queries); it would need
  `spring-boot-data-jdbc-test`, and a real DB instead of the embedded default.
- Every error response: `Content-Type: application/problem+json`, `$.status` equals the HTTP status,
  `$.title` present, no stack trace, SQL or internal group id in the body. Do not assert `type`
  (omitted when unset).

Exact response shapes (assert the field count, not only presence):

| Response | Fields |
|---|---|
| Create group | `id`, `name`, `shareUrl`, `createdAt` |
| Get group | `id`, `name`, `createdAt`, `people[]` |
| Person | `id` (number), `name`, `createdAt` |

## 2. Web-slice tests

"No write" means the mutating service method was never called.

### Groups
| ID | Case | Expected |
|---|---|---|
| W1 | POST valid name | 201, `Location: /api/groups/{publicId}`, `id`=publicId, `shareUrl`=`/g/{publicId}`, shape |
| W2 | POST name `""`, `"   "`, tab/newline only, `null`, missing field | 400, no write |
| W3 | POST name of 101 chars | 400, no write |
| W4 | POST name of 1 char and of exactly 100 chars | 201 |
| W5 | POST `"  Trip  "` | service receives / response returns `Trip` |
| W6 | POST 100 chars padded with spaces | 201 (trim before size check, see Q1) |
| W7 | POST malformed JSON; empty body | 400, no write |
| W8 | POST with `Content-Type: text/plain` | 415 |
| W9 | GET group, with 0 and with 2 people | 200, shape; `people` is `[]` (not null) resp. in service order |
| W10 | GET unknown publicId | 404 |

### People
| ID | Case | Expected |
|---|---|---|
| W11 | GET people: empty; two | 200 array, `[]` when empty |
| W12 | GET people, unknown group | 404 |
| W13 | POST person valid | 201, person shape |
| W14 | POST person: blank variants, 101 chars | 400, no write; 100 chars: 201 |
| W15 | POST person, unknown group | 404 |
| W16 | PATCH rename valid | 200, new name, same `id` |
| W17 | PATCH blank / missing name / 101 chars | 400, no write |
| W18 | PATCH: unknown group; unknown personId; person of another group | 404 each |
| W19 | DELETE | 204, empty body, service called with that publicId and personId |
| W20 | DELETE: unknown group; unknown personId; person of another group | 404 each |
| W21 | PATCH/DELETE with personId `abc` or beyond `Long` range | 400, not 500 |

### Error handler (reserved E3 seam, ADR-0007)
| ID | Case | Expected |
|---|---|---|
| W22 | Mocked `removePerson` throws `PersonHasExpensesException` | 409, problem+json, `$.status`=409, `$.title`=`Person has expenses`, **top-level** `$.code`=`PERSON_HAS_EXPENSES`, `$.detail` present |
| W23 | 400 and 404 responses | no `code` = `PERSON_HAS_EXPENSES` |

W18/W20 with mocked services only check the exception-to-404 mapping. The membership rule itself is
proven by I6.

## 3. Unit tests

| ID | Case | Expected |
|---|---|---|
| U1 | Generate 1000 public ids | all distinct; each matches `^[A-Za-z0-9_-]{22,}$` |
| U2 | Decoded length (if base64url) | at least 16 bytes; code review confirms `SecureRandom` |
| U3 | Group save fails once on the `public_id` unique constraint (ADR-0006 retry) | retried with a new id, succeeds |

U3 needs an injectable generator. Simulate the exception exactly as the repository raises it
(Spring Data JDBC may wrap `DuplicateKeyException`; confirm with I3).

## 4. Integration tests

### Schema and migration
| ID | Case | Expected |
|---|---|---|
| I1 | `flyway_schema_history` version `2` | `groups people`, `SQL`, success; nothing pending; E1 tests stay green |
| I2 | Catalog / constraint checks by direct SQL | NOT NULL on all columns; name over 100 rejected; `created_at` default applies; index on `people.group_id` |
| I3 | Insert a duplicate `public_id` (SQL and repository) | unique violation |
| I4 | Insert a person with a non-existent `group_id` | FK violation |
| I5 | Delete a group row by SQL (no group DELETE API) | its people are gone; another group's people remain |

If the optional blank-name `CHECK` is added, extend I2 to cover it.

### API over the real DB
| ID | Case | Expected |
|---|---|---|
| I6 | Groups A and B; PATCH and DELETE A's person through B's URL | 404; row unchanged and still in A |
| I7 | Flow: create, get (empty), add x3, list, rename, delete, get | each status per contract; final state matches in API and DB; other people untouched |
| I8 | Order of people after adds and a rename | ascending id in both GET endpoints (`findByGroupIdOrderById`) |
| I9 | Add the same name twice (also differing only in case) | both 201, distinct ids, both listed; no unique index on `people.name` |
| I10 | Rename to another person's name; rename to own name | 200 |
| I11 | `createdAt` of group and person: POST vs later GET | non-null, equal to microsecond precision; unchanged by rename |
| I12 | DELETE the same person twice; PATCH after delete | 204 then 404; 404 |
| I13 | Name with Polish diacritics and emoji; SQL-like text `'; DROP TABLE people;--` | stored and returned verbatim |
| I14 | Two groups with the same name | both created, different `publicId` |

I11 matters because Spring Data JDBC writes a null `createdAt` as NULL, which bypasses the column
default: the value must be set or excluded from the insert deliberately.

## 5. Security and consistency (ADR-0006, D1)

| ID | Level | Case | Expected |
|---|---|---|---|
| S1 | I | Create and get group responses | `$.id` equals DB `public_id`; no internal id, `publicId` or `groupId` field anywhere in group or person JSON |
| S2 | I | `GET /api/groups/{internalId}` and people endpoints with the internal id | 404 |
| S3 | I | `Location` and `shareUrl` | contain only `public_id` |
| S4 | I | Several consecutive creates | ids match U1 pattern, differ, not numeric |
| S5 | I | Endpoint inventory | no route lists all groups (`GET /api/groups` is not 2xx) |
| S6 | I | POST group/person with extra `id`, `publicId`, `groupId`, `createdAt` | ignored (or 400); server values win |
| S7 | I | No auth headers or cookies on any call | works: link possession is the only access boundary; isolation is I6 |

## 6. Edge-case checklist

- [ ] Blank, null, missing, whitespace-only names (W2, W14, W17)
- [ ] Lengths 1 / 100 / 101, padded input (W3, W4, W6)
- [ ] Malformed body, wrong content type, bad personId (W7, W8, W21)
- [ ] Unknown group, unknown person, cross-group person (W10, W18, W20, I6)
- [ ] Repeated delete, rename after delete (I12)
- [ ] Duplicates, Unicode, injection-like text (I9, I13)

## 7. Definition of done

| T1 acceptance | Evidence |
|---|---|
| Create and open a group over HTTP against Postgres | W1, W9, I7 |
| Add, list, rename, remove people | W11-W19, I7, I8 |
| Duplicate names allowed | I9 |
| Blank/too-long names: 400 | W2-W3, W14, W17 |
| Unknown ids and mismatch: 404 | W10, W12, W15, W18, W20, I6 |
| Remove: 204 | W19, I7, I12 |
| `409 PERSON_HAS_EXPENSES` seam locked | W22 |
| Flyway applies `V2`; FK and cascade | I1-I5 |
| Opaque public id; internal PK never exposed | U1-U3, S1-S5 |

- [ ] All W, U, I, S cases pass; `mvnw test` green from a clean checkout (Docker running)
- [ ] E1 tests unchanged and green
- [ ] No production code changed to satisfy a test without a reported defect
- [ ] QA result recorded in this folder

## 8. Notes for the Developer (technical, non-blocking)

- **Q1** The design says names are trimmed and `@Size(max=100)` but not in which order. This plan
  expects trim first (W6).
- **Q2** `@Size` counts UTF-16 units, `varchar(100)` counts characters: emoji-heavy names are limited
  earlier by the API. Accepted; not a defect.
- **Q3** `ProblemDetail` for framework errors (W7, W8, W21, validation) is not automatic with a custom
  advice alone: extend `ResponseEntityExceptionHandler` or enable
  `spring.mvc.problemdetails.enabled`.
