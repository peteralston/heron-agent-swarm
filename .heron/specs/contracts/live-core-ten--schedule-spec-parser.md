# Sprint Contract: live-core-ten--schedule-spec-parser

## Objective
Parse schedule specs into normalized schedule entries

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/live-core-ten--schedule-spec-parser.yaml`.
- Outputs: an implementation that satisfies the sprint objective and survives Sage review.
- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.
- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.
- Context budget: requested 24576, effective 24064, model max 65536; 120000 / 120000 tokens remaining for the sprint budget.
- Non-goals: do not rewrite unrelated Heron subsystems while executing this unit.

## Acceptance Criteria
- Move the sprint from `acceptance` round 5 toward a verifiable completion state.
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
- What should be captured if this sprint wins: Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=er weighted=0 mode=workspace critic=skipped
- What failure modes should be remembered if it loses: Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=1 review=er weighted=0 mode=workspace critic=skipped

## Carry Forward Notes
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=er weighted=0 mode=workspace critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=1 review=er weighted=0 mode=workspace critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=2 review=er weighted=0 mode=workspace critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=2 review=er weighted=0 mode=workspace critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=1 review=er weighted=0 mode=workspace critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=1 review=er weighted=0 mode=workspace critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=2 review=er weighted=0 mode=workspace critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=2 review=pass weighted=96.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=1 review=er weighted=0 mode=workspace critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=1 review=fail weighted=45.3 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Project benchmark: live-core-ten
- Task slug: schedule-spec-parser
- Task tags: parser, structure, validation, modularity
- Task packet: .heron/tasks/packets/generated/live-core-ten--schedule-spec-parser.json
- Task workspace mode: vacuum
- Target file: .heron/benchmarks/live_tasks/schedule-spec-parser/solution.cjs
- Verification command: node .heron/benchmarks/live_tasks/schedule-spec-parser/test.cjs
- Integration contract: Preserve the parseScheduleSpec(spec) API and its normalized array return shape.
- Medium benchmark objective: Parse schedule specs like mon-fri@09:00-17:00 into normalized { days, start, end } objects, expanding day ranges and rejecting invalid days and time ranges.
