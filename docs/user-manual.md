# User Manual

> **General information about the project**: what it is, its rules and principles, and how it works.
> Enriched **after each task** (Scribe role). English. Concise; no repetition.

## About the project
**Split Expenses** is a small app for informal groups (friends, a flat, a trip) that tracks shared
expenses and shows **who owes whom**, and helps the group settle up with little hassle.
Epic E1 `foundation-run` is the enabling skeleton: it makes the backend and frontend run locally before
the feature epics (groups, expenses, balances and settling) are built.

## Rules & principles
- **Link-based access, no login (D1).** A group is shared by link; anyone with the link can edit it.
- **Single currency: PLN (D5).** Multi-currency is out of MVP.
- **Derived balances (requirements).** Balances are computed from expenses (what each person paid vs
  their share); settling is recorded as a ledger entry (D7).
- **Stack.** Angular frontend, Spring Boot backend, PostgreSQL database.
- **Layout (ADR-0002).** One repository with `backend/` (Spring Boot, Maven wrapper `./mvnw`),
  `frontend/` (Angular), and root-level infrastructure and run files.
- **Java 21 / Spring Boot 4.x (ADR-0004).** Backend targets Java release 21; Spring Boot 4.2.1 today.
- **Local database (dev only).** PostgreSQL 17 runs via `docker-compose.yml`, bound to loopback
  (`127.0.0.1:5432`). Credentials are local dev defaults, not secrets. The backend datasource is
  overridable via `SPRING_DATASOURCE_URL` / `_USERNAME` / `_PASSWORD`.
- **Schema changes via Flyway (ADR-0001).** Migrations in `backend/src/main/resources/db/migration`
  run automatically at backend startup. Never edit an applied migration; new schema is a new
  `V<n>__*.sql` file (domain tables: `V2__groups_people.sql` from E2).
- **Dev-time frontend-to-backend calls go through the Angular dev-server proxy (ADR-0003).**
  Frontend code uses relative `/api/**` paths only: no hard-coded host and no backend CORS.
- **Frontend conventions (E1 / T3).** Angular, standalone components, zoneless change detection,
  state in signals, `HttpClient` for calls. Unit tests run with Vitest.

## Groups & people (E2)
- **Create a group.** A group has a required name and gets a non-guessable share link. Anyone with
  the link can open and edit it. There is no login (D1).
- **People are names, not accounts.** You can add, list, rename, and remove people in a group.
  Duplicate names are allowed.
- **Removing a person (D4).** Removal is allowed only when the person has no expenses. This rule is
  designed now and enforced from E3. In E2, removal always succeeds.
- **API surface (`/api`).**
  - `POST /api/groups`, `GET /api/groups/{groupId}`: create and open a group.
  - `GET` / `POST /api/groups/{groupId}/people`: list and add people.
  - `PATCH` / `DELETE /api/groups/{groupId}/people/{personId}`: rename and remove a person.
  - Group ids in URLs are opaque public ids. Errors follow RFC 7807 (`ProblemDetail`).
- **Persistence.** Spring Data JDBC with Flyway migration `V2__groups_people.sql` (ADR-0005).
- **Web UI (E2 / T2).** In the browser a user creates a group, copies its share link, opens it via
  the link, and adds, renames, or removes people. The Angular frontend calls the API through the dev proxy.

## How it works
- **Backend skeleton (E1 / T1).** `GET /api/ping` returns `{status, service, time}`.
- **Database and migrations (E1 / T2).** The backend boots against PostgreSQL, with the schema managed
  by Flyway. `GET /actuator/health` returns `UP` with a `db` component (`UP` when connected).
  Run instructions: `RUN.md`.
- **Frontend ping page (E1 / T3).** The Angular app calls `GET /api/ping` through the dev proxy and
  shows the live backend value, or a visible error state when the backend is down. It proves the
  full frontend, backend and database stack is connected. No styling yet.
- **Full local run (E1 / T4).** One or two commands (`run.ps1` on Windows, `run.sh` on Linux/macOS, see
  `RUN.md`) start the whole app: database, backend, then frontend. The run prints READY only once the
  backend health is `UP` and the proxied `/api/ping` responds. Open the frontend to see the live backend value.
- **E1 skeleton complete.** Foundation-run increment delivered as one pull request (pending client merge approval).
- **Known limitations (E1, deferred follow-ups).**
  - Backend listens on port 8080 on all interfaces; bind to `127.0.0.1` before any deploy.
  - Run scripts verified on Windows only; `run.sh` is not yet run on Linux/macOS.
  - Run scripts do not auto-repair a stale or partial `node_modules`, and do not check the Node version up front.
  - `RUN.md` port-owner troubleshooting is Windows-only; Linux/macOS equivalent (`lsof`) is missing.
- **Per epic:** requirements and the solution design live in `context/epics/<epic>/`; decisions in
  `context/decisions/`; progress in `docs/STATUS.md`.

---
*Change history kept by the factory; each entry references a task/epic.*
- E1 / T1 — backend scaffold, health and ping documented.
- E1 / T2 — PostgreSQL via docker compose, Flyway migrations, health shows `db`.
- E1 / T3 — Angular frontend scaffold, ping page, dev proxy for `/api/**`.
- E1 / T4 — `run.ps1` / `run.sh` and `RUN.md`: one-or-two-command full local run. **E1 complete** (pending merge).
- E2 / T1 — groups & people domain, Flyway V2, REST API, D4 remove seam (merged, PR #8).
- E2 / T2 — Angular create-group and group view, people management UI (merged, PR #9). **E2 complete.**
