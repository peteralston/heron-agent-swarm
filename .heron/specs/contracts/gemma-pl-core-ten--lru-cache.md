# Sprint Contract: gemma-pl-core-ten--lru-cache

## Objective
Implement a stable LRU cache

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/gemma-pl-core-ten--lru-cache.yaml`.
- Outputs: an implementation that satisfies the sprint objective and survives Sage review.
- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.
- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.
- Context budget: requested 12288, effective 11776, model max 16384; 120000 / 120000 tokens remaining for the sprint budget.
- Non-goals: do not rewrite unrelated Heron subsystems while executing this unit.

## Acceptance Criteria
- Move the sprint from `acceptance` round 5 toward a verifiable completion state.
- Preserve compatibility with the current starter roster: The Maverick, The Pragmatist, The Architect.
- Respect carried-forward notes and references from the prior sprint chain.

## Sage Grading Weights
- Quality: 0.35
- Originality: 0.15
- Craft: 0.25
- Functionality: 0.25

## Reference Guidelines
- Persona: lead with The Maverick.
- Domain docs: .heron/personas/, .heron/ROSTER.md, Heron_Design_Documentation.md
- Existing code: .heron/tools/heron.js, tui/, playwright_mcp_server/

## Verification Plan
- Type checker: `npm run heron:typecheck`
- Linter: not configured; rely on typecheck and targeted review
- Runtime checks: `npm run heron:doctor`
- Playwright MCP checks: use the Sage server where browser validation is relevant

## Retrospective Hooks
- What should be captured if this sprint wins: Swarm recovered: persona=The Maverick phase=mvp phase_index=3 round=1 review=pass weighted=97.6
- What failure modes should be remembered if it loses: Swarm candidate: persona=The Maverick phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped

## Carry Forward Notes
- Swarm recovered: persona=The Maverick phase=mvp phase_index=3 round=1 review=pass weighted=97.6
- Swarm candidate: persona=The Maverick phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm recovered: persona=The Maverick phase=mvp phase_index=1 round=1 review=pass weighted=97.6
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Paper Lantern kickoff: *Paper Lantern explored 101 unique papers.* Based on 1 paper, the landscape of cache eviction strategies for JavaScript/Node.js can be grouped into four main families. The first is the classic single‑queue least‑recently‑used (LRU) approach, which evicts the oldest entry without considering size or cost. The second fam
- Project benchmark: gemma-pl-core-ten
- Task slug: lru-cache
- Task tags: algorithm, state, cache
- Task packet: .heron/tasks/packets/generated/gemma-pl-core-ten--lru-cache.json
- Task workspace mode: vacuum
- Target file: .heron/benchmarks/live_tasks/lru-cache/solution.cjs
- Verification command: node .heron/benchmarks/live_tasks/lru-cache/test.cjs
- Integration contract: Preserve the LRUCache class API with constructor(capacity), get(key), and put(key, value).
- Medium benchmark objective: Implement get and put with correct least-recent eviction and recency updates on both gets and overwrites.
