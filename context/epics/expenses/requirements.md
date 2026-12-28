# Epic E3 — `expenses` · Record expenses

> Greenfield slice of `context/requirements.md`. Covers: **R3**. Depends on: **E2**.

## Goal
Record expenses in a group, where a bill is split among its participants — equally or with
**custom amounts**.

## Scope
- **Add an expense** with: a **payer** (exactly one, who must be a participant — D6), an **amount**
  in **PLN** (D5), and the **participants** it is shared among.
- **Split** across participants:
  - need **not be equal** — support **custom per-participant amounts** (e.g. 100 zł → 20 + 80) (D2);
  - equal split offered as a convenience default;
  - **validation**: the sum of participant shares must reconcile to the expense total.
- **List, edit, delete** expenses in a group.
- Enforce **D4**: a person who appears on any expense cannot be removed from the group.

## Out of scope
- Balances and settlement (E4).
- Multi-currency, external/multiple payers (excluded by D5/D6).
- Receipts/OCR (out of MVP).

## Relevant decisions
- **D2** — Unequal/custom split amounts; shares reconcile to total.
- **D5** — Single currency: PLN.
- **D6** — Exactly one payer, who is a participant.
- **D4** — Expenses pin membership (blocks removal of involved people).

## Acceptance
- Add an expense split equally; add one split with custom amounts (20 + 80 of 100).
- Shares that don't sum to the total are rejected with a clear message.
- Edit and delete work; attempting to remove a person who is on an expense is blocked.

## Open questions
None (all resolved at breakdown).

## Requirement coverage
| Req | Covered |
|---|---|
| R3 (add an expense: who paid, amount, shared among) | ✅ |
| R-BRAIN (split model feeding balances) | partial — split data defined here; derivation in E4 |
