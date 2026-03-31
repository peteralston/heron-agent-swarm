# Heron Tools

Primary CLI:

```bash
./heron help
./heron auth status
./heron auth use-hermes
./heron auth use-openclaw
./heron auth use-api-key
./heron run manager
./heron knowledge status
./heron help sprint
./heron /status
./heron models list
./heron context status
./heron sprint show
./heron shell-snippet
node .heron/tools/heron.js doctor
node .heron/tools/heron.js status
node .heron/tools/heron.js auth-status
node .heron/tools/heron.js auth-use-hermes
node .heron/tools/heron.js auth-use-openclaw
node .heron/tools/heron.js auth-use-api-key
node .heron/tools/heron.js knowledge-status
node .heron/tools/heron.js list-models
node .heron/tools/heron.js role-models
node .heron/tools/heron.js show-model qwen-bot-local
node .heron/tools/heron.js context-status
node .heron/tools/heron.js reasoning-status
node .heron/tools/heron.js concurrency-status
node .heron/tools/heron.js set-role-context manager 48000
node .heron/tools/heron.js set-knowledge-default postgres-local
node .heron/tools/heron.js set-role-knowledge sage postgres-local
node .heron/tools/heron.js set-role-thinking manager high
node .heron/tools/heron.js set-role-temperature sage 0.1
node .heron/tools/heron.js set-role-context sage 24576
node .heron/tools/heron.js set-role-context swarm-default 12288
node .heron/tools/heron.js set-context-policy conservative
node .heron/tools/heron.js set-vram-budget 80
node .heron/tools/heron.js set-target-active-bots 4
node .heron/tools/heron.js set-bot-concurrency 2
node .heron/tools/heron.js set-max-parallel-sessions 4
node .heron/tools/heron.js manager-runtime
node .heron/tools/heron.js sage-runtime
node .heron/tools/heron.js set-role-model manager openai-flagship
node .heron/tools/heron.js set-role-model sage qwen-judge-local
node .heron/tools/heron.js set-role-model "agent:The Minimalist" qwen-bot-local
node .heron/tools/heron.js new-brief checkout-redesign
node .heron/tools/heron.js new-contract auth-hardening
node .heron/tools/heron.js emit-contract bootstrap-heron-v2
node .heron/tools/heron.js emit-pi-handoff "The Minimalist" bootstrap-heron-v2
node .heron/tools/heron.js import-pi-session .heron/pi_sessions/example.jsonl "The Minimalist" bootstrap-heron-v2
node .heron/tools/heron.js run-manager bootstrap-heron-v2
node .heron/tools/heron.js new-task-packet heron-swarm-task-bricks
node .heron/tools/heron.js list-task-packets
node .heron/tools/heron.js show-task-packet heron-swarm-task-bricks
node .heron/tools/heron.js attach-task-packet .heron/tasks/packets/heron-swarm-task-bricks.json bootstrap-heron-v2
node .heron/tools/heron.js show-benchmark-project .heron/benchmarks/projects/medium-foundation.json
node .heron/tools/heron.js bootstrap-benchmark-project .heron/benchmarks/projects/medium-foundation.json
node .heron/tools/heron.js run-pi-bot "The Minimalist" bootstrap-heron-v2
node .heron/tools/heron.js run-swarm bootstrap-heron-v2
node .heron/tools/benchmark.cjs "The Minimalist"
node .heron/tools/heron.js shell-snippet
node .heron/tools/heron.js handoff-summary bootstrap-heron-v2
node .heron/tools/heron.js bootstrap-sprint .heron/specs/briefs/sample-project-brief.md bootstrap-heron-v2
node .heron/tools/heron.js list-sprints
node .heron/tools/heron.js show-sprint bootstrap-heron-v2
node .heron/tools/heron.js activate-sprint bootstrap-heron-v2
node .heron/tools/heron.js set-sprint-status polish bootstrap-heron-v2
node .heron/tools/heron.js set-sprint-check playwright pass bootstrap-heron-v2
node .heron/tools/heron.js set-sprint-winner "The Architect" bootstrap-heron-v2
node .heron/tools/heron.js close-sprint bootstrap-heron-v2
node .heron/tools/heron.js handoff-sprint bootstrap-heron-v3 bootstrap-heron-v2
node .heron/tools/heron.js roster list
```

Repository verification:

```bash
npm run heron:verify
```

Roster management commands:

```bash
node .heron/tools/roster.js list
node .heron/tools/roster.js start "The Formalist"
node .heron/tools/roster.js bench "The Maverick"
node .heron/tools/roster.js create "The Analyst" analyst "#8fd3ff" starter "evidence gathering and synthesis"
```

The tool updates both YAML config files and creates a bot persona markdown file when using `create`.

Model aliases from `.heron/models.yaml` are resolved at runtime. `run-pi-bot` passes `location` through to Pi, and `openai-compatible` aliases are written into project-local `.pi/models.json` overrides so custom endpoints can be launched through Pi without hand-editing Pi config. `run-sage` uses the same resolver and exports the resolved Sage runtime into the MCP process environment so the judge layer can report which alias, provider, model, endpoint, and context budget it is running under.

`run-sage-review` now has two modes:
- code-task review when a sprint exposes `Target file:` and `Verification command:` notes
- workspace review for project sprints, which grades `heron:doctor`, `heron:typecheck`, and contract presence

Context tuning is exposed directly in the CLI. Effective context is derived from:
- requested role context in `.heron/heron-config.yaml`
- model capabilities in `.heron/models.yaml`
- local pressure policy in `context_planning`

Reasoning and concurrency are also exposed directly:
- `set-role-thinking` updates the live Pi `--thinking` level used by bot runs
- `set-role-temperature` records role temperature policy for runtime metadata and future backend-specific launchers
- `set-bot-concurrency` and `set-max-parallel-sessions` define orchestration limits for the swarm control plane

`run-swarm` is the first real multi-bot execution command. It chooses active starter bot personas for the round, runs them with the configured concurrency caps, appends a single swarm-round summary into the sprint YAML, and writes a structured execution log into `.heron/logs/agents/`.

Task packets are now supported:
- `new-task-packet`, `list-task-packets`, `show-task-packet`, and `attach-task-packet` manage Hermes-style task bricks
- when a sprint carries a `Task packet:` note, candidate workspaces are staged in `vacuum` mode from the packet's declared seed files, references, edit scope, and verification contract instead of a broad repo copy

Medium benchmark projects are now supported:
- `show-benchmark-project` previews a multi-task benchmark manifest with evidence-based lead/support assignments
- `bootstrap-benchmark-project` materializes generated task packets plus one active sprint per task under `.heron/sprints/active/`
- the seeded example lives at `.heron/benchmarks/projects/medium-foundation.json`

Benchmarking is now available through `.heron/tools/benchmark.cjs`. It creates temporary benchmark sprints, runs real bot executions on exact-scored coding tasks, and writes JSON/Markdown reports under `.heron/benchmarks/reports/`.

Flagship auth is now explicit and can use either API keys or local OAuth token stores:
- `auth-status` reports whether the configured flagship auth source is ready
- `auth-use-hermes` points Heron at `~/.hermes/auth.json`
- `auth-use-openclaw` points Heron at the OpenClaw OAuth profile plus the local token store
- `auth-use-api-key` switches Heron back to `OPENAI_API_KEY`
- `run-manager` materializes a Pi-compatible auth file under `.heron/runtime/pi/manager` and launches the flagship manager with the resolved runtime

Knowledge providers are now explicit:
- `knowledge-status` reports the default provider and role routing
- `set-knowledge-default` and `set-role-knowledge` let you switch between `paperlantern-code` and `postgres-local`
- the local fallback scaffold lives under `.heron/mcp/` and `.heron/knowledge/`
