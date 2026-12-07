# h2h-skill-probe

A test MCP server that serves one skill through the Skills extension
(`io.modelcontextprotocol/skills`, SEP-2640) and records which skill methods each client
calls. It answers one question: which platforms actually load skills served over MCP?

It is built on the official TypeScript SDK (`@modelcontextprotocol/server` 2.4.0, `ext/skills`)
and runs over stdio.

> **Pitfall:** serve stdio with `serveStdio(factory)`, not `mcp.connect(new StdioServerTransport())`.
> The plain transport only speaks the 2025 protocol revisions: it answers `server/discover` with
> "Method not found", even with `supportedProtocolVersions` set. Claude Code then falls back to
> `initialize`, and on that older revision it never asks for skills. Only 2026-07-28 carries
> Skills over MCP in Claude Code.

## What it serves

- **Skill `h2h-probe`** (`skill://h2h-probe/SKILL.md`): when loaded, the model should say
  the code phrase **PAPER-TORII-7731**.
- **Supporting file** `references/canary.md`: holds the second phrase, **LANTERN-KOI-4096**.
  If the model reports it, the client can read a skill's other files as well.
- **Tool `probe_status`**: reports what this client has requested (`skills/list`,
  `skills/get`, `resources/directory/read`, and which skill files it read).
- **Log** `logs/probe.jsonl`: one line per request, with the client's name and version.

The server's `instructions` do not mention the skill, so a pass means the client found it
by itself through `skills/list`.

## Setup

```bash
cd mcp/skill-probe
npm install
npm test        # self-test with the official client SDK; all lines should say PASS
```

Use the absolute path to `server.mjs` in the configs below.

**Claude Code (CLI and the VS Code extension)**, version 2.1.331 or later:

```bash
claude mcp add h2h-probe -- node C:/Users/preda/vs_files/HTH_v2/mcp/skill-probe/server.mjs
```

Start a new session, then run `/h2h-probe:h2h-probe`, or ask "probe the skill".

**Claude Desktop**: per Claude Code's docs, servers from `claude_desktop_config.json` do *not*
get skills. Only local Code-tab sessions in the Desktop app do, with the server added through
Claude Code (`.mcp.json` or `claude mcp add`). The config below still exercises the tool, and
is a useful negative control:

```json
{
  "mcpServers": {
    "h2h-probe": {
      "command": "node",
      "args": ["C:/Users/preda/vs_files/HTH_v2/mcp/skill-probe/server.mjs"]
    }
  }
}
```

**claude.ai (web)** only connects to remote servers over HTTP, so this stdio build can't be
tested there yet.

## How to test a platform

1. Connect the server and start a new chat or session.
2. Ask: "probe the skill".
3. Write down what happened:
   - the model said PAPER-TORII-7731: the skill loaded
   - it also said LANTERN-KOI-4096: supporting files work
   - neither phrase: ask it to call `probe_status`. If `skills/list called: no`, the client
     doesn't support the extension.
4. Check `logs/probe.jsonl` to see exactly what the client sent.

## Results

| Platform | Version | skills/list | SKILL.md loaded | Supporting file | Notes |
| --- | --- | --- | --- | --- | --- |
| Self-test, raw stdio | n/a | yes | yes | yes | protocol 2026-07-28 |
| Self-test (client SDK 2.4.0) | 2.4.0 | yes | yes | yes | protocol 2025-11-25 |
| Claude Code CLI (before the serveStdio fix) | 2.1.337 | no | no | no | server refused `server/discover`, fell back to 2025-11-25 |
| Claude Code CLI | 2.1.337 | yes | yes | yes | **pass**. Protocol 2026-07-28; no `skills/get` (the listing's manifest is enough); files fetched with `resources/read` |
| Claude Code `-p` (non-interactive) | | | | | reported not to load skills |
| Claude Code in VS Code | 2.1.337 | yes | yes | yes | **pass**. Same pattern as the CLI. An earlier VS Code failure came from the server bug, not the extension |
| Claude Desktop, Chat via `claude_desktop_config.json` | client `local-agent-mode-h2h-probe` 1.0.0 | no | no | no | **fail, as documented**. Never sends `server/discover`, only `initialize` on 2025-11-25; tools work |
| Claude Desktop, Code tab (local session) | | | | | |
| VS Code Copilot | | | | | beta since 1.147 |
