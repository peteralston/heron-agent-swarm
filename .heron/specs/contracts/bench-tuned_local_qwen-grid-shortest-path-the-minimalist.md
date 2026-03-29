# Sprint Contract: bench-tuned_local_qwen-grid-shortest-path-the-minimalist

## Objective
Implement shortestPathLength in .heron/benchmarks/tasks/grid-shortest-path/solution.cjs using shortest-path search over blocked cells.

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/bench-tuned_local_qwen-grid-shortest-path-the-minimalist.yaml`.
- Outputs: an implementation that satisfies the sprint objective and survives Sage review.
- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.
- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.
- Context budget: requested 24576, effective 23552, model max 131072; 60000 / 60000 tokens remaining for the sprint budget.
- Non-goals: do not rewrite unrelated Heron subsystems while executing this unit.

## Acceptance Criteria
- Move the sprint from `acceptance` round 1 toward a verifiable completion state.
- Preserve compatibility with the current starter roster: The Minimalist.
- Respect carried-forward notes and references from the prior sprint chain.

## Sage Grading Weights
- Quality: 0.35
- Originality: 0.15
- Craft: 0.25
- Functionality: 0.25

## Reference Guidelines
- Persona: lead with The Minimalist.
- Domain docs: .heron/personas/, .heron/ROSTER.md, Heron_Design_Documentation.md
- Existing code: .heron/tools/heron.js, tui/, playwright_mcp_server/

## Verification Plan
- Type checker: `npm run heron:typecheck`
- Linter: not configured; rely on typecheck and targeted review
- Runtime checks: `npm run heron:doctor`
- Playwright MCP checks: use the Sage server where browser validation is relevant

## Retrospective Hooks
- What should be captured if this sprint wins: Target file: .heron/benchmarks/tasks/grid-shortest-path/solution.cjs
- What failure modes should be remembered if it loses: Verification command: node .heron/benchmarks/tasks/grid-shortest-path/test.cjs

## Carry Forward Notes
- Target file: .heron/benchmarks/tasks/grid-shortest-path/solution.cjs
- Verification command: node .heron/benchmarks/tasks/grid-shortest-path/test.cjs
- Execute all edits in a single pass without stopping for user feedback.
- Make reasonable assumptions locally and finish with a working solution.
