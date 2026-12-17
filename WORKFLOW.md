# Workflow

How a handoff runs in the built app, end to end.

1. **Create the account** on the dashboard (`/app`). The account gets a slug
   and, on first import, its own Hindsight bank (`waada-<slug>`).
2. **Import the departed rep's exports** on the Sources tab: `.eml` emails,
   Slack channel-day `.json` files, `.txt`/`.md`/`.vtt` call transcripts,
   audio recordings, and an optional `crm.json`. Files can be dropped or
   chosen; a preview shows parsed date, type, title, and participants before
   anything is stored. Re-importing the same files is safe — dedupe is by
   stable source ID.
3. **Read the Brief.** Open promises first (overdue ones flagged), then
   "Don't reopen" landmines with the settled resolution, then what changed,
   people, and the deal story.
4. **Check Promises** for the full ledger: open / delivered / unclear, who
   promised what to whom, due dates, evidence, and source. Filter by status
   or due date.
5. **Ask** questions of the account history ("What changed since July?",
   "Did we send the security docs?"). Answers cite the source interactions.
6. **Compare** the CRM-only record, a plain summary of the imported history,
   and Waada's memory brief side by side.
7. **Use it from an MCP client** instead: `brief`, `list_commitments`,
   `list_landmines`, and `ask` expose the same memory to MCP tools
   ([docs/mcp.md](docs/mcp.md)).

Accounts with no imports yet land on Sources first; the other tabs redirect
there until history exists.
