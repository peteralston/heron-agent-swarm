# Bot Persona Divergence Benchmark Pack

Purpose: test whether Heron bot personas produce meaningfully different solution families on tasks with multiple valid implementation shapes.

## Evaluation Goals

- measure whether bot personas converge too early
- identify which bot personas create materially different code structures
- determine whether outlier bot personas need stronger prompt or temperature separation
- distinguish useful divergence from random noise

## Candidate Benchmark Types

### 1. Parser and Validation

Task shape:

- parse a compact DSL or config format
- enforce validation rules
- return structured diagnostics

Why it helps:

- supports multiple solution families
- exposes differences in correctness, clarity, and structure

### 2. Stateful Workflow / State Machine

Task shape:

- implement a workflow engine with explicit transitions and invalid-state handling

Why it helps:

- reveals differences in state modeling
- likely separates Formalist, Mechanist, Pragmatist, and Synthesist styles

### 3. Refactor with Constraints

Task shape:

- improve an existing implementation without changing public behavior
- reduce complexity or improve testability

Why it helps:

- exposes architectural taste and scope discipline
- likely separates Minimalist, Architect, Radical, and Pragmatist

### 4. API Handler with Error Model Tradeoffs

Task shape:

- implement endpoint logic with validation, auth checks, and structured errors

Why it helps:

- exposes UX, security, and operability tradeoffs
- likely separates Empathetic, Operator, Pragmatist, and Formalist

### 5. Constrained Frontend Component

Task shape:

- build a component with interaction, state, and accessibility requirements

Why it helps:

- tests clarity, UX, and structural divergence
- likely separates Empathetic, Maverick, Radical, and Synthesist

## Diversity Metrics

Track at least:

- acceptance result
- Sage weighted score
- hidden acceptance misses
- time
- local tokens
- flagship tokens
- files changed
- helper/function count
- branch/loop count
- mutation signals
- code similarity against other candidates
- cluster label by solution family

## Bot Persona Status Policy

Every bot persona should have one of:

- `active`
- `bench`
- `retired`

Every benchmark category should have one of:

- `pass`
- `mixed`
- `fail`
- `no_data`

Untested bot personas or benchmark categories must remain `no_data`.
