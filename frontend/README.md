# Frontend (Angular)

Angular app for Split Expenses. It talks to the backend through the dev-server proxy
(`src/proxy.conf.json`: `/api/**` → `http://localhost:8080`) using relative paths — see
[ADR-0003](../context/decisions/0003-frontend-backend-connectivity-dev-proxy.md).

To run the whole stack locally (DB + backend + frontend), see [../RUN.md](../RUN.md).

Common commands (from `frontend/`):

- `npm start` — `ng serve` on http://localhost:4200 (proxies `/api` to the backend)
- `npm test -- --watch=false` — unit tests (Vitest, headless)
- `npm run build` — production build
