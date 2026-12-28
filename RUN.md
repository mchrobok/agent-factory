# Run locally

Current scope: Postgres, backend and Angular frontend.

Requires a JDK 21 or newer and a running Docker engine. Maven is not needed (wrapper included). The frontend needs Node 22.22.3 or newer (22 line) and npm.

```powershell
docker compose up -d --wait                   # Postgres on localhost:5432
cd backend; .\mvnw.cmd spring-boot:run        # bash: cd backend && ./mvnw spring-boot:run
cd frontend; npm install; npm start           # second terminal, from the repo root
```

- App: http://localhost:4200 (calls `/api/**` through the dev proxy)
- Ping: http://localhost:8080/api/ping
- Health (includes `db`): http://localhost:8080/actuator/health

Stop the database: `docker compose down` (data is kept in the `pgdata` volume).

Tests: `.\mvnw.cmd test` in `backend/`. They need Docker (Testcontainers), not the compose database.

Frontend tests: `npm test -- --watch=false` in `frontend/`.

## Troubleshooting

- Port 4200 in use: stop the other process, or run `npm start -- --port 4300`.
- Changes to `frontend/src/proxy.conf.json` apply only after restarting `ng serve`.
- Port 5432 in use: stop the other Postgres. A native install may answer instead of the container and reject the password.
- Authentication or "database does not exist" errors after changing `POSTGRES_*`: they apply only to a new volume. `docker compose down -v` resets it and **deletes the data**.

Versions: Spring Boot 4.2.1, Java release 21, Maven 3.10.2 (wrapper), Postgres 17, Angular 22.3 (CLI 22.3.2), Vitest 5.
