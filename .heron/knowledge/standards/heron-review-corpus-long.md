# Heron Review Corpus

This is the initial long-form reviewer corpus for `Heron`, `Sage`, and `the Critic`.

It is not intended to be a single canonical external source. It is a normalized internal reference layer built from strong official or primary-source guidance.

## Purpose

Use this corpus to:

- ground code review in durable standards instead of taste drift
- keep worker prompts short while preserving a richer reviewer reference
- let `Sage` map deductions to explicit standards
- let `Heron` write better task contracts and design principles
- give `the Critic` a shared baseline for user-facing quality, while preserving room for mode-aware judgment

## Review Layers

### Universal Layer

Applies across most languages and tasks:

- correctness
- contract compliance
- readability
- maintainability
- security
- observability
- testing discipline
- documentation quality

### Language Layer

Use official language conventions where possible:

- Python: PEP 8 and related Python Enhancement Proposals
- Go: Effective Go
- Rust: Rust API Guidelines and standard library idioms
- Kotlin: Kotlin Coding Conventions
- C#: Microsoft C# coding conventions
- Swift: Swift API Design Guidelines
- TypeScript/JavaScript: Google Style Guides plus project-local norms

### Domain Layer

Use domain-specific standards when relevant:

- web security
- authentication and authorization
- API design
- accessibility
- data validation
- concurrency and synchronization
- resilience and failure handling
- CLI/TUI ergonomics

## Core Reviewer Dimensions

### 1. Contract Compliance

Questions:

- Does the implementation satisfy the explicit task contract?
- Are all required deliverables present?
- Were out-of-scope changes avoided?
- Were required integration points preserved?

Default `Sage` posture:

- Any direct contract miss is a real deduction.
- Exact benchmark hidden acceptance misses should fail acceptance, even if visible tests pass.

### 2. Correctness

Questions:

- Does the implementation behave correctly on public and likely hidden cases?
- Are edge conditions handled deliberately?
- Is the algorithm or state machine coherent?
- Are invariants preserved?

Common failure patterns:

- mutating caller-owned inputs
- relying on incidental ordering
- off-by-one boundary mistakes
- hidden shape mismatches
- success on toy inputs but failure on adversarial or degenerate inputs

### 3. Readability and Maintainability

Questions:

- Can another engineer understand the code quickly?
- Is the naming aligned with intent?
- Is the control flow straightforward?
- Are abstractions justified?

Common failure patterns:

- clever but opaque logic
- unnecessary abstraction layers
- redundant copying
- comment noise instead of clarity
- hidden side effects

### 4. Security and Safety

Questions:

- Are inputs validated at boundaries?
- Does the change introduce unsafe string handling, shelling out, or unchecked trust?
- Are secrets, auth, and access control preserved?
- Is failure explicit and bounded?

Primary reference backbone:

- OWASP Secure Coding Practices
- OWASP Cheat Sheet Series
- SEI CERT secure coding guidance

### 5. Operational Quality

Questions:

- Does the code fail predictably?
- Is the runtime behavior observable?
- Are retries, timeouts, and resource use appropriate?
- Does the implementation preserve deployment and integration expectations?

### 6. User and Developer Experience

Questions:

- Are interfaces legible and forgiving?
- Are errors actionable?
- Is the API or UI/TUI flow coherent?
- Is the mode expectation met: `MVP`, `Default`, `HighPolish`, or `Afterpolish`?

This is where `the Critic` should reference standards without collapsing into generic taste commentary.

## Corpus Backbone Sources

### Google Engineering Practices

Use for:

- code review standard
- code health framing
- review speed and scope
- reviewer behavior and comment quality

URLs:

- https://google.github.io/eng-practices/
- https://google.github.io/eng-practices/review/reviewer/standard.html
- https://google.github.io/eng-practices/review/reviewer/looking-for.html

### Google Style Guides

Use for:

- consistent multi-language baseline
- JS/TS, Python, Go, C#, Java, Shell, Markdown, HTML/CSS references

URL:

- https://github.com/google/styleguide

### OWASP Secure Coding Practices

Use for:

- universal security baseline
- checklist-style guidance suitable for compact rule extraction

URLs:

- https://owasp.org/www-project-secure-coding-practices-quick-reference-guide/
- https://owasp.org/www-project-cheat-sheets/

### SEI CERT Secure Coding Standards

Use for:

- higher-rigor secure coding references
- unsafe language/runtime behaviors
- defensive coding rules

URL:

- https://wiki.sei.cmu.edu/confluence/display/seccode

### Official Language Standards

Use for language-native idioms:

- Python PEP 8: https://peps.python.org/pep-0008/
- Effective Go: https://go.dev/doc/effective_go.html
- Rust API Guidelines: https://github.com/rust-lang/api-guidelines
- Kotlin Coding Conventions: https://kotlinlang.org/docs/coding-conventions.html
- C# Coding Conventions: https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/coding-style/coding-conventions
- Swift API Design Guidelines: https://www.swift.org/documentation/api-design-guidelines/

## How Heron Should Use This Corpus

### Worker Prompt

Workers should get:

- the short standard
- repo-local rules
- task contract
- mode constraints

They should not get this full corpus by default.

### Sage

`Sage` should use this corpus to justify deductions in explicit categories:

- contract miss
- correctness miss
- maintainability miss
- security miss
- operational quality miss

Every deduction should be explainable in those terms.

### The Critic

`the Critic` should use this corpus more lightly:

- clarity
- cohesion
- usability
- consistency
- mode fit

It should not invent arbitrary taste rules disconnected from this baseline.

### Heron

`Heron` should use the corpus to:

- write better acceptance checks
- write verifiable design principles
- decide when hidden acceptance expectations should be elevated into contract language

## Next Corpus Expansion

This file is the normalized seed, not the final corpus.

The next useful expansions are:

1. Source snapshots or structured extracts by topic
2. A normalized rule schema in Postgres
3. Language-specific slices
4. Domain packs for web, backend, infra, UI/TUI, and security
5. Retrieval by `language`, `topic`, `severity`, and `task_type`
