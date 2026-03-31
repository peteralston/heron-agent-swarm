# Honcho Memory Seed

This directory seeds the local memory layer expected by the Heron design.

Suggested collections:
- `lessons_learned_retrospectives.md`
- `performance_benchmarks.md`
- `peer_representations.md`
- `sage_benchmark_patterns.json`
- `personas/<persona>.json`

The current implementation stores human-readable markdown artifacts so the workflow is inspectable before a dedicated memory service is wired in.

Current additions:
- Persona-pack benchmark runs distill outcomes into role-scoped memory JSON under `personas/`.
- Sage benchmark summaries and repair targets are distilled into `sage_benchmark_patterns.json`.
- These memories are now retrieved back into later persona-pack prompts so Heron can compound lessons instead of re-learning from scratch each run.
- The sibling training store at `.heron/memory/training/persona_training.sqlite` captures prompt, model, verification, and Sage outcome data for future export into persona fine-tuning datasets.
