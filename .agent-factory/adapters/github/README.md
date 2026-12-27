# GitHub adapter (active)

Factory board operations run through the **`gh` CLI**. Factory notes become **real GitHub artifacts**:
epic → **Milestone**, task → **Issue**, stage → **label**, PO question → **Issue comment** +
`needs-client-input`.

## Prerequisites
- `gh` installed and authenticated (`gh auth status`). **The client provides access on request** —
  credentials are never stored in the repo.
- A GitHub repository (public in MVP) set as the `gh` default repo (`gh repo set-default`).

## Adapter interface → commands

| Operation | Command |
|---|---|
| Init (labels) | `sh gh-helpers.sh init` |
| Create epic (milestone) | `sh gh-helpers.sh create-epic "<epic title>"` |
| Create task (issue) | `sh gh-helpers.sh create-issue "<title>" "<body>" "<epic>"` |
| Move stage | `sh gh-helpers.sh move <issue> <stage>` |
| Comment | `sh gh-helpers.sh comment <issue> "<text>"` |
| Ask client | `sh gh-helpers.sh ask-client <issue> "<question>"` |
| List by stage | `gh issue list --label "state:<stage>"` |

## Labels
Created by `init`: `state:backlog`, `state:po-refine`, `state:ux-design`, `state:architecture`,
`state:test-design`, `state:implement`, `state:code-review`, `state:verify`, `state:document`,
`state:done`, `needs-client-input`, `epic`, and `role:*`.

## Projects (v2)
Kanban uses GitHub Projects (v2). Exact `gh project ...` commands depend on the project number and
token scopes — wire them in once the repo is connected. Until then, Issues + labels + `docs/STATUS.md`
carry the board.
