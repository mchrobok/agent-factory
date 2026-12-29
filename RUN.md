# Run locally

One command starts Postgres, the backend and the frontend.

## Prerequisites

- Docker Desktop (or another Docker engine with Compose v2), running.
- A JDK, 21 or newer (`JAVA_HOME` set, or `java` on `PATH`). Maven is not needed (wrapper included).
- Node 22 (22.22.3 or newer) with npm.

## Start

From the repository root:

```powershell
.\run.ps1      # Windows (PowerShell 5.1 or 7)
```

```bash
./run.sh       # Linux / macOS (needs bash and curl)
```

If Windows blocks the script: `powershell -ExecutionPolicy Bypass -File .\run.ps1`.

The script starts Postgres, runs `npm install` if `frontend/node_modules` is missing, starts the backend and then the frontend, and prints `READY` once both answer. The first start downloads dependencies and can take several minutes.

Then open http://localhost:4200. It shows the **Create a group** screen; creating a group gives a share link (`/g/{id}`) that opens the group view, where you add, rename and remove people.

## Stop

- **Ctrl+C** stops the backend and frontend. On Windows a `Terminate batch job (Y/N)?` line may appear; no answer is needed.
- Postgres stays up. Stop it with `docker compose down` (data is kept in the `pgdata` volume).

## Ports and URLs

| Port | Service | URL |
|---|---|---|
| 4200 | Frontend (proxies `/api/**` to the backend) | http://localhost:4200 |
| 8080 | Backend | http://localhost:8080/api/ping, http://localhost:8080/actuator/health (includes `db`) |
| 5432 | Postgres (loopback only) | `jdbc:postgresql://localhost:5432/splitexpenses` |

## Manual start (per service)

```powershell
docker compose up -d --wait
cd backend; .\mvnw.cmd spring-boot:run        # bash: cd backend && ./mvnw spring-boot:run
cd frontend; npm install; npm start           # second terminal, from the repo root
```

## Tests

- Backend: `.\mvnw.cmd test` in `backend/` (bash: `./mvnw test`). Needs Docker (Testcontainers), not the compose database.
- Frontend: `npm test -- --watch=false` in `frontend/`.

## Troubleshooting

- **Port already in use** (4200, 8080 or 5432): the script says which one and exits. Stop the process that holds it. On Windows: `Get-NetTCPConnection -State Listen -LocalPort 8080` shows its PID.
- **Port 5432 and manual start:** a native Postgres may answer instead of the container and reject the password.
- **Changes to `frontend/src/proxy.conf.json`** apply only after `ng serve` restarts (stop the script and run it again).
- **Backend and database order:** the backend needs a healthy database. The script waits for it; on a manual start use `docker compose up -d --wait`.
- **Authentication or "database does not exist" errors** after changing `POSTGRES_*`: those settings apply only to a new volume. `docker compose down -v` resets it and **deletes the data**.
- **Ctrl+C is not enough** (terminal window killed, processes left behind): find the PID by port as above and stop it.

## Versions

| Component | Version |
|---|---|
| Spring Boot | 4.2.1 |
| Java | release 21 (developed with JDK 25) |
| Maven | 3.10.2 (wrapper) |
| Angular | 22.3.4 (CLI 22.3.2) |
| Node | 22 (developed with 22.22.3) |
| Vitest | 5 |
| Postgres | 17 (`postgres:17` image) |
