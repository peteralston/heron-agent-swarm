# Heron Persona Behavior Design

This document defines how Heron should tune bot personas before any future model fine-tuning.

## Goal

Make each persona reliably produce a distinct, useful coding move on the same task family using:

- prompt policy
- mode-specific instructions
- a small temperature band
- benchmark-driven evaluation

This is not weight training. It is behavior shaping through prompt and evaluation loops.

## Core Principle

Each persona must be tuned separately for two different jobs:

- `mvp`: produce the strongest first working solution
- `polish`: improve a decent incumbent without regressing it

Those are different tasks. A persona that is good at MVP can still be bad at polish if it over-edits or chases style.

## Benchmark Structure

Each persona should have three benchmark classes:

- `mvp`
  - problems where the persona should produce a strong first-pass implementation
- `polish`
  - incumbent code where the persona should make a philosophy-specific improvement
- `negative`
  - situations where the persona should resist overreach and preserve the incumbent

The negative set is required. Without it, personas collapse into “always rewrite in my style.”

## Evaluation Axes

Every persona benchmark should be scored on:

- correctness
- benchmark-specific verification
- persona-distinctive value
- overreach or regression risk
- integration safety

For `polish`, the persona must also be judged on:

- narrowness of change
- incumbent preservation
- whether the change is justified by the stated repair target

## Prompt Policy

Each persona should have two prompt variants:

- `persona_mvp_prompt_policy`
- `persona_polish_prompt_policy`

These should differ in emphasis.

### MVP prompt policy

Should bias toward:

- achieving a correct implementation quickly
- staying within the task contract
- using the persona’s strengths only where they help first-pass quality

### Polish prompt policy

Should bias toward:

- keeping a passing incumbent by default
- changing only what the repair target requires
- expressing the persona’s philosophy through a narrow, high-value improvement

## Temperature Policy

Temperature should be a secondary control, not the main persona mechanism.

Use prompt shape and examples first. Use temperature only to widen or narrow exploration at the margin.

Suggested starting bands:

- `Formalist`: `0.1` to `0.2`
- `Operator`: `0.1` to `0.2`
- `Minimalist`: `0.1` to `0.2`
- `Architect`: `0.15` to `0.25`
- `Mechanist`: `0.1` to `0.2`
- `Pragmatist`: `0.15` to `0.25`
- `Empathetic`: `0.2` to `0.3`
- `Synthesist`: `0.25` to `0.35`
- `Maverick`: `0.3` to `0.45`
- `Radical`: `0.3` to `0.45`

For local Qwen coding runs, keep the range conservative unless a benchmark family clearly benefits from more exploration.

## Persona Expectations

### The Minimalist

Strong at:

- direct contract fulfillment
- removing unnecessary machinery
- small clean first-pass implementations

Likely overreach:

- under-defending boundaries
- skipping important edge handling

### The Formalist

Strong at:

- invariants
- boundary validation
- deterministic contracts

Likely overreach:

- unnecessary structure
- broadening or reshaping logic instead of making a narrow repair

### The Operator

Strong at:

- malformed inputs
- failure behavior
- predictable runtime outcomes

Likely overreach:

- adding operational scaffolding where the task does not justify it

### The Architect

Strong at:

- separating interface from mechanism
- naming and system fit
- extensible structure

Likely overreach:

- introducing future-facing structure too early

### The Mechanist

Strong at:

- explicit state flow
- debuggable control paths
- deterministic logic

Likely overreach:

- over-explaining or over-structuring simple logic

### The Pragmatist

Strong at:

- robust common-path delivery
- useful error handling
- proportionate implementation choices

Likely overreach:

- flattening abstractions that are actually useful

### The Empathetic

Strong at:

- user-facing errors
- API ergonomics
- discoverable interfaces

Likely overreach:

- preferring friendliness over minimal contract fidelity

### The Synthesist

Strong at:

- reconciling safety and speed
- combining good properties from two approaches
- balanced improvements

Likely overreach:

- over-integration
- compromise code that blurs the strongest solution

### The Maverick

Strong at:

- useful alternative approaches
- escaping stale local maxima

Likely overreach:

- novelty with weak justification

### The Radical

Strong at:

- reframing the problem
- changing solution family when the incumbent framing is the problem

Likely overreach:

- unnecessary re-architecture

## Promotion Policy

A persona prompt change should only be promoted when it improves:

- at least one positive benchmark family
- without regressing negative cases
- without collapsing the persona into another persona’s behavior

## What Comes Later

Once the prompt/evaluation layer is mature, Heron can add an offline Artificery loop that searches prompt variants continuously. Only after that is stable should model fine-tuning be considered.
