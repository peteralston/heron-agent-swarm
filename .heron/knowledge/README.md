# Heron Knowledge

This directory holds the fallback knowledge layer for coding assistance when a remote provider such as Paper Lantern is unavailable.

Recommended setup:

1. Run a local PostgreSQL database with read-only access for agents.
2. Load curated coding material into tables or embeddings that are safe to expose for retrieval.
3. Point `HERON_KNOWLEDGE_POSTGRES_URL` at that database.
4. Use the MCP config in `.heron/mcp/knowledge-postgres.json`.

Suggested content:

- coding patterns and refactor examples
- framework-specific troubleshooting notes
- past sprint lessons and winning implementation summaries
- internal architecture notes you want bots to reference repeatedly

Recommended posture:

- keep the MCP server read-only
- keep write access out of agent reach
- prefer curated, high-signal entries over bulk dumping random code
