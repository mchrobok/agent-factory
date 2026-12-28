# E2 `groups-people` — Solution Design

> Architect's analysis for the first user-visible feature epic. Covers **R1** (create a group) and
> **R2** (add people). Depends on: **E1 `foundation-run`** (on `main`).
> Builds on: `context/epics/BACKLOG.md` (D1 link-only access, D4 remove-protection, D5 PLN),
> the client-approved UX (`design/README.md` + `design/mockups/index.html`), and E1's stack/ADRs.
> New ADRs: **ADR-0005** (persistence = Spring Data JDBC), **ADR-0006** (opaque group link / public id),
> **ADR-0007** (D4 remove-protection design).

## 1. Scope & boundaries

**In scope (R1, R2):** create a group (required free-text name) producing a non-guessable share link;
open a group by that link; add a person (lightweight name); list people; rename a person; remove a
person. All over a REST API under `/api`, with the client-approved Angular UI.

**Out of scope:** expenses, balances, settlement (E3/E4); any login or per-person auth (D1 — the link
is the only access control); multi-currency (D5 — PLN is fixed project-wide, not surfaced in E2).

**Decided inputs (treat as settled — do not re-open):**
- A group has **one required free-text name**; no other group fields in MVP.
- The share link is a **server-generated, non-guessable opaque id** in the URL; knowing it = full edit
  access (D1). No other access control.
- Person names **need not be unique** within a group (duplicates allowed; soft warning only, a
  frontend concern — no DB uniqueness constraint).

## 2. Approach

Add the **first real domain** on top of E1's skeleton: two tables (`groups`, `people`), the first real
Flyway migration (`V2__groups_people.sql`), repositories/services/controllers in the existing
`com.splitexpenses.backend` package (feature packages `group`, `person`), and the Angular screens from
the approved mockup wired to relative `/api` paths (ADR-0003).

Two design seams carry future epics:
- **Opaque external id vs internal key (ADR-0006).** Each row has an internal surrogate `BIGINT`
  primary key (trivial Spring Data JDBC new/update detection, stable FK target for E3) **plus** an
  opaque `public_id` used in URLs and the API. Internal keys are never exposed in group-addressing
  URLs.
- **Remove-protection seam (ADR-0007).** `DELETE person` goes through a service method that, from E3,
  will refuse a person who has expenses with **`409 Conflict`**. In E2 (no expenses) it always
  succeeds (`204`). The `409` contract and error code are defined now so the frontend wires the
  "blocked" modal (already in the mockup) and E3 needs no redesign.

### Technology choices (within the fixed stack)
| Area | Decision | Why (brief) |
|---|---|---|
| Persistence | **Spring Data JDBC** (`spring-boot-starter-data-jdbc`) | Simple aggregate model, explicit SQL-first mapping, no lazy-loading / session pitfalls; continues E1's no-heavy-ORM direction. ADR-0005 |
| Aggregates | **`Group` and `Person` are two aggregate roots**; `Person` references its group by plain `groupId` (cross-aggregate reference by id, per Spring Data JDBC DDD guidance) | Each change is one targeted statement; `Person` stays a first-class root that E3 expenses reference by id. ADR-0005 |
| External id | **Surrogate `BIGINT` PK + opaque `public_id`** (unique) | Non-guessable link (D1) without leaking sequential keys; clean insert/update detection. ADR-0006 |
| Schema | **Flyway `V2__groups_people.sql`** (first real domain migration) | ADR-0001; never edit an applied migration. |
| Validation | **Jakarta Bean Validation** (`spring-boot-starter-validation`) + `@Valid` on request bodies | Blank/oversized names rejected at the edge. |
| Error model | **RFC 7807 `ProblemDetail`** via `@RestControllerAdvice` | Consistent `400` / `404` / (reserved) `409` bodies; carried into E3. |
| Frontend | **Angular standalone + signals + zoneless** (E1 conventions), Reactive Forms, `HttpClient`, `provideRouter(..., withComponentInputBinding())` | Matches E1 (user-manual) and current Angular routing/forms APIs. |

## 3. Architecture

```mermaid
flowchart LR
  subgraph FE["frontend/ — Angular (relative /api via dev proxy, ADR-0003)"]
    R["Router<br/>'' create · 'g/:id' group view"]
    CG["CreateGroupComponent<br/>(form + 'created' panel)"]
    GV["GroupViewComponent<br/>people list · add · rename · remove"]
    API["GroupApiService<br/>(HttpClient, /api)"]
    UI["ToastService · ConfirmDialog / BlockedDialog"]
    R --> CG --> API
    R --> GV --> API
    GV --> UI
  end
  subgraph BE["backend/ — Spring Boot (com.splitexpenses.backend)"]
    GC["GroupController<br/>/api/groups"]
    PC["PersonController<br/>/api/groups/{gid}/people"]
    GS["GroupService"]
    PS["PersonService<br/>(remove seam → 409 from E3)"]
    GR["GroupRepository"]
    PR["PersonRepository"]
    EH["@RestControllerAdvice<br/>ProblemDetail"]
    GC --> GS --> GR
    PC --> PS --> PR
    PS --> GR
    GC -. errors .-> EH
    PC -. errors .-> EH
  end
  subgraph DB["Postgres (Flyway V2)"]
    T1[("groups")]
    T2[("people")]
  end
  API -->|/api/**| GC
  API -->|/api/**| PC
  GR --> T1
  PR --> T2
  T2 -->|group_id FK| T1
```

### Create → open → add (sequence)
```mermaid
sequenceDiagram
  actor U as User (browser)
  participant FE as Angular
  participant BE as Spring Boot
  participant DB as Postgres
  U->>FE: enter group name, Create
  FE->>BE: POST /api/groups {name}
  BE->>DB: INSERT groups (public_id, name)
  BE-->>FE: 201 {id=public_id, name, shareUrl=/g/:id}
  FE-->>U: show share link + Copy (created panel)
  U->>FE: Open the group → /g/:id
  FE->>BE: GET /api/groups/:id
  BE->>DB: findByPublicId + findByGroupId
  BE-->>FE: 200 {id,name,people:[...]}
  U->>FE: add person "Anna"
  FE->>BE: POST /api/groups/:id/people {name}
  BE->>DB: INSERT people (group_id, name)
  BE-->>FE: 201 {id,name}
  FE-->>U: row appended + toast
```

## 4. Data model

```mermaid
erDiagram
  GROUPS ||--o{ PEOPLE : "has"
  GROUPS {
    bigint   id PK "surrogate, GENERATED ... AS IDENTITY"
    text     public_id UK "opaque, non-guessable (ADR-0006)"
    varchar  name "NOT NULL, 1..100"
    timestamptz created_at "NOT NULL default now()"
  }
  PEOPLE {
    bigint   id PK "surrogate"
    bigint   group_id FK "-> groups.id, NOT NULL"
    varchar  name "NOT NULL, 1..100"
    timestamptz created_at "NOT NULL default now()"
  }
```

**Migration `V2__groups_people.sql` (shape — Developer finalizes exact DDL):**
- `groups`: `id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY`, `public_id text NOT NULL`,
  `name varchar(100) NOT NULL`, `created_at timestamptz NOT NULL DEFAULT now()`;
  `UNIQUE (public_id)`; optional `CHECK (length(btrim(name)) > 0)`.
- `people`: `id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY`,
  `group_id BIGINT NOT NULL REFERENCES groups(id) ON DELETE CASCADE`, `name varchar(100) NOT NULL`,
  `created_at timestamptz NOT NULL DEFAULT now()`; `INDEX (group_id)`.
- Table names `groups` and `people` are non-reserved in Postgres; map with `@Table("groups")` /
  `@Table("people")`.

**Mapping notes (Spring Data JDBC):**
- `Group` (`@Table("groups")`): `@Id Long id`, `String publicId`, `String name`, `Instant createdAt`.
  `GroupRepository extends CrudRepository<Group, Long>` with `Optional<Group> findByPublicId(String)`.
- `Person` (`@Table("people")`): `@Id Long id`, `Long groupId` (cross-aggregate reference by id — **not**
  a `Group` object), `String name`, `Instant createdAt`. `PersonRepository extends
  CrudRepository<Person, Long>` with `List<Person> findByGroupIdOrderById(Long)` and (reserved for E3)
  an existence query such as `boolean existsBy...` once expenses exist.
- Group↔people are composed **in the service layer** (two repositories), not via an aggregate
  collection — this keeps `Person` an independent root that E3 expenses reference by `person.id`.
- `public_id`: generated server-side with `SecureRandom`, URL-safe, ≥128 bits of entropy (ADR-0006).

## 5. REST API contracts (`/api`)

All bodies JSON. `{groupId}` in paths = the **public id**. Person ids in paths/bodies are the internal
`BIGINT` (safe to expose — the group link already grants full access, D1). Errors use `ProblemDetail`.

| # | Method & path | Req | Success | Errors | Maps |
|---|---|---|---|---|---|
| 1 | `POST /api/groups` | `{"name":"Spain trip"}` | `201` + `Location: /api/groups/{publicId}`, body `{id, name, shareUrl:"/g/{publicId}", createdAt}` | `400` blank/too-long name | R1 |
| 2 | `GET /api/groups/{groupId}` | — | `200` `{id, name, createdAt, people:[{id,name,createdAt}]}` | `404` unknown group | R1 |
| 3 | `GET /api/groups/{groupId}/people` | — | `200` `[{id,name,createdAt}, …]` ordered by id | `404` unknown group | R2 |
| 4 | `POST /api/groups/{groupId}/people` | `{"name":"Anna"}` | `201` `{id,name,createdAt}` | `400` blank/too-long; `404` unknown group | R2 |
| 5 | `PATCH /api/groups/{groupId}/people/{personId}` | `{"name":"Ania"}` | `200` `{id,name,createdAt}` | `400`; `404` unknown group/person or person not in group | R2 (D4 rename) |
| 6 | `DELETE /api/groups/{groupId}/people/{personId}` | — | `204` | `404` unknown group/person or mismatch; **`409` reserved** (see below) | R2 (D4 remove) |

**`id` in responses (group)** is always the opaque `public_id`; the internal `BIGINT` is never serialized
for groups. **Person `id`** is the internal `BIGINT`.

**Request validation:** `name` is required, `@NotBlank`, trimmed, `@Size(max=100)`. Duplicate person
names are accepted (no uniqueness check); the "duplicate" hint is computed by the frontend from the
list.

**Path consistency:** person endpoints must verify `person.groupId == group(resolved by publicId).id`;
a mismatch is a `404` (never leak a person across groups).

**D4 remove seam (ADR-0007).** `PersonService.removePerson(groupPublicId, personId)`:
- E2: validate membership → delete → `204`.
- E3: before delete, a guard checks whether the person is involved in any expense; if so it throws
  `PersonHasExpensesException` → `409 Conflict`, body
  `{type, title:"Person has expenses", status:409, code:"PERSON_HAS_EXPENSES", detail:"…"}`.
- The `409` + `code:"PERSON_HAS_EXPENSES"` response is a **documented, reserved** contract in E2 (never
  returned yet). The frontend wires its "blocked" modal to this response now.

## 6. Frontend plan (Angular)

**Routes** (`provideRouter(routes, withComponentInputBinding())`):
- `''` → `CreateGroupComponent` — reactive form (`name`, `Validators.required`); empty name blocks
  submit (inline error). On success shows the **created panel** (share link + *Copy link* + *Open the
  group*) as a component state (not a separate route), then navigates to `/g/{id}`.
- `'g/:id'` → `GroupViewComponent` — `id = input.required<string>()` (route-param input binding). On
  init loads group + people; renders header + copyable share link, people list (initials avatar,
  per-row rename/remove), inline add-person form (submit on Enter, clears on success), and the
  **empty state** when there are no people. A `computed()` over people names drives the soft
  **duplicate-name badge**.
- Unknown/404 group → a friendly "group not found" state.

**Services / shared UI:**
- `GroupApiService` (`inject(HttpClient)`, relative `/api`): `createGroup(name)`, `getGroup(id)`,
  `listPeople(id)`, `addPerson(id,name)`, `renamePerson(id,personId,name)`, `removePerson(id,personId)`;
  typed `Group` / `Person` models.
- `ToastService` (transient confirmations); `ConfirmDialog` / `BlockedDialog` component
  (`role="dialog"`, `aria-modal`, focus management). Remove → confirm modal; on confirm call
  `removePerson`. The error branch maps a `409 PERSON_HAS_EXPENSES` to the **BlockedDialog** (wired now,
  exercised from E3) and other errors to a toast.
- Copy link uses the Clipboard API with a toast confirmation; share link shown on both the created
  panel and the group header (re-share).
- State in signals; relative `/api/**` only (no host, no CORS — ADR-0003).

## 7. Test approach

**Backend**
- **Web slice** (`@WebMvcTest`, Boot 4.x `MockMvc`, services mocked): create → `201` + `Location`;
  blank/too-long name → `400`; unknown group/person → `404`; rename → `200`; remove → `204`;
  cross-group person → `404`. **Lock the D4 seam:** a handler test asserting
  `PersonHasExpensesException` → `409` with `code:"PERSON_HAS_EXPENSES"` (service mocked to throw), so
  the reserved contract is verified in E2.
- **Integration** (`@SpringBootTest` + Testcontainers Postgres, extend E1's `AbstractIntegrationTest`):
  Flyway applies `V2` cleanly; full flow create → add → list → rename → remove persists correctly;
  `findByPublicId` / `findByGroupIdOrderById` behave; FK and `ON DELETE CASCADE`; `public_id`
  uniqueness. Optional `@DataJdbcTest` slice for the derived queries.
- `public_id` generation: unit test that two generations differ and are URL-safe.

**Frontend** (Vitest, per E1 conventions; `HttpTesting`)
- `GroupApiService`: each method hits the correct relative `/api` URL, method, and body.
- `CreateGroupComponent`: empty name blocks submit; success shows the created panel with the share
  link.
- `GroupViewComponent`: renders people; add appends + clears; rename in place; remove opens confirm
  modal; duplicate badge appears for shared names; the `409`-blocked branch opens BlockedDialog.

**Manual acceptance** (RUN.md): create a group, open via its link, add several people, rename one,
remove one — matches the epic acceptance. Tester owns exact cases in
`context/epics/groups-people/qa/`.

## 8. Task breakdown (sequential, coarse-grained)

Deliberately **two cohesive tasks** (client asked to avoid fragmented tasks). No per-endpoint or
per-screen split; a third task is intentionally **not** created — integration/acceptance and docs ride
the normal `code-review → verify → document` stages of T2.

| # | Task | Depends on | Covers | Acceptance (one line) |
|---|---|---|---|---|
| **T1** | **Backend: groups & people domain + schema + full API.** `V2__groups_people.sql`; `group`/`person` feature packages (entities, `CrudRepository`s, services, controllers); Spring Data JDBC (`spring-boot-starter-data-jdbc`), validation starter; opaque `public_id` generation (ADR-0006); `ProblemDetail` error handling; the D4 remove seam with reserved `409` (ADR-0007); web-slice + Testcontainers integration tests. | E1 (merged) | R1, R2 | Over HTTP against Postgres: create/open/add/list/rename/remove all work; blank names → `400`, unknown ids → `404`, remove → `204` with the `409 PERSON_HAS_EXPENSES` seam verified; Flyway applies `V2`. |
| **T2** | **Frontend: create-group + group view with people management, wired to `/api`.** Routes `''` and `g/:id` (component-input binding); `GroupApiService`; CreateGroup (form + created panel + copy link); GroupView (people list, add/rename/remove, empty state, duplicate badge); Toast + Confirm/Blocked dialogs (blocked branch wired to `409`); Vitest units. Update `docs/user-manual.md` + `docs/STATUS.md` at the document stage. | T1 | R1, R2 | With the backend running, a user creates a group, copies the share link, opens it, and adds/lists/renames/removes people with toasts/modals and empty state; relative `/api`; units green. |

**Dependency order (strict):** **T1 → T2.**

## 9. Requirement coverage

| Req | Covered by |
|---|---|
| R1 (create a group) | T1 (endpoints 1–2, schema) + T2 (create + open screens) |
| R2 (add people) | T1 (endpoints 3–6) + T2 (people management) |

## 10. Open questions

**None.** The three UX assumptions (required name, opaque link, duplicates allowed) are client-approved;
D1/D4/D5 are settled in BACKLOG. All remaining choices are technical (ADR-0005/0006/0007). See
`OPEN-QUESTIONS.md` (empty).
