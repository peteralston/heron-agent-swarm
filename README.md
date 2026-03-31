# Heron

![Heron Pixel Art](./heron_pixelart.png)

![Heron Fistbump](./heron_fistbump.png)

Heron is a local multi-agent coding system built around task decomposition, evidence-based persona routing, isolated task workspaces, and a cheap-data flywheel for future persona fine-tuning.

The design started from [`Heron_Design_Documentation.md`](./Heron_Design_Documentation.md), but the codebase has now evolved into a more concrete operating model:

- `Heron` plans, decomposes work, chooses personas, and escalates only when needed.
- `Sage` grades outputs with objective checks, hidden acceptance probes, and workspace review.
- `Critic` is the future taste/polish reviewer for user-facing work.
- `Swarm` personas execute coding tasks in isolated vacuum workspaces instead of the full repo.

## Current System

The current core flow is:

1. Heron decomposes a project or benchmark into task packets.
2. Each task packet defines edit scope, references, acceptance checks, and verification commands.
3. Candidate personas run in isolated workspaces and edit files directly with `pi`.
4. Sage grades each candidate workspace.
5. Heron records the winner, distills memories, and stores benchmark/training data for later reuse.

This means the system no longer depends on large prompt-heavy “describe your answer” handoffs for most benchmark work. The preferred path is direct file editing plus deterministic verification.

## What Exists Today

- Evidence-backed roster management with `starter` and `bench` personas
- Separate `mvp` and `polish` behavior overlays for the same persona
- Vacuum task-packet execution for benchmark and swarm tasks
- Medium benchmark-project decomposition into multiple task-brick sprints
- Persona memory and Sage memory distilled from benchmark outcomes
- Training-data capture for successful prompt/persona/task combinations
- Local Qwen execution through OpenAI-compatible endpoints
- Flagship manager execution through `pi` with OpenAI OAuth token-store support

## Operator Surface

Primary entrypoint:

```bash
./heron help
./heron /status
./heron shell-snippet
```

Useful commands:

```bash
./heron auth status
./heron models list
./heron models roles
./heron context status
./heron reasoning status
./heron concurrency status
./heron sprint show
./heron task show-project .heron/benchmarks/projects/medium-foundation.json
./heron task benchmark-project .heron/benchmarks/projects/medium-foundation.json
./heron run manager
./heron run swarm sample-project-brief-sprint-v2

npm run heron:doctor
npm run heron:verify
npm run heron:tui
npm run heron:sage
```

The CLI still exposes the lower-level sprint, roster, model, auth, context, and contract commands documented in [`.heron/tools/README.md`](./.heron/tools/README.md).

## Models And Auth

Model aliases live in [`.heron/models.yaml`](./.heron/models.yaml). Each alias can carry:

- provider and raw model id
- endpoint or location
- credential strategy
- context limits
- estimated VRAM footprint
- runtime class

Current intended roles:

- `openai-flagship`: Heron manager and rare escalation path
- `qwen-bot-local`: local swarm persona model
- `qwen-judge-local`: local Sage model
- future larger harness path: Nemotron 122B

Flagship auth supports:

- `OPENAI_API_KEY`
- Hermes/OpenClaw-style OAuth token stores at `~/.hermes/auth.json` and `~/.openclaw/openclaw.json`

Use:

```bash
./heron auth status
./heron auth use-hermes
./heron auth use-openclaw
./heron auth use-api-key
```

## Task Packets And Medium Benchmark Projects

Task packets are the core execution unit. They define:

- target files
- allowed edit scope
- reference files
- verification commands
- integration expectations
- phase hints such as MVP vs polish usage

Use:

```bash
./heron task list
./heron task show heron-swarm-task-bricks
./heron task attach .heron/tasks/packets/heron-swarm-task-bricks.json sample-project-brief-sprint-v2
./heron task show-project .heron/benchmarks/projects/medium-foundation.json
./heron task benchmark-project .heron/benchmarks/projects/medium-foundation.json
```

The seeded medium benchmark project at [`.heron/benchmarks/projects/medium-foundation.json`](./.heron/benchmarks/projects/medium-foundation.json) is the current bridge between isolated persona tuning and full multi-task Heron execution.

## Evidence-Based Roster

Heron no longer treats every persona as equivalent. The active roster is now evidence-backed:

- `The Pragmatist`: strong MVP/polish generalist
- `The Architect`: good for structure-sensitive MVP work
- `The Maverick`: useful exploratory persona on selected task families
- `The Empathetic`: polish and caller-facing clarity specialist
- `The Minimalist`: narrow incumbent-preserving polish specialist
- `The Operator`: runtime/failure-handling persona
- `The Formalist`: currently benched after weaker comparative evidence

See [`.heron/ROSTER.md`](./.heron/ROSTER.md) for the current roster policy.

## Benchmarking And Persona Packs

There are now two benchmark layers:

- direct task benchmarks under [`.heron/benchmarks/tasks`](./.heron/benchmarks/tasks)
- persona benchmark packs under [`.heron/benchmarks/packs`](./.heron/benchmarks/packs)

Persona packs separate:

- `mvp`
- `polish`
- `negative`

That split matters. A persona that is good at first-pass implementation can still be bad at polish if it over-edits a good incumbent.

Useful commands:

```bash
npm run heron:benchmark -- "The Minimalist"
npm run heron:benchmark -- --matrix "The Minimalist"
npm run heron:benchmark:endpoint -- --alias qwen-bot-local --concurrency 1,2,4,8
npm run heron:persona-pack -- operator_core
```

## Memory And Training Data

Heron now captures compact role-scoped memories rather than only leaving results in sprint YAML.

Current stores:

- Honcho-style role memory under [`.heron/memory/honcho`](./.heron/memory/honcho)
- per-persona benchmark memory JSON under `personas/`
- Sage benchmark-pattern memory in `sage_benchmark_patterns.json`
- local training records in `.heron/memory/training/persona_training.sqlite`

Captured training fields include:

- persona and phase
- task family and case id
- prompt text and prompt path
- model alias, model id, and endpoint
- session path
- verification result and duration
- Sage visible and hidden metrics
- repair target and summary
- retrieved persona memory and Sage memory
- success-combination flag

This is the start of the long-term data flywheel:

1. run benchmarks and medium projects
2. capture successful combinations
3. distill them into prompt policies and memory
4. later export them as supervised fine-tuning or preference data

## Fine-Tuning Roadmap

The current phase is prompt-and-memory shaping, not weight tuning. The planned later phases are:

1. Keep tuning personas at the prompt level with benchmark packs and medium project tasks.
2. Grow the success dataset in SQLite from only verified outcomes.
3. Export labeled training sets by persona, phase, task family, and Sage result.
4. Fine-tune local persona-specialized variants of Qwen 3.5 27B from that captured data.
5. Use Nemotron 122B as the larger harness or meta-optimizer layer for:
   - better prompt/policy search
   - candidate generation for new persona behaviors
   - later comparison or larger-scale fine-tune experiments

The intended split is:

- Qwen 3.5 27B: cheap, frequent swarm execution
- Nemotron 122B: heavier harness, meta-optimization, or future higher-capacity persona training

## Layout

- [`.heron/`](./.heron): config, personas, task packets, sprints, tools, memory
- [`.heron/benchmarks/projects/`](./.heron/benchmarks/projects): medium benchmark-project manifests
- [`.heron/benchmarks/packs/`](./.heron/benchmarks/packs): persona benchmark packs
- [`tui/`](./tui): operator dashboard
- [`playwright_mcp_server/`](./playwright_mcp_server): current Sage review runtime

## Current Gaps

Still not complete:

- `run-swarm` wrapper cleanup on some longer medium-task runs
- deeper Sage/Critic separation in runtime naming and responsibilities
- richer project-integration benchmarks beyond the current medium benchmark project
- training-data export utilities from the SQLite store
- future fine-tuning pipeline automation

## Next Phases

- keep tuning active personas across broader task families
- route medium benchmark projects through the evidence-backed roster
- expand the success-data flywheel
- add export tools for future Qwen and Nemotron fine-tuning datasets
