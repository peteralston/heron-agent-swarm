# Sprint Contract: gemma-pl-core-ten--grid-shortest-path

## Objective
Find the shortest path through a blocked grid

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/gemma-pl-core-ten--grid-shortest-path.yaml`.
- Outputs: an implementation that satisfies the sprint objective and survives Sage review.
- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.
- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.
- Context budget: requested 12288, effective 11776, model max 16384; 120000 / 120000 tokens remaining for the sprint budget.
- Non-goals: do not rewrite unrelated Heron subsystems while executing this unit.

## Acceptance Criteria
- Move the sprint from `acceptance` round 8 toward a verifiable completion state.
- Preserve compatibility with the current starter roster: The Pragmatist, The Architect, The Maverick.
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
- What should be captured if this sprint wins: Swarm recovered: persona=The Architect phase=mvp phase_index=3 round=2 review=pass weighted=97.6
- What failure modes should be remembered if it loses: Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=2 review=pass weighted=97.6 mode=code critic=skipped

## Carry Forward Notes
- Swarm recovered: persona=The Architect phase=mvp phase_index=3 round=2 review=pass weighted=97.6
- Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=2 review=pass weighted=94.1 mode=code critic=skipped
- Swarm recovered: persona=The Maverick phase=mvp phase_index=3 round=2 review=pass weighted=97.6
- Swarm candidate: persona=The Maverick phase=mvp phase_index=3 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm recovered: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=pass weighted=97.6
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=3 review=pass weighted=94.1 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=3 review=pass weighted=97.6 mode=code critic=skipped
- Swarm recovered: persona=The Maverick phase=mvp phase_index=2 round=3 review=pass weighted=97.6
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=3 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=2 review=pass weighted=94.1 mode=code critic=skipped
- Swarm recovered: persona=The Maverick phase=mvp phase_index=2 round=2 review=pass weighted=97.6
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm recovered: persona=The Pragmatist phase=mvp phase_index=2 round=2 review=pass weighted=97.6
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=1 review=pass weighted=95.9 mode=code critic=skipped
- Swarm recovered: persona=The Maverick phase=mvp phase_index=2 round=1 review=pass weighted=97.6
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=3 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=3 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=3 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=2 review=pass weighted=95.9 mode=code critic=skipped
- Swarm recovered: persona=The Architect phase=mvp phase_index=1 round=2 review=pass weighted=97.6
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm recovered: persona=The Pragmatist phase=mvp phase_index=1 round=2 review=pass weighted=97.6
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm recovered: persona=The Maverick phase=mvp phase_index=1 round=1 review=pass weighted=97.6
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm recovered: persona=The Architect phase=mvp phase_index=1 round=1 review=pass weighted=97.6
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Paper Lantern kickoff: *Paper Lantern explored 97 unique papers.* Based on 16 papers, the research on grid‑based pathfinding falls into a handful of clear families. One family focuses on pruning the search space by jumping over unnecessary cells (Jump Point Search and its variants). Another family reduces work by looking at the map at coarse
- Project benchmark: gemma-pl-core-ten
- Task slug: grid-shortest-path
- Task tags: algorithm, graph, grid, boundary
- Task packet: .heron/tasks/packets/generated/gemma-pl-core-ten--grid-shortest-path.json
- Task workspace mode: vacuum
- Target file: .heron/benchmarks/live_tasks/grid-shortest-path/solution.cjs
- Verification command: node .heron/benchmarks/live_tasks/grid-shortest-path/test.cjs
- Integration contract: Preserve the shortestPathLength(grid) API and return a numeric path length.
- Medium benchmark objective: Return the shortest path length from top-left to bottom-right in a blocked grid, handling blocked starts, single-row cases, and unreachable layouts correctly.
