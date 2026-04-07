# Sprint Contract: gemma-pl-core-ten--dependency-build-order

## Objective
Compute dependency build order

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/gemma-pl-core-ten--dependency-build-order.yaml`.
- Outputs: an implementation that satisfies the sprint objective and survives Sage review.
- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.
- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.
- Context budget: requested 12288, effective 11776, model max 16384; 120000 / 120000 tokens remaining for the sprint budget.
- Non-goals: do not rewrite unrelated Heron subsystems while executing this unit.

## Acceptance Criteria
- Move the sprint from `acceptance` round 8 toward a verifiable completion state.
- Preserve compatibility with the current starter roster: The Architect, The Pragmatist, The Maverick.
- Respect carried-forward notes and references from the prior sprint chain.

## Sage Grading Weights
- Quality: 0.35
- Originality: 0.15
- Craft: 0.25
- Functionality: 0.25

## Reference Guidelines
- Persona: lead with The Architect.
- Domain docs: .heron/personas/, .heron/ROSTER.md, Heron_Design_Documentation.md
- Existing code: .heron/tools/heron.js, tui/, playwright_mcp_server/

## Verification Plan
- Type checker: `npm run heron:typecheck`
- Linter: not configured; rely on typecheck and targeted review
- Runtime checks: `npm run heron:doctor`
- Playwright MCP checks: use the Sage server where browser validation is relevant

## Retrospective Hooks
- What should be captured if this sprint wins: Swarm candidate: persona=The Maverick phase=mvp phase_index=3 round=2 review=pass weighted=97.6 mode=code critic=skipped
- What failure modes should be remembered if it loses: Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=2 review=pass weighted=97.6 mode=code critic=skipped

## Carry Forward Notes
- Swarm candidate: persona=The Maverick phase=mvp phase_index=3 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=3 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=3 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=3 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=3 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=3 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=3 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Paper Lantern kickoff: *Paper Lantern explored 118 unique papers.* Based on eight recent papers, there are five main families of techniques for figuring out the order in which inter‑dependent JavaScript build tasks should run. 1) Incremental topological sorting keeps a live ordering of a changing dependency graph and can even handle temporar
- Project benchmark: gemma-pl-core-ten
- Task slug: dependency-build-order
- Task tags: algorithm, graph, ordering, validation
- Task packet: .heron/tasks/packets/generated/gemma-pl-core-ten--dependency-build-order.json
- Task workspace mode: vacuum
- Target file: .heron/benchmarks/live_tasks/dependency-build-order/solution.cjs
- Verification command: node .heron/benchmarks/live_tasks/dependency-build-order/test.cjs
- Integration contract: Preserve the buildDependencyOrder(nodes, edges) API and return a valid ordered node list.
- Medium benchmark objective: Compute a stable dependency order for build steps from nodes and edges while rejecting unknown nodes and cycles clearly.
