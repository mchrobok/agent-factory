# Epic E4 — `balances-settle` · Balances & settle-up (the brain)

> Greenfield slice of `context/requirements.md`. Covers: **R4, R5, R-BRAIN**. Depends on: **E3**.

## Goal
Turn expenses into **who owes whom**, help the group settle with the **fewest transfers**, and
record settlements.

## Scope
- **Derive balances** per person from all expenses: each person's **total paid** vs their **total
  share**; net position per person (R4, R-BRAIN).
- **Who-owes-whom view** — show each person's net balance and the debts between people.
- **Settlement suggestion** — compute a **minimal set of transfers** that clears the balances (D3).
- **Record a settlement** — a person **pays off a full suggested transfer** (D3); recorded as a
  **ledger entry** that feeds back into balances, like an expense (D7).
- Balances and suggestions **update** after a settlement is recorded.

## Out of scope
- Partial/arbitrary payments between two people (excluded by D3 — full suggested transfer only).
- Payments integration (out of MVP).

## Relevant decisions
- **D3** — Settle by paying off a full suggested transfer; app suggests a minimal set of transfers.
- **D7** — A settlement is a ledger entry feeding balances (not a separate concept).

## Possible split
If too big at design time: **E4a** balance derivation + who-owes-whom view; **E4b** settlement
suggestion + recording. Architect decides when E4 starts.

## Acceptance
- With several expenses, balances show correct paid-vs-share nets that sum to zero across the group.
- Suggested transfers are a minimal set that settles everyone.
- Recording a settlement updates balances; once all are settled, no transfers are suggested.

## Open questions
None (all resolved at breakdown).

## Requirement coverage
| Req | Covered |
|---|---|
| R4 (see balances — who owes whom, derived) | ✅ |
| R5 (settle up with help) | ✅ |
| R-BRAIN (derivation + settlement help) | ✅ |
