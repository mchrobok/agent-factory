# Epic E1 — `foundation-run` · Project skeleton & local run

> Greenfield slice of `context/requirements.md`. Enabling epic — no product feature.
> Covers: **R-RUN**. Depends on: none.

## Goal
Angular + Spring Boot + Postgres wired together into a running skeleton that a developer or the
client can start locally with **1–2 commands** (`RUN.md`).

## Scope
- Spring Boot backend scaffold with a **health check** endpoint.
- Angular frontend scaffold that reaches the backend (a trivial end-to-end ping proving connectivity).
- Postgres provisioned via **docker compose**.
- **DB migration tooling** in place (first migration can be empty/baseline).
- `RUN.md` — one or two commands to bring the whole app up locally.

## Out of scope
- Any domain model (groups, people, expenses) — starts in E2.
- Authentication/login infrastructure — not needed (see D1: link-based, no login).
- Deployment — off in MVP.

## Relevant decisions
- **D1** — No login. The skeleton needs no auth layer.
- Stack is fixed: Angular + Spring Boot + Postgres (not re-decided).

## Acceptance
- `RUN.md` commands start backend, frontend and DB; frontend shows a live value fetched from the
  backend (proving the full stack is connected).
- Health check returns OK; DB migrations run on startup.

## Requirement coverage
| Req | Covered |
|---|---|
| R-RUN (local run, 1–2 commands) | ✅ |
