# Sprint Contract: live-core-ten--normalize-user-request

## Objective
Normalize create-user requests predictably

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/live-core-ten--normalize-user-request.yaml`.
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
- What should be captured if this sprint wins: Swarm recovered: persona=The Operator phase=mvp phase_index=1 round=1 review=pass weighted=96.6
- What failure modes should be remembered if it loses: Swarm candidate: persona=The Operator phase=mvp phase_index=1 round=1 review=pass weighted=96.6 mode=code critic=skipped

## Carry Forward Notes
- Swarm recovered: persona=The Operator phase=mvp phase_index=1 round=1 review=pass weighted=96.6
- Swarm candidate: persona=The Operator phase=mvp phase_index=1 round=1 review=pass weighted=96.6 mode=code critic=skipped
- Swarm recovered: persona=The Pragmatist phase=mvp phase_index=1 round=1 review=pass weighted=96.6
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=1 review=pass weighted=96.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=1 review=pass weighted=96.6 mode=code critic=skipped
- Paper Lantern kickoff: *Paper Lantern explored 114 unique papers.* Based on 1 paper, the research shows three ways to make JSON‑based user registration validation much faster in a Node.js service. First, the schema can be turned into a tiny program once and then run for every request, which cuts the work the validator does at runtime. Second
- Project benchmark: live-core-ten
- Task slug: normalize-user-request
- Task tags: validation, api, failure-handling, clarity
- Task packet: .heron/tasks/packets/generated/live-core-ten--normalize-user-request.json
- Task workspace mode: vacuum
- Target file: .heron/benchmarks/live_tasks/normalize-user-request/solution.cjs
- Verification command: bash -lc "node .heron/benchmarks/live_tasks/normalize-user-request/test.cjs && node .heron/benchmarks/live_tasks/normalize-user-request/postcheck-top-level.cjs"
- Integration contract: Preserve the public normalizeCreateUserRequest(input) API and the { ok, value, errors } result contract.
- Medium benchmark objective: Implement a predictable normalizer for create-user input that returns the documented { ok, value, errors } shape and rejects malformed top-level input cleanly.
