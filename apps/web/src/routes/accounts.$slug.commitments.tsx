import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { AccountHeader, AccountNav, SampleBanner } from "../components/account-nav";
import { commitmentRow } from "../lib/format";
import { getAccounts, getAppMode, getBrief, getPipelineStats } from "../lib/server";
export const Route = createFileRoute("/accounts/$slug/commitments")({
  head: () => ({ meta: [{ title: "Promises — Waada" }] }),
  loader: async ({ params }) => {
    const [accounts, stats, mode] = await Promise.all([
      getAccounts(),
      getPipelineStats({ data: { account: params.slug } }),
      getAppMode(),
    ]);
    if (!accounts.some((account) => account.slug === params.slug)) throw notFound();
    if (!stats.interactions) {
      throw redirect({ to: "/accounts/$slug/import", params: { slug: params.slug } });
    }
    return { brief: await getBrief({ data: { account: params.slug } }), mode, accounts, stats };
  },
  component: Commitments,
});
function Commitments() {
  const { brief, mode, accounts, stats } = Route.useLoaderData();
  const { slug } = Route.useParams();
  const accountName = accounts.find((account) => account.slug === slug)?.name ?? slug;
  const [filter, setFilter] = useState("all");
  const [dueOnly, setDueOnly] = useState(false);
  const items = brief.commitments.filter(
    (item) => (filter === "all" || item.status === filter) && (!dueOnly || item.dueDate),
  );
  return (
    <>
      <SampleBanner active={mode.fakeCore} />
      <AccountHeader
        account={accountName}
        interactions={stats.interactions}
        latestInteraction={stats.latestInteraction}
      />
      <AccountNav account={slug} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-xl font-semibold">Promises</h2>
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="status-filter">
            Status
          </label>
          <select
            id="status-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="rounded-md border border-[#94948f] bg-white px-3 py-2 text-sm"
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="unclear">Unclear</option>
            <option value="delivered">Delivered</option>
          </select>
          <button
            type="button"
            aria-pressed={dueOnly}
            onClick={() => setDueOnly((value) => !value)}
            className={
              dueOnly
                ? "rounded-md border border-[#171716] bg-[#171716] px-3 py-2 text-sm font-semibold text-white"
                : "rounded-md border border-[#94948f] px-3 py-2 text-sm font-semibold"
            }
          >
            Has due date
          </button>
        </div>
      </div>
      <p className="mt-4 text-sm text-[#5f5f5b]" role="status">
        {items.length} of {brief.commitments.length} promises shown.
        {items.length === 0 ? (
          <>
            {" "}
            <button
              type="button"
              className="font-semibold underline underline-offset-4"
              onClick={() => {
                setFilter("all");
                setDueOnly(false);
              }}
            >
              Clear filters
            </button>
          </>
        ) : null}
      </p>
      <div className="surface mt-3 overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[56rem] text-left text-sm">
          <thead className="surface-muted">
            <tr>
              <th scope="col" className="p-3">
                Status
              </th>
              <th scope="col" className="p-3">
                Promise
              </th>
              <th scope="col" className="p-3">
                Made by / to
              </th>
              <th scope="col" className="p-3">
                Date
              </th>
              <th scope="col" className="p-3">
                Due date
              </th>
              <th scope="col" className="p-3">
                Evidence
              </th>
              <th scope="col" className="p-3">
                Source
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const row = commitmentRow(item);
              return (
                <tr key={`${row.source}-${row.promise}`} className="border-t">
                  <td className="p-3">
                    <span className="rounded-full bg-[#f7f6f3] px-2 py-1 text-xs font-semibold text-[#5f5f5b]">
                      {row.status[0]?.toUpperCase()}
                      {row.status.slice(1)}
                    </span>
                  </td>
                  <td className="p-3 font-medium">{row.promise}</td>
                  <td className="p-3">{row.people}</td>
                  <td className="p-3">{row.date}</td>
                  <td className="p-3">
                    {row.dueDate}
                    {row.overdue ? (
                      <span className="ml-2 rounded-full bg-rose-100 px-2 py-1 text-xs font-semibold text-rose-800">
                        Overdue
                      </span>
                    ) : null}
                  </td>
                  <td className="p-3">{row.evidence}</td>
                  <td className="p-3">{row.source}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
