# Persona Benchmark Packs

These packs operationalize the persona behavior catalog into concrete, runnable benchmark sets.

Each pack is scoped to one persona and split into:

- `mvp`: first-pass implementation tasks
- `polish`: incumbent-improvement tasks
- `negative`: tasks where the persona should avoid overreach

## Initial Packs

- `formalist_core.json`
- `operator_core.json`
- `minimalist_core.json`
- `architect_core.json`
- `pragmatist_core.json`
- `maverick_core.json`
- `empathetic_core.json`

## Pack Rules

- Prefer tasks that already exist under `.heron/benchmarks/tasks/`
- Prefer verification commands that are already runnable in this repo
- Include at least one negative case per persona
- Keep `mvp` and `polish` separate

## Intended Workflow

1. Pick one persona.
2. Run the pack's `mvp` cases to tune the persona's MVP overlay.
3. Run the pack's `polish` and `negative` cases to tune the persona's polish overlay.
4. Promote prompt changes only if positive cases improve and negative cases do not regress.
5. Update roster evidence (`benchmark_fit`, `preferred_modes`, `benchmark_priority`) based on repeated results, not single runs.
