# Sprint Contract: sample-project-brief-sprint-v2

## Objective
Stand up a local Heron swarm scaffold that can orchestrate spec-driven sprints, expose real-time TUI visibility, and provide Sage QA hooks through Playwright MCP. - follow-on

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/sample-project-brief-sprint-v2.yaml`.
- Outputs: an implementation that satisfies the sprint objective and survives Sage review.
- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.
- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.
- Context budget: requested 24576, effective 24064, model max 65536; 120000 / 120000 tokens remaining for the sprint budget.
- Non-goals: do not rewrite unrelated Heron subsystems while executing this unit.

## Acceptance Criteria
- Move the sprint from `acceptance` round 9 toward a verifiable completion state.
- Preserve compatibility with the current starter roster: The Minimalist, The Architect, The Pragmatist, The Maverick, The Empathetic.
- Respect carried-forward notes and references from the prior sprint chain.

## Sage Grading Weights
- Quality: 0.35
- Originality: 0.15
- Craft: 0.25
- Functionality: 0.25

## Reference Guidelines
- Persona: lead with The Minimalist, The Architect.
- Domain docs: .heron/personas/, .heron/ROSTER.md, Heron_Design_Documentation.md
- Existing code: .heron/tools/heron.js, tui/, playwright_mcp_server/

## Verification Plan
- Type checker: `npm run heron:typecheck`
- Linter: not configured; rely on typecheck and targeted review
- Runtime checks: `npm run heron:doctor`
- Playwright MCP checks: use the Sage server where browser validation is relevant

## Retrospective Hooks
- What should be captured if this sprint wins: Carry forward: Definition of done: The workspace contains runnable scaffolding for Heron configuration, personas, sprint templates, a TUI dashboard, and a Sage MCP server. | The contracts between the files are clear enough to extend into a real harness.
- What failure modes should be remembered if it loses: Carry forward: Integration specifics: No integration constraints recorded.

## Carry Forward Notes
- Previous winner: The Minimalist
- Inherited from: sample-project-brief-sprint
- Swarm phase completion: phase=mvp phase_index=3 round=3 reason=round-cap
- Swarm phase completion: phase=mvp phase_index=2 round=3 reason=round-cap
- Swarm phase completion: phase=mvp phase_index=1 round=3 reason=round-cap
- Integration contract: Preserve the existing Heron CLI entrypoints while adding task-packet support.
- Verification command: npm run heron:verify
- Target file: .heron/tools/heron.js
- Task workspace mode: vacuum
- Task packet: .heron/tasks/packets/heron-swarm-task-bricks.json
- Swarm candidate summary: The Architect I need to explore the current workspace structure to understand what's already in place before implementing any changes for this Heron sprint. I'll explore the current workspace structure to understand what's already in place for this Heron sprint.
- Swarm candidate: phase=polish phase_index=1 round=1 persona=The Architect review=pass weighted=97.5 mode=workspace session=../../../tmp/heron-candidates/sample-project-brief-sprint-v2/polish-1/the-architect/workspace/.heron/pi_sessions/2026-03-29T00-30-22-914Z_15f99a8f-9e0a-47c5-b2f1-047b811a29d9.jsonl
- Swarm candidate summary: The Minimalist I need to explore the current workspace structure to understand what's already in place before implementing any changes for this Heron sprint. I'll explore the current workspace to understand what's already in place for this Heron sprint follow-on.
- Swarm candidate: phase=polish phase_index=1 round=1 persona=The Minimalist review=pass weighted=97.5 mode=workspace session=../../../tmp/heron-candidates/sample-project-brief-sprint-v2/polish-1/the-minimalist/workspace/.heron/pi_sessions/2026-03-29T00-30-10-329Z_1452d73c-f184-41b3-a0c7-7ba0210465cf.jsonl
- Swarm phase winner: phase=mvp phase_index=1 persona=The Architect weighted=97.5 status=pass
- Swarm phase completion: phase=mvp phase_index=1 round=2 reason=round-cap
- Swarm candidate: phase=mvp phase_index=1 round=2 persona=The Architect review=pass weighted=97.5 mode=workspace session=../../../tmp/heron-candidates/sample-project-brief-sprint-v2/mvp-1/the-architect/workspace/.heron/pi_sessions/2026-03-29T00-29-45-174Z_9e57c437-64cf-4c73-8349-56abd26334b0.jsonl
- Swarm candidate summary: The Minimalist I need to explore the current workspace structure to understand what's already in place before implementing any changes. I'll explore the current workspace to understand what's already in place for this Heron sprint.
- Swarm candidate: phase=mvp phase_index=1 round=2 persona=The Minimalist review=pass weighted=97.5 mode=workspace session=../../../tmp/heron-candidates/sample-project-brief-sprint-v2/mvp-1/the-minimalist/workspace/.heron/pi_sessions/2026-03-29T00-29-28-577Z_8270af75-2b97-4df4-a467-0d080c5d1b0f.jsonl
- Swarm Sage summary: The Architect The Architect for sample-project-brief-sprint-v2 passed workspace verification doctor=pass typecheck=pass contract=present
- Swarm candidate summary: The Architect I need to explore the current workspace structure to understand what's already in place before implementing the sprint objective. I'll analyze the current workspace state and implement the sprint objective as The Architect. ## Phase 1: Understanding the Current State Let me first
- Swarm candidate: phase=mvp phase_index=1 round=1 persona=The Architect review=pass weighted=97.5 mode=workspace session=../../../tmp/heron-candidates/sample-project-brief-sprint-v2/mvp-1/the-architect/workspace/.heron/pi_sessions/2026-03-29T00-29-08-457Z_9b5126bc-dd61-41ad-a300-9b291c7e2a73.jsonl
- Swarm Sage summary: The Minimalist The Minimalist for sample-project-brief-sprint-v2 passed workspace verification doctor=pass typecheck=pass contract=present
- Swarm candidate: phase=mvp phase_index=1 round=1 persona=The Minimalist review=pass weighted=97.5 mode=workspace session=../../../tmp/heron-candidates/sample-project-brief-sprint-v2/mvp-1/the-minimalist/workspace/.heron/pi_sessions/2026-03-29T00-28-45-857Z_11a6159d-6379-439e-a311-002e303194f0.jsonl
- Carry forward: Definition of done: The workspace contains runnable scaffolding for Heron configuration, personas, sprint templates, a TUI dashboard, and a Sage MCP server. | The contracts between the files are clear enough to extend into a real harness.
- Carry forward: Integration specifics: No integration constraints recorded.
- Carry forward: Memory recall: No prior memory recall captured.
- Carry forward: Source brief: .heron/specs/briefs/sample-project-brief.md
- Retrospective reference: .heron/retrospectives/memos/sample-project-brief-sprint.md
