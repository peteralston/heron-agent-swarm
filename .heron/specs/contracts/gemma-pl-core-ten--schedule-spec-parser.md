# Sprint Contract: gemma-pl-core-ten--schedule-spec-parser

## Objective
Parse schedule specs into normalized schedule entries

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/gemma-pl-core-ten--schedule-spec-parser.yaml`.
- Outputs: an implementation that satisfies the sprint objective and survives Sage review.
- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.
- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.
- Context budget: requested 12288, effective 11776, model max 16384; 120000 / 120000 tokens remaining for the sprint budget.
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
- What should be captured if this sprint wins: Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- What failure modes should be remembered if it loses: Swarm recovered: persona=The Architect phase=mvp phase_index=3 round=1 review=pass weighted=97.6

## Carry Forward Notes
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm recovered: persona=The Architect phase=mvp phase_index=3 round=1 review=pass weighted=97.6
- Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Paper Lantern repair: persona=The Maverick phase=mvp phase_index=3 round=1 hint=*Paper Lantern explored 118 unique papers.* Based on 20 papers, the research on fixing broken code generation falls into a handful of clear solution styles. Some work focuses on feeding the model better examples or retrieval results so it knows what a correct program looks like. Others keep the model’s output inside a
- Swarm candidate: persona=The Maverick phase=mvp phase_index=3 round=1 review=fail weighted=54.7 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=1 review=pass weighted=94.9 mode=code critic=skipped
- Swarm recovered: persona=The Architect phase=mvp phase_index=2 round=1 review=pass weighted=97.6
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=2 review=pass weighted=95.9 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=2 review=fail weighted=66.2 mode=code critic=skipped
- Paper Lantern repair: persona=The Pragmatist phase=mvp phase_index=1 round=1 hint=*Paper Lantern explored 120 unique papers.* Based on nine recent papers, there are five main ways to make a brittle JavaScript schedule‑parser more reliable. 1) **Grammar‑guided generation** lets a language model produce only syntactically valid DSL snippets by feeding it a tiny, task‑specific grammar and checking each
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=1 review=fail weighted=53 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=1 review=pass weighted=94.1 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=1 review=fail weighted=53 mode=code critic=skipped
- Paper Lantern kickoff: *Paper Lantern explored 118 unique papers.* Based on 8 papers, there are six main ways to turn free‑form time expressions into a clean, machine‑readable schedule. Some methods focus on filtering out irrelevant dates, some detect when a time is being ruled out, some translate the whole sentence into a formal language, s
- Project benchmark: gemma-pl-core-ten
- Task slug: schedule-spec-parser
- Task tags: parser, structure, validation, modularity
- Task packet: .heron/tasks/packets/generated/gemma-pl-core-ten--schedule-spec-parser.json
- Task workspace mode: vacuum
- Target file: .heron/benchmarks/live_tasks/schedule-spec-parser/solution.cjs
- Verification command: node .heron/benchmarks/live_tasks/schedule-spec-parser/test.cjs
- Integration contract: Preserve the parseScheduleSpec(spec) API and its normalized array return shape.
- Medium benchmark objective: Parse schedule specs like mon-fri@09:00-17:00 into normalized { days, start, end } objects, expanding day ranges and rejecting invalid days and time ranges.
