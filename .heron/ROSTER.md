# Heron Roster Management

Each swarm persona has a `roster_status` field in the YAML configuration:

- `starter`: included in the active swarm board and eligible for side-by-side sprint execution
- `bench`: retained in the roster for future activation, but not shown in the TUI board

The benchmark workflow also tracks lightweight evidence fields:

- `benchmark_fit`: `specialist`, `emerging`, `provisional`, or `unknown`
- `preferred_modes`: which phases the persona currently looks best suited for
- `benchmark_priority`: `active`, `next`, or `later`
- `operator_note`: short evidence-based guidance for when to use or avoid the persona

To add a new personality:

1. Run `node .heron/tools/roster.js create "The Analyst" analyst "#8fd3ff" starter "evidence gathering and synthesis"`.
2. Edit the generated persona markdown file to define the actual operating rules.
3. Use `node .heron/tools/roster.js start "<name>"` or `bench "<name>"` to move bots between the active team and the bench.

This keeps personality creation lightweight while making it easy to bench or activate bots without deleting them.

Current roster intent:

- `The Minimalist`: keep active, but mainly as a conservative polish specialist
- `The Operator`: keep active and continue tuning on runtime/failure-heavy tasks
- `The Pragmatist`: keep active as a strong practical MVP/polish generalist
- `The Architect`: keep active, especially for structure-sensitive MVP tasks
- `The Maverick`: keep active as an exploratory MVP/polish specialist on selected task families
- `The Empathetic`: keep active as a polish and caller-facing clarity specialist
- `The Formalist`: currently benched after weaker comparative benchmark evidence

Current routing principle:

- do not send every starter to every task
- route personas by evidence, task family, and phase
- use `mvp` and `polish` as different jobs even for the same persona
- bench personas when repeated benchmark evidence says they are not earning swarm budget

This roster is now meant to feed medium benchmark-project execution as well as isolated persona-pack tuning.
