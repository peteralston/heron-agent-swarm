# Heron

Local scaffold for the Heron agent swarm defined in `Heron_Design_Documentation.md`.

## Operating Model

Heron now uses a clearer role split:

- `Heron`: flagship planner and escalation authority that emits task contracts with explicit MVP scope, non-goals, acceptance checks, and mode expectations
- `Sage`: objective rubric judge that verifies contract compliance, acceptance checks, regressions, and explicit design-principle scores
- `the Critic`: taste and experience reviewer for screenshots, interaction feel, and mode-fit on user-facing work
- `Swarm`: execution layer of isolated worker bot personas competing against the same contract

The governing rule is that review comments should map to one of:

- failed acceptance check
- violated design principle
- mode mismatch

That keeps `Sage` objective and makes `the Critic` the place for subjective polish judgment instead of blending those responsibilities.

## CLI

There is now a direct launcher at [`heron`](/home/pete/heron/heron). From the repo root you can use:

```bash
./heron help
./heron auth status
./heron auth use-hermes
./heron run manager
./heron knowledge status
./heron help models
./heron /status
./heron models list
./heron context status
./heron sprint show
./heron task new heron-swarm-task-bricks
./heron task attach .heron/tasks/packets/heron-swarm-task-bricks.json sample-project-brief-sprint-v2
./heron /run-swarm sample-project-brief-sprint-v2
./heron shell-snippet
```

`shell-snippet` prints a small function you can add to `~/.bashrc` so `heron ...` works directly in your shell.

## Entry Points

```bash
./heron models list
./heron models show qwen-bot-local
./heron models roles
./heron context status
./heron context set-role manager 48000
./heron reasoning status
./heron reasoning set-thinking sage xhigh
./heron concurrency status
./heron sprint list
./heron sprint show
./heron sprint activate sample-project-brief-sprint-v2
./heron task list
./heron task show heron-swarm-task-bricks
./heron task attach .heron/tasks/packets/heron-swarm-task-bricks.json sample-project-brief-sprint-v2
./heron task show-project .heron/benchmarks/projects/medium-foundation.json
./heron task benchmark-project .heron/benchmarks/projects/medium-foundation.json
./heron run swarm sample-project-brief-sprint-v2

npm run heron:doctor
npm run heron:status
npm run heron:auth-status
npm run heron:auth-use-hermes
npm run heron:knowledge-status
npm run heron:list-models
npm run heron:show-model -- qwen-bot-local
npm run heron:role-models
npm run heron:context-status
npm run heron:reasoning-status
npm run heron:concurrency-status
npm run heron:set-role-context -- manager 48000
npm run heron:set-knowledge-default -- postgres-local
npm run heron:set-role-knowledge -- sage postgres-local
npm run heron:set-role-thinking -- manager high
npm run heron:set-role-temperature -- sage 0.1
npm run heron:set-role-context -- sage 24576
npm run heron:set-role-context -- swarm-default 12288
npm run heron:set-context-policy -- balanced
npm run heron:set-vram-budget -- 48
npm run heron:set-target-active-bots -- 3
npm run heron:set-bot-concurrency -- 2
npm run heron:set-max-parallel-sessions -- 4
npm run heron:manager-runtime
npm run heron:sage-runtime
npm run heron:set-role-model -- manager openai-flagship
npm run heron:set-role-model -- sage qwen-judge-local
npm run heron:set-role-model -- "agent:The Minimalist" qwen-bot-local
npm run heron:brief -- checkout-redesign
npm run heron:contract -- auth-hardening
npm run heron:emit-contract -- sample-project-brief-sprint-v2
npm run heron:emit-pi-handoff -- "The Minimalist" sample-project-brief-sprint-v2
npm run heron:import-pi-session -- .heron/pi_sessions/example.jsonl "The Minimalist" sample-project-brief-sprint-v2
npm run heron:run-manager -- sample-project-brief-sprint-v2
npm run heron:run-pi-bot -- "The Minimalist" sample-project-brief-sprint-v2
npm run heron:run-swarm -- sample-project-brief-sprint-v2
npm run heron:show-benchmark-project -- .heron/benchmarks/projects/medium-foundation.json
npm run heron:benchmark-project -- .heron/benchmarks/projects/medium-foundation.json
npm run heron:benchmark -- "The Minimalist"
npm run heron:shell-snippet
npm run heron:handoff-summary -- sample-project-brief-sprint-v2
npm run heron:bootstrap -- .heron/specs/briefs/sample-project-brief.md bootstrap-heron-v2
npm run heron:sprints
npm run heron:sprint -- sample-project-brief-sprint
npm run heron:activate -- sample-project-brief-sprint
npm run heron:set-status -- polish
npm run heron:set-check -- playwright pass
npm run heron:set-winner -- "The Architect"
npm run heron:close -- sample-project-brief-sprint
npm run heron:handoff -- sample-project-brief-sprint-v2 sample-project-brief-sprint
npm run heron:roster -- list
npm run heron:tui
npm run heron:sage
npm run heron:typecheck
npm run heron:verify
```

## Layout

- `.heron/`: system configuration, bot personas, memory, sprint templates, and local tools
- `.heron/benchmarks/projects/`: medium benchmark-project manifests that decompose into task-brick sprints
- `tui/`: Ink-based operator dashboard for the active swarm
- `playwright_mcp_server/`: shared review runtime used by Sage today and positioned to supply artifacts and interaction checks for Critic-style review

## Model Aliases

Model aliases live in [`.heron/models.yaml`](/home/pete/heron/.heron/models.yaml). This file holds:
- provider and raw model ID
- model location or endpoint
- credential source
- max and recommended context settings
- runtime class and estimated VRAM footprint
- a friendly alias used throughout Heron

Runtime behavior:
- `run-pi-bot` resolves the assigned alias before launch
- `heron:sage` resolves the Sage alias before starting the MCP server
- `critic` is now represented in config and the TUI as a separate reviewer role, even though the current review runtime is still centered on the existing Sage Playwright server
- `run-sage-review` now supports both benchmark-style code-task reviews and project-sprint workspace reviews
- `location` is passed through to Pi as the live endpoint
- `openai-compatible` aliases are materialized into project-local [`.pi/models.json`](/home/pete/heron/.pi/models.json) entries so Pi can target custom OpenAI-style backends cleanly
- `credentials.type: env` uses the named environment variable at runtime
- `credentials.type: literal` is injected into the Pi child process through the configured `env_var`

Use `npm run heron:sage-runtime` to inspect the resolved Sage launch configuration before starting the server.

## Flagship Auth

The flagship manager can now use either `OPENAI_API_KEY` or the local Hermes/OpenClaw OpenAI OAuth token store in [`.heron/heron-config.yaml`](/home/pete/heron/.heron/heron-config.yaml).

Use:

```bash
./heron auth status
./heron auth use-hermes
./heron auth use-openclaw
./heron auth use-api-key
./heron shell-snippet
```

The default Heron setup now reuses the Hermes token store at [`.hermes/auth.json`](/home/pete/.hermes/auth.json) and the OpenClaw profile at [`.openclaw/openclaw.json`](/home/pete/.openclaw/openclaw.json). A template env file is included at [`.heron/mcp/knowledge-postgres.env.example`](/home/pete/heron/.heron/mcp/knowledge-postgres.env.example).

When the flagship auth mode is `oauth_token_store`, `run manager` materializes a Pi-compatible auth file under [`.heron/runtime/pi/manager`](/home/pete/heron/.heron/runtime/pi/manager) and launches Pi against `openai-codex` with the configured OAuth model.

Role assignments live in [`.heron/heron-config.yaml`](/home/pete/heron/.heron/heron-config.yaml) as `model_alias` fields for:
- `manager`
- `sage`
- `critic`
- `swarm_defaults`
- individual swarm bot personas

## Context Tuning

Context is now an explicit operator setting. Heron tracks:
- per-role requested context in [`.heron/heron-config.yaml`](/home/pete/heron/.heron/heron-config.yaml)
- per-model max and recommended context in [`.heron/models.yaml`](/home/pete/heron/.heron/models.yaml)
- workspace capacity policy in `context_planning` for local VRAM budget, target active bots, and backoff behavior

Use:

```bash
npm run heron:context-status
npm run heron:set-role-context -- manager 48000
npm run heron:set-role-context -- sage 24576
npm run heron:set-role-context -- swarm-default 12288
npm run heron:set-context-policy -- conservative
npm run heron:set-vram-budget -- 80
npm run heron:set-target-active-bots -- 4
```

The effective context is computed from the requested setting, the model cap, and local pressure from swarm size versus configured VRAM budget. This is the intended place to tune down roles that show context anxiety or tune up roles that are being starved.

## Coding Knowledge

Heron now has an explicit coding-knowledge provider layer in [`.heron/heron-config.yaml`](/home/pete/heron/.heron/heron-config.yaml).

Current providers:
- `paperlantern-code`: optional remote MCP target, disabled by default
- `postgres-local`: enabled local fallback using a read-only PostgreSQL MCP server

Scaffolded files:
- [`.heron/mcp/knowledge-postgres.json`](/home/pete/heron/.heron/mcp/knowledge-postgres.json)
- [`.heron/mcp/knowledge-postgres.env.example`](/home/pete/heron/.heron/mcp/knowledge-postgres.env.example)
- [`.heron/knowledge/README.md`](/home/pete/heron/.heron/knowledge/README.md)

Use:

```bash
./heron knowledge status
./heron knowledge set-default postgres-local
./heron knowledge set-role sage postgres-local
```

This gives each role a configurable knowledge backend without making Paper Lantern a hard dependency.

## Benchmarking

Heron now includes a small exact-scoring coding benchmark loop under [`.heron/benchmarks/tasks`](/home/pete/heron/.heron/benchmarks/tasks). The default benchmark path uses a direct exact-scoring harness against controlled workspace tasks, and the matrix mode adds live `run-swarm` comparisons on the same tasks. Both validate outcomes with local tests.

Use:

```bash
npm run heron:benchmark -- "The Minimalist"
npm run heron:benchmark -- --matrix "The Minimalist"
npm run heron:benchmark:endpoint -- --alias qwen-bot-local --concurrency 1,2,4,8
```

Reports are written under [`.heron/benchmarks/reports`](/home/pete/heron/.heron/benchmarks/reports).

The default command keeps the existing exact-scoring direct-task harness. The `--matrix` mode adds architecture-level comparisons across:
- `direct_single`
- `swarm_single`
- `swarm_duo`
- `swarm_core7`

You can narrow the run with:

```bash
npm run heron:benchmark -- --matrix "The Minimalist" --task merge-intervals --profiles swarm_single,swarm_core7
```

To measure raw vLLM batching without Heron or Pi overhead, use:

```bash
npm run heron:benchmark:endpoint -- --alias qwen-bot-local --concurrency 1,2,4,8 --requests 8
```

That benchmark hits the model endpoint directly and records success rate, latency percentiles, and throughput for each concurrency level.

The Critic now defaults to `openai-critic-lite`, a lower-cost remote reviewer alias backed by `gpt-5-mini`, while keeping `openai-flagship` as the fallback path.

## Reasoning And Concurrency

Reasoning profiles are now explicit per role in [`.heron/heron-config.yaml`](/home/pete/heron/.heron/heron-config.yaml):
- `thinking` is mapped to Pi's live `--thinking` runtime flag
- `temperature` is tracked as role policy and runtime metadata for future provider-specific launchers

Use:

```bash
npm run heron:reasoning-status
npm run heron:set-role-thinking -- manager high
npm run heron:set-role-thinking -- sage xhigh
npm run heron:set-role-thinking -- critic high
npm run heron:set-role-temperature -- swarm-default 0.3
```

Concurrency is also tunable:

```bash
npm run heron:concurrency-status
npm run heron:set-bot-concurrency -- 2
npm run heron:set-target-active-bots -- 3
npm run heron:set-max-parallel-sessions -- 4
```

`bot_launch_concurrency` and `max_parallel_sessions` are orchestration controls for the next execution layer. They are exposed now so the system contract, TUI, and operator workflow can converge before full multi-bot live scheduling is wired in.

## Modes And Review Routing

Heron tracks mode-aware review expectations under `task_swarming.session_mode`:

- `mvp`: stop once the contract passes and a winner is selected
- `default`: require objective review and use taste review selectively on meaningful UI work
- `high_polish`: keep Heron more active and require Critic-style polish review on important surfaces
- `afterpolish`: reserve for flagship finishing passes and more exhaustive experiential QA

Current implementation status:

- contract-driven `Sage` review is wired today
- `the Critic` is now defined across docs, config, and the TUI
- the current Playwright runtime remains the substrate for browser-backed review while the dedicated Critic execution path is still being separated out

## Swarm Execution

Heron now has a real local swarm runner:

```bash
npm run heron:run-swarm -- sample-project-brief-sprint-v2
```

It:
- selects starter bot personas for the round using lead/support ordering
- respects `target_active_bots`, `bot_launch_concurrency`, and `max_parallel_sessions`
- runs multiple Pi bot sessions
- records a coherent swarm round summary back into the sprint YAML
- writes a machine-readable run log under `.heron/logs/agents/`

This is the first real execution layer over the previous one-bot-at-a-time scaffold. It still depends on your Pi provider/runtime being functional for live bot work.

When a sprint carries a `Task packet:` note, the swarm now stages a Hermes-style vacuum workspace from that packet instead of copying the broad project tree. That keeps candidate work focused on an explicit task brick with declared edit scope, references, verification, and integration contracts.

## Task Bricks

Task packets live under [`.heron/tasks/packets`](/home/pete/heron/.heron/tasks/packets) and define:
- exact edit scope
- reference files
- seed files for the candidate workspace
- verification commands
- integration contracts
- retry and polish metadata

Use:

```bash
node .heron/tools/heron.js new-task-packet heron-swarm-task-bricks
node .heron/tools/heron.js list-task-packets
node .heron/tools/heron.js show-task-packet heron-swarm-task-bricks
node .heron/tools/heron.js attach-task-packet .heron/tasks/packets/heron-swarm-task-bricks.json sample-project-brief-sprint-v2
```

## Roster

Personas can be marked as `starter` or `bench` in the Heron YAML configs. The TUI only shows starters. Use the local roster tool through the Heron CLI:

```bash
node .heron/tools/heron.js roster list
node .heron/tools/heron.js roster start "The Formalist"
node .heron/tools/heron.js roster bench "The Maverick"
node .heron/tools/heron.js roster create "The Analyst" analyst "#8fd3ff" starter "evidence gathering and synthesis"
```

## Next Extensions

- Replace the remaining simulated TUI state with live Pi/session events
- Connect the Honcho-compatible files to a real memory service
- Generate sprint contracts and active sprint state directly from richer brief inputs
