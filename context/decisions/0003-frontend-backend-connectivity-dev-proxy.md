# ADR-0003: Dev-time frontend↔backend connectivity — Angular dev-server proxy

- **Date:** 2026-12-28
- **Status:** accepted
- **Role:** Architect
- **Task/Epic:** E1 `foundation-run`

## Context
In development the Angular dev server (`ng serve`, default `http://localhost:4200`) and the Spring
Boot backend (`http://localhost:8080`) run on different origins. The browser's same-origin policy
blocks cross-origin XHR/fetch unless we either proxy the calls or enable CORS on the backend. E1's
acceptance is a trivial end-to-end ping, so this connectivity choice is load-bearing.

## Decision
**Route API calls through the Angular dev-server proxy; the frontend calls same-origin relative
`/api/**` paths.**
- `frontend/src/proxy.conf.json` maps `/api/**` → `http://localhost:8080`.
- `angular.json` `serve` target references it via `proxyConfig`.
- Frontend code always calls relative paths (e.g. `GET /api/ping`) — never a hard-coded host/port.
- Backend exposes its API under the `/api` prefix (health stays at Actuator `/actuator/health`).

No backend CORS configuration is added in E1.

## Alternatives
- **CORS on the backend** (`@CrossOrigin` / `WebMvcConfigurer`) — rejected for dev: spreads
  origin/port knowledge into backend config, and from the browser's view the app is no longer
  single-origin. CORS becomes relevant only if frontend and backend are ever served from different
  origins in a deployed setup — out of scope in MVP (deploy off).
- **Hard-coded backend base URL in the frontend** — rejected: bakes host/port into client code and
  still needs CORS; brittle across environments.

## Consequences
- The browser sees one origin in dev; no CORS headers needed.
- Relative `/api/**` paths keep the frontend portable to a future reverse-proxy/deploy topology.
- If a non-proxied deployment appears later (Phase 1.5), connectivity is revisited (CORS or a
  reverse proxy) via a new ADR; nothing in E1 blocks that.
