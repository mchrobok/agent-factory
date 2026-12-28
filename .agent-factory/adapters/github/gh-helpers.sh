#!/usr/bin/env sh
# GitHub adapter — board operations via gh CLI. All text in English.
# Usage:
#   sh gh-helpers.sh init
#   sh gh-helpers.sh create-epic "<epic title>"
#   sh gh-helpers.sh create-issue "<title>" "<body>" "<epic title>"
#   sh gh-helpers.sh move <issue-number> <stage>
#   sh gh-helpers.sh comment <issue-number> "<text>"
#   sh gh-helpers.sh ask-client <issue-number> "<question>"
#   sh gh-helpers.sh open-pr <issue-number> "<title>" "<body>"
#   sh gh-helpers.sh review-pr <pr-number> "<review text>"
#   sh gh-helpers.sh merge-pr <pr-number>
set -eu

STATES="backlog po-refine ux-design architecture test-design implement code-review verify document done"
ROLES="po ux architect developer tester devops"

cmd_init() {
  echo "Creating stage/role labels..."
  for s in $STATES; do gh label create "state:$s" --force >/dev/null 2>&1 || true; done
  for r in $ROLES;  do gh label create "role:$r"  --force >/dev/null 2>&1 || true; done
  gh label create "needs-client-input" --color FBCA04 --force >/dev/null 2>&1 || true
  gh label create "epic" --color 5319E7 --force >/dev/null 2>&1 || true
  echo "Done. (Projects v2 wired once the repo is connected.)"
}

cmd_create_epic() {
  title="$1"
  gh api repos/{owner}/{repo}/milestones -f title="$title" --jq '.number' \
    && echo "Milestone created: $title"
}

cmd_create_issue() {
  title="$1"; body="$2"; epic="${3:-}"
  if [ -n "$epic" ]; then
    gh issue create --title "$title" --body "$body" --label "state:backlog" --milestone "$epic"
  else
    gh issue create --title "$title" --body "$body" --label "state:backlog"
  fi
}

# Move an issue between stages: drop every state:* label, add the target one.
cmd_move() {
  issue="$1"; target="$2"
  for s in $STATES; do gh issue edit "$issue" --remove-label "state:$s" >/dev/null 2>&1 || true; done
  gh issue edit "$issue" --add-label "state:$target"
  echo "Issue #$issue -> state:$target"
}

cmd_comment() {
  issue="$1"; shift; gh issue comment "$issue" --body "$*"
}

# Ask the client: comment + needs-client-input label.
cmd_ask_client() {
  issue="$1"; shift
  gh issue comment "$issue" --body "Question for the client: $*"
  gh issue edit "$issue" --add-label "needs-client-input"
  echo "Question added to issue #$issue."
}

# Open a PR for the current (pushed) branch, linking the task Issue.
cmd_open_pr() {
  issue="$1"; title="$2"; body="${3:-Implements task #$issue.}"
  gh pr create --title "$title" --body "$body

Closes #$issue"
}

# Post a code review on a PR (lens findings as a review comment).
cmd_review_pr() {
  pr="$1"; shift; gh pr review "$pr" --comment --body "$*"
}

# Merge a PR — only after the client approved (gate approve-merge). Squash + delete branch.
cmd_merge_pr() {
  pr="$1"; gh pr merge "$pr" --squash --delete-branch
}

case "${1:-}" in
  init)         cmd_init ;;
  create-epic)  shift; cmd_create_epic "$@" ;;
  create-issue) shift; cmd_create_issue "$@" ;;
  move)         shift; cmd_move "$@" ;;
  comment)      shift; cmd_comment "$@" ;;
  ask-client)   shift; cmd_ask_client "$@" ;;
  open-pr)      shift; cmd_open_pr "$@" ;;
  review-pr)    shift; cmd_review_pr "$@" ;;
  merge-pr)     shift; cmd_merge_pr "$@" ;;
  *) echo "Unknown command. See header." >&2; exit 1 ;;
esac
