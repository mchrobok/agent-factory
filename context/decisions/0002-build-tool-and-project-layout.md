# ADR-0002: Build tool (Maven) and project layout (single-repo, two apps)

- **Date:** 2026-12-28
- **Status:** accepted
- **Role:** Architect
- **Task/Epic:** E1 `foundation-run`

## Context
E1 wires Angular + Spring Boot + Postgres into one runnable skeleton. We must fix (a) the JVM build
tool and (b) where the frontend, backend, DB and run files live, so every later epic has a stable
home. The team runs sequentially and values a low-friction local run on Windows.

## Decision
**Maven for the backend; one repository with two app folders and infra at the root.**

Build tool: **Maven** (via the Maven Wrapper `./mvnw` committed to the repo — no local Maven install
needed). It is the Spring Initializr default, ubiquitous, and its declarative `pom.xml` is the
lowest-surprise choice for the team.

Layout:
```
/ (repo root)
├─ backend/            Spring Boot app (Maven, mvnw committed)
├─ frontend/           Angular app (ng workspace)
├─ docker-compose.yml  Postgres service
├─ run.ps1 / run.sh    one-command local start (host app + compose DB)
└─ RUN.md              how to run locally (1–2 commands)
```

## Alternatives
- **Gradle** — faster incremental builds, Kotlin/Groovy DSL flexibility. Rejected for MVP: no build
  complexity here that needs it; Maven's XML is more familiar and more copy-paste-stable for reviews.
- **Monorepo build orchestrator (Nx / Maven multi-module wrapping the JS build)** — rejected as
  over-engineering for a two-app skeleton; frontend and backend build with their native tools.
- **Two separate repositories** — rejected: harder to keep a single `RUN.md` and compose file that
  bring the whole stack up together; a single repo keeps the 1–2-command promise simple.

## Consequences
- `backend/` builds and runs with `./mvnw spring-boot:run`; `frontend/` with `npm start` (`ng serve`).
- Infra (`docker-compose.yml`, run scripts, `RUN.md`) sits at the root and owns cross-cutting local run.
- Later epics add backend code under `backend/` and Angular code under `frontend/`; no layout churn.
