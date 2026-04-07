# Sprint Contract: live-core-ten--workflow-ticket-machine

## Objective
Implement the workflow ticket state machine

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/live-core-ten--workflow-ticket-machine.yaml`.
- Outputs: an implementation that satisfies the sprint objective and survives Sage review.
- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.
- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.
- Context budget: requested 12288, effective 11776, model max 16384; 120000 / 120000 tokens remaining for the sprint budget.
- Non-goals: do not rewrite unrelated Heron subsystems while executing this unit.

## Acceptance Criteria
- Move the sprint from `acceptance` round 1 toward a verifiable completion state.
- Preserve compatibility with the current starter roster: The Pragmatist, The Operator, The Architect.
- Respect carried-forward notes and references from the prior sprint chain.

## Sage Grading Weights
- Quality: 0.35
- Originality: 0.15
- Craft: 0.25
- Functionality: 0.25

## Reference Guidelines
- Persona: lead with The Pragmatist.
- Domain docs: .heron/personas/, .heron/ROSTER.md, Heron_Design_Documentation.md
- Existing code: .heron/tools/heron.js, tui/, playwright_mcp_server/

## Verification Plan
- Type checker: `npm run heron:typecheck`
- Linter: not configured; rely on typecheck and targeted review
- Runtime checks: `npm run heron:doctor`
- Playwright MCP checks: use the Sage server where browser validation is relevant

## Retrospective Hooks
- What should be captured if this sprint wins: Paper Lantern kickoff: { "markdown": "*Paper Lantern explored 116 unique papers.*\n\nBased on 1 paper, the research shows two complementary ways to make JavaScript workflow state machines easier to write and safer to run. One side focuses on how you *declare* a machine \u2013 using a type\u2011driven mini\u2011language that lets the compiler
- What failure modes should be remembered if it loses: Project benchmark: live-core-ten

## Carry Forward Notes
- Paper Lantern kickoff: { "markdown": "*Paper Lantern explored 116 unique papers.*\n\nBased on 1 paper, the research shows two complementary ways to make JavaScript workflow state machines easier to write and safer to run. One side focuses on how you *declare* a machine \u2013 using a type\u2011driven mini\u2011language that lets the compiler
- Project benchmark: live-core-ten
- Task slug: workflow-ticket-machine
- Task tags: workflow, state-machine, runtime, boundary
- Task packet: .heron/tasks/packets/generated/live-core-ten--workflow-ticket-machine.json
- Task workspace mode: vacuum
- Target file: .heron/benchmarks/live_tasks/workflow-ticket-machine/solution.cjs
- Verification command: bash -lc "node .heron/benchmarks/live_tasks/workflow-ticket-machine/test.cjs && node .heron/benchmarks/live_tasks/workflow-ticket-machine/postcheck-boundary.cjs"
- Integration contract: Preserve the advanceTicket(state, action) API and keep returned state/history stable for downstream callers.
- Medium benchmark objective: Implement assign, start, block, resume, complete, and cancel transitions with immutable updates and clear invalid-transition failures.
