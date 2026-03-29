# Heron Roster Management

Each swarm persona has a `roster_status` field in the YAML configuration:

- `starter`: included in the active swarm board and eligible for side-by-side sprint execution
- `bench`: retained in the roster for future activation, but not shown in the TUI board

To add a new personality:

1. Run `node .heron/tools/roster.js create "The Analyst" analyst "#8fd3ff" starter "evidence gathering and synthesis"`.
2. Edit the generated persona markdown file to define the actual operating rules.
3. Use `node .heron/tools/roster.js start "<name>"` or `bench "<name>"` to move bots between the active team and the bench.

This keeps personality creation lightweight while making it easy to bench or activate bots without deleting them.
