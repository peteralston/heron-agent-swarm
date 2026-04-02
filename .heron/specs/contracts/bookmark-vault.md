# Sprint Contract: bookmark-vault

## Objective
Create a local-first, terminal-centric bookmark manager that prioritizes privacy through encryption and accessibility through a Model Context Protocol (MCP) server.

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/bookmark-vault.yaml`.
- Outputs: an implementation that satisfies the sprint objective and survives Sage review.
- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.
- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.
- Context budget: requested 65536, effective 64000, model max 262144; 120000 / 120000 tokens remaining for the sprint budget.
- Non-goals: do not rewrite unrelated Heron subsystems while executing this unit.

## Acceptance Criteria
- Move the sprint from `acceptance` round 1 toward a verifiable completion state.
- Preserve compatibility with the current starter roster: The Minimalist, The Architect, The Pragmatist, The Maverick, The Empath, The Operator.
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
- What should be captured if this sprint wins: Manager summary: 7[1G[2K[38;5;12m⠋ 🦀 Thinking...[0m8 [38;5;245m╭─ [1;36mread_file[0;38;5;245m ─╮[0m [38;5;245m│[0m [2m📄 Reading /home/pete/heron/.heron/sprints/active/bookmark-vault.yaml…[0m [38;5;245m╰─────────────────╯[0m [38;5;15m[1m[0m[38;5;15m[1m[[0m[38;5;15m[1m1;3
- What failure modes should be remembered if it loses: Swarm candidate: persona=The Operator phase=mvp phase_index=1 round=1 review=ev weighted=0 mode=workspace critic=skipped

## Carry Forward Notes
- Manager summary: 7[1G[2K[38;5;12m⠋ 🦀 Thinking...[0m8 [38;5;245m╭─ [1;36mread_file[0;38;5;245m ─╮[0m [38;5;245m│[0m [2m📄 Reading /home/pete/heron/.heron/sprints/active/bookmark-vault.yaml…[0m [38;5;245m╰─────────────────╯[0m [38;5;15m[1m[0m[38;5;15m[1m[[0m[38;5;15m[1m1;3
- Swarm candidate: persona=The Operator phase=mvp phase_index=1 round=1 review=ev weighted=0 mode=workspace critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=1 review=ev weighted=0 mode=workspace critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=1 review=ev weighted=0 mode=workspace critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=1 review=ev weighted=0 mode=workspace critic=skipped
- Swarm candidate: persona=The Operator phase=mvp phase_index=1 round=1 review=fail weighted=45.8 mode=workspace critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=1 review=fail weighted=45.8 mode=workspace critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=1 review=fail weighted=45.8 mode=workspace critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=1 review=fail weighted=45.8 mode=workspace critic=skipped
- Definition of done: Meet the sprint contract and satisfy the Sage gate.
- Integration specifics: No integration constraints recorded.
- Memory recall: No prior memory recall captured.
- Source brief: .heron/specs/briefs/bookmark-vault.md
