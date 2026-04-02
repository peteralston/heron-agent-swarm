# Project Brief: Heron Bookmark Vault (HBV)

## Objective
Create a local-first, terminal-centric bookmark manager that prioritizes privacy through encryption and accessibility through a Model Context Protocol (MCP) server.

## Core Features
1.  **Local-First Storage**: All data stored in a simple JSON or SQLite database in the user's home directory.
2.  **Encryption**: Optional but recommended AES-256 encryption for bookmark URLs and notes, triggered by a master password.
3.  **Tags & Search**: Powerful tagging system and fuzzy search capabilities.
4.  **MCP Server Integration**: An MCP server that allows other AI agents (like Heron) to "read" or "add" bookmarks to the vault.
5.  **CLI Interface**: A clean, "Heron-style" CLI for manual management.

## Technical Stack
- **Language**: TypeScript (Node.js)
- **Encryption**: `crypto` module (built-in)
- **MCP**: `@modelcontextprotocol/sdk`
- **CLI**: `commander` or `ink`

## Success Criteria
- The system can encrypt and decrypt bookmarks reliably.
- The MCP server successfully exposes `list_bookmarks` and `add_bookmark` tools.
- Verification tests pass for both the storage layer and the MCP interface.
