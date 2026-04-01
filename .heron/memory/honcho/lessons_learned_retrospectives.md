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
