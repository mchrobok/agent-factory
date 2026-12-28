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
- **Schema changes via Flyway (ADR-0001).** Applies from the database task (T2) onward.
- **Dev-time frontend-to-backend calls go through the Angular dev-server proxy (ADR-0003).**

## How it works
- **Backend skeleton (E1 / T1).** The backend runs on its own. `GET /api/ping` returns
  `{status, service, time}`; `GET /actuator/health` returns `UP`. No database yet (arrives in T2).
  Run instructions: `RUN.md`.
- **Full local run** (database, backend and frontend with one or two commands) arrives with E1 / T4.
- **Per epic:** requirements and the solution design live in `context/epics/<epic>/`; decisions in
  `context/decisions/`; progress in `docs/STATUS.md`.

---
*Change history kept by the factory; each entry references a task/epic.*
- E1 / T1 — backend scaffold, health and ping documented.
