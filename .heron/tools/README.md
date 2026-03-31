# Heron Tools

This is the current operator-facing CLI layer for the evolved Heron system.

## Daily Commands

```bash
./heron help
./heron /status
./heron sprint show
./heron auth status
./heron models roles
./heron context status
./heron reasoning status
./heron concurrency status
./heron shell-snippet
```

Repository checks:

```bash
npm run heron:doctor
npm run heron:verify
```

## Runtime Commands

```bash
./heron run manager
./heron run swarm sample-project-brief-sprint-v2
./heron run sage
./heron run bot "The Pragmatist" sample-project-brief-sprint-v2
```

Current runtime shape:

- `manager` uses the flagship alias and can authenticate via API key or OAuth token store
- `bot` and `swarm` primarily target local OpenAI-compatible models through `pi`
- `sage` uses the current `playwright_mcp_server` runtime even though Sage now handles much more than browser work

## Models, Auth, Context

```bash
./heron models list
./heron models show qwen-bot-local
./heron models roles
./heron auth use-hermes
./heron auth use-openclaw
./heron auth use-api-key
./heron context status
./heron context set-role manager 48000
./heron reasoning set-thinking sage xhigh
./heron reasoning set-temperature swarm-default 0.2
./heron concurrency set-bots 2
./heron concurrency set-max-sessions 4
```

Model aliases are defined in [`.heron/models.yaml`](../models.yaml). Runtime resolution currently supports:

- local OpenAI-compatible endpoints for Qwen swarm and Sage roles
- OpenAI flagship access through OAuth token-store or API-key auth
- project-local `.pi/models.json` materialization for custom endpoint aliases

## Sprint And Task Commands

```bash
./heron sprint list
./heron sprint show
./heron sprint activate sample-project-brief-sprint-v2
./heron task list
./heron task show heron-swarm-task-bricks
./heron task attach .heron/tasks/packets/heron-swarm-task-bricks.json sample-project-brief-sprint-v2
./heron task show-project .heron/benchmarks/projects/medium-foundation.json
./heron task benchmark-project .heron/benchmarks/projects/medium-foundation.json
```

Task packets are now the preferred execution unit. When present, Heron stages a vacuum workspace for the task instead of copying the broad repo.

Medium benchmark projects are the current integration bridge between isolated persona tuning and real multi-task Heron execution.

## Benchmark Commands

```bash
npm run heron:benchmark -- "The Minimalist"
npm run heron:benchmark -- --matrix "The Minimalist"
npm run heron:benchmark:endpoint -- --alias qwen-bot-local --concurrency 1,2,4,8
npm run heron:persona-pack -- operator_core
```

There are now three benchmark layers:

- direct exact-scoring task benchmarks
- architecture-level swarm matrix benchmarks
- persona-pack benchmarks split into `mvp`, `polish`, and `negative`

Persona-pack runs now:

- use direct file editing in isolated workspaces
- retrieve persona and Sage memories
- store distilled benchmark memories
- capture labeled training records into the local SQLite training store

## Roster Commands

```bash
./heron roster list
./heron roster start "The Maverick"
./heron roster bench "The Formalist"
./heron roster create "The Analyst" analyst "#8fd3ff" starter "evidence gathering and synthesis"
```

Roster state is backed by:

- `roster_status`
- `benchmark_fit`
- `preferred_modes`
- `benchmark_priority`
- `operator_note`

See [`.heron/ROSTER.md`](../ROSTER.md) for the current evidence-backed intent.

## Memory And Training

The CLI now feeds two long-term stores:

- Honcho-style role memory under [`.heron/memory/honcho`](../memory/honcho)
- a local training database at `.heron/memory/training/persona_training.sqlite`

The intended future workflow is:

1. benchmark and medium-project runs generate verified outcomes
2. successful combinations are stored with prompt, model, Sage, and timing metadata
3. those records are later exported into fine-tuning datasets for Qwen 3.5 27B and larger Nemotron harness work
