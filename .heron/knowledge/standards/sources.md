# Standards Sources

Initial official source set for the Heron standards corpus.

## Universal Review and Code Health

- Google Engineering Practices
  - https://google.github.io/eng-practices/
  - https://google.github.io/eng-practices/review/reviewer/standard.html
  - https://google.github.io/eng-practices/review/reviewer/looking-for.html
- Google Style Guides
  - https://github.com/google/styleguide

## Security

- OWASP Secure Coding Practices Quick Reference Guide
  - https://owasp.org/www-project-secure-coding-practices-quick-reference-guide/
  - https://owasp.org/www-project-secure-coding-practices-quick-reference-guide/stable-en/
- OWASP Cheat Sheet Series
  - https://owasp.org/www-project-cheat-sheets/
- SEI CERT Secure Coding Standards
  - https://wiki.sei.cmu.edu/confluence/display/seccode

## Language-Specific

- Python PEP 8
  - https://peps.python.org/pep-0008/
- Effective Go
  - https://go.dev/doc/effective_go.html
- Rust API Guidelines
  - https://github.com/rust-lang/api-guidelines
- Kotlin Coding Conventions
  - https://kotlinlang.org/docs/coding-conventions.html
- C# Coding Conventions
  - https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/coding-style/coding-conventions
- Swift API Design Guidelines
  - https://www.swift.org/documentation/api-design-guidelines/

## Intended Ingestion Shape

Each imported or normalized rule should carry:

- `source_name`
- `source_url`
- `source_authority`
- `language`
- `topic`
- `rule_id`
- `short_rule`
- `long_rule`
- `severity`
- `examples`
- `anti_examples`
- `retrieval_tags`
