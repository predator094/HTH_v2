# h2h-mcp

An MCP server for H2H. It does two things:

- **Send and receive** text and files through H2H's short codes.
- **Hand off working context** between agent sessions. One session saves a context note and the files that go with it. Another session or chat loads the bundle with a 6-character code.

The server also ships the **`h2h-handoff` skill** through MCP skills (`io.modelcontextprotocol/skills`). The skill teaches the model to write a good handoff note and to treat a loaded one as data.

## Where it works

| Client | Tools | Skill |
| --- | --- | --- |
| Claude Code CLI (2.1.331+) | yes | yes |
| Claude Code in VS Code | yes | yes |
| Claude Desktop chat (server added in `claude_desktop_config.json`) | yes | no |
| `claude -p` and the Agent SDK | yes | no |

Results come from [../skill-probe](../skill-probe). Skills only reach a client when it uses protocol 2026-07-28. That needs `serveStdio(factory)` and not `McpServer.connect(new StdioServerTransport())`.

The tool descriptions repeat the key rules, so clients that get no skill still behave correctly.

## Setup

```sh
cd mcp/h2h
npm install
npm test          # all tools against an in-memory mock backend
npm run smoke     # live round-trip against production: 3 shares, then deletes them
```

To register it in Claude Code, the repo's `.mcp.json` already does this. Elsewhere, run:

```sh
claude mcp add h2h -s project -- node mcp/h2h/server.mjs
```

### Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `H2H_API_BASE` | `https://myobu.pred8ar.in` | Backend root. Use `http://localhost:8000` for a local backend. |
| `H2H_MCP_HOME` | `~/.h2h-mcp` | Holds `sent.json`, the delete tokens for shares sent from this machine. |

## Tools

| Tool | What it does |
| --- | --- |
| `h2h_send_text` | Shares text of up to 100k characters. Returns a code, a link and the expiry. Optionally one-time. |
| `h2h_send_files` | Uploads files: init, then a PUT to storage, then confirm. Max 100 files and 100 MB. Scripts and executables are refused. |
| `h2h_receive` | Opens a share by code or link. Text is returned; files go to `./h2h-received/<code>/`. A context bundle is detected and loaded. |
| `h2h_save_context` | Uploads `h2h-context.md`, `h2h-manifest.json` and the chosen files as one share. Files that look like secrets are skipped. |
| `h2h_load_context` | Downloads a bundle and checks each file's sha256. Files are restored under `<dest>/files/<original path>`. Returns the note with a trust warning. |
| `h2h_list_sent` | Lists live shares sent from this machine. |
| `h2h_delete` | Revokes a share sent from this machine, using the stored delete token. |

### Context bundle format (`h2h-context/1`)

A bundle is an ordinary H2H files share containing these files:

- **`h2h-context.md`**: the handoff note. It has YAML frontmatter with `title`, `created_at`, `source_cwd` and `format`.
- **`h2h-manifest.json`**, which contains:
  - `format`
  - `title`
  - `created_at`
  - `context`
  - `context_sha256`
  - `files: [{ name, original_path, size, sha256 }]`

  The tools generate and read this file; the model never writes it. It marks the share as a bundle and keeps the original paths, because H2H stores only base names. It also lets the loader detect corrupted or changed files.
- **The attached files.** Duplicate base names get upload names like `index (2).ts`.

## Limits and known gaps (v0.1, functionality first)

- **No encryption.** Anyone with a code can read the share until it expires. Don't share secrets.
- **No client-side rate limiting.** The backend allows 10 new shares per hour per IP, and the tools report a 429 clearly.
- **No one-time option for file shares or bundles.** The backend deletes a one-time files share at the first file download.
- **Codes are not guaranteed unique** on the backend. With 32^6 possible codes, a collision is unlikely.
- **Received files never overwrite existing ones.** A name that already exists gets a ` (2)` suffix.
