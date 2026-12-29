# E2 T2: Verification (live end-to-end through the UI)

Branch `task/7` at `95143df`, 2026-12-29. Whole app started with `run.ps1` (Postgres, backend,
Angular dev server), driven in the Claude Code built-in browser. The Vitest suite (72 tests) and the
build were reported green before this run and were not re-run here.

**Verdict: PASS, with one limit:** a successful "Copy link" could not be exercised because the test
browser denies clipboard writes. No product defects found.

## Results

| # | Check | Expected | Actual | Result |
|---|---|---|---|---|
| 1 | Open `/` | Create-group screen, required name field | As expected; "Create group" disabled while empty | PASS |
| 2a | Create `Spain trip` | Absolute link `/g/{publicId}`, Copy link, Open the group | `http://localhost:4200/g/vkKQzT4fnoPe2-VqWiaM4Q`, both controls present | PASS |
| 2b | Copy link: fallback | Failure message, link stays visible | `writeText` got the absolute URL, rejected with `NotAllowedError` (permission `denied`); "Could not copy. Select the link and copy it manually." | PASS |
| 2c | Copy link: success | Link on clipboard, success toast | Not reachable in this browser; covered by unit tests only | NOT VERIFIED |
| 3 | Group view of a new group | Name, share link with Copy, empty state | Name, link, "People 0", "No people yet" | PASS |
| 4 | Add `Ava`, `Maria`, `Ava` | 3 rows, badge on both `Ava` | 3 rows, "duplicate name" on both, soft note, count 3 | PASS |
| 5 | Rename `Maria` to `Mara`, Enter | Inline edit, row updates in place | Input focused with text selected; same position; "Name updated" | PASS |
| 6 | Remove second `Ava` | Confirm modal; row removed; badge gone | Modal names `Ava`; row removed; no badge left; count 2 | PASS |
| 7 | Reload the group URL | Changes persisted | `Ava`, `Mara`; `people` table holds the same two rows | PASS |
| 8 | Open `/g/doesnotexist` | "Group not found", no crash | "Group not found" with "Create a new group"; API 404 | PASS |
| 9 | API calls | Relative `/api` through the dev proxy | POST 201, GET 200, PATCH 200, DELETE 204, all on `localhost:4200/api/...` | PASS |

Console: no errors, apart from the browser's own log line for the expected 404 in check 8.

The 409 blocked-remove path cannot be produced in E2 (no expenses yet): unit tests only.

## Evidence
- `T2-evidence/group-view-duplicates.jpg`
- `T2-evidence/group-not-found.jpg`

## Tool versions
Temurin JDK 25.0.4, Node 22.22.3, npm 10.9.8, Angular `^22.3.0`, Vitest `^5.0.0`, Docker 24.0.7,
Docker Compose 2.23.3.

## Teardown
`run.ps1` task stopped (none of its processes left), `docker compose down`; ports 4200, 8080 and
5432 free. The `pgdata` volume is kept, so it now also holds the `Spain trip` smoke group.
