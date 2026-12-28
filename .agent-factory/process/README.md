# Process (state machine)

Defines the flow for **epics** and **tasks**, the **named stages**, and the **gates**. Which steps
and gates are active comes from `process.*` in `factory.config.yaml`.

> The PO **always names the current stage** to the client. Every stage change is announced.
> Every task/epic begins with **context intake** — read prior ADRs, solution designs, the
> user-manual and STATUS, and build on them.

## Task stages (board labels)

| Stage | Label | Role | Note |
|---|---|---|---|
| Backlog | `state:backlog` | — | created, not started |
| PO refine | `state:po-refine` | PO | clarify from the business side |
| UX design | `state:ux-design` | UX Designer | **UI epics** — epic-level **HTML mockups**; tasks just reference them (short what & how) |
| Architecture | `state:architecture` | Architect | solution design + test approach |
| Test design | `state:test-design` | Tester | test cases |
| Implement | `state:implement` | Developer | code on branch `task/<issue>`, then open the PR |
| Code review (CR) | `state:code-review` | Developer | lens review **on the PR**; client may review on GitHub |
| Verify | `state:verify` | Tester | tests + CI green on the PR |
| Document | `state:document` | Scribe | user-manual + ADR + STATUS + board |
| Done | `state:done` | — | PR merged (after ⟨GATE approve-merge⟩), task finished |
| Client question | `needs-client-input` | PO | blocked on client answer |

## Execution rule

**Sequential — one task at a time.** Tasks run in the **dependency order** the Architect sets in
the solution design. No parallel tasks.

**Coverage (PO):** every project requirement maps to an epic (greenfield); every epic requirement
maps to a task.

## Task flow

```
backlog
  → context-intake                 (read ADRs, solution_design.md, user-manual, STATUS, prior tasks)
  → [PO] po-refine
  → [UX] ux-design                 (UI: epic-level design once; a task gives only a short what & how)
  → [Architect] architecture       (update solution_design.md if needed)
  → ⟨GATE approve-approach⟩         (if active: PO asks client)
  → [Tester] test-design           (QA plan to context/epics/<epic>/qa/)
  → [Developer] implement          (branch task/<issue>, commits)
  → [Developer] open PR            (links the Issue: "Closes #<issue>")
  → [Developer] code-review (CR)   (lenses posted ON the PR; client may review on GitHub)
  → [Tester] verify                (tests + CI green on the PR; fail → back to implement)
  → ⟨GATE approve-merge⟩            (PO asks the client to approve the merge)
  → merge PR                       (closes the Issue)
  → [Scribe] document              (ADR + user-manual + STATUS + board)
  → done
```

## Project intake (modes)

**Greenfield** (project requirements file present):
1. PO reads `context/requirements.md`.
2. PO + Architect split the project into **epics**; write `context/epics/BACKLOG.md`
   (epic → which project requirements it covers).
3. ⟨GATE approve-breakdown⟩ — the client approves the epic split before any epic starts.
4. Each approved epic gets its own slice at `context/epics/<epic>/requirements.md`.

**Legacy** (no project requirements file):
- `start-epic <name>` first asks the client to describe the epic's requirements (Markdown), saved
  to `context/epics/<epic>/requirements.md`.

After intake, **epic work is identical in both modes** (below).

## Epic flow

```
intake (context/epics/<epic>/requirements.md + prior epics, ADRs, user-manual, STATUS)
  → [PO] first analysis + client questions
  → [UX] design direction           (if the epic touches UI)
  → [Architect] solution_design.md + diagrams + ADRs + task breakdown WITH dependencies
  → ⟨GATE approve-epic⟩
  → create board items (Milestone + Issues)
  → iterate tasks (sequential, dependency order)
  → [DevOps] deploy increment        (only when tools.deploy.enabled — Phase 1.5)
  → ⟨GATE approve-increment⟩
  → [PO] epic review + client summary
  → epic done
```

## Artifacts per epic (`context/epics/<epic>/`)

- `requirements.md` — this epic's requirements (greenfield slice from BACKLOG, or legacy client-described).
- `solution_design.md` — Architect's analysis, diagrams, anything useful for the Developer.
- `design/mockups/index.html` — UX HTML mockups; `design/README.md` — notes (UI epics).
- `qa/` — test plan and QA reports (Tester).
- `OPEN-QUESTIONS.md` — this epic's open client questions (`needs-client-input`).
- Task breakdown with **dependencies** lives inside `solution_design.md`.

## Local run

Each increment ships `RUN.md` (1-2 commands to run the whole app locally). See `run.doc` in config.

## Gates

A gate = stop and **ask the client** before the next step. The PO asks in plain Polish.
`approve-breakdown` (after the project → epics split, greenfield), `approve-epic` (after epic
analysis), `approve-approach` (after task analysis), `approve-merge` (before merging a task's PR),
`approve-increment` (after the epic increment).

## Board = GitHub (active)

Every epic → Milestone, every task → Issue, stage → label, PO question → Issue comment +
`needs-client-input`, and **code review → a pull request** (one branch + PR per task; the lens
review and the client's review happen on the PR; merge after `approve-merge` closes the Issue).
See `.agent-factory/adapters/github/README.md`.
