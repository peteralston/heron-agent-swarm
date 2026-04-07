# Lessons Learned Retrospectives

## R-001: Keep Sprint Contracts Narrow
- Wide contracts produce bloated context and weaker verification.
- Break implementation work into small units with explicit acceptance checks.

## R-002: Make The Judge Concrete
- The Sage is only useful when it can run real checks instead of taste-only reviews.
- Prefer browser automation, linting, and type checking over subjective claims.

## R-003: Visibility Changes Behavior
- Operators steer swarms better when they can see budget, rounds, and the current philosophical leader in one place.
- The TUI should show both status and rationale, not just activity.

## R-2026-03-27: sample-project-brief-sprint
- Winner: The Minimalist.
- Closure state: status=completed, round=1, checks=lint=pending, typecheck=pending, playwright=pass.
- Carry forward: Definition of done: The workspace contains runnable scaffolding for Heron configuration, personas, sprint templates, a TUI dashboard, and a Sage MCP server. | The contracts between the files are clear enough to extend into a real harness.
- Retrospective: .heron/retrospectives/memos/sample-project-brief-sprint.md

## R-2026-04-01: live-core-ten markdown-heading-index
- Winner: none (hidden Sage fail 89.4 despite runnable code in the final round).
- Closure state: status=completed, round=6, sage=fail.
- Carry forward: remember that parser tasks may fail hidden acceptance if code-block filtering is even slightly off; we recorded the Architect failure with hints about fenced blocks, slug dedup, and dedup numbering so the next run can reuse that knowledge.
- Retrospective: future versions should surface this error as part of the project-end postmortem and auto-append the memory bullet to persona prompts when the final tasks fail.

## R-2026-04-06: gemma-pl-core-ten markdown-heading-index
- Public benchmark gap: the visible test only covered triple-backtick fences, while hidden acceptance also expected fenced-block robustness beyond that narrow case.
- Controller bug: tied top candidates were kept by first-seen score only, so a later cleaner candidate could lose to an earlier artifact with the same weighted total and the wrong workspace could be synced back to root.
- Long-term fix: benchmark tests now include `~~~` fenced-block coverage, and winner sync now re-reviews the synced root artifact and prefers later equal-score candidates when the root result does not match the chosen workspace review.
- Carry forward: for parser tasks, treat equal top scores as requiring artifact verification before final sync, and promote benchmark hidden-failure lessons into the public task contract when the edge case is stable and important.
