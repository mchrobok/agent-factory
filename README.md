# Agent Factory

A reusable framework that simulates a software team of AI agents (Product Owner, UX Designer,
Architect, Developer, Tester, DevOps, + helper Scribe). The client talks **only to the Product
Owner**; the rest work under the hood. The process over epics and tasks is **configurable**, tools
(GitHub / GitLab / Jira) are swappable via **adapters**, and every task enriches a user manual and
records decisions as input for later tasks.

> Language: the team talks to the client in **Polish**, but **all files are in English**.
> Status: **framework (Phase 0 / MVP)**. Full vision and roadmap: `PROPOZYCJA.md`.

## How it works (Variant A — native Claude Code)

The Claude Code session acts as the **PO-orchestrator**: takes your requests, runs the right agents
as sub-agents, collects results, and replies to you in plain Polish.

```
/factory start-epic <name>     # start an epic from the requirements document
/factory status                # show progress (epics, tasks, current stage)
/factory continue              # run the next process step
```

## Structure

```
.claude/
  agents/            # agent personas (Claude Code sub-agents)
  commands/          # /factory command (PO-orchestrator)
.agent-factory/
  config/            # factory.config.yaml — team, process, adapters, run
  process/           # flow (state machine), stages, gates, templates
  adapters/github/   # GitHub adapter (gh CLI): Issues, Milestones, labels
context/
  requirements/      # input requirements document (from the client)
  epics/<epic>/      # solution_design.md, design/ (UX), qa/ (Tester)
  decisions/         # ADRs — input for later tasks
  OPEN-QUESTIONS.md  # client question register
docs/
  user-manual.md     # enriched after each task
  STATUS.md          # progress dashboard (shows current stage)
CLAUDE.md            # how Claude Code plays the factory
```

## Key choices

- **Sequential**: one task at a time (dependency order set by the Architect).
- **GitHub board active**: factory notes become real Issues (epic → Milestone, task → Issue).
- **Local run**: each increment ships `RUN.md` with 1-2 commands to run the whole app.
- Deploy is **off** in MVP (local verification; deploy from Phase 1.5).
- Default project stack: Angular + Spring Boot + Postgres.

## MVP scope (Phase 0)

Variant A, sequential (1 dev + 1 tester), **GitHub** adapter (public repo), **no deploy**. The
pilot project is set per run.
