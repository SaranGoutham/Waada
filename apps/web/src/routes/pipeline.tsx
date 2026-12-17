import { Archive, Brain, FileArrowUp, MagicWand, MonitorPlay } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { formatDate } from "../lib/format";
import { getAccounts, getPipelineStats } from "../lib/server";

export const Route = createFileRoute("/pipeline")({
  head: () => ({ meta: [{ title: "Pipeline — Waada" }] }),
  validateSearch: z.object({ account: z.string().optional() }),
  loaderDeps: ({ search }) => ({ account: search.account }),
  loader: async ({ deps }) => {
    const accounts = await getAccounts();
    const account = accounts.find((item) => item.slug === deps.account) ?? accounts[0];
    return {
      accounts,
      stats: account ? await getPipelineStats({ data: { account: account.slug } }) : undefined,
    };
  },
  component: Pipeline,
  errorComponent: ({ error }) => (
    <p role="alert" className="alert-error">
      {error instanceof Error ? error.message : "Something went wrong. Check the server log."}
    </p>
  ),
});
function Pipeline() {
  const { accounts, stats } = Route.useLoaderData();
  const selectedSlug = Route.useSearch().account ?? accounts[0]?.slug;
  const stages = [
    [Archive, "Sources", "Email, Slack and transcript uploads"],
    [FileArrowUp, "Ingest", "Parse · dates · people · dedupe"],
    [Brain, "Memory", "One bank per account"],
    [MagicWand, "Agent", "Commitments · landmines · brief · ask"],
    [MonitorPlay, "Surfaces", "Web app · MCP"],
  ] as const;
  return (
    <>
      <p className="page-eyebrow">Workspace</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Pipeline</h1>
      <p className="mt-2 max-w-2xl text-[#5f5f5b]">
        A clear path from account history to the next conversation.
      </p>
      {accounts.length > 1 ? (
        <label className="mt-5 block max-w-xs text-sm font-medium">
          Account
          <select
            value={selectedSlug}
            onChange={(event) => window.location.assign(`/pipeline?account=${event.target.value}`)}
            className="mt-2 w-full rounded-md border border-[#94948f] bg-white px-3 py-2"
          >
            {accounts.map((account) => (
              <option key={account.slug} value={account.slug}>
                {account.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <section className="surface mt-8 rounded-lg border p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-stretch md:justify-between">
          {stages.map(([Icon, label, description], index) => (
            <div key={label} className="contents">
              <div className="rounded-lg border border-[#eaeaea] bg-[#f7f6f3] p-4 text-center md:w-32">
                <Icon
                  size={24}
                  weight="duotone"
                  className="mx-auto text-[#171716]"
                  aria-hidden="true"
                />
                <span className="mt-2 block text-xs font-bold">{label}</span>
                <p className="mt-1 text-xs text-[#5f5f5b]">{description}</p>
              </div>
              {index < stages.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="relative hidden h-0.5 flex-1 self-center bg-[#eaeaea] md:block"
                />
              ) : null}
            </div>
          ))}
        </div>
      </section>
      {stats?.interactions ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Stat value={stats.interactions} label="Interactions stored" />
          <Stat value={formatDate(stats.latestInteraction ?? null)} label="Latest interaction" />
          <Stat
            value={Object.entries(stats.sources)
              .filter(([, count]) => count)
              .map(([type, count]) => `${count} ${type}`)
              .join(" · ")}
            label="Imported sources"
          />
        </div>
      ) : accounts.length ? (
        <p className="mt-5 rounded-lg border border-dashed border-[#94948f] p-4 text-sm text-[#5f5f5b]">
          Import files to see this account&apos;s pipeline.{" "}
          <Link
            to="/accounts/$slug/import"
            params={{ slug: selectedSlug ?? accounts[0].slug }}
            className="font-semibold underline underline-offset-4"
          >
            Import files
          </Link>
        </p>
      ) : (
        <p className="mt-5 rounded-lg border border-dashed border-[#94948f] p-4 text-sm text-[#5f5f5b]">
          Create an account to see its pipeline.
        </p>
      )}
      {accounts.length ? (
        <p className="mt-6 text-sm text-[#6b6b68]">
          Showing workspace context for{" "}
          {accounts.find((account) => account.slug === selectedSlug)?.name ?? accounts[0]?.name}.
        </p>
      ) : null}
    </>
  );
}
function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="surface rounded-lg border p-5">
      <p className="text-3xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-[#5f5f5b]">{label}</p>
    </div>
  );
}
