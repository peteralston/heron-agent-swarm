# Sprint Contract: gemma-pl-core-ten--markdown-heading-index

## Objective
Index markdown headings into a TOC map

## Technical Contract
- Inputs: active sprint state from `.heron/sprints/active/gemma-pl-core-ten--markdown-heading-index.yaml`.
- Outputs: an implementation that satisfies the sprint objective and survives Sage review.
- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.
- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.
- Context budget: requested 12288, effective 11776, model max 16384; 120000 / 120000 tokens remaining for the sprint budget.
- Non-goals: do not rewrite unrelated Heron subsystems while executing this unit.

## Acceptance Criteria
- Move the sprint from `acceptance` round 5 toward a verifiable completion state.
- Preserve compatibility with the current starter roster: The Architect, The Maverick, The Pragmatist.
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
- What should be captured if this sprint wins: Paper Lantern repair: persona=The Pragmatist phase=mvp phase_index=3 round=1 hint=*Paper Lantern explored 114 unique papers.* Based on 20 recent papers, solutions for fixing broken code‑generation pipelines fall into five broad families. The first family lets the same model iteratively improve its output by feeding back test results or execution traces (self‑debugging). The second family introduces
- What failure modes should be remembered if it loses: Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=fail weighted=43 mode=code critic=skipped

## Carry Forward Notes
- Paper Lantern repair: persona=The Pragmatist phase=mvp phase_index=3 round=1 hint=*Paper Lantern explored 114 unique papers.* Based on 20 recent papers, solutions for fixing broken code‑generation pipelines fall into five broad families. The first family lets the same model iteratively improve its output by feeding back test results or execution traces (self‑debugging). The second family introduces
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=3 round=1 review=fail weighted=43 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=3 round=1 review=fail weighted=89.4 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=3 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=2 review=fail weighted=43 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=2 review=fail weighted=89.4 mode=code critic=skipped
- Paper Lantern repair: persona=The Architect phase=mvp phase_index=2 round=1 hint=*Paper Lantern explored 104 unique papers.* Based on 8 papers, there are several distinct ways to turn semi‑structured markdown or PDF text into a hierarchical table of contents. Some methods start from a rough visual layout and then refine a tree using graph neural networks. Others insert headings one by one with a si
- Swarm candidate: persona=The Architect phase=mvp phase_index=2 round=1 review=fail weighted=89.4 mode=code critic=skipped
- Paper Lantern repair: persona=The Pragmatist phase=mvp phase_index=2 round=1 hint=*Paper Lantern explored 114 unique papers.* Based on 20 recent papers, solutions for fixing broken code‑generation pipelines fall into five broad families. The first family lets the same model iteratively improve its output by feeding back test results or execution traces (self‑debugging). The second family introduces
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=2 round=1 review=fail weighted=43 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=2 round=1 review=fail weighted=43 mode=code critic=skipped
- Paper Lantern repair: persona=The Pragmatist phase=mvp phase_index=1 round=2 hint=*Paper Lantern explored 114 unique papers.* Based on 20 recent papers, solutions for fixing broken code‑generation pipelines fall into five broad families. The first family lets the same model iteratively improve its output by feeding back test results or execution traces (self‑debugging). The second family introduces
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=2 review=fail weighted=43 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=2 review=pass weighted=95.9 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=2 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Architect phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Swarm candidate: persona=The Maverick phase=mvp phase_index=1 round=1 review=pass weighted=97.6 mode=code critic=skipped
- Paper Lantern repair: persona=The Pragmatist phase=mvp phase_index=1 round=1 hint=*Paper Lantern explored 114 unique papers.* Based on 20 recent papers, solutions for fixing broken code‑generation pipelines fall into five broad families. The first family lets the same model iteratively improve its output by feeding back test results or execution traces (self‑debugging). The second family introduces
- Swarm candidate: persona=The Pragmatist phase=mvp phase_index=1 round=1 review=fail weighted=43 mode=code critic=skipped
- Paper Lantern kickoff: *Paper Lantern explored 112 unique papers.* Based on 1 paper, the research on extracting hierarchical catalogs from plain text centers on three main technical ideas: a transition‑based incremental parser (TRACER), a simple line‑level classifier, and a token‑level sequence tagger. All three were evaluated on a publicly
- Project benchmark: gemma-pl-core-ten
- Task slug: markdown-heading-index
- Task tags: parser, markdown, normalization, structure
- Task packet: .heron/tasks/packets/generated/gemma-pl-core-ten--markdown-heading-index.json
- Task workspace mode: vacuum
- Target file: .heron/benchmarks/live_tasks/markdown-heading-index/solution.cjs
- Verification command: node .heron/benchmarks/live_tasks/markdown-heading-index/test.cjs
- Integration contract: Preserve the buildHeadingIndex(markdown) API and return an ordered heading array.
- Medium benchmark objective: Build an index of markdown headings with depth, heading text, and deduplicated slugs while ignoring fenced code blocks.
