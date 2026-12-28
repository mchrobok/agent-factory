# Epic E2 — `groups-people` · Groups & members

> Greenfield slice of `context/requirements.md`. Covers: **R1, R2**. Depends on: **E1**.

## Goal
Create a group (shared by link, no login) and manage the people in it.

## Scope
- **Create a group** — produces a **shareable link/id**; anyone with the link can open and edit it (D1).
- **Add a person** to a group — a **lightweight name**, not a user account (D1).
- **List** the people in a group.
- **Rename** a person; **add** more people at any time (D4).
- **Remove** a person — allowed **only if that person has no expenses** (D4). In E2 (no expenses yet)
  removal always succeeds; the protection rule is designed here and enforced once E3 exists.

## Out of scope
- Expenses, balances, settlement — later epics.
- User accounts / login — not applicable (D1).

## Relevant decisions
- **D1** — Group shared by link, no login; people are names, not accounts.
- **D4** — Membership editable with protection: rename + add always; remove only a person with no expenses.

## Acceptance
- Create a group, open it via its link, add several people, see them listed.
- Rename a person; the change is reflected.
- Remove a person who has no expenses; removal of a person with expenses is blocked (enforced from E3).

## Open questions
None (all resolved at breakdown).

## Requirement coverage
| Req | Covered |
|---|---|
| R1 (create a group) | ✅ |
| R2 (add people) | ✅ |
