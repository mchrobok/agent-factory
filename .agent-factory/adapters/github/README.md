# GitHub adapter (active)

Factory board operations run through the **`gh` CLI**. Factory notes become **real GitHub artifacts**:
epic → **Milestone**, task → **Issue**, stage → **label**, PO question → **Issue comment** +
`needs-client-input`, and **code review → a Pull Request** (one branch + PR per task).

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
| Open PR (per task) | `sh gh-helpers.sh open-pr <issue> "<title>" "<body>"` |
| Review PR (CR findings) | `sh gh-helpers.sh review-pr <pr> "<review text>"` |
| Merge PR (after approve-merge) | `sh gh-helpers.sh merge-pr <pr>` |
| List by stage | `gh issue list --label "state:<stage>"` |

## Labels
Created by `init`: `state:backlog`, `state:po-refine`, `state:ux-design`, `state:architecture`,
`state:test-design`, `state:implement`, `state:code-review`, `state:verify`, `state:document`,
`state:done`, `needs-client-input`, `epic`, and `role:*`.

## Pull requests (code review)
One branch per task (`task/<issue>-<slug>`) and one PR that links the Issue (`Closes #<issue>`).
The lens review and the client's review happen **on the PR**; the Developer merges only after the
client approves (gate `approve-merge`) and CI is green. Push the branch before `open-pr`.

## Projects (v2)
Kanban uses GitHub Projects (v2). Exact `gh project ...` commands depend on the project number and
token scopes — wire them in once the repo is connected. Until then, Issues + labels + `docs/STATUS.md`
carry the board.
