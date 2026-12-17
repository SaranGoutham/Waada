
import {
  Brain,
  Code,
  GoogleLogo,
  type Icon,
  Microphone,
  Plug,
  SlackLogo,
  SquaresFour,
} from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  connectIntegration,
  disconnectIntegration,
  getIntegrations,
} from "../lib/server";

type Connection = "gmail" | "slack" | "hubspot" | "meet" | "mcp";
type DialogState = {
  name: Connection;
  title: string;
  prompt: string;
  label: string;
} | undefined;

const connectorCards: Array<{
  name: Connection;
  title: string;
  description: string;
  Icon: Icon;
  prompt: string;
  label: string;
}> = [
  {
    name: "gmail",
    title: "Gmail",
    description: "Bring selected account conversations into one handoff.",
    Icon: GoogleLogo,
    prompt: "Save this Gmail connection in your Waada workspace.",
    label: "Google workspace",
  },
  {
    name: "slack",
    title: "Slack",
    description: "Keep the decisions made between messages in view.",
    Icon: SlackLogo,
    prompt: "Save this Slack connection in your Waada workspace.",
    label: "Slack workspace",
  },
  {
    name: "hubspot",
    title: "HubSpot CRM",
    description: "Keep CRM context beside the account record.",
    Icon: SquaresFour,
    prompt: "Save this HubSpot connection in your Waada workspace.",
    label: "HubSpot portal",
  },
  {
    name: "meet",
    title: "Google Meet",
    description: "Capture meeting context through the Chrome extension.",
    Icon: Microphone,
    prompt: "Save this Google Meet connection in your Waada workspace.",
    label: "Chrome extension",
  },
  {
    name: "mcp",
    title: "MCP server",
    description: "Make account context available inside Claude and Cursor.",
    Icon: Code,
    prompt: "Copy this MCP configuration into your client.",
    label: "MCP client",
  },
];

export const Route = createFileRoute("/integrations")({
  head: () => ({ meta: [{ title: "Integrations — Waada" }] }),
  loader: () => getIntegrations(),
  component: Integrations,
  errorComponent: ({ error }) => <ErrorPanel error={error} />,
});

function ErrorPanel({ error }: { error: unknown }) {
  return (
    <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-red-300">
      {error instanceof Error
        ? error.message
        : "Something went wrong. Check the server log."}
    </p>
  );
}

function Integrations() {
  const initial = Route.useLoaderData();
  const [data, setData] = useState(initial);
  const [dialog, setDialog] = useState<DialogState>();
  const [label, setLabel] = useState("");
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const saved = data.saved;

  useEffect(() => {
    if (!dialog) return;

    dialogRef.current?.querySelector<HTMLElement>("input, button")?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDialog(undefined);
    };

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [dialog]);

  async function connect() {
    if (!dialog) return;

    setBusy(true);
    setError("");

    try {
      const saved = await connectIntegration({
        data: { name: dialog.name, label: label.trim() || dialog.label },
      });

      setData((current) => ({ ...current, saved }));
      setDialog(undefined);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Something went wrong. Check the server log.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function disconnect(name: Connection) {
    setBusy(true);
    setError("");

    try {
      const saved = await disconnectIntegration({ data: { name } });
      setData((current) => ({ ...current, saved }));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Something went wrong. Check the server log.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#080d1b] px-5 py-10 text-[#f5f7ff] sm:px-8 lg:px-10">
      <div className="mx-auto max-w-6xl">

        {/* Page Heading */}
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[.18em] text-[#9c8cff]">
            Workspace
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
            Integrations
          </h1>

          <p className="mt-2 text-sm leading-6 text-[#aab7d2]">
            Choose the tools that belong in your account handoff.
          </p>
        </div>

        {error ? (
          <div className="mt-5">
            <ErrorPanel error={new Error(error)} />
          </div>
        ) : null}

        {/* Sources */}
        <IntegrationGroup
          title="Sources"
          cards={connectorCards}
          saved={saved}
          onConnect={(item) => {
            setLabel(item.label);
            setCopied(false);
            setDialog(item);
          }}
          onDisconnect={disconnect}
          busy={busy}
        />

        {/* Memory */}
        <section className="mt-12">
          <GroupTitle>Memory</GroupTitle>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <StaticCard
              Icon={Brain}
              title="Hindsight"
              description="A memory bank for every account, built for recall."
              status={
                data.hindsightConfigured ? "Configured" : "Not configured"
              }
            />
          </div>
        </section>

        {/* AI Model */}
        <section className="mt-12">
          <GroupTitle>AI Model</GroupTitle>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <StaticCard
              Icon={Plug}
              title="Groq"
              description="Turns account history into an actionable handoff."
              status={data.groqConfigured ? "Configured" : "Not configured"}
              action="Open settings"
              to="/settings/llm"
            />
          </div>
        </section>

        {/* Connection Dialog */}
        {dialog ? (
          <div
            className="fixed inset-0 z-50 grid place-items-center bg-[#020617]/80 p-4 backdrop-blur-sm"
            role="presentation"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setDialog(undefined);
              }
            }}
          >
            <section
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="connect-title"
              className="w-full max-w-md rounded-2xl border border-[#344466] bg-[#111a2e] p-6 text-white shadow-2xl shadow-black/40"
            >
              <h2
                id="connect-title"
                className="text-xl font-bold text-white"
              >
                Connect {dialog.title}
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#aab7d2]">
                {dialog.prompt}
              </p>

              {dialog.name === "mcp" ? (
                <div className="mt-4">
                  <pre className="overflow-auto rounded-lg border border-[#344466] bg-[#080d1b] p-3 text-xs text-[#d5dcf0]">
                    {`{ "mcpServers": { "waada": { "command": "waada-mcp" } } }`}
                  </pre>

                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          '{ "mcpServers": { "waada": { "command": "waada-mcp" } } }',
                        );
                        setCopied(true);
                      } catch {
                        setError(
                          "Copy failed. Select the config text and copy it manually.",
                        );
                      }
                    }}
                    className="mt-3 rounded-lg border border-[#445579] bg-[#1c2945] px-4 py-2 text-sm font-semibold text-white hover:bg-[#293b60]"
                  >
                    {copied ? "Copied" : "Copy config"}
                  </button>
                </div>
              ) : null}

              <label className="mt-5 block text-sm font-medium text-[#e1e7f5]">
                Connection label

                <input
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                  className="mt-2 w-full rounded-lg border border-[#344466] bg-[#080d1b] px-3 py-2.5 text-white outline-none placeholder:text-[#7785a1] focus:border-[#8980ff]"
                />
              </label>

              {error ? (
                <p role="alert" className="mt-4 text-sm text-red-300">
                  {error}
                </p>
              ) : null}

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDialog(undefined)}
                  className="rounded-lg border border-[#344466] px-4 py-2 text-sm font-semibold text-[#d5dcf0] hover:bg-[#1c2945]"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={connect}
                  className="rounded-lg bg-gradient-to-r from-[#7777ff] to-[#9c6cff] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:brightness-110 disabled:opacity-60"
                >
                  {busy ? "Saving…" : "Save connection"}
                </button>
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function GroupTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-sm font-bold uppercase tracking-[.16em] text-[#9c8cff]">
      {children}
    </h2>
  );
}

function Status({ value }: { value: string }) {
  const connected =
    value.startsWith("Connected") || value === "Configured";

  return (
    <span
      className={`rounded-full border px-3 py-1 text-xs font-semibold ${
        connected
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
          : "border-[#344466] bg-[#1b2943] text-[#aab7d2]"
      }`}
    >
      {value}
    </span>
  );
}

function StaticCard({
  Icon,
  title,
  description,
  status,
  action,
  to,
}: {
  Icon: Icon;
  title: string;
  description: string;
  status: string;
  action?: string;
  to?: "/settings/llm";
}) {
  return (
    <article className="rounded-xl border border-[#273653] bg-[#111a2e] p-5 transition-all duration-200 hover:border-[#7777ff]/60 hover:bg-[#16223a]">
      <div className="flex items-start gap-3">
        <Mark>
          <Icon size={21} weight="duotone" aria-hidden="true" />
        </Mark>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-white">{title}</h3>
            <Status value={status} />
          </div>

          <p className="mt-2 text-sm leading-6 text-[#aab7d2]">
            {description}
          </p>

          {action && to ? (
            <Link
              to={to}
              className="mt-4 inline-block text-sm font-semibold text-[#a99aff] underline underline-offset-4 hover:text-white"
            >
              {action}
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function Mark({ children }: { children: React.ReactNode }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-[#344466] bg-[#202b49] text-[#a99aff]">
      {children}
    </span>
  );
}

function IntegrationGroup({
  title,
  cards,
  saved,
  onConnect,
  onDisconnect,
  busy,
}: {
  title: string;
  cards: typeof connectorCards;
  saved: Record<string, { connected: boolean; label?: string }>;
  onConnect: (item: (typeof connectorCards)[number]) => void;
  onDisconnect: (name: Connection) => void;
  busy: boolean;
}) {
  return (
    <section className="mt-12">
      <GroupTitle>{title}</GroupTitle>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {cards.map((item) => {
          const connection = saved[item.name];
          const connected = connection?.connected;

          return (
            <article
              key={item.name}
              className="rounded-xl border border-[#273653] bg-[#111a2e] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7777ff]/60 hover:bg-[#16223a]"
            >
              <div className="flex items-start gap-3">
                <Mark>
                  <item.Icon
                    size={21}
                    weight="duotone"
                    aria-hidden="true"
                  />
                </Mark>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-white">
                      {item.title}
                    </h3>

                    {connected ? (
                      <Status
                        value={`Connected · ${connection.label ?? item.label}`}
                      />
                    ) : (
                      <Status value="Ready" />
                    )}
                  </div>

                  <p className="mt-2 text-sm leading-6 text-[#aab7d2]">
                    {item.description}
                  </p>

                  {connected ? (
                    <div className="mt-4 flex items-center gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onDisconnect(item.name)}
                        className="text-sm font-semibold text-rose-400 hover:text-rose-300 disabled:opacity-60"
                      >
                        Disconnect
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onConnect(item)}
                      className="mt-4 rounded-lg bg-gradient-to-r from-[#7777ff] to-[#9c6cff] px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 disabled:opacity-60"
                    >
                      Connect
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
