# Waada MCP server

Waada exposes deal memory over the Model Context Protocol (stdio transport) so
an MCP client can brief a new rep, check open commitments and landmines, ask
questions of an account's history, compare baselines, and import local export
files.

Tools: `list_accounts`, `brief`, `list_commitments`, `list_landmines`, `ask`,
`compare`, `import_path`.

## Prerequisites

- Node.js 22 or newer and pnpm (see [SETUP.md](../SETUP.md)).
- Dependencies installed from the repo root: `pnpm install`.
- Hindsight and an LLM configured the same way as the web app (`.env` plus
  Settings, stored under `.waada/`). The MCP server reads the same local data
  directory, so accounts imported in the web app are visible here.

Run it directly to check it starts (it waits for protocol messages on stdin;
Ctrl+C to stop):

```bash
node packages/mcp/src/index.ts
```

Logs go to stderr. Stdout is reserved for the protocol.

Replace `/path/to/Waada` below with your clone's absolute path. The `cwd`
matters: Waada finds `.env` and `.waada/` from the project root.

## Claude Code

```bash
claude mcp add waada -- node /path/to/Waada/packages/mcp/src/index.ts
```

Run it from the Waada repo root so the working directory is the project root.
Docs: <https://docs.anthropic.com/en/docs/claude-code/mcp>

## Claude Desktop

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "waada": {
      "command": "node",
      "args": ["/path/to/Waada/packages/mcp/src/index.ts"],
      "cwd": "/path/to/Waada"
    }
  }
}
```

Docs: <https://modelcontextprotocol.io/quickstart/user>

## Codex

Add to `~/.codex/config.toml`:

```toml
[mcp_servers.waada]
command = "node"
args = ["/path/to/Waada/packages/mcp/src/index.ts"]
cwd = "/path/to/Waada"
```

Docs: <https://developers.openai.com/codex/mcp>

## OpenCode

Add to `opencode.json`:

```json
{
  "mcp": {
    "waada": {
      "type": "local",
      "command": ["node", "/path/to/Waada/packages/mcp/src/index.ts"],
      "enabled": true
    }
  }
}
```

Run OpenCode from the Waada repo root. Docs: <https://opencode.ai/docs/mcp-servers/>

<!-- VERIFY: client config keys (cwd support, file locations) against each client's current docs before publishing; they change between releases. -->

## Try it

Ask the client: "List Waada accounts, then brief acme and list its open
commitments." To inspect tools manually, use the MCP Inspector:
<https://github.com/modelcontextprotocol/inspector>

## Limits

- Stdio only; there is no HTTP transport or auth yet. Anyone who can run the
  command locally can read the local Waada data.
- `import_path` reads only the local file or folder it is pointed at and never
  deletes anything.
