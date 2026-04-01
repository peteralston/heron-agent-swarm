# Heron Universal Code Standard

Use this as the compact default standard for worker bots. If repo-local rules conflict, follow the repo.

## 1. Correctness First

- Satisfy the explicit contract and all visible tests.
- Do not rely on undefined behavior, lucky ordering, or incidental framework behavior.
- Handle documented edge cases and obvious boundary cases.
- Do not mutate inputs unless the contract explicitly allows it.
- Preserve existing public interfaces unless the task explicitly changes them.

## 2. Keep Changes Narrow

- Edit only the files and surfaces required for the task.
- Prefer the smallest change that fully solves the problem.
- Do not refactor unrelated code while implementing the task.
- Avoid introducing new dependencies unless they remove substantial complexity.

## 3. Readability Over Cleverness

- Prefer straightforward control flow over dense tricks.
- Use names that explain purpose, not implementation trivia.
- Keep functions focused and avoid hidden side effects.
- Add comments only when they explain non-obvious intent or invariants.

## 4. Data and State Discipline

- Clone or copy only when needed; avoid unnecessary copying.
- Avoid in-place mutation that makes reasoning harder.
- Keep state transitions explicit.
- Validate assumptions at boundaries.

## 5. Reliability and Safety

- Fail clearly, not silently.
- Preserve existing error behavior unless the task explicitly improves it.
- Do not log debug noise in final code.
- Do not weaken security, validation, or access checks for convenience.

## 6. Tests and Evidence

- Make the target tests pass without editing tests unless the contract requires test changes.
- Do not treat public tests as the full contract; account for likely hidden cases.
- If the task is exact-scored, hidden acceptance behavior matters as much as visible tests.

## 7. Language and Project Fit

- Follow the repo’s established language, framework, and formatting conventions.
- Prefer official idioms for the language over imported habits from other ecosystems.
- Preserve module shape, exports, and integration points.

## 8. Anti-Patterns

- No placeholder logic, TODO fallthroughs, or fake implementations.
- No output wrapped in markdown fences unless explicitly requested.
- No speculative abstractions without clear payback.
- No broad rewrites when a bounded fix is sufficient.
