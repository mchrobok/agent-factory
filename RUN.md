# Run locally

Current scope: backend and Postgres (no frontend yet).

Requires a JDK 21 or newer and a running Docker engine. Maven is not needed (wrapper included).

```powershell
docker compose up -d --wait                   # Postgres on localhost:5432
cd backend; .\mvnw.cmd spring-boot:run        # bash: cd backend && ./mvnw spring-boot:run
```

- Ping: http://localhost:8080/api/ping
- Health (includes `db`): http://localhost:8080/actuator/health

Stop the database: `docker compose down` (data is kept in the `pgdata` volume).

Tests: `.\mvnw.cmd test` in `backend/`. They need Docker (Testcontainers), not the compose database.

## Troubleshooting

- Port 5432 in use: stop the other Postgres. A native install may answer instead of the container and reject the password.
- Authentication or "database does not exist" errors after changing `POSTGRES_*`: they apply only to a new volume. `docker compose down -v` resets it and **deletes the data**.

Versions: Spring Boot 4.2.1, Java release 21, Maven 3.10.2 (wrapper), Postgres 17.
