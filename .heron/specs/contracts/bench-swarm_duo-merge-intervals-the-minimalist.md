# Sprint Contract: bench-swarm_duo-merge-intervals-the-minimalist

## Objective
Implement mergeIntervals in .heron/benchmarks/tasks/merge-intervals/solution.cjs so overlapping and touching intervals are merged correctly.

## Task Scope
- Target file: .heron/benchmarks/tasks/merge-intervals/solution.cjs
- Verification command: node .heron/benchmarks/tasks/merge-intervals/test.cjs
- Stage: acceptance round 1
- Active personas: The Minimalist, The Architect

## Requirements
- Replace only the target file unless the sprint notes explicitly widen scope.
- Infer required behavior from the embedded test file or verification command.
- Produce runnable code, not plans, shell commands, or prose about future work.
- Preserve the module export shape expected by the tests.

## Success Condition
- node .heron/benchmarks/tasks/merge-intervals/test.cjs
- Sage should see no TODO markers, placeholder throws, or missing implementation paths.

## Constraints
- Context budget: requested 24576, effective 23552, model max 65536.
- Remaining sprint budget: 90000 / 90000 tokens.
- Ignore unrelated Heron subsystems. This benchmark evaluates only the target task.

## Carry Forward Notes
- Target file: .heron/benchmarks/tasks/merge-intervals/solution.cjs
- Verification command: node .heron/benchmarks/tasks/merge-intervals/test.cjs
- Benchmark strategy: Two-bot live swarm
- Use the benchmark task as the only implementation scope.
- Prefer direct code changes over unrelated Heron refactors.
