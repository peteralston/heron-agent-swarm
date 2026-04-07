# Sprint Contract: gemma-pl-core-ten--retry-plan-builder

## Objective
Build bounded retry plans

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/gemma-pl-core-ten--retry-plan-builder.yaml`.
- Outputs: an implementation that satisfies the sprint objective and survives Sage review.
- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.
- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.
- Context budget: requested 12288, effective 11776, model max 16384; 120000 / 120000 tokens remaining for the sprint budget.
- Non-goals: do not rewrite unrelated Heron subsystems while executing this unit.

## Acceptance Criteria
- Move the sprint from `acceptance` round 5 toward a verifiable completion state.
- Preserve compatibility with the current starter roster: The Operator, The Pragmatist, The Architect.
- Respect carried-forward notes and references from the prior sprint chain.

## Sage Grading Weights
- Quality: 0.35
- Originality: 0.15
- Craft: 0.25
- Functionality: 0.25

## Reference Guidelines
- Persona: lead with The Operator.
- Domain docs: .heron/personas/, .heron/ROSTER.md, Heron_Design_Documentation.md
- Existing code: .heron/tools/heron.js, tui/, playwright_mcp_server/

## Verification Plan
- Type checker: `npm run heron:typecheck`
- Linter: not configured; rely on typecheck and targeted review
- Runtime checks: `npm run heron:doctor`
- Playwright MCP checks: use the Sage server where browser validation is relevant

## Retrospective Hooks
- What should be captured if this sprint wins: Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- What failure modes should be remembered if it loses: Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped

## Carry Forward Notes
- Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Operator phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Operator phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Paper Lantern repair: persona=The Architect phase=mvp phase_index=2 round=1 hint=*Paper Lantern explored 118 unique papers.* Based on 20 papers, the research landscape for fixing generated JavaScript code clusters around six main ideas. First, some works stop the model from going down a bad path by checking the code as it is written and rolling back when a syntax or type error appears (ROCODE). Sec
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=1 review=fail weighted=68 mode=code critic=skipped
- Swarm candidate: persona=The Operator phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=2 review=pass weighted=94.1 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Operator phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Paper Lantern repair: persona=The Architect phase=mvp phase_index=1 round=1 hint=*Paper Lantern explored 118 unique papers.* Based on 20 papers, the research landscape for fixing generated JavaScript code clusters around six main ideas. First, some works stop the model from going down a bad path by checking the code as it is written and rolling back when a syntax or type error appears (ROCODE). Sec
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=1 review=fail weighted=64.5 mode=code critic=skipped
- Paper Lantern repair: persona=The Operator phase=mvp phase_index=1 round=1 hint=*Paper Lantern explored 103 unique papers.* Based on 19 recent papers, the research on fixing generated code clusters around five broad ideas. First, many works loop a simple run‑test‑feedback cycle: generate code, execute it, feed the error back, and try again. Second, some systems split the job into specialized agent
- Swarm candidate: persona=The Operator phase=mvp phase_index=1 round=1 review=fail weighted=68 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=1 review=fail weighted=68 mode=code critic=skipped
- Paper Lantern kickoff: *Paper Lantern explored 116 unique papers.* Based on four recent papers, there are several distinct ways to make retry logic in a JavaScript/Node.js service more reliable and bounded. One family focuses on turning retries on or off based on live service metrics, essentially a smart circuit‑breaker that watches failure
- Project benchmark: gemma-pl-core-ten
- Task slug: retry-plan-builder
- Task tags: runtime, retry, policy, validation
- Task packet: .heron/tasks/packets/generated/gemma-pl-core-ten--retry-plan-builder.json
- Task workspace mode: vacuum
- Target file: .heron/benchmarks/live_tasks/retry-plan-builder/solution.cjs
- Verification command: node .heron/benchmarks/live_tasks/retry-plan-builder/test.cjs
- Integration contract: Preserve the buildRetryPlan(policy) API and its { attempts, schedule_ms, total_wait_ms } return shape.
- Medium benchmark objective: Build retry schedules from policy input using bounded exponential growth, preserving clarity around attempts, delays, and validation errors.
