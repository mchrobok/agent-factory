# ADR-0007: Person remove-protection design (D4 seam)

- **Date:** 2026-12-29
- **Status:** accepted
- **Role:** Architect
- **Task/Epic:** E2 `groups-people`

## Context
D4: membership is editable with protection — rename and add are always allowed, but a person may be
**removed only if they have no expenses** (keeps balances consistent). E2 has no expenses yet, so
removal always succeeds; E3 introduces expenses and must enforce the rule. The HTTP contract and the
service seam must be fixed **now** so E3 enforces the rule without an API change and the frontend wires
its "blocked" path (already in the approved mockup) without a redesign.

## Decision
**Route person removal through a service method that owns the rule, and reserve `409 Conflict` for the
blocked case from E3 — E2 always succeeds with `204`.**
- API: `DELETE /api/groups/{groupId}/people/{personId}` → `204 No Content` on success.
- Seam: `PersonService.removePerson(groupPublicId, personId)` validates membership, then deletes. From
  E3 it first calls a guard (person-has-any-expense existence query); if involved it throws
  `PersonHasExpensesException`.
- `PersonHasExpensesException` → **`409 Conflict`** via `@RestControllerAdvice`, body is an RFC 7807
  `ProblemDetail` with a stable **`code: "PERSON_HAS_EXPENSES"`**.
- This `409` + code is a **documented, reserved** contract in E2 (never returned yet). The frontend maps
  it to the BlockedDialog now; E3 only adds the guard behind the seam.

## Alternatives
- **Design remove as unconditional now, add the rule later** — rejected: would change the contract in
  E3 and force frontend rework; violates the "design the rule now" instruction in the epic.
- **Soft-delete / archive people instead of blocking** — rejected for MVP: D4 is an explicit hard rule
  ("removed only if no expenses"); archival is extra scope not requested.
- **Return `400`/`403` for the blocked case** — rejected: the request is well-formed and authorized; the
  conflict is with current resource state, which `409` models correctly.

## Consequences
- E3 enforces D4 by adding one guard behind an existing seam — no API or frontend change.
- The frontend's blocked-modal path is exercised from E3 against a contract already tested in E2.
- All error responses (this `409`, plus `400`/`404`) share one `ProblemDetail` shape, set up in E2.
