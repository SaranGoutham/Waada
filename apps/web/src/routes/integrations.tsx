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
import { connectIntegration, disconnectIntegration, getIntegrations } from "../lib/server";

type Connection = "gmail" | "slack" | "hubspot" | "meet" | "mcp";
type DialogState = { name: Connection; title: string; prompt: string; label: string } | undefined;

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
    <p role="alert" className="alert-error">
      {error instanceof Error ? error.message : "Something went wrong. Check the server log."}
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
        cause instanceof Error ? cause.message : "Something went wrong. Check the server log.",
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
        cause instanceof Error ? cause.message : "Something went wrong. Check the server log.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="max-w-3xl">
        <p className="page-eyebrow">Workspace</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Integrations</h1>
        <p className="mt-2 text-[#5f5f5b]">Choose the tools that belong in your account handoff.</p>
      </div>
      {error ? <ErrorPanel error={new Error(error)} /> : null}
      <IntegrationGroup
        title="Sources"
        cards={connectorCards}
        saved={saved}
        onConnect={(item) => {
          setLabel(item.label);
          setDialog(item);
        }}
        onDisconnect={disconnect}
        busy={busy}
      />
      <section className="mt-10">
        <GroupTitle>Memory</GroupTitle>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <StaticCard
            Icon={Brain}
            title="Hindsight"
            description="A memory bank for every account, built for recall."
            status={data.hindsightConfigured ? "Configured" : "Not configured"}
          />
        </div>
      </section>
      <section className="mt-10">
        <GroupTitle>AI model</GroupTitle>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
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
      {dialog ? (
        // biome-ignore lint/a11y/noStaticElementInteractions: backdrop click-to-close; Escape and Cancel cover keyboard users
        <div
          className="fixed inset-0 z-20 grid place-items-center bg-black/45 p-4"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setDialog(undefined);
          }}
        >
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="connect-title"
            className="w-full max-w-md rounded-lg bg-white p-6"
          >
            <h2 id="connect-title" className="text-xl font-semibold">
              Connect {dialog.title}
            </h2>
            <p className="mt-2 text-sm text-[#5f5f5b]">{dialog.prompt}</p>
            {dialog.name === "mcp" ? (
              <div className="mt-4">
                <pre className="overflow-auto rounded-lg bg-slate-950 p-3 text-xs text-slate-100">{`{ "mcpServers": { "waada": { "command": "waada-mcp" } } }`}</pre>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        '{ "mcpServers": { "waada": { "command": "waada-mcp" } } }',
                      );
                      setCopied(true);
                    } catch {
                      setError("Copy failed. Select the config text and copy it manually.");
                    }
                  }}
                  className="action-secondary mt-3 rounded-md px-3 py-2 text-sm font-semibold"
                >
                  {copied ? "Copied" : "Copy config"}
                </button>
              </div>
            ) : null}
            <label className="mt-5 block text-sm font-medium">
              Connection label
              <input
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                className="mt-2 w-full rounded-md border border-[#94948f] bg-white px-3 py-2"
              />
            </label>
            {error ? (
              <p role="alert" className="alert-error mt-4 text-sm">
                {error}
              </p>
            ) : null}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDialog(undefined)}
                className="rounded-md px-3 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={connect}
                className="action-primary rounded-md px-4 py-2 text-sm font-semibold disabled:opacity-60"
              >
                {busy ? "Saving…" : "Save connection"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}

function GroupTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-sm font-bold uppercase tracking-[.14em] text-[#6b6b68]">{children}</h2>
  );
}
function Status({ value }: { value: string }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${value.startsWith("Connected") || value === "Configured" ? "bg-[#f7f6f3] text-[#171716]" : "surface-muted text-[#5f5f5b]"}`}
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
    <article className="surface rounded-lg border p-5">
      <div className="flex items-start gap-3">
        <Mark>
          <Icon size={20} weight="duotone" aria-hidden="true" />
        </Mark>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">{title}</h3>
            <Status value={status} />
          </div>
          <p className="mt-1 text-sm leading-5 text-[#5f5f5b]">{description}</p>
          {action && to ? (
            <Link
              to={to}
              className="mt-4 inline-block py-1 text-sm font-semibold underline underline-offset-4"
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
    <span className="grid size-9 shrink-0 place-items-center rounded-md bg-[#f7f6f3] text-[#171716]">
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
    <section className="mt-10">
      <GroupTitle>{title}</GroupTitle>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {cards.map((item) => {
          const connection = saved[item.name];
          const connected = connection?.connected;
          return (
            <article key={item.name} className="surface rounded-lg border p-5">
              <div className="flex items-start gap-3">
                <Mark>
                  <item.Icon size={20} weight="duotone" aria-hidden="true" />
                </Mark>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold">{item.title}</h3>
                    {connected ? (
                      <Status value={`Connected · ${connection.label ?? item.label}`} />
                    ) : (
                      <Status value="Ready" />
                    )}
                  </div>
                  <p className="mt-1 text-sm leading-5 text-[#5f5f5b]">{item.description}</p>
                  {connected ? (
                    <div className="mt-4 flex items-center gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onDisconnect(item.name)}
                        className="text-sm font-semibold text-rose-700 disabled:opacity-60"
                      >
                        Disconnect
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onConnect(item)}
                      className="action-primary mt-4 rounded-md px-3 py-2 text-sm font-semibold disabled:opacity-60"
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
