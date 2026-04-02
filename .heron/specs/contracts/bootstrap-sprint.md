# Sprint Contract: bootstrap-sprint

## Objective
Bootstrap the Heron local scaffold

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/bootstrap-sprint.yaml`.
- Outputs: an implementation that satisfies the sprint objective and survives Sage review.
- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.
- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.
- Context budget: requested 65536, effective 64000, model max 262144; 158766 / 240000 tokens remaining for the sprint budget.
- Non-goals: do not rewrite unrelated Heron subsystems while executing this unit.

## Acceptance Criteria
- Move the sprint from `acceptance` round 2 toward a verifiable completion state.
- Preserve compatibility with the current starter roster: The Architect, The Pragmatist, The Minimalist, The Empathetic, The Formalist, The Maverick.
- Respect carried-forward notes and references from the prior sprint chain.

## Sage Grading Weights
- Quality: 0.35
- Originality: 0.15
- Craft: 0.25
- Functionality: 0.25

## Reference Guidelines
- Persona: lead with The Architect, The Pragmatist.
- Domain docs: .heron/personas/, .heron/ROSTER.md, Heron_Design_Documentation.md
- Existing code: .heron/tools/heron.js, tui/, playwright_mcp_server/

## Verification Plan
- Type checker: `npm run heron:typecheck`
- Linter: not configured; rely on typecheck and targeted review
- Runtime checks: `npm run heron:doctor`
- Playwright MCP checks: use the Sage server where browser validation is relevant

## Retrospective Hooks
- What should be captured if this sprint wins: Keep the runtime contracts file-backed and easy to inspect.
- What failure modes should be remembered if it loses: Prefer scaffolding that can evolve into real orchestration rather than a throwaway demo.

## Carry Forward Notes
- Keep the runtime contracts file-backed and easy to inspect.
- Prefer scaffolding that can evolve into real orchestration rather than a throwaway demo.
