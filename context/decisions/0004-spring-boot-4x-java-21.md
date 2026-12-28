# ADR-0004: Spring Boot 4.x line (default 4.2.1) on Java 21

- **Date:** 2026-12-28
- **Status:** accepted
- **Role:** Architect
- **Task/Epic:** E1 `foundation-run` (T1)

## Context
The E1 solution design pinned Spring Boot **3.5.x** as "current stable via start.spring.io", with the
policy "use whatever start.spring.io installs as current stable at implementation time, record exact
version in RUN.md." During T1, the Tester verified that on 2026-12-28 start.spring.io no longer offers
3.5.x — only 4.0.x, 4.1.x and **4.2.x (default 4.2.1)**. This is a greenfield skeleton with no domain
code; the choice affects the Java baseline, test-slice package/module names, and starter coordinates.

## Decision
**Adopt the current stable Spring Boot 4.x line (default 4.2.1) on Java 21 (LTS).** This honours the
existing "use current stable" policy rather than overriding it; the exact resolved patch version is
recorded in `RUN.md`. Spring Boot 4.x requires Java 17+ and is compatible up to Java 27, so Java 21 is
fully within baseline (verified via Context7, Spring Boot 4.x system requirements).

## Alternatives
- **Deliberately pin 3.5.x.** Rejected: contradicts the stated "current stable" policy, is no longer a
  start.spring.io default (manual coordinate pinning + a stale-at-birth line for a brand-new project),
  and buys nothing for a skeleton with no 3.x-specific dependencies.
- **Java 17 (the 4.x minimum).** Rejected: Java 21 is the newer LTS, already the design's choice, and
  within baseline — no reason to drop to 17.

## Consequences
- **Test slice relocated (T1/Tester):** `@WebMvcTest` and `@AutoConfigureMockMvc` are in
  `org.springframework.boot.webmvc.test.autoconfigure` (module `spring-boot-webmvc-test`), not the 3.x
  `...test.autoconfigure.web.servlet.*`. The `spring-boot-webmvc-test` test dependency must be added;
  the web starter does not pull it in on 4.x. HTTP behaviour and the JSON contract are unchanged.
- **Actuator health (T2):** components are hidden by default (`show-details` defaults to `never`;
  `show-components` follows it). To expose `db: UP`, T2 sets
  `management.endpoint.health.show-components: always` (or `show-details: always`), or probes
  `/actuator/health/db`. This is a 4.x-independent default but is now called out so T2 is not surprised.
- **Toolchain:** `pom.xml` targets Java 21; Spring Boot 4.2.x parent/BOM. No change to Maven, Flyway,
  Angular, or the dev-proxy decisions (ADR-0001/0002/0003 stand).
- Supersedes nothing; records a version-line decision the design previously left to scaffold time.
