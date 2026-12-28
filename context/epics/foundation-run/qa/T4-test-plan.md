# T4 test plan — RUN.md, run scripts, end-to-end wiring

Covers **R-RUN** and the E1 acceptance. Inputs: `solution_design.md` §2, §3, §5; `requirements.md`.

## 1. Approach and scope

- Gate: **manual acceptance** by following `RUN.md` literally, plus static script checks.
- Out of scope: automated browser e2e, deploy, CI.
- Expected script behaviour: DB (`docker compose up -d --wait`) -> backend -> frontend; on exit it stops what it started.
- Record per case: PASS / FAIL / NOT RUN, OS and shell. A platform that was not exercised is NOT RUN, never PASS.

## 2. Prerequisites (before testing)

| # | Check | Command | Expected |
|---|---|---|---|
| P1 | Docker daemon, Compose v2 | `docker info`; `docker compose version` | both succeed |
| P2 | JDK | `java -version` | 21 or newer |
| P3 | Node and npm | `node -v`; `npm -v` | Node 22.22.3+ (22 line) |
| P4 | Ports free | PowerShell: `Get-NetTCPConnection -State Listen -LocalPort 4200,8080,5432`; bash: `lsof -iTCP -sTCP:LISTEN -P` | nothing on 4200/8080/5432 |

## 3. End-to-end acceptance (headline)

Start from a **fresh clone** (no `node_modules`, no `target`) and a **new DB volume** (separate clone directory with `-p`/`COMPOSE_PROJECT_NAME`, or an agreed `docker compose down -v`, which deletes local data).

| # | Step | Expected |
|---|---|---|
| E1 | Follow `RUN.md` only, using its 1-2 commands | DB, backend and frontend all start; no extra undocumented step (including `npm install`) |
| E2 | Wait for the script's "ready" output, then open `http://localhost:4200` | page shows `status: ok` and `time` from `/api/ping`; no error state. The URL must work when announced |
| E3 | Reload the page | `time` changes (live value, not static) |
| E4 | Browser network tab | request is `localhost:4200/api/ping`, 200 (via proxy, no CORS error) |
| E5 | `curl http://localhost:8080/actuator/health` | `status: UP`, `components.db.status: UP` |
| E6 | `docker compose exec db psql -U splitexpenses -d splitexpenses -c "select version, success from flyway_schema_history"` | one row: version 1, success `t` |
| E7 | Second run on the existing volume | starts cleanly; Flyway does not re-apply the baseline |

Run E1-E6 with `run.ps1` on Windows and with `run.sh` on bash (Linux/macOS; Git Bash result reported separately).

## 4. Ordering and failure cases

| # | Case | Expected |
|---|---|---|
| F1 | Cold start (DB container stopped, then new volume) | backend starts only after DB is healthy; no connection-refused or auth errors in its log |
| F2 | Docker daemon not running | script exits non-zero with a clear message; backend and frontend are not started |
| F3 | Missing `java` or `node` (restricted `PATH`) | clear failure, non-zero exit, nothing left running |
| F4 | Port 8080 occupied | script fails visibly, does not report ready, does not start against the foreign process, cleans up what it started |
| F5 | Port 4200 occupied | same as F4; no hanging interactive prompt for another port |
| F6 | Port 5432 occupied (other Postgres) | clear error; `RUN.md` troubleshooting covers it |
| F7 | Backend fails to boot (e.g. `SPRING_DATASOURCE_PASSWORD=wrong`) | script stops waiting, exits non-zero, no endless readiness loop |
| F8 | Backend stopped while app is open, page reloaded | page shows its error state |
| F9 | Script invoked from another directory (and from a path with spaces) | works; paths resolve relative to the script |

## 5. Shutdown

| # | Case | Expected |
|---|---|---|
| S1 | Ctrl+C after ready | backend and frontend stop; 4200 and 8080 free (re-run P4); no orphan `java`/`node` processes from this run |
| S2 | Ctrl+C during startup (backend still compiling) | same as S1 |
| S3 | DB after exit | container stopped if the script started it (or left running with a documented `docker compose down`); behaviour matches `RUN.md` |
| S4 | DB already running before the script | left running after exit |
| S5 | Volume | `pgdata` survives; no script runs `down -v` |
| S6 | Unrelated `java`/`node` processes | untouched (cleanup targets own process tree, not by name) |
| S7 | Start again right after exit | succeeds, no "port in use" |

## 6. Script sanity (static)

- [ ] `run.ps1` and `run.sh` exist at repo root; same order, same readiness checks, same shutdown semantics.
- [ ] `bash -n run.sh` passes; `run.ps1` parses without errors. State the required PowerShell version or work in both 5.1 and 7.
- [ ] `git ls-files -s run.sh` shows mode `100755`.
- [ ] `run.sh` has LF endings after checkout: this repo has `core.autocrlf=true` locally and no root `.gitattributes`, so `git check-attr eol run.sh` should report `lf`.
- [ ] Wrapper invoked correctly (`mvnw.cmd` / `./mvnw`); relative paths only; no machine-specific paths.
- [ ] Dependencies installed when `node_modules` is missing.
- [ ] No secrets beyond the documented local-only dev credentials; none echoed.
- [ ] No log or PID files left as untracked files (`git status` clean after a run).

## 7. Docs check (`RUN.md`)

- [ ] 1-2 commands per OS, copy-paste correct, including how to stop; PowerShell execution-policy note if needed.
- [ ] Prerequisites: Docker running, JDK 21+, Node 22.22.3+, npm.
- [ ] Ports 4200 / 8080 / 5432 and the URLs (app, ping, health).
- [ ] Resolved versions match `pom.xml`, `package.json`/lockfile and `docker-compose.yml`.
- [ ] Troubleshooting: port in use, restart `ng serve` after proxy change, backend waits for healthy DB, stale volume credentials.
- [ ] Manual per-service commands (fallback) still correct.
- [ ] A newcomer can start the app from `RUN.md` alone.

## 8. Regression

- [ ] `.\mvnw.cmd test` in `backend/` passes (Docker required).
- [ ] `npm test -- --watch=false` in `frontend/` passes.

## 9. Definition of done (epic acceptance)

| Acceptance criterion (Given `RUN.md` and prerequisites) | Cases |
|---|---|
| When its 1-2 commands run, then DB, backend and frontend start | E1, F1, F9 |
| Then the frontend shows a live value fetched from the backend | E2-E4 |
| Then the health check returns OK | E5 |
| Then DB migrations run on startup | E6, E7 |
| Stack stops cleanly and can be restarted | S1-S7 |
| Docs and scripts are complete | §6, §7 |

Close T4 only if §3, S1, §6, §7 and §8 pass on at least Windows and no failure remains open in §4-§5. Any `run.sh` case not exercised on Linux/macOS is listed as a residual risk in the QA report.
