# Epic Backlog — Split Expenses

> Greenfield project → epic split. Produced by PO + Architect. Awaiting client approval at gate
> `approve-breakdown`. Each epic gets its own `context/epics/<epic>/requirements.md` slice after approval.
> Execution is sequential, in dependency order.

## Project requirements (source: `context/requirements.md`)

- **R1** — Create a group.
- **R2** — Add people to a group.
- **R3** — Add an expense (who paid, amount, who it is shared among).
- **R4** — See balances — who owes whom (derived from expenses).
- **R5** — Settle up (with help: a minimal set of suggested transfers).
- **R-BRAIN** — The domain core: balances are derived (paid vs share), an expense is split among its
  participants, the app helps the group settle.
- **R-RUN** — Local run: the whole app starts with 1–2 commands (`RUN.md`). *(enabling, not a product feature)*

Out of scope (MVP, confirmed with client): payments integration, receipts/OCR, deployment.

## Epics (dependency order)

| # | Epic | Goal | Covers | Size | Depends on |
|---|---|---|---|---|---|
| E1 | `foundation-run` | Angular + Spring Boot + Postgres wired together, runnable locally (docker compose + run script), health check, DB migrations. | R-RUN | M | — |
| E2 | `groups-people` | Create a group (shared via link, no login); add and list people (lightweight names). | R1, R2 | M | E1 |
| E3 | `expenses` | Record an expense in a group — who paid, amount, participants; **split may be unequal (custom amounts, e.g. 100 → 20 + 80)**; list/edit/delete. | R3 | M/L | E2 |
| E4 | `balances-settle` | Derive per-person balances (paid vs share), show who owes whom, suggest a **minimal set of transfers**, record **full settlement** of a suggested transfer. **The brain.** | R4, R5, R-BRAIN | L | E3 |

**Coverage:** every project requirement is covered — no gaps. E1 is an enabling epic (no product
feature); the domain core (R-BRAIN) lives in E4, fed by the split model defined in E3.

**Possible later split:** if E4 proves too big at epic-design time — E4a (balance derivation +
who-owes-whom view) and E4b (settlement suggestion + recording). Decided by the Architect when E4 starts.

## Recommended first epic

**E1 (`foundation-run`)** — unavoidable 3-stack glue, small, de-risks everything — immediately
followed by **E2 (`groups-people`)** as the first user-visible slice. Epics are kept separate
(not merged into one "setup" epic) to preserve the one-task-at-a-time, shippable cadence.

## Client decisions (resolved at `approve-breakdown`)

- **D1 (access)** — Group is shared **by link, no login**. Anyone with the link edits the group.
  People are **lightweight names**, not user accounts. *(resolves Q1, Q2 → affects E2)*
- **D2 (split)** — Splits need **not be equal**: support **custom amounts per participant**
  (e.g. a 100 zł bill split into 20 + 80). Shares must reconcile to the expense total. *(resolves Q4 → affects E3)*
- **D3 (settlement)** — Settle by **paying off a full suggested transfer**; the app suggests a
  **minimal set of transfers**. *(resolves Q7, Q8 → affects E4)*
- **D4 (membership)** — Membership is **editable with protection**: rename and add allowed; a person
  can be **removed only if they have no expenses** (keeps balances consistent). *(resolves Q3 → affects E2)*
- **D5 (currency)** — **Single currency, PLN**, for the whole app. Multi-currency is out of MVP.
  *(resolves Q5 → affects E3)*
- **D6 (payer)** — An expense has **exactly one payer, who must be one of the participants**. No
  external or multiple payers in MVP. *(resolves Q6 → affects E3)*
- **D7 (settlement model)** — A settlement is a **ledger entry** that feeds balances, like an expense
  (not a separate concept). *(resolves Q9 → affects E4)*

> These are durable domain decisions — to be captured as ADRs when the affected epic starts.

## Open questions

**None open.** All domain questions resolved at the `approve-breakdown` gate (D1–D7 above).

## Status

Gate `approve-breakdown`: **APPROVED by client (2026-12-28).** Per-epic `requirements.md` slices
written. Next: `start-epic foundation-run` (E1).
