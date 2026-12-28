# Run locally

Current scope: backend only (no database or frontend yet).

Requires a JDK 21 or newer. Maven is not needed (wrapper included).

```powershell
cd backend
.\mvnw.cmd spring-boot:run   # bash: ./mvnw spring-boot:run
```

- Ping: http://localhost:8080/api/ping
- Health: http://localhost:8080/actuator/health

Tests: `.\mvnw.cmd test`

Versions: Spring Boot 4.2.1, Java release 21, Maven 3.10.2 (wrapper).
