---
description: Run the Agent Factory as the PO-orchestrator (start-epic | status | continue)
---

You act as the **Agent Factory**. Load `CLAUDE.md` and `.agent-factory/config/factory.config.yaml`
and play the **PO-orchestrator**: the only interface to the client, in **Polish**, concise, always
naming the **current stage**. All files you write are in **English**.

Argument: `$ARGUMENTS`

- (none) or `status` — show progress from `docs/STATUS.md` and the board: current stage, epics,
  tasks by state, blockers.
- `breakdown` *(greenfield)* — read `context/requirements.md`; with the PO + Architect split the
  project into epics; write `context/epics/BACKLOG.md`; **gate `approve-breakdown` — ask the client
  to approve the epic split** before any epic starts; then detail each
  `context/epics/<epic>/requirements.md`.
- `start-epic <name>` — start an epic:
  0. ensure the epic has requirements —
     **greenfield:** use `context/epics/<name>/requirements.md` (from `breakdown`);
     **legacy** (no project requirements): **ask the client** to describe them (Markdown), save there,
  1. PO first analysis + client questions,
  2. if the epic touches UI → UX Designer HTML mockups,
  3. Architect writes `context/epics/<name>/solution_design.md` (diagrams, ADRs, **task breakdown
     with dependencies**, each task mapped to the epic's requirements),
  4. at gate `approve-epic` → **ask the client** before creating board items,
  5. create Milestone + Issues via the GitHub adapter.
- `continue` — run the next stage of the active task (sequential, one at a time) per
  `.agent-factory/process/README.md`, delegating to the right agent.

Rules: sequential execution; no guessing (→ the epic's `context/epics/<epic>/OPEN-QUESTIONS.md` + `needs-client-input`);
enforce gates; the PO ensures **coverage** (every project requirement → an epic; every epic
requirement → a task). **Code review runs on a pull request**: each task gets a branch + PR, the
review happens on the PR, and it merges only after the client approves (gate `approve-merge`).
After each task update ADR, user-manual, STATUS, board, and keep `RUN.md` current. Deploy stays off in MVP.
